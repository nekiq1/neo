import { useEffect, useState } from "react";
import { layers } from "../content";

const code = [
  ["design --mobile-first", "адаптив от 360 до 1920 px", "стекло, анимации, тёмная и светлая темы"],
  ["validate form.submit", "проверка полей и защита от спама", "роли и доступы в админке"],
  ["connect telegram", "заявки сразу в ваш мессенджер", "API, оплата, CRM по задаче"],
  ["store --minimal", "только нужные данные", "резервные копии и экспорт"],
  ["deploy --prod", "домен и SSL под ключ", "быстрая загрузка на мобильном"],
];

/** Интерактивный конвейер: слои листаются сами, по клику можно выбрать любой. */
export default function Pipeline() {
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (hold) return;
    const t = setInterval(() => setI((x) => (x + 1) % layers.length), 3400);
    return () => clearInterval(t);
  }, [hold]);
  return (
    <div className="pipe" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <ol className="pipe-l" style={{ ["--i" as string]: i }}>
        {layers.map(([t, d], n) => (
          <li key={t}><button type="button" aria-current={n === i} className={n <= i ? "done" : ""} onClick={() => { setI(n); setHold(true); }}><span className="pn">{n + 1}</span><span><b>{t}</b><small>{d}</small></span></button></li>
        ))}
      </ol>
      <div className="glass term" key={i}>
        <div className="term-bar"><b /><b /><b /><span>neo / {layers[i][0].toLowerCase()}</span></div>
        <p className="tl" style={{ ["--k" as string]: 0 }}><em>$</em> {code[i][0]}</p>
        <p className="tl ok" style={{ ["--k" as string]: 1 }}>✓ {code[i][1]}</p>
        <p className="tl ok" style={{ ["--k" as string]: 2 }}>✓ {code[i][2]}</p>
        <div className="bar"><i style={{ width: ((i + 1) / layers.length) * 100 + "%" }} /></div>
      </div>
    </div>
  );
}
