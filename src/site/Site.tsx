import { useEffect, useRef, useState } from "react";
import { config } from "../config";
import { asset, safeUrl, api, type SiteData } from "../data";
import { nav, services, steps, ringColors, stats } from "../content";
import { Logo, Mark } from "../Logo";
import { Icon } from "../icons";
import { Modal, useGlassLight, useReveal } from "../ui";
import Network from "./Network";
import Work from "./Work";
import Why, { Problems } from "./Why";
import Pipeline from "./Pipeline";
import NeuralBg from "./NeuralBg";
import Calculator from "./Calculator";
import Contact, { type Prefill } from "./Contact";

const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
const SERVICE_ICONS = ["globe", "app", "calendar", "bot", "sparkles", "wrench"];

function Intro() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [ph, setPh] = useState(reduce ? 2 : 0);
  useEffect(() => {
    if (ph >= 2) return;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => setPh(ph + 1), ph === 0 ? 1600 : 900);
    return () => { clearTimeout(t); document.body.style.overflow = ""; };
  }, [ph]);
  if (ph >= 2) return null;
  return (<div className={"intro" + (ph === 1 ? " out" : "")} aria-hidden="true"><div className="iw"><Mark size={84} /><b>NEO</b><small>Digital Studio</small></div></div>);
}

function Header({ telegram }: { telegram: string }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const headerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: "-45% 0px -50% 0px" });
    ["top", ...nav.map(([id]) => id), "contact"].forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const closeOnWide = () => { if (window.innerWidth > 1040) setOpen(false); };
    const closeOutside = (e: PointerEvent) => { if (!headerRef.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", closeOnWide);
    document.addEventListener("pointerdown", closeOutside);
    return () => { window.removeEventListener("keydown", closeOnEscape); window.removeEventListener("resize", closeOnWide); document.removeEventListener("pointerdown", closeOutside); };
  }, [open]);
  return (
    <><NeuralBg />
    <header className="hdr" ref={headerRef}>
      <div className="wrap row">
        <a href="#top" aria-label="NEO — на главную" onClick={() => setOpen(false)}><Logo /></a>
        <a className="prof" href="#admin" title="Вход в админку" aria-label="Вход в админ-панель"><Icon n="user" size={20} /></a>
        <button type="button" className="burger" aria-expanded={open} aria-controls="menu" aria-label={open ? "Закрыть меню" : "Меню"} onClick={() => setOpen(!open)}><Icon n={open ? "x" : "menu"} /></button>
        <nav id="menu" className={open ? "open" : ""} aria-label="Основная">
          {nav.map(([id, l]) => <a key={id} href={"#" + id} aria-current={active === id ? "true" : undefined} onClick={() => setOpen(false)}>{l}</a>)}
          {telegram && <a className="only-menu" href={telegram} target="_blank" rel="noopener noreferrer">Telegram</a>}
          <a className="btn sm" href="#contact" onClick={() => setOpen(false)}>Обсудить проект</a>
        </nav>
      </div>
    </header></>
  );
}

/** Заголовок: часть между *звёздочками* выделяется зелёным. */
const accented = (t: string) => t.split("*").map((x, i) => (i % 2 ? <em key={i}>{x}</em> : x));


function Steps() {
  const ref = useRef<HTMLOListElement>(null);
  const drag = useRef<{ x: number; s: number } | null>(null);
  return (
    <ol className="steps" ref={ref} tabIndex={0} aria-label="Этапы работы"
      onPointerDown={(e) => { if (e.pointerType !== "mouse") return; drag.current = { x: e.clientX, s: ref.current!.scrollLeft }; ref.current!.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { if (drag.current) ref.current!.scrollLeft = drag.current.s - (e.clientX - drag.current.x); }}
      onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}>
      {steps.map(([n, title, d]) => <li key={n}><span>{n}</span><h3>{title}</h3><p>{d}</p></li>)}
    </ol>
  );
}

