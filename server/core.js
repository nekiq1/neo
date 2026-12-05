// Весь API. Один и тот же код работает на Railway (server/index.js) и Vercel (api/index.js).
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { memoryHits } from "./store.js";

const SESSION_DAYS = 7;
const STATUSES = ["new", "work", "done", "rejected"];
// SHA-256 пароля, который был опубликован в .env.example репозитория.
const LEAKED = "b15fdaec3a23b102efd234f622320541db7783b45d3c3ce2354d3ffcadda8aa2";
const sha = (s) => createHash("sha256").update(String(s)).digest();
const json = (status, body, headers = {}) => ({ status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers }, body: JSON.stringify(body) });
const fail = (status, error) => json(status, { error });
const str = (v, max) => (typeof v === "string" ? v.replace(/\u0000/g, "").trim().slice(0, max) : "");
const money = (v) => Math.min(Math.max(Math.round(Number(v) || 0), 0), 1e9);

export function clean(v, depth = 0) {
  if (depth > 6) return null;
  if (typeof v === "string") return v.slice(0, 6000);
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (typeof v === "boolean") return v;
  if (Array.isArray(v)) return v.slice(0, 100).map((x) => clean(x, depth + 1));
  if (v && typeof v === "object") {
    const o = {};
    for (const [k, x] of Object.entries(v).slice(0, 60)) if (!["__proto__", "constructor", "prototype"].includes(k)) o[k] = clean(x, depth + 1);
    return o;
  }
  return null;
}

function checkContent(c, defaults) {
  if (!c || typeof c !== "object" || Array.isArray(c)) return null;
  const out = {};
  for (const [key, def] of Object.entries(defaults)) {
    const val = c[key] === undefined ? def : clean(c[key]);
    const sameKind = Array.isArray(def) ? Array.isArray(val) : typeof val === typeof def && !Array.isArray(val) && val !== null;
    if (!sameKind) return null;
    out[key] = val;
  }
  return out;
}

