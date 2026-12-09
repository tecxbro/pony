import { realpath, stat } from "node:fs/promises";
import path from "node:path";

/** A local flow cannot point at missing files or symlinks outside the public asset roots. */
export async function assertDeepAssets(flow: unknown, publicRoot = path.join(process.cwd(), "public")): Promise<void> {
  const assets = new Set<string>();
  function visit(value: unknown) {
    if (!value || typeof value !== "object") return;
    for (const [key, item] of Object.entries(value)) {
      if (["src", "photo", "avatar"].includes(key) && typeof item === "string" && !item.startsWith("https://") && !/^\/(demo-assets|demo-apps)\//.test(item)) {
        throw new Error(`Use a /demo-assets/ path for local media: ${item}`);
      }
      if (["src", "photo", "avatar", "url", "entry"].includes(key) && typeof item === "string" && /^\/(demo-assets|demo-apps)\//.test(item)) assets.add(item);
      else if (item && typeof item === "object") visit(item);
    }
  }
  visit(flow);
  const publicPath = await realpath(publicRoot);
  for (const asset of assets) {
    let root: string;
    let file: string;
    try {
      root = await realpath(path.join(publicRoot, asset.split("/")[1]));
      file = await realpath(path.join(publicRoot, asset));
    }
    catch { throw new Error(`Missing demo asset: ${asset}. Add it to public before saving.`); }
    if (path.dirname(root) !== publicPath || !file.startsWith(`${root}${path.sep}`) || !(await stat(file)).isFile()) throw new Error(`Demo asset is outside its public root: ${asset}`);
  }
}
