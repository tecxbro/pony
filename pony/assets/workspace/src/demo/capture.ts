import { chromium, type Page } from "@playwright/test";
import { spawn } from "node:child_process";
import { access, copyFile, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createHash } from "node:crypto";
import type { PreparedDemo } from "./request";
import { startRenderer } from "./server";

export function command(binary: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "", stderr = "";
    child.stdout.on("data", (chunk) => { stdout += chunk; });
    child.stderr.on("data", (chunk) => { stderr = (stderr + chunk).slice(-12000); });
    child.on("error", reject);
    child.on("close", (code) => code === 0 ? resolve(stdout) : reject(new Error(`${binary} exited ${code}: ${stderr}`)));
  });
}

async function openReady(page: Page, url: string) {
  const response = await page.goto(url, { waitUntil: "domcontentloaded" });
  if (!response?.ok()) throw new Error(`Renderer HTTP ${response?.status()}`);
  await page.waitForFunction(() => !!window.PONY_DEMO, undefined, { timeout: 60000 });
  await page.evaluate(async () => {
    await window.PONY_DEMO!.pause();
    await window.PONY_DEMO!.seek(0);
    await window.PONY_DEMO!.ready();
  });
}

export async function freshOutput(file: string) {
  if (await access(file).then(() => true, () => false)) throw new Error(`Output already exists; choose a fresh path: ${file}`);
  await mkdir(path.dirname(file), { recursive: true });
}

export async function captureImage(demo: PreparedDemo, output: string, atMs: number) {
  await freshOutput(output);
  const server = await startRenderer(demo);
  let browser;
  try {
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: dimensions(demo), deviceScaleFactor: 1 });
    await openReady(page, server.url);
    await page.evaluate(async (time) => { await window.PONY_DEMO!.seek(time); await window.PONY_DEMO!.ready(); }, atMs);
    await page.locator("[data-pony-frame]").screenshot({ path: output });
    return { output, atMs, visuallyReviewed: false };
  } finally { await browser?.close(); await server.close(); }
}

function dimensions(demo: PreparedDemo) { return demo.choices.presentation === "new" ? { width: 1080, height: 1350 } : { width: 402, height: 874 }; }

/** Records one continuous normal Play, then trims startup and verifies an uploadable MP4. */
export async function recordDemo(demo: PreparedDemo, output: string) {
  if (path.extname(output).toLowerCase() !== ".mp4") throw new Error("Record output must be an .mp4 file.");
  const receiptFile = output.replace(/\.mp4$/i, ".recording.json");
  await freshOutput(output);
  await freshOutput(receiptFile);
  await command("ffmpeg", ["-version"]);
  await command("ffprobe", ["-version"]);
  const server = await startRenderer(demo);
  let browser;
  try {
    browser = await chromium.launch();
    const size = dimensions(demo);
    const rawDir = await mkdtemp(path.join(os.tmpdir(), "pony-recording-"));
    const context = await browser.newContext({ viewport: size, deviceScaleFactor: 1, colorScheme: demo.compiled.theme, reducedMotion: "no-preference", recordVideo: { dir: rawDir, size } });
    const page = await context.newPage();
    const video = page.video()!;
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await openReady(page, server.url);
    const initial = await page.evaluate(() => ({ state: window.PONY_DEMO!.state(), flowId: window.PONY_RENDER!.compiled.id }));
    if (initial.flowId !== demo.compiled.id || initial.state.playing || initial.state.timeMs !== 0) throw new Error("Renderer did not load the requested opening.");
    const durationMs = initial.state.durationMs;
    const holdMs = 2000;
    // A recorded sync slate gives the actual video start, independent of browser startup latency.
    await page.evaluate(() => {
      const slate = document.createElement("div");
      slate.id = "pony-record-sync";
      slate.style.cssText = "position:fixed;inset:0;background:#ff00ff;z-index:2147483647";
      document.body.append(slate);
    });
    await page.waitForTimeout(300);
    await page.evaluate(async () => { document.getElementById("pony-record-sync")!.remove(); await window.PONY_DEMO!.play(); });
    await page.waitForFunction((end) => window.PONY_DEMO!.state().timeMs >= end, durationMs, { timeout: durationMs + 20000, polling: 25 });
    await page.evaluate(() => window.PONY_DEMO!.pause());
    await page.waitForTimeout(holdMs);
    if (errors.length) throw new Error(`Renderer failed: ${errors.join("; ")}`);
    await context.close();
    const rawPath = output.replace(/\.mp4$/i, ".raw.webm");
    await freshOutput(rawPath);
    await copyFile(await video.path(), rawPath);
    const syncFile = path.join(rawDir, "sync.txt");
    await command("ffmpeg", ["-v", "error", "-i", rawPath, "-vf", `format=rgba,colorkey=0xff00ff:0.15:0,alphaextract,blackdetect=d=0.08:pix_th=0.1:pic_th=0.99,metadata=print:file=${syncFile}`, "-an", "-f", "null", "-"]);
    const match = /lavfi.black_end=([\d.]+)/.exec(await readFile(syncFile, "utf8"));
    if (!match) throw new Error("Could not identify the recording start slate; refusing to trim by a guessed startup time.");
    const offsetSeconds = Number(match[1]);
    const expectedSeconds = (durationMs + holdMs) / 1000;
    await command("ffmpeg", ["-v", "error", "-n", "-i", rawPath, "-vf", `trim=start=${offsetSeconds}:duration=${expectedSeconds},setpts=PTS-STARTPTS,fps=25,format=yuv420p`, "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-movflags", "+faststart", output]);
    const media = JSON.parse(await command("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", output]));
    const stream = media.streams.find((item: { codec_type: string }) => item.codec_type === "video");
    const seconds = Number(media.format.duration);
    if (stream?.codec_name !== "h264" || stream.pix_fmt !== "yuv420p" || stream.width !== size.width || stream.height !== size.height || Math.abs(seconds - expectedSeconds) > 0.2) throw new Error("MP4 verification failed: codec, dimensions or complete duration mismatch.");
    const images: string[] = [];
    const proof = demo.choices.presentation === "new" ? (3200 + demo.compiled.durationMs) / 1000 : demo.compiled.durationMs / 1000;
    for (const [label, at] of [["opening", 0], ["middle", seconds / 2], ["proof", proof], ["final", seconds - 0.2]] as const) {
      const file = output.replace(/\.mp4$/i, `-review-${label}.png`);
      await command("ffmpeg", ["-v", "error", "-n", "-ss", String(at), "-i", output, "-frames:v", "1", file]);
      images.push(file);
    }
    const receipt = { ok: true, visuallyReviewed: false, authoringVerification: "not-verified-by-recorder", output, ...demo.choices, flowId: demo.compiled.id, flowSha256: createHash("sha256").update(JSON.stringify(demo.flow)).digest("hex"), durationMs, seconds, ...size, codec: stream.codec_name, pixelFormat: stream.pix_fmt, silent: true, segmented: false, rawPath, reviewImages: images };
    await writeFile(receiptFile, JSON.stringify(receipt, null, 2) + "\n", { flag: "wx" });
    return { ...receipt, receipt: receiptFile };
  } finally { await browser?.close(); await server.close(); }
}
