// Сервер для Railway / VPS: раздаёт dist/ и API. Только стандартная библиотека Node.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, gzipSync } from "node:zlib";
import { createHandler } from "./http.js";

const root = resolve(fileURLToPath(new URL("../dist", import.meta.url)));
// Локально берём переменные из .env (на хостинге они уже заданы).
try { process.loadEnvFile(".env"); } catch { /* файла нет */ }
const api = createHandler();
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".woff": "font/woff", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml; charset=utf-8", ".webmanifest": "application/manifest+json" };
const packed = new Map();
const security = {
  "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "strict-origin-when-cross-origin",
  "Content-Security-Policy": "default-src 'self'; img-src 'self' data: blob: https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; connect-src 'self' https:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
};

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (path.startsWith("/api/")) return await api(req, res, path);
    if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405); return res.end(); }
    let file = join(root, path.endsWith("/") ? path + "index.html" : path);
    let status = 200;
    const info = file.startsWith(root + sep) ? await stat(file).catch(() => null) : null;
    if (!info?.isFile()) { file = join(root, "404.html"); status = 404; }
    const ext = extname(file);
    const headers = {
      ...security, "Content-Type": types[ext] || "application/octet-stream",
      "Cache-Control": status === 200 && path.startsWith("/assets/") ? "public, max-age=31536000, immutable"
        : status === 200 && /^\/(fonts|work)\//.test(path) ? "public, max-age=604800" : "no-cache",
    };
    let body = await readFile(file);
    const accept = String(req.headers["accept-encoding"] || "");
    const enc = /\bbr\b/.test(accept) ? "br" : /\bgzip\b/.test(accept) ? "gzip" : "";
    if (enc && /text|json|javascript|svg|xml|manifest/.test(headers["Content-Type"])) {
      const key = `${enc}:${file}`;
      if (!packed.has(key)) packed.set(key, enc === "br" ? brotliCompressSync(body) : gzipSync(body));
      body = packed.get(key);
      headers["Content-Encoding"] = enc; headers.Vary = "Accept-Encoding";
    }
    headers["Content-Length"] = body.length;
    res.writeHead(status, headers);
    res.end(req.method === "HEAD" ? undefined : body);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) res.writeHead(400);
    res.end("Bad request");
  }
}).listen(Number(process.env.PORT) || 3000, "0.0.0.0", () => console.log("NEO: порт " + (process.env.PORT || 3000)));
