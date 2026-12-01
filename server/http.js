// Переходник между Node req/res и core.js.
import { readFileSync } from "node:fs";
import { createApp } from "./core.js";
import { createStore } from "./store.js";

const defaults = JSON.parse(readFileSync(new URL("../public/data.json", import.meta.url), "utf8"));

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const parts = []; let size = 0;
    req.on("data", (c) => { size += c.length; if (size <= limit) parts.push(c); });
    req.on("end", () => (size > limit ? reject(Object.assign(new Error("big"), { status: 413 })) : resolve(Buffer.concat(parts).toString("utf8"))));
    req.on("error", reject);
  });
}

export function createHandler(env = process.env) {
  const app = createApp({ store: createStore(env), env, defaults });
  return async function handle(req, res, path) {
    let out;
    try {
      let body = null;
      if (req.method !== "GET" && req.method !== "HEAD") {
        const limit = path.startsWith("/api/admin/") ? 4_000_000 : 20_000;
        // Vercel разбирает тело сам, на обычном Node читаем поток.
        let raw = req.body;
        if (raw === undefined) raw = await readBody(req, limit);
        else if (JSON.stringify(raw).length > limit) throw Object.assign(new Error("big"), { status: 413 });
        if (Buffer.isBuffer(raw)) raw = raw.toString("utf8");
        body = typeof raw === "string" ? (raw ? JSON.parse(raw) : null) : raw;
      }
      const fwd = String(req.headers["x-forwarded-for"] || "").split(",").pop().trim();
      const ip = String(req.headers["x-real-ip"] || fwd || req.socket?.remoteAddress || "?");
      out = await app({ method: req.method === "HEAD" ? "GET" : req.method, path, headers: req.headers, body, ip });
    } catch (e) {
      out = { status: e.status || 400, headers: { "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify({ error: e.status === 413 ? "Слишком большой запрос" : "Некорректный запрос" }) };
    }
    res.writeHead(out.status, { "X-Content-Type-Options": "nosniff", ...out.headers });
    res.end(req.method === "HEAD" ? undefined : out.body);
  };
}
