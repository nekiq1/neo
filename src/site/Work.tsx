import { useEffect, useRef, useState } from "react";
import { asset, safeUrl, type Project } from "../data";
import { Icon } from "../icons";
import { Modal } from "../ui";

const WIDE: string[] = [];

function Mac({ src, alt, eager }: { src: string; alt: string; eager?: boolean }) {
  return (
    <div className="mac">
      <div className="mac-lid"><div className="mac-scr"><img src={src} alt={alt} width={1600} height={900} loading={eager ? "eager" : "lazy"} decoding="async" /></div></div>
      <div className="mac-base" />
    </div>
  );
}

function Iphone({ src, alt, big }: { src: string; alt: string; big?: boolean }) {
  return (
    <div className={"iph" + (big ? " big" : "")}>
      <i className="b1" /><i className="b2" /><i className="b3" /><i className="b4" />
      <div className="iph-scr">
        <img src={src} alt={alt} width={540} height={1170} loading="lazy" decoding="async" />
        {/* Реалистичный статус-бар iPhone (время / сигнал / Wi‑Fi / батарея) */}
        <div className="sb" aria-hidden="true">
          <span className="sb-time">9:41</span>
          <span className="sb-right">
            <svg className="sb-signal" viewBox="0 0 18 12" width="17" height="11" fill="currentColor">
              <rect x="0" y="8" width="3" height="4" rx="0.6"/>
              <rect x="4.5" y="5.5" width="3" height="6.5" rx="0.6"/>
              <rect x="9" y="3" width="3" height="9" rx="0.6"/>
              <rect x="13.5" y="0" width="3" height="12" rx="0.6"/>
            </svg>
            <svg className="sb-wifi" viewBox="0 0 16 12" width="15" height="11" fill="currentColor">
              <path d="M8 9.6a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8zm0-3.3c1.7 0 3.2.7 4.3 1.8l-1.3 1.3A4.2 4.2 0 0 0 8 8.1c-1.1 0-2.1.4-2.9 1.2L3.8 8C4.9 7 6.4 6.3 8 6.3zm0-3.3c2.7 0 5.1 1.1 6.9 2.9L13.6 7A7.4 7.4 0 0 0 8 4.7c-2.1 0-4 .8-5.5 2.2L1.2 5.6C3 3.9 5.4 2.9 8 2.9z"/>
            </svg>
            <span className="sb-batt">
              <span className="sb-batt-level"/>
              <span className="sb-batt-cap"/>
            </span>
          </span>
        </div>
        <span className="isl" />
        <span className="hi" />
      </div>
    </div>
  );
}

type Slide = { kind: "mac" | "phone"; src: string; alt: string; label: string };

export function Carousel({ p, eager }: { p: Project; eager?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState<{ src: string; alt: string } | null>(null);
  const desk = p.images.map(asset).filter(Boolean);
  const phone = asset(p.phone);
  // Порядок кадров: сайт на ноутбуке → на iPhone → админ-панель.
  const slides: Slide[] = [];
  if (desk[0]) slides.push({ kind: "mac", src: desk[0], alt: `${p.title}: сайт на ноутбуке`, label: "Компьютер" });
  if (phone) slides.push({ kind: "phone", src: phone, alt: `${p.title}: сайт на iPhone`, label: "Телефон" });
  desk.slice(1).forEach((src, n) => slides.push({ kind: "mac", src, alt: `${p.title}: админ-панель ${n + 1}`, label: "Админка" }));
  const total = slides.length;
  const go = (n: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: n * el.clientWidth, behavior: "smooth" });
  };
  return (
    <>
    <div className="cs" style={{ ["--tint" as string]: p.accent }}>
      <div className="cs-track" ref={track} onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}>
        {slides.map((sl, n) => (
          <div key={sl.src} className={"cs-slide " + sl.kind}>
            <button type="button" className="zoom-trigger" tabIndex={n === i ? 0 : -1} onClick={() => setZoom({ src: sl.src, alt: sl.alt })} aria-label={`Увеличить: ${sl.alt}`}>
              {sl.kind === "mac" ? <Mac src={sl.src} alt={sl.alt} eager={eager && n === 0} /> : <Iphone big src={sl.src} alt={sl.alt} />}
            </button>
          </div>
        ))}
      </div>
      {p.concept && <span className="cs-badge">Концепт</span>}
      {zoom && <Modal title={zoom.alt} onClose={() => setZoom(null)}><figure className="zoom-figure"><img src={zoom.src} alt={zoom.alt} /><figcaption>{zoom.alt}. Админ-панели показаны с демо-данными.</figcaption></figure></Modal>}
    </div>
    {total > 1 && (
      <div className="views" role="group" aria-label={`Экраны проекта ${p.title}`}>
        {slides.map((sl, n) => <button type="button" key={sl.src} aria-pressed={n === i} onClick={() => go(n)}><Icon n={sl.kind === "phone" ? "smartphone" : sl.label === "Админка" ? "layout" : "globe"} size={16} />{sl.label}</button>)}
      </div>
    )}
    </>
  );
}

