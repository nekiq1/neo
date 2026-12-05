import { useState } from "react";
import { Icon } from "../icons";
import { rub } from "../site/Calculator";

export type Lead = { id: string; created: string; status: "new" | "work" | "done" | "rejected"; source: string; name: string; contact: string; type: string; budget: string; task: string; estimate: string; note: string; amount: number };
export const STATUS = { new: "Новые", work: "В работе", done: "Завершённые", rejected: "Отказ" } as const;
type Call = <T>(path: string, method?: string, body?: unknown) => Promise<T>;

const when = (s: string) => new Date(s).toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export function contactLink(c: string) {
  const t = c.trim();
  const tg = /^(?:@|(?:https?:\/\/)?t\.me\/)([A-Za-z0-9_]{4,32})$/.exec(t);
  if (tg) return "https://t.me/" + tg[1];
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return "mailto:" + t;
  if (/^\+?[\d\s()-]{7,20}$/.test(t)) return "tel:" + t.replace(/[^+\d]/g, "");
  return "";
}
function csv(list: Lead[]) {
  const cols: (keyof Lead)[] = ["created", "status", "name", "contact", "type", "budget", "estimate", "task", "amount", "note", "source"];
  // Апостроф перед =+-@ не даёт Excel выполнить чужой текст как формулу.
  const cell = (v: unknown) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + [cols.join(";"), ...list.map((l) => cols.map((c) => cell(l[c])).join(";"))].join("\r\n")], { type: "text/csv" }));
  a.download = "neo-leads.csv"; a.click(); URL.revokeObjectURL(a.href);
}

export default function Leads({ leads, setLeads, call }: { leads: Lead[]; setLeads: (f: (v: Lead[]) => Lead[]) => void; call: Call }) {
  const [filter, setFilter] = useState<"all" | Lead["status"]>("all");
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const run = (p: Promise<unknown>) => p.then(() => setError("")).catch((e) => setError(e.message));
  const patch = (id: string, body: Partial<Lead>) => run(call<Lead>("admin/leads/" + id, "PATCH", body).then((n) => setLeads((v) => v.map((x) => (x.id === id ? n : x)))));
  const shown = leads.filter((l) => (filter === "all" || l.status === filter) && `${l.name} ${l.contact} ${l.task} ${l.type} ${l.note}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <section className="panel">
      <div className="panel-head"><h2>Заявки</h2><div>
        <button type="button" className="btn sm" onClick={() => setAdding(!adding)}><Icon n="plus" size={16} />Добавить заявку</button>
        <button type="button" className="btn ghost sm" disabled={!shown.length} onClick={() => csv(shown)}><Icon n="download" size={16} />CSV</button>
      </div></div>
      {adding && (
        <form className="fields add" onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget; run(call<Lead>("admin/leads", "POST", Object.fromEntries(new FormData(f))).then((l) => { setLeads((v) => [l, ...v]); setAdding(false); })); }}>
          <label><span className="lbl">Имя</span><input name="name" /></label>
          <label><span className="lbl">Контакт</span><input name="contact" /></label>
          <label><span className="lbl">Услуга</span><input name="type" /></label>
          <label><span className="lbl">Сумма, ₽</span><input name="amount" type="number" min={0} /></label>
          <label className="wide"><span className="lbl">Задача</span><textarea name="task" rows={2} /></label>
          <button className="btn sm">Сохранить заявку</button>
        </form>
      )}
      <div className="filters">
        {(["all", "new", "work", "done", "rejected"] as const).map((s) => <button type="button" key={s} aria-pressed={filter === s} onClick={() => setFilter(s)}>{s === "all" ? "Все" : STATUS[s]} <b>{s === "all" ? leads.length : leads.filter((l) => l.status === s).length}</b></button>)}
        <input type="search" placeholder="Поиск по заявкам" aria-label="Поиск по заявкам" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {error && <p className="err" role="alert">{error}</p>}
      {!shown.length && <p className="note">{leads.length ? "Под фильтр ничего не подходит." : "Заявок пока нет. Они появятся здесь после отправки формы на сайте."}</p>}
      {shown.map((l) => (
        <article className={"lead-card s-" + l.status} key={l.id}>
          <header><div><b>{l.name || "Без имени"}</b><small>{when(l.created)}{l.source === "manual" ? ", вручную" : ""}</small></div>
            <select aria-label="Статус" value={l.status} onChange={(e) => patch(l.id, { status: e.target.value as Lead["status"] })}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></header>
          <p>{contactLink(l.contact) ? <a href={contactLink(l.contact)} target="_blank" rel="noopener noreferrer">{l.contact}</a> : l.contact}{l.type && ` — ${l.type}`}{l.budget && `, бюджет: ${l.budget}`}</p>
          {l.estimate && <p className="note">Расчёт: {l.estimate}</p>}
          {l.task && <p className="task">{l.task}</p>}
          <div className="lead-edit">
            <label><span className="lbl">Сумма, ₽</span><input type="number" min={0} defaultValue={l.amount || ""} onBlur={(e) => Number(e.target.value) !== l.amount && patch(l.id, { amount: Number(e.target.value) })} />{!!l.amount && <small>{rub(l.amount)}</small>}</label>
            <label><span className="lbl">Заметка (сохраняется сама)</span><textarea rows={2} defaultValue={l.note} onBlur={(e) => e.target.value !== l.note && patch(l.id, { note: e.target.value })} /></label>
            <button type="button" className="round" aria-label="Удалить заявку" onClick={() => confirm("Удалить заявку без возможности восстановить?") && run(call("admin/leads/" + l.id, "DELETE").then(() => setLeads((v) => v.filter((x) => x.id !== l.id))))}><Icon n="trash" size={18} /></button>
          </div>
        </article>
      ))}
    </section>
  );
}
