import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, ApiError, defaults, normalize, type SiteData } from "../data";
import { Icon } from "../icons";
import { Logo } from "../Logo";
import { rub } from "../site/Calculator";
import { Fields, List, type Field } from "./Fields";
import Leads, { STATUS, contactLink, type Lead } from "./Leads";
import "./admin.css";

const TABS = [["overview", "Обзор", "layout"], ["leads", "Заявки", "inbox"], ["prices", "Цены", "tag"], ["projects", "Работы", "images"], ["texts", "Тексты и контакты", "type"], ["promo", "Акция", "percent"], ["reviews", "Отзывы", "star"], ["faq", "Вопросы", "help"], ["legal", "Документы", "file"], ["backup", "Копии и настройки", "database"]] as const;
type Mode = "loading" | "login" | "ready" | "static" | "setup";
type Health = { storage: string | null; telegram: boolean };

const uid = () => "id-" + Math.random().toString(36).slice(2, 9);
const f = (k: string, l: string, t?: Field["t"], hint?: string): Field => ({ k, l, t, hint });
const planF = [f("name", "Название"), f("who", "Для кого"), f("price", "Цена", undefined, "Например: от 12 000 ₽"), f("term", "Срок"), f("popular", "Выделить как оптимальный", "bool"), f("include", "Входит (каждый пункт с новой строки)", "lines"), f("exclude", "Не входит", "lines"), f("need", "Нужно для расчёта", "area")];
const calcF = [f("name", "Название"), f("hint", "Подсказка"), f("price", "Цена, ₽", "number"), f("days", "Дней", "number")];
const projF = [f("title", "Название"), f("category", "Ниша"), f("task", "Задача", "area"), f("solution", "Решение", "area"), f("points", "Что сделано (по строкам)", "lines"), f("tech", "Метки (по строкам)", "lines"), f("images", "Фото для Mac и дополнительные экраны (первое фото — главное)", "images"), f("phone", "Фото для iPhone", "image"), f("url", "Ссылка на сайт"), f("accent", "Цвет проекта", "color"), f("concept", "Это концепт", "bool")];

function download(name: string, value: unknown) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}

function Overview({ leads, visits, health, data, open }: { leads: Lead[]; visits: Record<string, number>; health: Health | null; data: SiteData; open: (t: string) => void }) {
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(Date.now() - (13 - i) * 864e5).toISOString().slice(0, 10); return { d, v: Number(visits[d]) || 0, l: leads.filter((x) => x.created.slice(0, 10) === d && x.source === "site").length }; });
  const max = Math.max(1, ...days.map((x) => x.v));
  const v14 = days.reduce((s, x) => s + x.v, 0), l14 = days.reduce((s, x) => s + x.l, 0);
  const sum = (s: Lead["status"]) => leads.filter((l) => l.status === s).reduce((a, l) => a + (l.amount || 0), 0);
  const todo = [
    !health?.telegram && "Подключите уведомления в Telegram: переменные TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID.",
    !data.legal.operator && "Заполните данные оператора в разделе «Документы».",
    !data.projects.some((p) => p.url) && "Добавьте ссылки на живые сайты в разделе «Работы».",
    !data.reviews.length && "Когда клиенты напишут отзывы, добавьте их: блок появится на сайте сам.",
  ].filter(Boolean) as string[];
  return (<>
    <div className="tiles">{(["new", "work", "done"] as const).map((s) => <button type="button" key={s} onClick={() => open("leads")}><span>{STATUS[s]}</span><b>{leads.filter((l) => l.status === s).length}</b></button>)}
      <div><span>Заработано</span><b>{rub(sum("done"))}</b></div><div><span>Суммы в работе</span><b>{rub(sum("work"))}</b></div></div>
    <section className="panel"><div className="panel-head"><h2>Посетители за 14 дней</h2><span className="note">визитов: {v14}, заявок: {l14}{v14 ? `, конверсия ${((l14 / v14) * 100).toFixed(1)}%` : ""}</span></div>
      <div className="chart" role="img" aria-label={`Визиты по дням, всего ${v14}`}>{days.map((x) => <div key={x.d} title={`${x.d}: визитов ${x.v}, заявок ${x.l}`}><em>{x.v || ""}</em><i style={{ height: `${(x.v / max) * 100}%` }} /><small>{x.d.slice(8)}</small></div>)}</div></section>
    <section className="panel"><div className="panel-head"><h2>Новые заявки</h2><button type="button" className="btn ghost sm" onClick={() => open("leads")}>Все заявки</button></div>
      {leads.filter((l) => l.status === "new").slice(0, 4).map((l) => <p className="row-lead" key={l.id}><b>{l.name}</b><span>{contactLink(l.contact) ? <a href={contactLink(l.contact)} target="_blank" rel="noopener noreferrer">{l.contact}</a> : l.contact}</span><span className="note">{l.type}</span></p>)}
      {!leads.some((l) => l.status === "new") && <p className="note">Новых заявок нет.</p>}</section>
    {!!todo.length && <section className="panel"><h2>Что ещё настроить</h2><ul className="checks">{todo.map((t) => <li key={t}><Icon n="arrowRight" size={18} />{t}</li>)}</ul></section>}
  </>);
}

