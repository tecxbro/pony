import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { createServer } from "vite";
import tailwind from "@tailwindcss/vite";
import type { PreparedDemo } from "./request";

/** A loopback-only renderer. It imports no CRM, authentication or database runtime. */
export async function startRenderer(demo: PreparedDemo, port = 0) {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const key = randomUUID();
  const endpoint = `/__pony/${key}.json`;
  const server = await createServer({
    configFile: false,
    envFile: false,
    root: path.join(root, "src/demo/viewer"),
    publicDir: path.join(root, "public"),
    cacheDir: path.join(root, "node_modules/.vite-pony"),
    logLevel: "error",
    resolve: { alias: { "@": path.join(root, "src") } },
    css: { postcss: { plugins: [] } },
    define: {
      "process.env.NEXT_PUBLIC_PHOTON_CHECKOUT_ORIGINS": JSON.stringify(process.env.NEXT_PUBLIC_PHOTON_CHECKOUT_ORIGINS ?? ""),
      "process.env.NEXT_PUBLIC_PHOTON_MINIAPP_ORIGINS": JSON.stringify(process.env.NEXT_PUBLIC_PHOTON_MINIAPP_ORIGINS ?? ""),
    },
    plugins: [tailwind(), {
      name: "pony-demo-runtime-boundary",
      enforce: "pre",
      transform(_source, id) {
        const file = id.split("?")[0].replaceAll("\\", "/");
        if ((file.startsWith(`${root}src/app/`) && /\.[cm]?[jt]sx?$/.test(file)) || /\/src\/crm\/(?:actions|auth|browserDemo|db|db-client|mcp|mcpRoute|ops|queries|requestUser|tokens)\.[cm]?[jt]sx?$/.test(file)) {
          this.error("CRM server code cannot run in the demo-only renderer.");
        }
      },
    }, {
      name: "pony-demo-data",
      configureServer(host) {
        host.middlewares.use((req, res, next) => {
          if (req.url?.startsWith("/api/")) {
            res.statusCode = 404;
            res.end("CRM APIs are unavailable in the demo-only renderer.");
            return;
          }
          if (req.url?.split("?")[0] !== endpoint) return next();
          res.setHeader("content-type", "application/json");
          res.setHeader("cache-control", "no-store");
          res.end(JSON.stringify(demo));
        });
      },
    }],
    server: { host: "127.0.0.1", port, strictPort: port !== 0, open: false, fs: { allow: [root] } },
  });
  try { await server.listen(); }
  catch (error) { await server.close(); throw error; }
  const address = server.httpServer!.address();
  if (!address || typeof address === "string") { await server.close(); throw new Error("Renderer has no local address."); }
  return { url: `http://127.0.0.1:${address.port}/?data=${encodeURIComponent(endpoint)}`, close: () => server.close() };
}
