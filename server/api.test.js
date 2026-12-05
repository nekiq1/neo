import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "./core.js";
import { createStore } from "./store.js";

const defaults = JSON.parse(readFileSync(new URL("../public/data.json", import.meta.url), "utf8"));

test("заявки, вход, контент и фото", async () => {
  const dir = await mkdtemp(join(tmpdir(), "neo-"));
  const env = { DATA_DIR: dir, ADMIN_PASSWORD: "correct-horse-1" };
  const app = createApp({ store: createStore(env), env, defaults });
  const req = async (method, path, body, headers = {}) => {
    const r = await app({ method, path, body, ip: "1", headers: { "x-neo": "1", ...headers } });
    return { ...r, json: typeof r.body === "string" ? JSON.parse(r.body) : null };
  };
  const lead = { name: "Анна", contact: "@anna_test", task: "Нужен сайт для салона", consent: true };

  assert.equal((await req("GET", "/api/admin/leads")).status, 401);
  assert.equal((await req("POST", "/api/leads", { ...lead, consent: false })).status, 400);
  assert.equal((await req("POST", "/api/leads", lead, { "x-neo": undefined })).status, 403);
  assert.equal((await req("POST", "/api/leads", lead)).status, 200);
  assert.equal((await req("POST", "/api/login", { password: "wrong-password" })).status, 401);
  const login = await req("POST", "/api/login", { password: "correct-horse-1" });
  assert.equal(login.status, 200);
  const cookie = login.headers["Set-Cookie"].split(";")[0];
  assert.equal((await req("GET", "/api/admin/leads", null, { cookie: cookie + "x" })).status, 401);
  const list = await req("GET", "/api/admin/leads", null, { cookie });
  assert.equal(list.json.length, 1);
  const upd = await req("PATCH", "/api/admin/leads/" + list.json[0].id, { status: "done", amount: 25000 }, { cookie });
  assert.equal(upd.json.amount, 25000);

  assert.equal((await req("PUT", "/api/admin/content", { ...defaults, plans: "x" }, { cookie })).status, 400);
  const next = { ...defaults, hero: { ...defaults.hero, title: "Новый заголовок" } };
  assert.equal((await req("PUT", "/api/admin/content", next, { cookie })).status, 200);
  assert.equal((await req("GET", "/api/content")).json.hero.title, "Новый заголовок");

  assert.equal((await req("POST", "/api/admin/upload", { data: "data:image/png;base64,PHN2Zz4=" }, { cookie })).status, 400);
  const png = "data:image/png;base64," + Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4]).toString("base64");
  const up = await req("POST", "/api/admin/upload", { data: png }, { cookie });
  assert.equal((await req("GET", "/" + up.json.url)).status, 200);

  // данные переживают перезапуск
  const again = createStore(env);
  assert.equal(Object.keys(await again.hall("leads")).length, 1);
  await rm(dir, { recursive: true, force: true });
});

test("параллельные первые запросы не теряют данные", async () => {
  const dir = await mkdtemp(join(tmpdir(), "neo-"));
  const store = createStore({ DATA_DIR: dir });
  await Promise.all([store.hincr("visits", "d"), store.get("content"), store.hset("leads", "a", { n: 1 }), store.hall("leads")]);
  await store.hset("leads", "b", { n: 2 });
  const again = createStore({ DATA_DIR: dir });
  assert.equal((await again.hall("visits")).d, 1);
  assert.equal(Object.keys(await again.hall("leads")).length, 2);
  await rm(dir, { recursive: true, force: true });
});

test("без пароля или со слабым админка закрыта", async () => {
  for (const ADMIN_PASSWORD of ["", "123"]) {
    const app = createApp({ store: null, env: { ADMIN_PASSWORD }, defaults });
    const r = await app({ method: "POST", path: "/api/login", body: { password: ADMIN_PASSWORD }, headers: { "x-neo": "1" }, ip: "1" });
    assert.equal(r.status, 503);
  }
});
