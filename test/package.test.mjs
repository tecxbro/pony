import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { after, before, test } from "node:test";

const here = fileURLToPath(new URL("../", import.meta.url));
const root = path.join(here, "pony/assets/workspace");
let scratch, packed, installed, workspace;
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
function run(binary, args, cwd = scratch) {
  const result = spawnSync(binary, args, { cwd, encoding: "utf8", maxBuffer: 8_000_000, timeout: 180000 });
  assert.ifError(result.error);
  assert.equal(result.status, 0, `${binary} ${args.join(" ")}\n${result.stderr}\n${result.stdout}`);
  return result.stdout;
}
const demo = (...args) => run("npm", ["run", "--silent", "demo", "--", ...args], workspace);

before(async () => {
  scratch = await mkdtemp(path.join(os.tmpdir(), "pony-package-"));
  run("tar", ["-xzf", path.join(here, "dist/pony-0.1.0.tgz"), "-C", scratch]);
  packed = path.join(scratch, "package");
  installed = path.join(scratch, "codex-skills/pony");
  workspace = path.join(scratch, "demo-workspace");
});
after(async () => { if (scratch) await rm(scratch, { recursive: true, force: true }); });

test("packed kit preserves every source byte and excludes private/CRM areas", async () => {
  const template = path.join(packed, "pony/assets/workspace");
  const inventory = JSON.parse(await readFile(path.join(template, "demo-kit.json")));
  assert.equal(inventory.name, "PONY");
  assert.equal(inventory.version, "0.1");
  for (const [file, hash] of Object.entries(inventory.files)) {
    assert.equal(sha(await readFile(path.join(template, file))), hash, file);
    assert.equal(sha(await readFile(path.join(root, file))), hash, file);
  }
  const components = await readdir(path.join(root, "src/components/imessage"));
  for (const file of components) assert.ok(inventory.files[`src/components/imessage/${file}`], file);
  assert.deepEqual(await readFile(path.join(packed, "AGENTS.md")), await readFile(path.join(packed, "CLAUDE.md")));
  const members = run("tar", ["-tzf", path.join(here, "dist/pony-0.1.0.tgz")]).split("\n");
  assert.equal(members.filter(file => /\/(?:leads|campaigns|node_modules|db|scratch)\/|\/\.env|\/src\/app\/(?!globals.css)|\/src\/crm\/(?:auth|db|mcp|ops|queries)\./.test(file)).length, 0);
  assert.equal(inventory.skills.length, 13);
  const metadata = JSON.parse(await readFile(path.join(packed, "package.json")));
  assert.equal(metadata.private, true);
  assert.equal(metadata.version, "0.1.0");
});

test("agent-neutral installation detects compatibility locations and supports custom directories", async () => {
  const { installationTargets } = await import(pathToFileURL(path.join(packed, "bin/targets.mjs")));
  const userDirectory = path.join(scratch, "test-user");
  assert.deepEqual(await installationTargets({ userDirectory }), [path.join(userDirectory, ".agents/skills/pony")]);
  await mkdir(path.join(userDirectory, ".claude"), { recursive: true });
  assert.deepEqual(await installationTargets({ userDirectory }), [path.join(userDirectory, ".agents/skills/pony"), path.join(userDirectory, ".claude/skills/pony")]);
  assert.deepEqual(await installationTargets({ skillsDir: path.join(scratch, "custom-skills"), userDirectory }), [path.join(scratch, "custom-skills/pony")]);
});

test("installs without an agent name and preserves explicit-target compatibility", async () => {
  for (const agent of [undefined, "codex", "claude"]) {
    const directory = path.join(scratch, `${agent ?? "generic"}-skills`);
    const target = agent ? ["--agent", agent] : [];
    run(process.execPath, [path.join(packed, "bin/pony.mjs"), "install", ...target, "--skills-dir", directory]);
    assert.ok((await readFile(path.join(directory, "pony/SKILL.md"), "utf8")).includes("name: pony"));
    const sentinel = path.join(directory, "pony/preserve.txt");
    await writeFile(sentinel, "existing work");
    const repeat = spawnSync(process.execPath, [path.join(packed, "bin/pony.mjs"), "install", ...target, "--skills-dir", directory], { encoding: "utf8" });
    assert.notEqual(repeat.status, 0);
    assert.equal(await readFile(sentinel, "utf8"), "existing work");
  }
  run(process.execPath, [path.join(installed, "scripts/create-workspace.mjs"), workspace]);
  run(process.execPath, ["scripts/check-imported-demo-skills.mjs"], workspace);
  for (const skill of JSON.parse(await readFile(path.join(workspace, "demo-kit.json"))).skills) {
    assert.deepEqual(await readFile(path.join(workspace, ".claude/skills", skill, "SKILL.md")), await readFile(path.join(workspace, ".agents/skills", skill, "SKILL.md")));
  }
  const repeat = spawnSync(process.execPath, [path.join(installed, "scripts/create-workspace.mjs"), workspace], { encoding: "utf8" });
  assert.notEqual(repeat.status, 0);
});

test("fresh standalone dependencies, workflows, validation and compilation work", async () => {
  run("npm", ["ci", "--prefer-offline", "--no-audit", "--no-fund"], workspace);
  run("npm", ["run", "typecheck"], workspace);
  const checked = JSON.parse(demo("validate", "docs/examples/minimal-flow.json"));
  assert.equal(checked.valid, true);
  for (const mode of ["instant", "deep"]) for (const presentation of ["legacy", "new"]) {
    const workflow = JSON.parse(demo("workflow", "--mode", mode, "--presentation", presentation, "--channel", "imessage", "--json"));
    assert.equal(workflow.source.verifiedOriginalFiles, 21);
    assert.equal(workflow.researchExecuted, false);
    assert.ok(workflow.documents.length > 5);
  }
  for (const presentation of ["legacy", "new"]) {
    const out = path.join(scratch, `compiled-${presentation}.json`);
    demo("compile", "docs/examples/minimal-flow.json", "--mode", "deep", "--presentation", presentation, "--channel", "imessage", "--out", out);
    assert.equal(JSON.parse(await readFile(out)).id, "wiki-minimal");
  }
  const out = path.join(scratch, "instant.json");
  demo("instant", "docs/examples/local-instant.json", "--presentation", "legacy", "--channel", "imessage", "--out", out);
  assert.equal(JSON.parse(await readFile(out)).authoring_mode, "instant");
});

test("viewer bundles from the isolated workspace without opening a browser", async () => {
  const script = `import path from 'node:path';
import { build } from 'vite';
import tailwind from '@tailwindcss/vite';
await build({ configFile: false, envFile: false, root: path.resolve('src/demo/viewer'), publicDir: false, logLevel: 'error', resolve: { alias: { '@': path.resolve('src') } }, css: { postcss: { plugins: [] } }, plugins: [tailwind()], define: { 'process.env.NEXT_PUBLIC_PHOTON_CHECKOUT_ORIGINS': '\"\"', 'process.env.NEXT_PUBLIC_PHOTON_MINIAPP_ORIGINS': '\"\"' }, build: { outDir: ${JSON.stringify(path.join(scratch, "viewer-build"))} } });`;
  await writeFile(path.join(workspace, "verify-viewer.mjs"), script);
  run(process.execPath, ["verify-viewer.mjs"], workspace);
  assert.ok((await readdir(path.join(scratch, "viewer-build/assets"))).some(file => file.endsWith(".js")));
});
