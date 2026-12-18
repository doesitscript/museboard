/**
 * Capability: Isolated Butterchurn EEG preset-sandbox proof (DOE-104 / DOE-102).
 * Minimal local HTTP server for Playwright WebGL2 proof matrix and fresh-run replay.
 * Never touches production backend/frontend ports or SQLite databases.
 */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..", "..");

const ROUTES = new Map([
  ["/", { file: path.join(__dirname, "sandbox_page.html"), type: "text/html; charset=utf-8" }],
  ["/sandbox_page.html", { file: path.join(__dirname, "sandbox_page.html"), type: "text/html; charset=utf-8" }],
  ["/mapping_core.mjs", { file: path.join(__dirname, "mapping_core.mjs"), type: "text/javascript; charset=utf-8" }],
  ["/mig085_adapter.mjs", { file: path.join(__dirname, "mig085_adapter.mjs"), type: "text/javascript; charset=utf-8" }],
  ["/star_ornament_adapter.mjs", { file: path.join(__dirname, "star_ornament_adapter.mjs"), type: "text/javascript; charset=utf-8" }],
  ["/synthetic_fixtures.mjs", { file: path.join(__dirname, "synthetic_fixtures.mjs"), type: "text/javascript; charset=utf-8" }],
  [
    "/vendor/butterchurn.min.js",
    { file: path.join(repoRoot, "node_modules/butterchurn/lib/butterchurn.min.js"), type: "text/javascript; charset=utf-8" },
  ],
  [
    "/vendor/butterchurnPresets.min.js",
    { file: path.join(repoRoot, "node_modules/butterchurn-presets/lib/butterchurnPresets.min.js"), type: "text/javascript; charset=utf-8" },
  ],
]);

export function startSandboxServer({ host = "127.0.0.1", port = 0 } = {}) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || "/").split("?")[0];
      const match = ROUTES.get(reqPath);
      if (!match) {
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("Not found");
        return;
      }
      fs.readFile(match.file, (err, content) => {
        if (err) {
          res.writeHead(500, { "Content-Type": "text/plain" });
          res.end(err.message);
          return;
        }
        res.writeHead(200, { "Content-Type": match.type });
        res.end(content);
      });
    });

    server.on("error", reject);
    server.listen(port, host, () => {
      const address = server.address();
      resolve({
        server,
        url: `http://${host}:${address.port}/sandbox_page.html`,
        port: address.port,
        close: () => new Promise((done) => server.close(done)),
      });
    });
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const portArgIdx = process.argv.indexOf("--port");
  const port = portArgIdx !== -1 ? Number(process.argv[portArgIdx + 1]) : 0;
  const started = await startSandboxServer({ port });
  console.log(`Sandbox server listening at ${started.url}`);
}
