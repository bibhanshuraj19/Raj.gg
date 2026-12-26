import { useEffect, useRef } from "react";

const STEPS = 72;
const GAP = 6;

/** A divider: three lines raked in sand that part around a pebble, and around the pointer. */
export default function RakedLine({ at = 0.5 }: { at?: number }) {
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const paths = Array.from(el.querySelectorAll("path"));
    const pebble = el.querySelector("ellipse")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0;
    let x = 0;
    let lift = 0;
    let want = 0;
    let side = 1;
    let raf = 0;

    const draw = () => {
      const stone = w * at;
      paths.forEach((p, i) => {
        const row = i - 1;
        let d = "";
        for (let s = 0; s <= STEPS; s++) {
          const px = (s / STEPS) * w;
          const near = Math.exp(-(((px - stone) / 17) ** 2));
          const hand = Math.exp(-(((px - x) / 62) ** 2)) * lift;
          // Lines above the pebble rise over it, lines below dip under it.
          const y = 20 + row * GAP + (row === 0 ? near * -7.5 : row * near * 6.5) - hand * side * (11 - Math.abs(row) * 2.5);
          d += `${s ? "L" : "M"}${px.toFixed(1)} ${y.toFixed(2)}`;
        }
        p.setAttribute("d", d);
      });
    };
    const loop = () => {
      lift += (want - lift) * 0.14;
      draw();
      raf = Math.abs(want - lift) > 0.004 ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => {
      if (!raf && !still.matches) raf = requestAnimationFrame(loop);
    };
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      const far = e.clientY - (b.top + b.height / 2);
      const next = Math.abs(far) < 46 ? 1 - Math.abs(far) / 46 : 0;
      if (!next && !want) return;
      x = e.clientX - b.left;
      if (lift < 0.05) side = far > 0 ? 1 : -1;
      want = next;
      wake();
      if (next) draw();
    };
    const size = new ResizeObserver(() => {
      w = el.clientWidth;
      pebble.setAttribute("cx", String(w * at));
      draw();
    });
    size.observe(el);
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      size.disconnect();
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, [at]);

  return (
    <svg ref={svg} aria-hidden className="raked-line" data-reveal>
      <path />
      <path />
      <path />
      <ellipse cy="20" rx="7.5" ry="4.6" />
    </svg>
  );
}
