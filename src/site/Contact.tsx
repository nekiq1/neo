import { useEffect, useState, type FormEvent } from "react";
import { config } from "../config";
import { api, ApiError, type SiteData } from "../data";
import { services } from "../content";
import { Icon } from "../icons";

export type Prefill = { type?: string; task?: string; estimate?: string; n: number };
type St = { k: "idle" | "sending" | "ok" } | { k: "error"; msg: string } | { k: "manual"; text: string };

export default function Contact({ data, prefill, telegram }: { data: SiteData; prefill: Prefill; telegram: string }) {
  const [st, setSt] = useState<St>({ k: "idle" });
  const [type, setType] = useState<string>(services[0][0]);
  const [task, setTask] = useState("");
  const [estimate, setEstimate] = useState("");
  const [copied, setCopied] = useState(false);
  const types = [...new Set([...services.map((s) => s[0] as string), ...data.calculator.types.map((t) => t.name), ...data.plans.map((p) => "Пакет " + p.name), "Не знаю, нужна консультация"])];

  useEffect(() => {
    if (!prefill.n) return;
    if (prefill.type) setType(prefill.type);
    if (prefill.task) setTask(prefill.task);
    setEstimate(prefill.estimate || "");
    setSt({ k: "idle" });
  }, [prefill]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const get = (k: string) => String(f.get(k) || "").trim();
    const d = { name: get("name"), contact: get("contact"), type, budget: get("budget"), task: task.trim(), estimate, website: get("website"), consent: f.get("consent") === "on" };
    const bad = (msg: string, field: string) => { setSt({ k: "error", msg }); (form.elements.namedItem(field) as HTMLElement | null)?.focus(); };
    if (d.name.length < 2) return bad("Укажите имя.", "name");
    if (d.contact.length < 3) return bad("Укажите Telegram, телефон или email для ответа.", "contact");
    if (d.task.length < 10) return bad("Опишите задачу хотя бы в нескольких словах.", "task");
    if (!d.consent) return bad("Отметьте согласие на обработку данных.", "consent");
    setSt({ k: "sending" });
    const done = () => { setSt({ k: "ok" }); form.reset(); setTask(""); setEstimate(""); };
    try { await api("leads", "POST", d); done(); }
    catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      if (status === 400 || status === 429) return setSt({ k: "error", msg: (err as Error).message });
      if (config.formEndpoint) try {
        const r = await fetch(config.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) });
        if (r.ok) return done();
      } catch { /* покажем ручную отправку */ }
      setSt({ k: "manual", text: `Здравствуйте! Меня зовут ${d.name}. Услуга: ${type}.${estimate ? ` Расчёт: ${estimate}.` : ""}\n${d.task}\nСвязь: ${d.contact}` });
    }
  }

  if (st.k === "ok") return (
    <div className="form glass done" role="status">
      <i><Icon n="check" size={34} /></i><h3>Заявка отправлена</h3>
      <p>Отвечу по указанному контакту.</p>
      <button type="button" className="btn ghost" onClick={() => setSt({ k: "idle" })}>Отправить ещё одну</button>
    </div>
  );
  return (
    <form className="form glass" onSubmit={submit} noValidate>
      <label>Имя<input name="name" autoComplete="name" maxLength={80} required /></label>
      <label>Telegram, телефон или email<input name="contact" maxLength={120} required /></label>
      <label>Тип услуги<select value={type} onChange={(e) => setType(e.target.value)}>{types.map((t) => <option key={t}>{t}</option>)}</select></label>
      <label>Бюджет (необязательно)<input name="budget" maxLength={60} /></label>
      {estimate && <p className="full estimate"><Icon n="calculator" size={18} /><span>{estimate}</span><button type="button" onClick={() => setEstimate("")} aria-label="Убрать расчёт"><Icon n="x" size={16} /></button></p>}
      <label className="full">Задача<textarea name="task" rows={4} maxLength={2000} value={task} onChange={(e) => setTask(e.target.value)} placeholder="Чем занимается бизнес и что должен делать сайт" required /></label>
      <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <label className="full consent"><input type="checkbox" name="consent" /><span>Согласен на обработку персональных данных по <a href="#privacy">политике конфиденциальности</a></span></label>
      <button className="btn wide full" disabled={st.k === "sending"}>{st.k === "sending" ? "Отправляю…" : "Отправить заявку"}</button>
      <div className="full status" role="status" aria-live="polite">
        {st.k === "error" && <p className="err">{st.msg}</p>}
        {st.k === "manual" && (
          <>
            <p>Форма сейчас не может отправить заявку. Скопируйте готовый текст и пришлите в Telegram.</p>
            <div className="cta">
              <button type="button" className="btn ghost" onClick={() => navigator.clipboard.writeText(st.text).then(() => setCopied(true))}><Icon n="copy" size={18} />{copied ? "Скопировано" : "Скопировать текст"}</button>
              {telegram && <a className="btn" href={telegram} target="_blank" rel="noopener noreferrer">Открыть Telegram</a>}
            </div>
            <textarea readOnly rows={4} value={st.text} aria-label="Текст заявки" />
          </>
        )}
      </div>
    </form>
  );
}
