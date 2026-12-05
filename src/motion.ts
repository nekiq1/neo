import { useEffect } from "react";
import { animate, inView } from "framer-motion";

const BLOCKS = "main>.sec>h2,main>.sec>.lead,.work,.idea,.svc,.plan,.stats>div,.faq details,.princ>div,.steps li,.problem-grid>*,.own figure,.vs-col,.bt,.journey-step,.calc,.contact>*,.live";

/**
 * Появление блоков при прокрутке (Framer Motion: только opacity + transform, один раз).
 * Пауза CSS-анимаций в секциях вне экрана — меньше нагрев на телефоне.
 */
export function useScrollMotion(dep: unknown) {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const idle = new IntersectionObserver(
      (es) => es.forEach((e) => e.target.classList.toggle("off", !e.isIntersecting)),
      { rootMargin: "40px 0px 40px 0px" }
    );
    document.querySelectorAll("main > .sec").forEach((el) => {
      el.classList.add("on");
      idle.observe(el);
    });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return () => idle.disconnect();
    }
    const waiting: HTMLElement[] = [];
    const stops = Array.from(document.querySelectorAll<HTMLElement>(BLOCKS))
      .filter((el) => !el.dataset.seen)
      .map((el) => {
        const order = Array.prototype.indexOf.call(el.parentElement!.children, el) % 4;
        el.style.opacity = "0";
        waiting.push(el);
        return inView(
          el,
          () => {
            el.dataset.seen = "1";
            el.style.transition = "none";
            animate(
              el,
              { opacity: [0, 1], y: [28, 0], scale: [0.98, 1] },
              { type: "spring", duration: 0.75, bounce: 0.18, delay: order * 0.06 }
            ).then(() => {
              el.style.transition = "";
              // после появления убираем will-change нагрузку
              el.style.willChange = "auto";
            });
          },
          { margin: "0px 0px -6% 0px" }
        );
      });
    return () => {
      idle.disconnect();
      stops.forEach((stop) => stop());
      waiting.forEach((el) => {
        if (!el.dataset.seen) el.style.opacity = "";
      });
    };
  }, [dep]);
}
