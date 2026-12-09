import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const manifest = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));
const workspace = path.join(root, "pony/assets/workspace");
const kit = JSON.parse(await readFile(path.join(workspace, "demo-kit.json"), "utf8"));
if (await readFile(path.join(root, "AGENTS.md"), "utf8") !== await readFile(path.join(root, "CLAUDE.md"), "utf8")) {
  throw new Error("Keep CLAUDE.md identical to the shared AGENTS.md setup guide before packaging.");
}
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
for (const [file, expected] of Object.entries(kit.files)) {
  if (sha(await readFile(path.join(workspace, file))) !== expected) throw new Error(`Exported source changed: ${file}. Update the reviewed source snapshot before packaging.`);
}
function run(binary, args, cwd = root) {
  const result = spawnSync(binary, args, { cwd, encoding: "utf8" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${binary} failed: ${result.stderr || result.stdout}`);
  return result.stdout;
}
const dist = path.join(root, "dist");
await mkdir(dist, { recursive: true });
const payload = await mkdtemp(path.join(dist, ".pack-"));
let packed;
try {
  for (const file of ["package.json", ...manifest.files]) await cp(path.join(root, file), path.join(payload, file), { recursive: true, dereference: true });
  [packed] = JSON.parse(run("npm", ["pack", "--json", "--pack-destination", dist], payload));
} finally { await rm(payload, { recursive: true, force: true }); }
const zip = path.join(dist, "PONY-0.1.zip");
run("python3", ["-c", `import pathlib, sys, tarfile, zipfile
with tarfile.open(sys.argv[1], 'r:gz') as source, zipfile.ZipFile(sys.argv[2], 'w', zipfile.ZIP_DEFLATED) as target:
    for item in source.getmembers():
        if item.isfile():
            name = str(pathlib.PurePosixPath(item.name).relative_to('package'))
            target.writestr('PONY-0.1/' + name, source.extractfile(item).read())
`, path.join(dist, packed.filename), zip]);
console.log(JSON.stringify({ name: "PONY", version: kit.version, files: packed.entryCount, tarball: path.join(dist, packed.filename), zip }, null, 2));
