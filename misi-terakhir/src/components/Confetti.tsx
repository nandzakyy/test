"use client";
import { useEffect, useRef } from "react";

/** Paper scraps, like torn calendar pages. Skipped when motion is reduced. */
export function Confetti({ colors }: { colors: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const palette = colors.join();
  useEffect(() => {
    const el = ref.current;
    const c = el?.getContext("2d");
    if (!el || !c || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const list = palette.split(",");
    const w = (el.width = window.innerWidth);
    const h = (el.height = window.innerHeight);
    const bits = Array.from({ length: 110 }, (_, i) => ({
      x: Math.random() * w, y: -Math.random() * h * 0.7, vy: 2 + Math.random() * 3, sway: Math.random() * 6,
      s: 6 + Math.random() * 11, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.18, c: list[i % list.length],
    }));
    let raf = 0;
    const step = () => {
      c.clearRect(0, 0, w, h);
      let alive = false;
      for (const b of bits) {
        b.y += b.vy;
        b.r += b.vr;
        if (b.y < h + 20) alive = true;
        c.save();
        c.translate(b.x + Math.sin(b.y / 45 + b.sway) * 18, b.y);
        c.rotate(b.r);
        c.scale(1, Math.cos(b.r * 2));
        c.fillStyle = b.c;
        c.fillRect(-b.s / 2, -b.s / 2, b.s, b.s * 1.25);
        c.restore();
      }
      if (alive) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [palette]);
  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-50" aria-hidden />;
}
