import { useEffect, useState } from "react";
import defaultsJson from "../public/data.json";

export type Plan = { name: string; who: string; price: string; term: string; popular?: boolean; include: string[]; exclude: string[]; need: string };
export type Project = { id: string; title: string; category: string; task: string; solution: string; points: string[]; tech: string[]; images: string[]; phone: string; phones?: string[]; gallery?: string[]; accent: string; concept: boolean; url: string };
export type Extra = { name: string; price: string };
export type CalcItem = { id: string; name: string; hint: string; price: number; days: number };
export type SiteData = {
  version: number;
  settings: { brand: string; founder: string; telegram: string; email: string; phone: string; hours: string; availability: string };
  hero: { title: string; lead: string; badges: string[] };
  promo: { enabled: boolean; text: string; until: string };
  plans: Plan[];
  extras: Extra[];
  calculator: { types: CalcItem[]; options: CalcItem[]; urgentPercent: number };
  projects: Project[];
  reviews: { name: string; role: string; text: string }[];
  faq: { q: string; a: string }[];
  legal: { operator: string; inn: string; email: string; policy: string };
};

export const defaults = defaultsJson as unknown as SiteData;
const BASE = import.meta.env.BASE_URL;

const list = <T,>(v: unknown, fallback: T[]): T[] => (Array.isArray(v) ? (v.filter((x) => x != null) as T[]) : fallback);
const obj = <T extends object>(v: unknown, fallback: T): T => (v && typeof v === "object" && !Array.isArray(v) ? { ...fallback, ...(v as Partial<T>) } : fallback);

/** Защита от неполных или старых данных: сайт не должен падать из-за правки в JSON. */
export function normalize(raw: unknown): SiteData {
  const r = obj<Record<string, unknown>>(raw, {});
  const calc = obj(r.calculator, defaults.calculator);
  const hero = obj(r.hero, defaults.hero);
  return {
    version: 2,
    settings: obj(r.settings, defaults.settings),
    hero: { ...hero, badges: list(hero.badges, []) },
    promo: obj(r.promo, defaults.promo),
    plans: list<Plan>(r.plans, defaults.plans).map((p) => ({ ...p, include: list(p.include, []), exclude: list(p.exclude, []) })),
    extras: list(r.extras, defaults.extras),
    calculator: { ...calc, types: list(calc.types, defaults.calculator.types), options: list(calc.options, []) },
    projects: list<Project>(r.projects, defaults.projects).map((p, i) => ({ ...p, id: p.id || "p" + i, points: list(p.points, []), tech: list(p.tech, []), images: list<string>(p.images, []).filter(Boolean), gallery: list<string>(p.gallery, []).filter(Boolean) })),
    reviews: list(r.reviews, []),
    faq: list(r.faq, defaults.faq),
    legal: obj(r.legal, defaults.legal),
  };
}

/** Только http(s) и наши относительные файлы — никаких javascript: и data:. */
export const safeUrl = (u?: string) => (u && /^https?:\/\//i.test(u.trim()) ? u.trim() : "");
export const asset = (u?: string) => {
  if (!u) return "";
  if (safeUrl(u)) return u.trim();
  return /^\/?(work|api\/img)\/[\w./-]+$/.test(u) ? BASE + u.replace(/^\//, "") : "";
};

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}
/** status 0 — сервера нет (статический хостинг или нет сети). */
export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(BASE + "api/" + path, { method, headers: { "x-neo": "1", ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
  } catch { throw new ApiError("Нет связи с сервером", 0); }
  if (!r.headers.get("content-type")?.includes("application/json")) throw new ApiError("Сервер не подключён", 0);
  const j = await r.json();
  if (!r.ok) throw new ApiError(j.error || "Ошибка", r.status);
  return j as T;
}

export function useData(): SiteData {
  const [d, setD] = useState<SiteData>(() => normalize(defaults));
  useEffect(() => {
    api<unknown>("content")
      .catch(() => fetch(BASE + "data.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : Promise.reject())))
      .then((j) => setD(normalize(j)))
      .catch(() => {});
  }, []);
  return d;
}
