import { useEffect, useRef } from "react";

// Нейросетевой фон первого экрана: [x, y, радиус] в поле 345×230.
const NODES = [[96, 47, 4], [258, 21, 4], [167, 70, 4], [326, 75, 4], [22, 112, 6], [70, 129, 3.5], [250, 111, 6], [85, 178, 4], [144, 163, 2.5], [179, 163, 4], [313, 163, 4], [260, 205, 4]];
// [от, до, яркость]
const EDGES = [[0, 2, .45], [2, 1, .6], [2, 6, .6], [2, 7, .6], [0, 9, .35], [7, 9, .55], [9, 6, .25], [9, 11, .4], [10, 11, .25]];

export default function Network() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = { x: -999, y: -999 };
    let frame = 0;
    let visible = true;
    let last = 0;
    const step = window.matchMedia("(hover: none)").matches ? 48 : 32; // реже на телефоне
    const draw = (ms: number) => {
      const w = canvas.clientWidth;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // запас по краям, чтобы свечение не обрезалось
      if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round((w * 230 / 345) * dpr); }
      const k = canvas.width / 345;
      g.setTransform(k, 0, 0, k, 0, 0);
      g.clearRect(0, 0, 345, 230);
      const t = still ? 0 : ms / 1000;
      const pts = NODES.map(([x, y, r], i) => {
        let px = x + Math.sin(t * .7 + i * 1.7) * 4;
        let py = y + Math.cos(t * .55 + i * 2.3) * 4;
        const dist = Math.hypot(mouse.x - px, mouse.y - py);
        const near = Math.max(0, 1 - dist / 90); // узлы тянутся к курсору
        px += (mouse.x - px) * near * .18; py += (mouse.y - py) * near * .18;
        return { x: px, y: py, r, near };
      });
      for (const [a, b, alpha] of EDGES) {
        g.strokeStyle = `rgba(46,230,168,${Math.min(1, alpha + (pts[a].near + pts[b].near) * .3)})`;
        g.lineWidth = 1;
        g.beginPath(); g.moveTo(pts[a].x, pts[a].y); g.lineTo(pts[b].x, pts[b].y); g.stroke();
      }
      // сигналы бегут по связям
      if (!still) EDGES.forEach(([a, b], i) => {
        const p = (t * .32 + i * .37) % 1.8;
        if (p > 1) return;
        g.fillStyle = `rgba(200,255,232,${Math.sin(p * Math.PI)})`;
        g.beginPath(); g.arc(pts[a].x + (pts[b].x - pts[a].x) * p, pts[a].y + (pts[b].y - pts[a].y) * p, 1.8, 0, 7); g.fill();
      });
      pts.forEach((p, i) => {
        const pulse = 1 + Math.sin(t * 1.4 + i) * .18 + p.near * .5;
        if (p.r > 3) {
          const gx = p.x - 6, gy = p.y - 6, gr = 15 * pulse;
          const halo = g.createRadialGradient(gx, gy, 0, gx, gy, gr);
          halo.addColorStop(0, "rgba(46,230,168,.38)"); halo.addColorStop(1, "rgba(46,230,168,0)");
          g.fillStyle = halo; g.beginPath(); g.arc(gx, gy, gr, 0, 7); g.fill();
        }
        g.fillStyle = i % 3 === 1 ? "#7be8c6" : "#2ee6a8";
        g.beginPath(); g.arc(p.x, p.y, p.r + p.near, 0, 7); g.fill();
      });
    };
    const loop = (ms: number) => { if (ms - last >= step) { last = ms; draw(ms); } if (visible) frame = requestAnimationFrame(loop); };
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = ((e.clientX - r.left) / r.width) * 345; mouse.y = ((e.clientY - r.top) / r.height) * 230;
    };
    // вне экрана анимация останавливается и не тратит батарею
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting && !still; cancelAnimationFrame(frame); if (visible) frame = requestAnimationFrame(loop); else draw(0); });
    io.observe(canvas);
    window.addEventListener("pointermove", move, { passive: true });
    return () => { cancelAnimationFrame(frame); io.disconnect(); window.removeEventListener("pointermove", move); };
  }, []);
  return <canvas ref={ref} className="net" aria-hidden="true" />;
}
