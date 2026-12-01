import { useState } from "react";
import type { SiteData } from "../data";
import { Icon } from "../icons";

export const rub = (n: number) => Math.round(n).toLocaleString("ru-RU") + " ₽";
const plural = (n: number) => (n % 10 === 1 && n % 100 !== 11 ? "день" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "дня" : "дней");

export default function Calculator({ calc, send }: { calc: SiteData["calculator"]; send: (type: string, estimate: string) => void }) {
  const [type, setType] = useState("");
  const [opts, setOpts] = useState<string[]>([]);
  const [urgent, setUrgent] = useState(false);
  const t = calc.types.find((x) => x.id === type) || calc.types[0];
  if (!t) return null;
  const chosen = calc.options.filter((o) => opts.includes(o.id));
  const base = chosen.reduce((s, o) => s + (Number(o.price) || 0), Number(t.price) || 0);
  const price = Math.round((base * (urgent ? 1 + calc.urgentPercent / 100 : 1)) / 500) * 500;
  const rawDays = chosen.reduce((s, o) => s + (Number(o.days) || 0), Number(t.days) || 0);
  const days = Math.max(1, Math.ceil(urgent ? rawDays * 0.65 : rawDays));
  const summary = [t.name, ...chosen.map((o) => o.name), urgent ? "срочно" : ""].filter(Boolean).join(", ");
  return (
    <div className="calc">
      <div className="calc-form">
        <fieldset>
          <legend>Что нужно сделать</legend>
          <div className="types">{calc.types.map((x) => (
            <label key={x.id} className="pick">
              <input type="radio" name="ctype" checked={t.id === x.id} onChange={() => setType(x.id)} />
              <span><b>{x.name}</b><small>{x.hint}</small><em>от {rub(x.price)}</em></span>
            </label>
          ))}</div>
        </fieldset>
        <fieldset>
          <legend>Что добавить</legend>
          <div className="opts">{calc.options.map((o) => (
            <label key={o.id} className="pick chip">
              <input type="checkbox" checked={opts.includes(o.id)} onChange={(e) => setOpts(e.target.checked ? [...opts, o.id] : opts.filter((i) => i !== o.id))} />
              <span><Icon n={opts.includes(o.id) ? "check" : "plus"} size={16} />{o.name}<em>+{rub(o.price)}</em></span>
            </label>
          ))}</div>
        </fieldset>
        <label className="switch">
          <input type="checkbox" role="switch" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} />
          <span aria-hidden="true" />Срочно (+{calc.urgentPercent}%)
        </label>
      </div>
      <aside className="total glass" aria-live="polite">
        <p>Ориентировочная стоимость</p>
        <output key={price}>{rub(price)}</output>
        <p className="days"><Icon n="clock" size={18} />около {days} {plural(days)}</p>
        <p className="sum">{summary}</p>
        <button type="button" className="btn wide" onClick={() => send(t.name, `${summary} — около ${rub(price)}, ${days} ${plural(days)}`)}><Icon n="send" size={18} />Отправить расчёт</button>
        <small>Это не оферта. Точную цену фиксируем до начала работы.</small>
      </aside>
    </div>
  );
}
