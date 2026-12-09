import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { batchSchema, choicesSchema, chosenStyle, prepareDemo, type PreparedDemo } from "./request";
import { startRenderer } from "./server";
import { captureImage, command, freshOutput, recordDemo } from "./capture";
import capabilities from "@/contracts/capabilities.json";
import { createInstantDemo } from "./instant";
import { RECIPES, recipeFor } from "./recipes";
import { loadDemoWorkflow, workflowDescriptor, workflowPrompt, workflowRequestSchema } from "./workflow";

const help = `PONY demo-only runtime, controlled by Codex or Claude. Does not start or open the CRM.

npm run demo -- capabilities
npm run demo -- recipes
npm run demo -- workflow --mode deep --operation create|edit|render [--presentation legacy|new --channel imessage] [--scope copy|conversation|assets] [--domain travel|health|video|other] [--out workflow.md]
npm run demo -- instant <local-brief-or-script.json> --presentation legacy|new --channel <channel> --out result.json
npm run demo -- instant/new <local-brief-or-script.json> --channel <channel> --out demo.mp4
npm run demo -- instant/legacy <local-brief-or-script.json> --channel <channel> --out demo.mp4
npm run demo -- deep/new <full-flow-or-result.json> --channel <channel> --out demo.mp4 [--company-review review.json]
npm run demo -- deep/legacy <full-flow-or-result.json> --channel <channel> --out demo.mp4 [--company-review review.json]
npm run demo -- validate <flow-or-result.json> [--company-review review.json]
npm run demo -- compile <flow-or-result.json> --out compiled.json [choices]
npm run demo -- preview <flow-or-result.json> [choices] [--port 5173]
npm run demo -- capture <flow-or-result.json> [choices] --out proof.png [--at-ms 1000 | --checkpoint proof]
npm run demo -- record <flow-or-result.json> [choices] --out demo.mp4
npm run demo -- batch <jobs.json> --out <new-directory> [--crm]

choices: --mode instant|deep --presentation legacy|new --channel imessage|sms|whatsapp|telegram|slack
optional: --style collab|brand (New), --company-review review.json
Missing choices are errors: the coding agent must ask the user, then pass their choices.
Batch job: {id,mode,presentation,channel,source?,companyReview?,business?,style?}
Every local job needs a source file: a minimal Instant company brief or authored full flow.
Load the workflow before authoring or editing. It returns the actual skill text for the current agent to execute.
Instant runs the CRM HTML reader/playbook. Deep recording consumes an already authored flow; it does not run research or invoke an agent.
Instant website research uses no browser or model; recording uses Chromium for both modes.
No CRM calls are made by default.
Only an explicitly requested --crm batch may call make_demo for Instant jobs without source.
Local source files need no database or token. Explicit CRM calls use PONY_URL and PONY_CRM_TOKEN.
record/batch create complete silent H.264 MP4s, receipts and review images. Inspect before delivery.`;

async function json(file: string) { return JSON.parse(await readFile(file, "utf8")); }
async function crm(tool: string, args: unknown) {
  const script = fileURLToPath(new URL("../../scripts/demo-author.mjs", import.meta.url));
  const result = await command(process.execPath, ["--env-file-if-exists=.env.local", script, "call", tool, JSON.stringify(args)]);
  return JSON.parse(result);
}

