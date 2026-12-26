import { useMemo, useRef, useState } from "react";
import { useCanvas } from "@/lib/useCanvas";

/** Passages as dots. Tap to place a question and see which passages are closest. */
export default function RetrievalDemo() {
  const [k, setK] = useState(4);
  const query = useRef({ x: 0.62, y: 0.42, tx: 0.62, ty: 0.42 });

  const docs = useMemo(() => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const centers = [[0.2, 0.3], [0.5, 0.7], [0.72, 0.3], [0.86, 0.72], [0.3, 0.78]];
    return Array.from({ length: 110 }, (_, i) => {
      const [cx, cy] = centers[i % centers.length];
      return {
        x: Math.min(0.97, Math.max(0.03, cx + (rnd() + rnd() - 1) * 0.24)),
        y: Math.min(0.94, Math.max(0.06, cy + (rnd() + rnd() - 1) * 0.34)),
        p: rnd() * 6.28,
        glow: 0,
      };
    });
  }, []);

  const ref = useCanvas((ctx, w, h, t, dt) => {
    const q = query.current;
    const ease = Math.min(1, dt * 7);
    q.x += (q.tx - q.x) * ease;
    q.y += (q.ty - q.y) * ease;
    const qx = q.x * w;
    const qy = q.y * h;

    const placed = docs.map((d) => {
      const x = d.x * w + Math.sin(t * 0.6 + d.p) * 3;
      const y = d.y * h + Math.cos(t * 0.5 + d.p) * 3;
      return { d, x, y, dist: Math.hypot(x - qx, y - qy) };
    });
    placed.sort((a, b) => a.dist - b.dist);

    placed.forEach(({ d, x, y }, i) => {
      d.glow += ((i < k ? 1 : 0) - d.glow) * ease;
      if (d.glow > 0.02) {
        ctx.strokeStyle = `rgba(52,211,153,${d.glow * 0.55})`;
        ctx.beginPath();
        ctx.moveTo(qx, qy);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      ctx.fillStyle = d.glow > 0.5 ? "#34d399" : "#5c5c5c";
      ctx.beginPath();
      ctx.arc(x, y, 2 + d.glow * 1.8, 0, 7);
      ctx.fill();
    });
    ctx.fillStyle = "#ededed";
    ctx.beginPath();
    ctx.arc(qx, qy, 5.5, 0, 7);
    ctx.fill();
  });

  const place = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    query.current.tx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    query.current.ty = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
  };

  return (
    <div className="card p-5">
      <canvas
        ref={ref}
        className="block w-full h-52 cursor-crosshair"
        role="img"
        aria-label={`Map of document passages. A question links to its ${k} closest passages`}
        onPointerDown={place}
        onPointerMove={(e) => e.pointerType === "mouse" && place(e)}
      />
      <label className="flex items-center gap-4 mt-4 text-sm" style={{ color: "var(--text-secondary)" }}>
        <span className="whitespace-nowrap tabular-nums w-24">{k === 1 ? "1 passage" : `${k} passages`}</span>
        <input
          type="range"
          min={1}
          max={10}
          value={k}
          onChange={(e) => setK(+e.target.value)}
          className="slider"
          aria-label="Passages to retrieve"
        />
      </label>
      <p className="text-xs mt-3" style={{ color: "var(--text-muted)" }}>
        Try it: tap the map to ask from somewhere else.
      </p>
    </div>
  );
}
