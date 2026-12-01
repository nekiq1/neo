// Хранилище: файлы (Railway, VPS, локально) или Upstash Redis (Vercel). Без зависимостей.
import { mkdir, readFile, writeFile, rename, rm } from "node:fs/promises";
import { join } from "node:path";

export function memoryHits() {
  const m = new Map();
  return async (key, ttl) => {
    const now = Date.now();
    if (m.size > 5000) for (const [k, v] of m) if (v.end < now) m.delete(k);
    let v = m.get(key);
    if (!v || v.end < now) m.set(key, (v = { n: 0, end: now + ttl * 1000 }));
    return ++v.n;
  };
}

export function fileStore(dir) {
  const dbPath = join(dir, "db.json");
  const blobs = join(dir, "blobs");
  let loading = null;
  let queue = Promise.resolve();
  const read = async () => {
    try { return JSON.parse(await readFile(dbPath, "utf8")); }
    catch (e) {
      // Повреждённый файл не перезаписываем, чтобы не потерять заявки.
      if (e.code !== "ENOENT") throw e;
      return { k: {}, h: {} };
    }
  };
  // Один общий промис: параллельные запросы не должны получить две разные копии базы.
  const load = () => (loading ??= read().catch((e) => { loading = null; throw e; }));
  const write = (fn) => {
    const run = queue.then(async () => {
      const data = await load();
      const result = fn(data);
      await mkdir(dir, { recursive: true });
      await writeFile(dbPath + ".tmp", JSON.stringify(data));
      await rename(dbPath + ".tmp", dbPath);
      return result;
    });
    queue = run.catch(() => {});
    return run;
  };
  const blob = (key) => join(blobs, key.replace(/[^a-z0-9-]/gi, "_"));
  return {
    kind: "file",
    async get(key) {
      if (key.startsWith("img:")) {
        try { return JSON.parse(await readFile(blob(key), "utf8")); } catch (e) { if (e.code === "ENOENT") return null; throw e; }
      }
      return (await load()).k[key] ?? null;
    },
    async set(key, val) {
      if (key.startsWith("img:")) { await mkdir(blobs, { recursive: true }); return writeFile(blob(key), JSON.stringify(val)); }
      await write((d) => { d.k[key] = val; });
    },
    async del(key) {
      if (key.startsWith("img:")) return rm(blob(key), { force: true });
      await write((d) => { delete d.k[key]; delete d.h[key]; });
    },
    async hall(key) { return { ...((await load()).h[key] ?? {}) }; },
    async hset(key, field, val) { await write((d) => { (d.h[key] ??= {})[field] = val; }); },
    async hdel(key, field) { await write((d) => { delete d.h[key]?.[field]; }); },
    async hincr(key, field) { await write((d) => { const h = (d.h[key] ??= {}); h[field] = (h[field] || 0) + 1; }); },
    hit: memoryHits(),
  };
}

export function upstashStore(url, token) {
  const call = async (path, payload) => {
    const r = await fetch(url.replace(/\/$/, "") + path, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
    const j = await r.json();
    if (!r.ok || j.error) throw new Error("Upstash: " + (j.error || r.status));
    return j;
  };
  const cmd = async (...a) => (await call("", a)).result;
  const p = (s) => (s == null ? null : JSON.parse(s));
  return {
    kind: "upstash",
    get: async (k) => p(await cmd("GET", "neo:" + k)),
    set: async (k, v) => { await cmd("SET", "neo:" + k, JSON.stringify(v)); },
    del: async (k) => { await cmd("DEL", "neo:" + k); },
    hall: async (k) => {
      const a = (await cmd("HGETALL", "neo:" + k)) || [];
      const o = {};
      for (let i = 0; i < a.length; i += 2) o[a[i]] = p(a[i + 1]);
      return o;
    },
    hset: async (k, f, v) => { await cmd("HSET", "neo:" + k, f, JSON.stringify(v)); },
    hdel: async (k, f) => { await cmd("HDEL", "neo:" + k, f); },
    hincr: async (k, f) => { await cmd("HINCRBY", "neo:" + k, f, 1); },
    hit: async (k, ttl) => {
      const r = await call("/pipeline", [["SET", "neo:hit:" + k, 0, "EX", ttl, "NX"], ["INCR", "neo:hit:" + k]]);
      return r[1].result;
    },
  };
}

export function createStore(env) {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  if (url && token) return upstashStore(url, token);
  if (env.VERCEL) return null; // на Vercel диск временный: без Redis ничего не сохраняем
  return fileStore(env.DATA_DIR || env.RAILWAY_VOLUME_MOUNT_PATH || "data");
}