function CodeWin() {
  return (<div className="code" aria-hidden="true"><div className="dots"><i /><i /><i /></div><pre><code>
<span className="c">// neo.config.ts</span>{"\n"}<span className="k">export const</span> studio = {"{"}{"\n"}  name: <span className="s">"NEO"</span>,{"\n"}  ceo: <span className="s">"Neki"</span>,{"\n"}  builds: [<span className="s">"sites"</span>, <span className="s">"apps"</span>,{"\n"}    <span className="s">"bots"</span>, <span className="s">"ai"</span>],{"\n"}  status: <span className="s">"ready"</span>{"\n"}{"}"};</code></pre></div>);
}

function Privacy({ data }: { data: SiteData }) {
  const l = data.legal;
  const close = () => { history.replaceState(null, "", location.pathname + location.search); window.dispatchEvent(new HashChangeEvent("hashchange")); };
  return (
    <Modal title="Политика конфиденциальности" onClose={close}>
      <h2>Политика конфиденциальности</h2>
      {l.policy ? <p className="pre">{l.policy}</p> : (
        <div className="prose">
          <p>Сайт собирает только то, что вы сами указываете в форме заявки: имя, контакт для связи, тип услуги, бюджет и описание задачи.</p>
          <p>Данные нужны, чтобы ответить на заявку и подготовить предложение. Они не продаются и не передаются для рекламы. Для хранения и уведомлений могут использоваться хостинг и мессенджер Telegram.</p>
          <p>Данные хранятся, пока идёт общение по заявке. Вы можете попросить изменить или удалить их, написав по контактам ниже. Отправляя форму, вы даёте согласие на такую обработку.</p>
          <p>Тема сайта запоминается в вашем браузере. Рекламные cookie не используются.</p>
        </div>
      )}
      <p className="note">Оператор: {l.operator || data.settings.founder}{l.inn && `, ИНН ${l.inn}`}. Связь: {l.email || data.settings.email || data.settings.telegram}</p>
    </Modal>
  );
}

export default function Site({ data, privacy }: { data: SiteData; privacy: boolean }) {
  useGlassLight();
  useReveal();
  const [prefill, setPrefill] = useState<Prefill>({ n: 0 });
  const [near, setNear] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const ask = (p: Omit<Prefill, "n">) => { setPrefill((v) => ({ ...p, n: v.n + 1 })); jump("contact"); };
  const s = data.settings;
  const telegram = safeUrl(s.telegram) || safeUrl(config.telegramUrl);
  const email = s.email || config.email;
  const today = new Date().toLocaleDateString("sv-SE");
  const promo = data.promo.enabled && data.promo.text && (!data.promo.until || today <= data.promo.until);
  const admin = data.projects.flatMap((p) => p.images).find((x) => x.includes("graffar-admin"));

  useEffect(() => {
    try { if (!sessionStorage.getItem("neo_visit")) { sessionStorage.setItem("neo_visit", "1"); api("visit", "POST").catch(() => {}); } } catch { /* ок */ }
    // Нижняя панель на телефоне не нужна, пока виден первый экран или форма.
    const watch = (sel: string, set: (v: boolean) => void) => {
      const el = document.querySelector(sel);
      const io = new IntersectionObserver(([e]) => set(e.isIntersecting));
      if (el) io.observe(el);
      return () => io.disconnect();
    };
    const a = watch("#contact", setNear), b = watch("#top", setAtTop);
    return () => { a(); b(); };
  }, []);

  return (<>
    <Intro /><a className="skip" href="#main">К содержимому</a><Header telegram={telegram} />
    <main id="main">
      <section id="top" className="hero wrap">
        <div className="mesh" aria-hidden="true" />
        <div className="glow" aria-hidden="true" />
        <div className="orb" aria-hidden="true" />
        {promo && <a className="promo glass" href="#contact"><Icon n="percent" size={18} /><span>{data.promo.text}{data.promo.until && ` До ${data.promo.until.split("-").reverse().join(".")}.`}</span></a>}
        <Network />
        <p className="idx">NEO DIGITAL STUDIO · Founded by {s.founder}</p>
        <h1>{accented(data.hero.title)}</h1>
        <p className="lead">{data.hero.lead}</p>
        <ul className="badges">{data.hero.badges.map((b) => <li key={b}>{b}</li>)}</ul>
        <div className="cta"><a className="btn" href="#contact">Обсудить проект</a><a className="btn ghost" href="#projects">Смотреть проекты</a></div>
        <p className="sig"><b>CEO {s.founder}</b> — основатель и разработчик</p>
        <CodeWin />
        <span className="scroll" aria-hidden="true">scroll ↓</span>
      </section>

      <section id="problem" className="wrap sec problem-sec">
        <h2>Почему с сайта не пишут</h2>
        <p className="lead">Посетитель решает за секунды. Сравните, что его останавливает и как это решается.</p>
        <Problems />
      </section>

      <Why />

      <section id="services" className="wrap sec">
        <h2>Что я делаю</h2>
        <div className="svcs">{services.map(([t, d, f], i) => (
          <article key={t} className="svc"><i><Icon n={SERVICE_ICONS[i]} size={24} /></i><h3>{t}</h3><p>{d}</p><ul className="tags">{f.map((x) => <li key={x}>{x}</li>)}</ul>
            <button type="button" className="link" onClick={() => ask({ type: t })}>Обсудить <Icon n="arrowRight" size={16} /></button></article>
        ))}</div>
      </section>

      <section id="projects" className="wrap sec">
        <h2>Работы</h2>
        <p className="lead">Откройте карточку и посмотрите экраны. Если формат близок вашему бизнесу — напишите, сделаем похожее.</p>
        <Work projects={data.projects} ask={(p) => ask({ task: `Хочу сайт в духе проекта «${p.title}». Мой бизнес: ` })} />
      </section>

      {asset(admin) && <section className="wrap sec">
        <div className="own glass">
          <div><h2>Сайт, которым вы управляете сами</h2>
            <p className="lead">Админ-панель под ваш бизнес: менять цены и фото можно с телефона, без программиста.</p>
            <ul className="checks">{["Заявки со статусами в одном списке", "Цены, услуги, фото и акции", "Уведомления в Telegram", "Резервная копия в один клик"].map((x) => <li key={x}><Icon n="check" size={18} />{x}</li>)}</ul>
            <button type="button" className="btn" onClick={() => ask({ type: "Веб-приложения", task: "Нужен сайт с админ-панелью. Мой бизнес: " })}>Хочу с админ-панелью</button></div>
          <figure><img src={asset(admin)} alt="Админ-панель студии ГрафФар" loading="lazy" /><figcaption>Админ-панель из проекта ГрафФар</figcaption></figure>
        </div>
      </section>}

      <section id="approach" className="wrap sec">
        <h2>От задачи — к архитектуре и коду</h2>
        <p className="lead">Разбираю бизнес-процесс, проектирую структуру и сценарии, рисую интерфейс и собираю быстрый, поддерживаемый код. Смысл, дизайн и разработка в одних руках.</p>
        <dl className="stats">{stats.map(([n, l], i) => <div key={l}><dt style={{ color: `color-mix(in srgb, ${ringColors[i]}, var(--fg) var(--ink-mix))` }}>{n}</dt><dd>{l}</dd></div>)}</dl>
        <div className="arch">
          <Pipeline />
          <div className="princ">
            <div><h3>Архитектура</h3><p>Сначала структура и сценарии — потом пиксели. Так проще масштабировать.</p></div>
            <div><h3>Скорость</h3><p>Лёгкий стек, без лишнего JS. Цель — быстрая первая отрисовка на мобильном.</p></div>
            <div><h3>Прозрачность</h3><p>Этапы, сроки и объём фиксируем до старта. Правки — по согласованным раундам.</p></div>
            <p className="note">Схема слоёв — ориентир. Конкретная архитектура всегда под задачу.</p>
          </div>
        </div>
        <div className="live glass"><div><h3>Эта страница — живой пример</h3><p>Стекло, анимации, калькулятор, форма и админка собраны так же, как для клиентов: без лишнего веса и с вниманием к деталям.</p>
          <p className="stack">{(["react", "typescript", "vite", "nodedotjs", "telegram"] as const).map((n) => <Icon key={n} n={n} size={26} />)}<span className="sr">React, TypeScript, Vite, Node.js, Telegram</span></p></div><a className="btn" href="#pricing">Узнать стоимость</a></div>
      </section>

      <section id="process" className="wrap sec">
        <h2>Понятный путь от первого разговора до запуска</h2>
        <p className="lead">Сроки и этапы фиксируем до старта. Этапы можно листать.</p>
        <Steps />
      </section>

      <section id="pricing" className="wrap sec">
        <h2>Стоимость без скрытых доплат</h2>
        <p className="lead">Сначала обсуждаем задачу, затем согласуем сумму, сроки и этапы оплаты — до начала работ.</p>
        <div className="plans">{data.plans.map((p, i) => (
          <article key={p.name + i} className={"plan glass" + (p.popular ? " hot" : "")}>
            {p.popular && <span className="flag">Оптимальный выбор</span>}
            <h3>{p.name}</h3><p className="who">{p.who}</p>
            <p className="price">{p.price || "По задаче"}</p>
            {p.term && <p className="term"><Icon n="clock" size={16} />Срок: {p.term}</p>}
            <ul className="checks">{p.include.map((x) => <li key={x}><Icon n="check" size={18} />{x}</li>)}</ul>
            <details><summary>Что не входит и что нужно для расчёта</summary>
              <ul className="checks no">{p.exclude.map((x) => <li key={x}><Icon n="minus" size={18} />{x}</li>)}</ul>
              <p>Нужно для расчёта: {p.need}</p></details>
            <button type="button" className={"btn wide" + (p.popular ? "" : " ghost")} onClick={() => ask({ type: "Пакет " + p.name, task: `Интересует пакет ${p.name}. Мой бизнес: ` })}>Выбрать {p.name}</button>
          </article>
        ))}</div>
        {!!data.extras.length && <div className="extras"><h3>Дополнительно</h3><ul>{data.extras.map((x, i) => <li key={x.name + i}><span>{x.name}</span><b>{x.price || "по запросу"}</b></li>)}</ul></div>}
      </section>

      <section id="calc" className="wrap sec">
        <h2>Посчитайте свой проект за минуту</h2>
        <p className="lead">Выберите, что нужно. Цена и срок меняются сразу, без регистрации.</p>
        <Calculator calc={data.calculator} send={(type, estimate) => ask({ type, estimate, task: "Хочу обсудить проект по расчёту. Мой бизнес: " })} />
      </section>

      <section id="turnkey" className="wrap sec turnkey-section">
        <div className="turnkey-head">
          <div><p className="eyebrow">ОДНА ТОЧКА КОНТАКТА</p><h2>Под ключ — от идеи <em>до первых обращений</em></h2></div>
          <p className="lead">Не нужно собирать отдельно аналитика, дизайнера и разработчика. Я веду проект целиком: обсуждаем задачу в мессенджере или по видеосвязи, согласуем этапы и доводим до запуска.</p>
        </div>
        <div className="turnkey-board">
          <div className="turnkey-flow">
            {[
              ["01", "Погружаюсь в задачу", "Разбираю нишу, аудиторию и то, какое действие должен совершить посетитель.", "search", "На выходе — ясная структура"],
              ["02", "Создаю визуальную систему", "Подбираю направление, сетку, типографику и показываю ключевые экраны до разработки.", "layout", "На выходе — согласованный дизайн"],
              ["03", "Собираю и подключаю", "Разрабатываю сайт, адаптирую интерфейс и подключаю формы, запись или уведомления.", "app", "На выходе — рабочая версия"],
              ["04", "Проверяю и запускаю", "Проверяю телефон и компьютер, исправляю найденное и помогаю опубликовать проект.", "send", "На выходе — сайт готов к обращениям"],
            ].map(([n, title, desc, icon, result]) => (
              <article className="turnkey-step" key={n}>
                <div className="turnkey-step-top"><span>{n}</span><i><Icon n={icon} size={20} /></i></div>
                <h3>{title}</h3><p>{desc}</p>
                <div className="turnkey-result"><Icon n="check" size={15} />{result}</div>
              </article>
            ))}
          </div>
          <aside className="turnkey-aside">
            <span className="turnkey-orbit"><Mark size={34} /></span>
            <p className="eyebrow">БЕЗ ЛИШНИХ ПОСРЕДНИКОВ</p>
            <h3>Один разработчик. Весь процесс под контролем.</h3>
            <p>Вы общаетесь напрямую с человеком, который проектирует, разрабатывает и запускает ваш сайт.</p>
            <ul><li><Icon n="check" size={16} />Один чат и понятные договорённости</li><li><Icon n="check" size={16} />Согласование до начала каждого этапа</li><li><Icon n="check" size={16} />Проверка на реальных размерах экранов</li></ul>
            <a className="btn" href="#contact">Обсудить свой проект <Icon n="arrowUpRight" size={17} /></a>
          </aside>
        </div>
        <div className="turnkey-footer"><span>АНАЛИТИКА</span><i /><span>ДИЗАЙН</span><i /><span>РАЗРАБОТКА</span><i /><span>ЗАПУСК</span><b>От первого сообщения до публикации</b></div>
      </section>

      {!!data.reviews.length && (
        <section id="reviews" className="wrap sec">
          <h2>Отзывы</h2>
          <div className="cols3">
            {data.reviews.map((r, i) => (
              <figure key={i} className="review glass">
                <blockquote>{r.text}</blockquote>
                <figcaption><b>{r.name}</b>{r.role}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <section id="faq" className="wrap sec faqs">
        <h2>Частые вопросы</h2>
        <div className="faq">{data.faq.map((f, i) => <details key={f.q + i} name="faq" open={i === 0}><summary><em className="fq">{String(i + 1).padStart(2, "0")}</em>{f.q}<Icon n="plus" /></summary><p>{f.a}</p></details>)}</div>
      </section>

      <section id="contact" className="wrap sec contact">
        <div>
          <h2>Есть задача? Давайте превратим её в работающий продукт</h2>
          <p className="lead">Расскажите, что нужно создать или улучшить. Обсудим решение, объём работ и дальнейшие шаги.</p>
          <ul className="direct">
            {telegram && <li><a className="btn lg" href={telegram} target="_blank" rel="noopener noreferrer"><Icon n="telegram" />Написать в Telegram</a></li>}
            {s.phone && <li><a href={"tel:" + s.phone.replace(/[^+\d]/g, "")}><Icon n="phone" />{s.phone}</a></li>}
            {email && <li><a href={"mailto:" + email}><Icon n="mail" />{email}</a></li>}
            {s.hours && <li><span><Icon n="clock" />{s.hours}</span></li>}
          </ul>
        </div>
        <Contact data={data} prefill={prefill} telegram={telegram} />
      </section>
    </main>
    <footer className="ftr"><div className="wrap fgrid">
      <div><Logo /><p>Независимая цифровая студия. CEO {s.founder}.</p></div>
      <nav aria-label="Разделы"><h4>Разделы</h4>{nav.map(([id, l]) => <a key={id} href={"#" + id}>{l}</a>)}<a href="#faq">Вопросы</a></nav>
      <nav aria-label="Услуги"><h4>Услуги</h4>{services.slice(0, 4).map(([t]) => <a key={t} href="#services">{t}</a>)}</nav>
      <nav aria-label="Контакты"><h4>Контакты</h4><a href="#contact">Оставить заявку</a>{telegram && <a href={telegram} target="_blank" rel="noopener noreferrer">Telegram</a>}{email && <a href={"mailto:" + email}>{email}</a>}<a href="#privacy">Политика конфиденциальности</a></nav>
      <p className="copy">© {new Date().getFullYear()} {s.brand}</p></div></footer>
    <div className={"dock glass" + (near || atTop ? " hide" : "")}><button type="button" className="btn" onClick={() => jump("calc")}><Icon n="calculator" size={18} />Рассчитать</button>
      {telegram ? <a className="btn ghost" href={telegram} target="_blank" rel="noopener noreferrer"><Icon n="telegram" size={18} />Написать</a> : <a className="btn ghost" href="#contact">Заявка</a>}</div>
    {privacy && <Privacy data={data} />}
  </>);
}