export default function Work({ projects, ask }: { projects: Project[]; ask: (p: Project) => void }) {
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>(".work, .idea"));
    if (!nodes.length || !("IntersectionObserver" in window)) return;
    nodes.forEach((el, i) => { el.classList.add("work-reveal"); el.style.setProperty("--reveal-delay", `${(i % 2) * 90}ms`); });
    const io = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); io.unobserve(entry.target); }
    }), { rootMargin: "0px 0px -7% 0px", threshold: 0.08 });
    nodes.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [projects]);
  const [open, setOpen] = useState<Project | null>(null);
  const visual = projects.filter((p) => p.images.some(asset));
  const ideas = projects.filter((p) => !p.images.some(asset));
  const site = open ? safeUrl(open.url) : "";
  return (
    <>
      {!visual.length && !ideas.length && <p className="note">Здесь появятся работы.</p>}
      <div className="works">
        {visual.map((p) => (
          <article key={p.id} className={"work" + (WIDE.includes(p.id) ? " wide" : "")} style={{ ["--tint" as string]: p.accent }}>
            <Carousel p={p} />
            <div className="work-body">
              <p className="cat">{p.category}</p>
              <h3>{p.title}</h3>
              <p className="work-text">{p.solution}</p>
              <ul className="tags project-features">{(p.points.length ? p.points : p.tech).slice(0, 4).map((t) => <li key={t}>{t}</li>)}</ul>
              <div className="work-act">
                <button type="button" className="btn" onClick={() => ask(p)}>Хочу похожий</button>
                <button type="button" className="btn ghost" onClick={() => setOpen(p)}>Подробнее</button>
                {safeUrl(p.url) && <a className="btn ghost site-link" href={safeUrl(p.url)} target="_blank" rel="noopener noreferrer">Открыть сайт <Icon n="arrowUpRight" size={18} /></a>}
              </div>
            </div>
          </article>
        ))}
      </div>
      {!!ideas.length && (
        <div className="ideas">
          <h3>Ещё идеи решений</h3>
          <div>{ideas.map((p) => (
            <button type="button" key={p.id} className="idea" onClick={() => setOpen(p)}>
              <span><b>{p.title}</b><small>{p.category}</small></span><Icon n="arrowRight" />
            </button>
          ))}</div>
        </div>
      )}
      {open && (
        <Modal title={open.title} onClose={() => setOpen(null)}>
          {open.images.some(asset) && <Carousel p={open} eager />}
          <p className="cat">{open.category}</p>
          <h2>{open.title}</h2>
          <div className="case">
            <div><h4>Задача</h4><p>{open.task}</p></div>
            <div><h4>Решение</h4><p>{open.solution}</p></div>
          </div>
          {!!open.points.length && <ul className="checks">{open.points.map((x) => <li key={x}><Icon n="check" size={18} />{x}</li>)}</ul>}
          <ul className="tags project-features">{open.tech.map((t) => <li key={t}>{t}</li>)}</ul>
          <div className="cta">
            <button type="button" className="btn" onClick={() => { setOpen(null); ask(open); }}>Хочу похожий</button>
            {site && <a className="btn ghost" href={site} target="_blank" rel="noopener noreferrer">Открыть сайт <Icon n="arrowUpRight" size={18} /></a>}
          </div>
        </Modal>
      )}
    </>
  );
}
