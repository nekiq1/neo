import { useEffect, useRef } from "react";

/** Фон: нейронная сеть из точек и связей. Реагирует на курсор, уважает reduced-motion. */
export default function NeuralBg() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const ctx = cv.getContext("2d"); if (!ctx) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rgb = "46,230,168";
    let w = 0, h = 0, raf = 0, nodes: { x: number; y: number; vx: number; vy: number }[] = [];
    const m = { x: -999, y: -999 };
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      w = innerWidth; h = innerHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(80, (w * h) / (w < 700 ? 14000 : 20000)));
      nodes = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35 }));
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const D = w < 700 ? 110 : 150;
      for (const a of nodes) {
        if (!still) { a.x += a.vx; a.y += a.vy; if (a.x < 0 || a.x > w) a.vx *= -1; if (a.y < 0 || a.y > h) a.vy *= -1; }
        const dx = a.x - m.x, dy = a.y - m.y, md = dx * dx + dy * dy;
        if (md < 14400 && !still) { a.x += dx * 0.004; a.y += dy * 0.004; }
      }
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < D) { ctx.strokeStyle = `rgba(${rgb},${(1 - d / D) * 0.35})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
        }
        ctx.fillStyle = `rgba(${rgb},.7)`; ctx.beginPath(); ctx.arc(a.x, a.y, 1.8, 0, 6.3); ctx.fill();
      }
      if (!still) raf = requestAnimationFrame(draw);
    };
    const onMove = (e: PointerEvent) => { m.x = e.clientX; m.y = e.clientY; };
    const onVis = () => { cancelAnimationFrame(raf); if (!document.hidden && !still) raf = requestAnimationFrame(draw); };
    resize(); draw();
    addEventListener("resize", resize); addEventListener("pointermove", onMove, { passive: true }); document.addEventListener("visibilitychange", onVis);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", resize); removeEventListener("pointermove", onMove); document.removeEventListener("visibilitychange", onVis); };
  }, []);
  return <canvas ref={ref} className="neural" aria-hidden="true" />;
}