async function batch(file: string, out: string, allowCrm: boolean) {
  const manifest = batchSchema.parse(await json(file));
  if (!allowCrm && manifest.jobs.some((job) => !job.source)) {
    throw new Error("Demo-only batches require a local source file for every job. Author the conversation locally; use --crm only when the user explicitly requests CRM generation. No CRM request was made.");
  }
  const base = path.dirname(path.resolve(file));
  // Validate every local input and every choice before creating CRM records or starting recordings.
  const prepared = new Map<string, PreparedDemo>();
  for (const job of manifest.jobs) {
    chosenStyle(job);
    if (job.source) prepared.set(job.id, await prepareDemo(await json(path.resolve(base, job.source)), job, job.companyReview ? await json(path.resolve(base, job.companyReview)) : undefined));
  }
  await freshOutput(out);
  await mkdir(out);
  const results: Record<string, unknown>[] = [];
  for (const job of manifest.jobs) {
    process.stderr.write(`Demo ${job.id}: ${job.mode}, ${job.presentation}, ${job.channel}\n`);
    try {
      let demo = prepared.get(job.id);
      let demoId: string | undefined;
      if (!demo) {
        const saved = await crm("make_demo", { business: job.business, channel: job.channel, style: chosenStyle(job), ...(job.caption ? { caption: job.caption } : {}) });
        demoId = saved.id;
        demo = await prepareDemo(saved, job);
      }
      if (job.caption) demo = { ...demo, caption: job.caption };
      const directory = path.join(out, job.id);
      await mkdir(directory);
      await writeFile(path.join(directory, "flow.json"), JSON.stringify({ story: demo.story, authoring_mode: job.mode, style: demo.choices.style, caption: demo.caption, logo_url: demo.logo, brand_color: demo.brand, site_color: demo.siteColor, flow: demo.flow }, null, 2) + "\n", { flag: "wx" });
      results.push({ id: job.id, business: job.business, demoId, ...await recordDemo(demo, path.join(directory, "demo.mp4")) });
    } catch (error) { results.push({ id: job.id, ok: false, error: (error as Error).message }); }
    await writeFile(path.join(out, "results.json"), JSON.stringify({ results }, null, 2) + "\n");
  }
  if (results.some((result) => !result.ok)) process.exitCode = 1;
  return { results, manifest: path.join(out, "results.json") };
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    help: { type: "boolean" }, mode: { type: "string" }, presentation: { type: "string" }, channel: { type: "string" }, style: { type: "string" },
    out: { type: "string" }, port: { type: "string" }, "company-review": { type: "string" }, "at-ms": { type: "string" }, checkpoint: { type: "string" }, json: { type: "boolean" }, crm: { type: "boolean" },
    operation: { type: "string" }, scope: { type: "string" }, domain: { type: "string" },
  } });
  const [requestedAction, file, ...extra] = positionals;
  const recipe = recipeFor(requestedAction);
  const action = recipe ? "record" : requestedAction;
  if (values.help || !action) { console.log(help); return; }
  if (extra.length) throw new Error("Unexpected positional arguments.");
  if (action === "recipes") { console.log(JSON.stringify(RECIPES, null, 2)); return; }
  if (action === "capabilities") { console.log(JSON.stringify({ ...capabilities, authoring: ["instant", "deep"], presentations: ["legacy", "new"], channels: choicesSchema.shape.channel.options, recipes: RECIPES }, null, 2)); return; }
  if (action === "workflow") {
    if (file || values.crm) throw new Error("workflow loads local instructions; use flags without an input file or --crm.");
    const workflow = await loadDemoWorkflow(workflowRequestSchema.parse({ mode: values.mode, operation: values.operation, presentation: values.presentation, channel: values.channel, scope: values.scope, domain: values.domain }));
    if (values.out) {
      const output = path.resolve(values.out);
      await freshOutput(output);
      await writeFile(output, values.json ? JSON.stringify(workflow, null, 2) + "\n" : workflowPrompt(workflow), { flag: "wx" });
      console.log(JSON.stringify({ output, ...workflowDescriptor(workflow) }, null, 2));
    } else console.log(values.json ? JSON.stringify(workflow, null, 2) : workflowPrompt(workflow));
    return;
  }
  if (recipe) {
    if ((values.mode && values.mode !== recipe.mode) || (values.presentation && values.presentation !== recipe.presentation)) throw new Error("The requested flags conflict with the selected demo recipe.");
    values.mode = recipe.mode;
    values.presentation = recipe.presentation;
  }
  if (action === "instant") {
    if (values.mode && values.mode !== "instant") throw new Error("Instant authoring requires Instant mode.");
    values.mode = "instant";
  }
  if (!file) throw new Error("Supply a JSON input file. Use --help for commands.");
  if (action === "batch") {
    if (!values.out) throw new Error("Supply --out <new-directory>.");
    console.log(JSON.stringify(await batch(file, path.resolve(values.out), values.crm ?? false), null, 2)); return;
  }
  if (values.crm) throw new Error("--crm is only supported for an explicitly requested CRM batch.");
  if (action === "validate") {
    const input = await json(file);
    const flow = input.demo?.flow ?? input.flow ?? input;
    const demo = await prepareDemo(input, { mode: input.authoring_mode ?? input.demo?.authoring_mode ?? "deep", presentation: "legacy", channel: flow.channel }, values["company-review"] ? await json(values["company-review"]) : input.companyReview);
    console.log(JSON.stringify({ valid: true, durationMs: demo.compiled.durationMs, channel: demo.compiled.channel })); return;
  }
  if (!["instant", "compile", "preview", "capture", "record"].includes(action)) throw new Error(help);
  const missing = ["mode", "presentation", "channel"].filter((key) => !values[key as keyof typeof values]);
  if (missing.length) throw new Error(`Ask the user to choose ${missing.join(", ")}, then supply the corresponding flags.`);
  const choices = choicesSchema.parse({ mode: values.mode, presentation: values.presentation, channel: values.channel, style: values.style });
  const input = await json(file);
  const authored = action === "instant" ? await createInstantDemo(input, choices) : input;
  const demo = await prepareDemo(authored, choices, values["company-review"] ? await json(values["company-review"]) : input.companyReview);
  if (action === "instant") {
    if (!values.out) throw new Error("Supply --out with a fresh result JSON path.");
    const output = path.resolve(values.out);
    await freshOutput(output);
    await writeFile(output, JSON.stringify({ ...authored, style: demo.choices.style }, null, 2) + "\n", { flag: "wx" });
    console.log(JSON.stringify({ output, authoring_mode: "instant", ...demo.choices, durationMs: demo.compiled.durationMs }));
    return;
  }
  if (action === "preview") {
    const port = Number(values.port ?? 0);
    if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error("Port must be 0–65535.");
    const server = await startRenderer(demo, port);
    console.log(JSON.stringify({ url: server.url, flowId: demo.compiled.id, ...demo.choices }));
    for (const signal of ["SIGINT", "SIGTERM"] as const) process.once(signal, () => { void server.close().then(() => process.exit(0)); });
    return;
  }
  if (!values.out) throw new Error("Supply --out with a fresh output path.");
  const out = path.resolve(values.out);
  if (action === "compile") { await freshOutput(out); await writeFile(out, JSON.stringify(demo.compiled, null, 2) + "\n", { flag: "wx" }); console.log(JSON.stringify({ output: out })); return; }
  if (action === "record") { console.log(JSON.stringify(await recordDemo(demo, out), null, 2)); return; }
  if (values.checkpoint && values["at-ms"]) throw new Error("Choose --checkpoint or --at-ms.");
  const checkpoint = (demo.flow.checkpoints as { id: string; atMs: number }[] | undefined)?.find((item) => item.id === values.checkpoint);
  if (values.checkpoint && !checkpoint) throw new Error(`Unknown checkpoint: ${values.checkpoint}`);
  const atMs = checkpoint?.atMs ?? Number(values["at-ms"] ?? demo.compiled.durationMs);
  if (!Number.isFinite(atMs) || atMs < 0 || atMs > demo.compiled.durationMs) throw new Error("Capture time must be within the conversation timeline.");
  const stageTime = atMs + (choices.presentation === "new" ? 3200 : 0);
  console.log(JSON.stringify(await captureImage(demo, out, stageTime), null, 2));
}
void main().catch((error) => { console.error(error.message); process.exitCode = 1; });