export function createApp({ store, env, defaults }) {
  const password = env.ADMIN_PASSWORD || "";
  const adminProblem = !password ? "Задайте переменную ADMIN_PASSWORD на хостинге."
    : password.length < 8 ? "ADMIN_PASSWORD короче 8 символов."
    : sha(password).toString("hex") === LEAKED ? "Этот пароль опубликован в репозитории. Задайте новый."
    : !store ? "Хранилище не подключено: на Vercel добавьте Upstash Redis." : "";
  const secret = sha(`${env.SESSION_SECRET || "neo"}|${password}`);
  const localHits = memoryHits();
  const hit = (k, ttl) => (store ? store.hit(k, ttl) : localHits(k, ttl));
  const sign = (exp) => createHmac("sha256", secret).update(String(exp)).digest("base64url");

  const authed = (headers) => {
    if (adminProblem) return false;
    const m = /(?:^|;\s*)neo_s=(\d+)\.([\w-]+)/.exec(headers.cookie || "");
    if (!m || Number(m[1]) < Date.now()) return false;
    return timingSafeEqual(sha(m[2]), sha(sign(m[1])));
  };
  const cookie = (value, age, headers) => `neo_s=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${String(headers["x-forwarded-proto"] || "").includes("https") ? "; Secure" : ""}`;

  async function notify(text) {
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return false;
    try {
      const r = await fetch(`${env.TELEGRAM_API || "https://api.telegram.org"}/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: text.slice(0, 4000), disable_web_page_preview: true }),
        signal: AbortSignal.timeout(6000),
      });
      return r.ok;
    } catch { return false; }
  }

  const content = async () => (store && (await store.get("content"))) || defaults;
  const leadList = async () => Object.values(await store.hall("leads")).sort((a, b) => b.created.localeCompare(a.created));
  const makeLead = (b, source) => ({
    id: randomUUID(), created: new Date().toISOString(), status: "new", source,
    name: str(b.name, 80), contact: str(b.contact, 120), type: str(b.type, 80), budget: str(b.budget, 60),
    task: str(b.task, 2000), estimate: str(b.estimate, 600), note: str(b.note, 2000), amount: money(b.amount),
  });

  async function route({ method, path, headers, body, ip }) {
    const b = body && typeof body === "object" ? body : {};
    const key = `${method} ${path}`;

    if (key === "GET /api/health") return json(200, { ok: true, storage: store?.kind ?? null, admin: !adminProblem, telegram: !!(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) });
    if (key === "GET /api/content") return json(200, await content());

    if (method === "GET" && path.startsWith("/api/img/")) {
      const id = path.slice(9);
      const img = /^[0-9a-f-]{36}$/.test(id) && store ? await store.get("img:" + id) : null;
      if (!img) return fail(404, "Нет такого файла");
      return { status: 200, headers: { "Content-Type": img.type, "Cache-Control": "public, max-age=31536000, immutable" }, body: Buffer.from(img.b64, "base64") };
    }

    // Все изменяющие запросы идут только с нашего фронтенда (защита от CSRF).
    if (method !== "GET" && headers["x-neo"] !== "1") return fail(403, "Запрос отклонён");

    if (key === "POST /api/visit") {
      if (store && (await hit("visit:" + ip, 21600)) === 1) await store.hincr("visits", new Date().toISOString().slice(0, 10));
      return json(200, { ok: true });
    }

    if (key === "POST /api/leads") {
      if (str(b.website, 100)) return json(200, { ok: true }); // ловушка для ботов
      const lead = makeLead({ ...b, note: "", amount: 0 }, "site");
      if (lead.name.length < 2 || lead.contact.length < 3 || lead.task.length < 10) return fail(400, "Заполните имя, контакт и задачу (от 10 символов).");
      if (b.consent !== true) return fail(400, "Нужно согласие на обработку данных.");
      if ((await hit("lead:" + ip, 600)) > 5 || (await hit("lead:all", 3600)) > 100) return fail(429, "Слишком много заявок. Попробуйте позже или напишите в Telegram.");
      let saved = false;
      if (store) try { await store.hset("leads", lead.id, lead); saved = true; } catch (e) { console.error(e); }
      const sent = await notify(["Новая заявка с сайта", `Имя: ${lead.name}`, `Контакт: ${lead.contact}`, `Услуга: ${lead.type}`, lead.budget && `Бюджет: ${lead.budget}`, lead.estimate && `Расчёт: ${lead.estimate}`, `Задача: ${lead.task}`].filter(Boolean).join("\n"));
      return saved || sent ? json(200, { ok: true }) : fail(503, "Приём заявок временно недоступен.");
    }

    if (key === "GET /api/me") return json(200, { authed: authed(headers), problem: adminProblem });
    if (key === "POST /api/login") {
      if (adminProblem) return fail(503, adminProblem);
      if ((await hit("login:" + ip, 900)) > 8 || (await hit("login:all", 900)) > 60) return fail(429, "Слишком много попыток. Подождите 15 минут.");
      if (!timingSafeEqual(sha(str(b.password, 200)), sha(password.trim()))) return fail(401, "Неверный пароль");
      const exp = Date.now() + SESSION_DAYS * 864e5;
      return json(200, { ok: true }, { "Set-Cookie": cookie(`${exp}.${sign(exp)}`, SESSION_DAYS * 86400, headers) });
    }
    if (key === "POST /api/logout") return json(200, { ok: true }, { "Set-Cookie": cookie("", 0, headers) });

    if (!path.startsWith("/api/admin/")) return fail(404, "Не найдено");
    if (!authed(headers)) return fail(401, "Войдите заново");

    if (key === "GET /api/admin/leads") return json(200, await leadList());
    if (key === "POST /api/admin/leads") {
      const lead = makeLead(b, "manual");
      if (!lead.name && !lead.contact) return fail(400, "Укажите имя или контакт.");
      await store.hset("leads", lead.id, lead);
      return json(200, lead);
    }
    const lm = /^\/api\/admin\/leads\/([0-9a-f-]{36})$/.exec(path);
    if (lm) {
      const cur = (await store.hall("leads"))[lm[1]];
      if (!cur) return fail(404, "Заявка не найдена");
      if (method === "DELETE") { await store.hdel("leads", cur.id); return json(200, { ok: true }); }
      if (method === "PATCH") {
        const next = { ...cur };
        if (STATUSES.includes(b.status)) next.status = b.status;
        if (b.note !== undefined) next.note = str(b.note, 2000);
        if (b.amount !== undefined) next.amount = money(b.amount);
        await store.hset("leads", cur.id, next);
        return json(200, next);
      }
    }
    if (key === "GET /api/admin/stats") return json(200, { visits: await store.hall("visits") });
    if (key === "PUT /api/admin/content") {
      const next = checkContent(b, defaults);
      if (!next) return fail(400, "Неверная структура данных.");
      if (JSON.stringify(next).length > 600_000) return fail(413, "Контент слишком большой.");
      await store.set("content", next);
      return json(200, next);
    }
    if (key === "DELETE /api/admin/content") { await store.del("content"); return json(200, defaults); }
    if (key === "POST /api/admin/upload") {
      const m = /^data:image\/(webp|jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(typeof b.data === "string" ? b.data : "");
      if (!m) return fail(400, "Нужна картинка WebP, JPEG или PNG.");
      const buf = Buffer.from(m[2], "base64");
      const ok = m[1] === "png" ? buf.subarray(1, 4).toString() === "PNG" : m[1] === "jpeg" ? buf[0] === 0xff && buf[1] === 0xd8 : buf.subarray(8, 12).toString() === "WEBP";
      if (!ok) return fail(400, "Файл не похож на картинку.");
      if (buf.length > 650_000) return fail(413, "Картинка больше 650 КБ.");
      const id = randomUUID();
      await store.set("img:" + id, { type: "image/" + m[1], b64: m[2] });
      return json(200, { url: "api/img/" + id });
    }
    if (key === "GET /api/admin/backup") return json(200, { content: await content(), leads: await leadList() });
    if (key === "POST /api/admin/restore") {
      const next = b.content ? checkContent(b.content, defaults) : null;
      if (b.content && !next) return fail(400, "Неверная структура данных.");
      if (next) await store.set("content", next);
      let restored = 0;
      for (const l of Array.isArray(b.leads) ? b.leads.slice(0, 2000) : []) {
        if (!/^[0-9a-f-]{36}$/.test(l?.id)) continue;
        await store.hset("leads", l.id, { ...makeLead(l, str(l.source, 20)), id: l.id, created: str(l.created, 30) || new Date().toISOString(), status: STATUSES.includes(l.status) ? l.status : "new" });
        restored++;
      }
      return json(200, { ok: true, restored });
    }
    if (key === "POST /api/admin/telegram-test") return (await notify("Проверка: уведомления с сайта работают.")) ? json(200, { ok: true }) : fail(400, "Не отправилось. Проверьте TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID и напишите боту /start.");
    return fail(404, "Не найдено");
  }

  return async (req) => {
    try { return await route(req); }
    catch (e) { console.error(e); return fail(500, "Ошибка сервера"); }
  };
}
