import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./icons";

/** Переключатель с «жидкой каплей», которая перетекает к выбранному пункту. */
export function Segmented({ items, value, onChange, label }: { items: { id: string; name: string }[]; value: string; onChange: (id: string) => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ x: 0, w: 0 });
  useLayoutEffect(() => {
    const place = () => {
      const el = ref.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (el) setBox({ x: el.offsetLeft, w: el.offsetWidth });
    };
    place();
    document.fonts?.ready.then(place);
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [value, items.length]);
  return (
    <div className="seg glass" role="group" aria-label={label}>
      <div className="seg-track" ref={ref}>
        <i className="drop" aria-hidden="true" style={{ transform: `translateX(${box.x}px)`, width: box.w }} />
        {items.map((i) => (
          <button type="button" key={i.id} aria-pressed={value === i.id}
            onClick={(e) => { onChange(i.id); e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" }); }}>{i.name}</button>
        ))}
      </div>
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; };
  }, []);
  return (
    <dialog ref={ref} className="modal glass" aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="modal-in">
        <button type="button" className="round modal-x" onClick={onClose} aria-label="Закрыть"><Icon n="x" /></button>
        {children}
      </div>
    </dialog>
  );
}

/** Блик на стекле следует за курсором — один обработчик на всю страницу. */
export function useGlassLight() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = (e.target as Element).closest?.<HTMLElement>(".glass");
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
    };
    document.addEventListener("pointermove", move, { passive: true });
    return () => { cancelAnimationFrame(frame); document.removeEventListener("pointermove", move); };
  }, []);
}

/** Появление блоков при прокрутке; анимации внутри разделов, ушедших с экрана, ставятся на паузу. */
export function useReveal() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const show = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("on"); show.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    const idle = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("off", !e.isIntersecting)));
    document.querySelectorAll("main > .sec").forEach((el) => { el.classList.add("reveal"); show.observe(el); idle.observe(el); });
    document.querySelectorAll(".svc,.plan,.stats>div,.faq details,.princ>div,.steps li,.problem-grid>*,.own figure").forEach((el) => {
      el.classList.add("rv");
      (el as HTMLElement).style.setProperty("--d", `${(Array.prototype.indexOf.call(el.parentElement!.children, el) % 4) * 80}ms`);
      show.observe(el);
    });
    return () => { show.disconnect(); idle.disconnect(); };
  }, []);
}
