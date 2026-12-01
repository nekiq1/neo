import { useEffect, useRef, useState } from "react";
import { asset, safeUrl, type Project } from "../data";
import { Icon } from "../icons";
import { Modal, Segmented } from "../ui";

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
      <div className="iph-scr"><img src={src} alt={alt} width={540} height={1170} loading="lazy" decoding="async" /><span className="isl" /><span className="hi" /></div>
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
  if (desk[0]) slides.push({ kind: "mac", src: desk[0], alt: `${p.title}: сайт на ноутбуке`, label: "На компьютере" });
  if (phone) slides.push({ kind: "phone", src: phone, alt: `${p.title}: сайт на iPhone`, label: "На телефоне" });
  desk.slice(1).forEach((src, n) => slides.push({ kind: "mac", src, alt: `${p.title}: админ-панель ${n + 1}`, label: "Админ-панель" }));
  const total = slides.length;
  const go = (n: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: ((n + total) % total) * el.clientWidth, behavior: "smooth" });
  };
  return (
    <div className="cs" style={{ ["--tint" as string]: p.accent }}>
      <div className="cs-track" ref={track} onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}>
        {slides.map((sl, n) => (
          <div key={sl.src} className={"cs-slide " + sl.kind}>
            <button type="button" className="zoom-trigger" onClick={() => setZoom({ src: sl.src, alt: sl.alt })} aria-label={`Увеличить: ${sl.alt}`}>
              {sl.kind === "mac" ? <Mac src={sl.src} alt={sl.alt} eager={eager && n === 0} /> : <Iphone big src={sl.src} alt={sl.alt} />}
              <span className="zoom-hint"><Icon n="eye" size={15} /> Увеличить</span>
            </button>
            <span className="cs-label"><Icon n={sl.kind === "phone" ? "smartphone" : sl.label === "Админ-панель" ? "layout" : "globe"} size={14} />{sl.label}</span>
          </div>
        ))}
      </div>
      {p.concept && <span className="cs-badge">Концепт</span>}
      {zoom && <Modal title={zoom.alt} onClose={() => setZoom(null)}><figure className="zoom-figure"><img src={zoom.src} alt={zoom.alt} /><figcaption>{zoom.alt}</figcaption></figure></Modal>}
      {total > 1 && (
        <>
          <button type="button" className="cs-nav prev" onClick={() => go(i - 1)} aria-label="Предыдущий экран"><Icon n="arrowLeft" /></button>
          <button type="button" className="cs-nav next" onClick={() => go(i + 1)} aria-label="Следующий экран"><Icon n="arrowRight" /></button>
          <div className="cs-dots">{Array.from({ length: total }, (_, n) => <button type="button" key={n} aria-label={`Экран ${n + 1}`} aria-current={n === i} onClick={() => go(n)} />)}</div>
        </>
      )}
    </div>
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
  const [filter, setFilter] = useState("all");
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<Project | null>(null);
  const visual = projects.filter((p) => p.images.some(asset));
  const ideas = projects.filter((p) => !p.images.some(asset));
  const hasBoth = visual.some((p) => p.concept) && visual.some((p) => !p.concept);
  const filtered = visual.filter((p) => filter === "all" || (filter === "concept") === !!p.concept);
  const shown = all ? filtered : filtered.slice(0, 6);
  const site = open ? safeUrl(open.url) : "";
  return (
    <>
      {hasBoth && <Segmented label="Фильтр работ" value={filter} onChange={setFilter} items={[{ id: "all", name: "Все" }, { id: "real", name: "Проекты" }, { id: "concept", name: "Концепты" }]} />}
      {!visual.length && !ideas.length && <p className="note">Здесь появятся работы.</p>}
      <div className="works">
        {shown.map((p) => (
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
                {safeUrl(p.url) && <a className="round" href={safeUrl(p.url)} target="_blank" rel="noopener noreferrer" aria-label={`Открыть сайт ${p.title}`}><Icon n="arrowUpRight" /></a>}
              </div>
            </div>
          </article>
        ))}
      </div>
      {filtered.length > shown.length && <button type="button" className="btn ghost more" onClick={() => setAll(true)}>Показать все работы ({filtered.length})</button>}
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
          {!!open.gallery?.length && <div className="case-gallery">{open.gallery.map((src, i) => <figure key={src}><img src={asset(src)} alt={`${open.title}: фотография проекта ${i + 1}`} loading="lazy" decoding="async" /><figcaption>{open.id === "neo-auto" ? "Детейлинг в студии" : open.id === "neo-venue" ? "Атмосфера площадки" : "Детали проекта"}</figcaption></figure>)}</div>}
          {!!open.points.length && <ul className="checks">{open.points.map((x) => <li key={x}><Icon n="check" size={18} />{x}</li>)}</ul>}
          <ul className="tags project-features">{(open.points.length ? open.points : open.tech).map((t) => <li key={t}>{t}</li>)}</ul>
          <div className="cta">
            <button type="button" className="btn" onClick={() => { setOpen(null); ask(open); }}>Хочу похожий</button>
            {site && <a className="btn ghost" href={site} target="_blank" rel="noopener noreferrer">Открыть сайт <Icon n="arrowUpRight" size={18} /></a>}
          </div>
        </Modal>
      )}
    </>
  );
}