export default function Admin() {
  const [mode, setMode] = useState<Mode>("loading");
  const [problem, setProblem] = useState("");
  const [tab, setTab] = useState<string>("overview");
  const [d, setD] = useState<SiteData>(() => normalize(defaults));
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState("");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [visits, setVisits] = useState<Record<string, number>>({});
  const [health, setHealth] = useState<Health | null>(null);
  const [busy, setBusy] = useState(false);

  const call = useCallback(async <T,>(path: string, method = "GET", body?: unknown) => {
    try { return await api<T>(path, method, body); }
    catch (e) { if (e instanceof ApiError && e.status === 401) setMode("login"); throw e; }
  }, []);
  const reload = useCallback(async () => {
    const [c, l, s, h] = await Promise.all([call<unknown>("content"), call<Lead[]>("admin/leads"), call<{ visits: Record<string, number> }>("admin/stats"), call<Health>("health")]);
    setD(normalize(c)); setLeads(l); setVisits(s.visits); setHealth(h); setDirty(false); setMode("ready");
  }, [call]);

  useEffect(() => {
    api<{ authed: boolean; problem: string }>("me").then(async (m) => {
      if (m.problem) { setProblem(m.problem); setMode("setup"); }
      else if (m.authed) await reload(); else setMode("login");
    }).catch(async (e) => {
      if (e.status !== 0) { setProblem(e.message); setMode("setup"); return; }
      const j = await fetch(import.meta.env.BASE_URL + "data.json").then((r) => r.json()).catch(() => defaults);
      setD(normalize(j)); setMode("static"); setTab("prices");
    });
  }, [reload]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (!msg || mode === "login") return;
    const t = setTimeout(() => setMsg(""), 5000);
    return () => clearTimeout(t);
  }, [msg, mode]);
  // Свежие заявки раз в минуту.
  useEffect(() => {
    if (mode !== "ready") return;
    const t = setInterval(() => call<Lead[]>("admin/leads").then(setLeads).catch(() => {}), 60000);
    return () => clearInterval(t);
  }, [mode, call]);

  const edit = (patch: Partial<SiteData>) => { setD((v) => ({ ...v, ...patch })); setDirty(true); setMsg(""); };
  const login = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true); setMsg("");
    try { await api("login", "POST", { password: new FormData(e.currentTarget).get("password") }); await reload(); }
    catch (err) { setMsg((err as Error).message); }
    setBusy(false);
  };
  const save = async () => {
    if (mode === "static") { download("data.json", d); setDirty(false); setMsg("Файл скачан. Замените им public/data.json и задеплойте."); return; }
    setBusy(true);
    try { setD(normalize(await call("admin/content", "PUT", d))); setDirty(false); setMsg("Сохранено. Изменения уже на сайте."); }
    catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  };
  const act = (p: Promise<unknown>, ok: string) => p.then(() => setMsg(ok)).catch((e) => setMsg(e.message));

  if (mode === "loading") return <p className="wrap loading">Открываю админку…</p>;
  if (mode === "setup") return <main className="gate"><div className="glass"><Logo /><h1>Админка ещё не настроена</h1><p>{problem}</p><p className="note">Инструкция есть в README.md. После изменения переменных перезапустите деплой.</p><a className="btn ghost" href="#top">На сайт</a></div></main>;
  if (mode === "login") return (
    <main className="gate"><form className="glass" onSubmit={login}><Logo /><h1>Вход в админку</h1>
      <label><span className="lbl">Пароль</span><input name="password" type="password" autoComplete="current-password" autoFocus required /></label>
      {msg && <p className="err" role="alert">{msg}</p>}
      <button className="btn wide" disabled={busy}>{busy ? "Вхожу…" : "Войти"}</button><a className="btn ghost wide" href="#top">На сайт</a></form></main>
  );

  const online = mode === "ready";
  const tabs = TABS.filter(([k]) => online || !["overview", "leads", "backup"].includes(k));
  const fresh = leads.filter((l) => l.status === "new").length;
  const props = { online };
  return (
    <div className="adm">
      <aside className="side glass">
        <a href="#top" aria-label="На сайт"><Logo /></a>
        <nav aria-label="Разделы админки">{tabs.map(([k, l, i]) => <button type="button" key={k} aria-current={tab === k} onClick={() => { setTab(k); window.scrollTo(0, 0); }}><Icon n={i} size={19} />{l}{k === "leads" && fresh > 0 && <b>{fresh}</b>}</button>)}</nav>
        <div className="side-end"><a className="round" href="#top" aria-label="Открыть сайт"><Icon n="eye" size={18} /></a>
          {online && <button type="button" className="round" aria-label="Выйти" onClick={() => api("logout", "POST").then(() => setMode("login"))}><Icon n="logout" size={18} /></button>}</div>
      </aside>
      <main className="adm-main">
        <h1>{tabs.find(([k]) => k === tab)?.[1]}</h1>
        {!online && <p className="banner">Сервер не подключён, поэтому это режим черновика: измените данные и скачайте data.json. Заявки и загрузка фото работают на Railway или Vercel.</p>}
        {tab === "overview" && online && <Overview leads={leads} visits={visits} health={health} data={d} open={setTab} />}
        {tab === "leads" && online && <Leads leads={leads} setLeads={setLeads} call={call} />}
        {tab === "prices" && <>
          <List {...props} title="Тарифы" items={d.plans} fields={planF} name={(x) => `${x.name} — ${x.price}`} blank={() => ({ name: "", who: "", price: "", term: "", include: [], exclude: [], need: "" })} onChange={(plans) => edit({ plans })} />
          <List {...props} title="Дополнительные услуги" items={d.extras} fields={[f("name", "Название"), f("price", "Цена")]} name={(x) => `${x.name} — ${x.price}`} blank={() => ({ name: "", price: "" })} onChange={(extras) => edit({ extras })} />
          <List {...props} title="Калькулятор: типы проектов" items={d.calculator.types} fields={calcF} name={(x) => `${x.name} — ${rub(x.price)}`} blank={() => ({ id: uid(), name: "", hint: "", price: 0, days: 1 })} onChange={(types) => edit({ calculator: { ...d.calculator, types } })} />
          <List {...props} title="Калькулятор: добавки" items={d.calculator.options} fields={calcF} name={(x) => `${x.name} — ${rub(x.price)}`} blank={() => ({ id: uid(), name: "", hint: "", price: 0, days: 1 })} onChange={(options) => edit({ calculator: { ...d.calculator, options } })} />
          <section className="panel"><h2>Наценка за срочность</h2><Fields {...props} fields={[f("urgentPercent", "Процент", "number")]} value={d.calculator} onChange={(c) => edit({ calculator: c as SiteData["calculator"] })} /></section>
        </>}
        {tab === "projects" && <List {...props} title="Работы" items={d.projects} fields={projF} name={(x) => x.title + (x.concept ? " (концепт)" : "")} blank={() => ({ id: uid(), title: "", category: "", task: "", solution: "", points: [], tech: [], images: [], phone: "", url: "", accent: "#2ee6a6", concept: false })} onChange={(projects) => edit({ projects })} />}
        {tab === "texts" && <>
          <section className="panel"><h2>Первый экран</h2><Fields {...props} fields={[f("title", "Заголовок", "area", "Часть между *звёздочками* будет зелёной."), f("lead", "Подзаголовок", "area"), f("badges", "Преимущества (по строкам)", "lines")]} value={d.hero} onChange={(h) => edit({ hero: h as SiteData["hero"] })} /></section>
          <section className="panel"><h2>Контакты и часы</h2><Fields {...props} fields={[f("telegram", "Ссылка на Telegram", undefined, "https://t.me/ваш_ник"), f("phone", "Телефон"), f("email", "Email"), f("hours", "Часы ответа"), f("founder", "Ваше имя"), f("brand", "Бренд")]} value={d.settings} onChange={(s) => edit({ settings: s as SiteData["settings"] })} /></section>
        </>}
        {tab === "promo" && <section className="panel"><h2>Акция на первом экране</h2><Fields {...props} fields={[f("enabled", "Показывать акцию", "bool"), f("text", "Текст", "area", "Пишите только действующие условия."), f("until", "Действует до", "date", "После этой даты акция скроется сама.")]} value={d.promo} onChange={(p) => edit({ promo: p as SiteData["promo"] })} /></section>}
        {tab === "reviews" && <List {...props} title="Отзывы клиентов" items={d.reviews} fields={[f("name", "Имя"), f("role", "Компания или ниша"), f("text", "Текст отзыва", "area", "Только настоящие отзывы с согласия клиента.")]} name={(x) => x.name} blank={() => ({ name: "", role: "", text: "" })} onChange={(reviews) => edit({ reviews })} />}
        {tab === "faq" && <List {...props} title="Частые вопросы" items={d.faq} fields={[f("q", "Вопрос"), f("a", "Ответ", "area")]} name={(x) => x.q} blank={() => ({ q: "", a: "" })} onChange={(faq) => edit({ faq })} />}
        {tab === "legal" && <section className="panel"><h2>Реквизиты и политика (152-ФЗ)</h2><Fields {...props} fields={[f("operator", "Оператор (ФИО или название)"), f("inn", "ИНН"), f("email", "Email для обращений"), f("policy", "Свой текст политики", "area", "Пусто — показывается краткий шаблон. Перед запуском проверьте текст с юристом.")]} value={d.legal} onChange={(l) => edit({ legal: l as SiteData["legal"] })} /></section>}
        {tab === "backup" && online && <>
          <section className="panel"><h2>Резервная копия</h2><p className="note">В файле тексты, цены, работы и заявки. Загруженные фото в него не входят. Файл содержит данные клиентов, храните его у себя.</p>
            <div className="cta"><button type="button" className="btn" onClick={() => act(call("admin/backup").then((b) => download(`neo-backup-${new Date().toISOString().slice(0, 10)}.json`, b)), "Копия скачана.")}><Icon n="download" size={18} />Скачать копию</button>
              <label className="btn ghost"><Icon n="upload" size={18} />Восстановить<input type="file" accept="application/json" hidden onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ""; if (!file || !confirm("Заменить контент и добавить заявки из файла?")) return; try { const j = JSON.parse(await file.text()); await call("admin/restore", "POST", j.content ? j : { content: j }); await reload(); setMsg("Восстановлено."); } catch (x) { setMsg("Не получилось: " + (x as Error).message); } }} /></label>
              <button type="button" className="btn ghost" onClick={() => download("data.json", d)}>Только data.json</button></div></section>
          <section className="panel"><h2>Сервер</h2><p>Хранилище: <b>{health?.storage === "upstash" ? "Upstash Redis" : health?.storage === "file" ? "файлы на сервере" : "нет"}</b>. Telegram: <b>{health?.telegram ? "подключён" : "не подключён"}</b>.</p>
            {health?.storage === "file" && <p className="note">На Railway подключите Volume, иначе заявки пропадут при следующем деплое.</p>}
            <div className="cta"><button type="button" className="btn ghost" onClick={() => act(call("admin/telegram-test", "POST"), "Сообщение отправлено в Telegram.")}><Icon n="send" size={18} />Проверить Telegram</button>
              <button type="button" className="btn ghost danger" onClick={() => confirm("Вернуть тексты, цены и работы к исходным? Заявки останутся.") && act(call("admin/content", "DELETE").then(reload), "Контент сброшен к исходному.")}>Сбросить контент</button></div></section>
        </>}
        {(dirty || msg) && <div className="savebar glass" role="status"><span>{msg || "Есть несохранённые изменения"}</span>{dirty ? <button type="button" className="btn sm" disabled={busy} onClick={save}><Icon n="save" size={16} />{mode === "static" ? "Скачать data.json" : busy ? "Сохраняю…" : "Сохранить изменения"}</button> : <button type="button" className="round" aria-label="Закрыть" onClick={() => setMsg("")}><Icon n="x" size={16} /></button>}</div>}
      </main>
    </div>
  );
}
