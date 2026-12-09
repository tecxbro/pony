#!/usr/bin/env node
import { cp, lstat, mkdir, readFile, readdir, rename, rm, symlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const template = fileURLToPath(new URL("../assets/workspace/", import.meta.url));
const args = process.argv.slice(2);

async function main() {
  if (!args.length || args.includes("--help")) {
    console.log(`Create a messaging demo workspace, including the renderer, UI and agent skills.

Usage: node <PONY-skill>/scripts/create-workspace.mjs <new-directory>

Then cd into the workspace, run npm ci, and ask Codex or Claude to make a demo.
Choose Instant/Deep, Legacy/New and a channel. Run npm run demo -- --help for commands.
Video recording additionally needs Playwright Chromium, ffmpeg and ffprobe.
This command copies local files. It does not install dependencies or start a browser.`);
    return;
  }
  if (args.length !== 1 || args[0].startsWith("-")) throw new Error("Supply one new directory. Use --help for usage.");
  const destination = path.resolve(args[0]);
  if (await lstat(destination).then(() => true, error => { if (error.code === "ENOENT") return false; throw error; })) {
    throw new Error(`Destination already exists; choose a new directory: ${destination}`);
  }
  const inventory = JSON.parse(await readFile(path.join(template, "demo-kit.json"), "utf8").catch(() => {
    throw new Error("The PONY runtime bundle is missing. Reinstall the complete PONY skill.");
  }));
  // Reserve the destination exclusively; never merge into or overwrite existing work.
  await mkdir(destination, { recursive: false });
  try {
    for (const entry of await readdir(template)) await cp(path.join(template, entry), path.join(destination, entry), { recursive: true, force: false, errorOnExist: true });
    await rename(path.join(destination, "gitignore"), path.join(destination, ".gitignore"));
    const claude = path.join(destination, ".claude", "skills");
    await mkdir(claude, { recursive: true });
    for (const skill of inventory.skills) {
      const source = path.join(destination, ".agents", "skills", skill);
      // Windows symlink creation can require elevated privileges; a byte-identical copy works too.
      try { await symlink(path.relative(claude, source), path.join(claude, skill), "dir"); }
      catch (error) {
        if (!["EPERM", "EACCES", "ENOSYS"].includes(error.code)) throw error;
        await cp(source, path.join(claude, skill), { recursive: true, errorOnExist: true });
      }
    }
  } catch (error) {
    await rm(destination, { recursive: true, force: true });
    throw error;
  }
  console.log(`Created ${destination}\n\nNext:\n  cd ${JSON.stringify(args[0])}\n  npm ci\n  npm run demo -- --help\n\nOpen this folder in Codex or Claude. The demo skills are already installed locally.`);
}

void main().catch(error => { console.error(error.message); process.exitCode = 1; });
