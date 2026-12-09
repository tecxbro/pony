import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(path.join(root, "docs/imessage-skills-source.json"), "utf8"));
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const files = (directory) => readdirSync(path.join(root, directory), { withFileTypes: true }).flatMap((entry) => {
  const name = path.posix.join(directory, entry.name);
  return entry.isDirectory() ? files(name) : [name];
});

const actual = manifest.skills.flatMap((skill) => files(`.agents/skills/${skill}`)).sort();
assert.deepEqual(actual, Object.keys(manifest.files).sort(), "Original skill inventory changed");
for (const [name, expected] of Object.entries({ ...manifest.files, ...manifest.supportFiles })) {
  assert.equal(hash(readFileSync(path.join(root, name))), expected, `Imported source changed: ${name}`);
}

const [flag, source] = process.argv.slice(2);
if (flag || source) {
  assert.equal(flag, "--source", "Usage: node scripts/check-imported-demo-skills.mjs [--source <checkout>]");
  assert.ok(source, "Supply the original checkout");
  const originalFiles = execFileSync("git", ["-C", source, "ls-tree", "-r", "--name-only", manifest.commit, "--", ".agents/skills"], { encoding: "utf8" }).trim().split("\n").sort();
  assert.deepEqual(actual, originalFiles, "Imported inventory differs from the pinned Git tree");
  for (const [name, expected] of Object.entries(manifest.files)) {
    const original = execFileSync("git", ["-C", source, "show", `${manifest.commit}:${name}`]);
    assert.equal(hash(original), expected, `Imported bytes differ from original Git source: ${name}`);
  }
}

console.log(JSON.stringify({ ok: true, source: manifest.repository, commit: manifest.commit, skills: manifest.skills.length, unchangedSkillFiles: actual.length, supportFiles: Object.keys(manifest.supportFiles).length, comparedToGit: Boolean(source) }));
