import { useState } from "react";
import { saveStored, type SiteData } from "./data";
import { config } from "./config";

export default function Admin({ initial }: { initial: SiteData }) {
  const [auth, setAuth] = useState(() => sessionStorage.getItem("neo_admin_token") === "yes");
  const [login, setLogin] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [d, setD] = useState<SiteData>(initial);
  const [tab, setTab] = useState<"hero" | "services" | "projects" | "plans" | "data">("hero");

  if (!config.adminPassword) {
    return (
      <main className="wrap admin">
        <h1>Редактор закрыт</h1>
        <p className="lead">Задайте VITE_ADMIN_PASSWORD в .env</p>
        <a className="btn ghost" href="#top">На сайт</a>
      </main>
    );
  }

  if (!auth) {
    const doLogin = () => {
      if (login.trim() === (config.adminLogin || "admin") && pw === config.adminPassword) {
        sessionStorage.setItem("neo_admin_token", "yes");
        setAuth(true);
        setErr("");
      } else {
        setErr("Неверный логин или пароль");
      }
    };
    return (
      <main className="wrap admin login">
        <div className="login-card">
          <h1>Вход</h1>
          <label>Логин<input value={login} onChange={(e) => setLogin(e.target.value)} /></label>
          <label>Пароль<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
          {err && <p className="err">{err}</p>}
          <div className="cta">
            <button className="btn" onClick={doLogin}>Войти</button>
            <a className="btn ghost" href="#top">На сайт</a>
          </div>
        </div>
      </main>
    );
  }

  const save = () => { saveStored(d); alert("Сохранено!"); };

  return (
    <main className="wrap admin">
      <div className="admin-top">
        <h1>Редактор NEO</h1>
        <div className="cta" style={{ margin: 0 }}>
          <button className="btn" onClick={save}>Сохранить</button>
          <button className="btn ghost" onClick={() => { sessionStorage.removeItem("neo_admin_token"); setAuth(false); }}>Выйти</button>
          <a className="btn ghost" href="#top">На сайт</a>
        </div>
      </div>

      <nav className="admin-tabs">
        {["hero", "services", "projects", "plans", "data"].map((t) => (
          <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t as any)}>{t.toUpperCase()}</button>
        ))}
      </nav>

      {tab === "hero" && (
        <section className="admin-sec">
          <h2>Главный экран</h2>
          <label>Заголовок<textarea rows={2} value={d.hero?.title || ""} onChange={(e) => setD({ ...d, hero: { ...d.hero, title: e.target.value } })} /></label>
          <label>Подзаголовок<textarea rows={3} value={d.hero?.lead || ""} onChange={(e) => setD({ ...d, hero: { ...d.hero, lead: e.target.value } })} /></label>
        </section>
      )}

      {tab === "services" && (
        <section className="admin-sec">
          <h2>Услуги</h2>
          {d.services?.map((s, i) => (
            <div className="acard" key={i}>
              <label>Название<input value={s.title} onChange={(e) => setD({ ...d, services: d.services.map((x, j) => j === i ? { ...x, title: e.target.value } : x) })} /></label>
              <label className="wide">Описание<textarea value={s.desc} onChange={(e) => setD({ ...d, services: d.services.map((x, j) => j === i ? { ...x, desc: e.target.value } : x) })} /></label>
              <button className="btn ghost sm wide" onClick={() => setD({ ...d, services: d.services.filter((_, j) => j !== i) })}>Удалить</button>
            </div>
          ))}
          <button className="btn ghost sm" onClick={() => setD({ ...d, services: [...(d.services || []), { title: "", desc: "", features: [] }] })}>+ Услугу</button>
        </section>
      )}

      {tab === "projects" && (
        <section className="admin-sec">
          <h2>Проекты</h2>
          {d.projects?.map((p, i) => (
            <div className="acard" key={i}>
              <label>Название<input value={p.title} onChange={(e) => setD({ ...d, projects: d.projects.map((x, j) => j === i ? { ...x, title: e.target.value } : x) })} /></label>
              <label>Категория<input value={p.category} onChange={(e) => setD({ ...d, projects: d.projects.map((x, j) => j === i ? { ...x, category: e.target.value } : x) })} /></label>
              <button className="btn ghost sm wide" onClick={() => setD({ ...d, projects: d.projects.filter((_, j) => j !== i) })}>Удалить</button>
            </div>
          ))}
          <button className="btn ghost sm" onClick={() => setD({ ...d, projects: [...(d.projects || []), { title: "", category: "", task: "", solution: "", tech: [], image: "" }] })}>+ Проект</button>
        </section>
      )}

      {tab === "plans" && (
        <section className="admin-sec">
          <h2>Тарифы</h2>
          {d.plans?.map((p, i) => (
            <div className="acard" key={i}>
              <label>Название<input value={p.name} onChange={(e) => setD({ ...d, plans: d.plans.map((x, j) => j === i ? { ...x, name: e.target.value } : x) })} /></label>
              <label>Цена<input value={p.price} onChange={(e) => setD({ ...d, plans: d.plans.map((x, j) => j === i ? { ...x, price: e.target.value } : x) })} /></label>
              <button className="btn ghost sm wide" onClick={() => setD({ ...d, plans: d.plans.filter((_, j) => j !== i) })}>Удалить</button>
            </div>
          ))}
          <button className="btn ghost sm" onClick={() => setD({ ...d, plans: [...(d.plans || []), { name: "", who: "", price: "", term: "", include: [], exclude: [], need: "" }] })}>+ Тариф</button>
        </section>
      )}

      {tab === "data" && (
        <section className="admin-sec">
          <h2>Данные</h2>
          <div className="cta">
            <button className="btn" onClick={() => {
              const a = document.createElement("a");
              a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: "application/json" }));
              a.download = "data.json"; a.click();
            }}>Скачать JSON</button>
          </div>
        </section>
      )}
    </main>
  );
}