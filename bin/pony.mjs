#!/usr/bin/env node
import { cp, lstat, mkdir, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const root = fileURLToPath(new URL("../", import.meta.url));

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    help: { type: "boolean" }, version: { type: "boolean" }, agent: { type: "string" }, "skills-dir": { type: "string" },
  } });
  if (values.version) { console.log("PONY 0.1"); return; }
  if (values.help || !positionals.length) {
    console.log(`PONY 0.1 — make sales demos from Codex or Claude Code.

Install: node bin/pony.mjs install --agent codex|claude|both
Optional: --skills-dir <custom-skills-directory> (one agent only)

Once installed, reopen your agent and ask PONY to make a demo.
Codex: $pony    Claude Code: /pony
The skill includes the UI, renderer and original demo workflows.
Installation copies files only; it does not start a browser or install dependencies.`);
    return;
  }
  if (positionals.length !== 1 || positionals[0] !== "install" || !["codex", "claude", "both"].includes(values.agent)) {
    throw new Error("Use install --agent codex|claude|both. Use --help for details.");
  }
  if (values["skills-dir"] && values.agent === "both") throw new Error("Use --skills-dir with one agent at a time.");
  const source = path.join(root, "pony");
  await readFile(path.join(source, "SKILL.md"));
  await readFile(path.join(source, "assets/workspace/demo-kit.json"));
  const agents = values.agent === "both" ? ["codex", "claude"] : [values.agent];
  const destinations = agents.map(agent => ({ agent, directory: path.join(values["skills-dir"] ? path.resolve(values["skills-dir"]) : path.join(os.homedir(), agent === "codex" ? ".agents/skills" : ".claude/skills"), "pony") }));
  for (const { directory } of destinations) {
    if (await lstat(directory).then(() => true, error => { if (error.code === "ENOENT") return false; throw error; })) throw new Error(`PONY already exists at ${directory}. Keep or move it before installing; no files were changed.`);
  }
  const created = [];
  try {
    for (const { directory } of destinations) {
      await mkdir(path.dirname(directory), { recursive: true });
      await mkdir(directory);
      created.push(directory);
      await cp(source, directory, { recursive: true, force: false, errorOnExist: true });
    }
  } catch (error) {
    for (const directory of created) await rm(directory, { recursive: true, force: true });
    throw error;
  }
  for (const { agent, directory } of destinations) console.log(`Installed PONY 0.1 for ${agent}: ${directory}`);
  console.log("Reopen Codex or Claude Code, then ask: Use PONY to make a demo for <company URL>.");
}
void main().catch(error => { console.error(error.message); process.exitCode = 1; });
