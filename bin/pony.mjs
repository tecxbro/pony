#!/usr/bin/env node
import { cp, lstat, mkdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { installationTargets } from "./targets.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    help: { type: "boolean" }, version: { type: "boolean" }, agent: { type: "string" }, "skills-dir": { type: "string" },
  } });
  if (values.version) { console.log("PONY 0.1"); return; }
  if (values.help || !positionals.length) {
    console.log(`PONY 0.1 — make sales demos with your coding agent.

Install: npx --yes github:tecxbro/pony install
From a clone: node bin/pony.mjs install
Optional: --skills-dir <custom-skills-directory>
Legacy explicit targets remain available through --agent.

Installs to the shared skills location and detects existing compatibility locations.
Read the printed SKILL.md path to finish setup in any local agent with file/shell access.
The skill includes the UI, renderer and original demo workflows.
Installation copies files only; it does not start a browser or install dependencies.`);
    return;
  }
  if (positionals.length !== 1 || positionals[0] !== "install") {
    throw new Error("Use install. Use --help for details.");
  }
  const destinations = await installationTargets({ agent: values.agent, skillsDir: values["skills-dir"] });
  const source = path.join(root, "pony");
  await readFile(path.join(source, "SKILL.md"));
  await readFile(path.join(source, "assets/workspace/demo-kit.json"));
  for (const directory of destinations) {
    if (await lstat(directory).then(() => true, error => { if (error.code === "ENOENT") return false; throw error; })) throw new Error(`PONY already exists at ${directory}. Keep or move it before installing; no files were changed.`);
  }
  const created = [];
  try {
    for (const directory of destinations) {
      await mkdir(path.dirname(directory), { recursive: true });
      await mkdir(directory);
      created.push(directory);
      await cp(source, directory, { recursive: true, force: false, errorOnExist: true });
    }
  } catch (error) {
    for (const directory of created) await rm(directory, { recursive: true, force: true });
    throw error;
  }
  for (const directory of destinations) console.log(`Installed PONY 0.1: ${directory}`);
  console.log(`Read ${path.join(destinations[0], "SKILL.md")} to finish setup, then ask PONY to make a demo for <company URL>.`);
}
void main().catch(error => { console.error(error.message); process.exitCode = 1; });
