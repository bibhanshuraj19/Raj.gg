import { useEffect, useMemo, useRef } from "react";
import { useCanvas } from "@/lib/useCanvas";

export type OrbState = "idle" | "listening" | "thinking" | "speaking";

const LOOK: Record<OrbState, { amp: number; freq: number; speed: number; spin: number; tint: number }> = {
  idle: { amp: 0.03, freq: 2, speed: 0.7, spin: 0.1, tint: 0.75 },
  listening: { amp: 0.09, freq: 2.4, speed: 2.4, spin: 0.15, tint: 0.35 },
  thinking: { amp: 0.03, freq: 5, speed: 2.6, spin: 1.1, tint: 0.6 },
  speaking: { amp: 0.17, freq: 3, speed: 4.2, spin: 0.25, tint: 0.3 },
};
const COUNT = 900;

/** A sphere of points that shows what the assistant is doing. */
export default function VoiceOrb({ state }: { state: OrbState }) {
  const cur = useRef({ ...LOOK.idle, phase: 0, angle: 0, tiltX: 0, tiltY: 0 });
  const pointer = useRef({ x: 0, y: 0 });
  const moving = useRef(true);

  const points = useMemo(
    () =>
      Array.from({ length: COUNT }, (_, i) => {
        const y = 1 - (2 * (i + 0.5)) / COUNT;
        const r = Math.sqrt(1 - y * y);
        const a = i * Math.PI * (3 - Math.sqrt(5));
        return [Math.cos(a) * r, y, Math.sin(a) * r];
      }),
    []
  );

  useEffect(() => {
    moving.current = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const move = (e: PointerEvent) => {
      pointer.current = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: (e.clientY / window.innerHeight) * 2 - 1,
      };
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  const ref = useCanvas((ctx, w, h, _t, dt) => {
    const c = cur.current;
    const target = LOOK[state];
    const k = Math.min(1, dt * 4);
    c.amp += (target.amp - c.amp) * k;
    c.freq += (target.freq - c.freq) * k;
    c.speed += (target.speed - c.speed) * k;
    c.spin += (target.spin - c.spin) * k;
    c.tint += (target.tint - c.tint) * k;
    if (moving.current) {
      c.phase += c.speed * dt;
      c.angle += c.spin * dt;
      c.tiltX += (pointer.current.y * 0.4 - c.tiltX) * k;
      c.tiltY += (pointer.current.x * 0.6 - c.tiltY) * k;
    }

    const R = Math.min(w, h) * 0.39;
    const ca = Math.cos(c.angle + c.tiltY);
    const sa = Math.sin(c.angle + c.tiltY);
    const cb = Math.cos(c.tiltX + 0.25);
    const sb = Math.sin(c.tiltX + 0.25);

    for (const [px, py, pz] of points) {
      const wave =
        Math.sin(py * c.freq * 2 + c.phase) * 0.6 +
        Math.sin(px * c.freq + c.phase * 1.3) * Math.cos(pz * c.freq - c.phase * 0.7);
      const r = 1 + wave * c.amp;
      const x = (px * ca + pz * sa) * r;
      const z0 = (pz * ca - px * sa) * r;
      const y = py * r * cb - z0 * sb;
      const z = py * r * sb + z0 * cb;
      const scale = 1 / (1.35 - z * 0.35);
      const depth = Math.max(0, Math.min(1, (z + 1.1) / 2.2));
      const size = 0.7 + depth * 1.6;
      ctx.globalAlpha = 0.08 + depth * depth * 0.85;
      ctx.fillStyle = wave > c.tint ? "#34d399" : "#ededed";
      ctx.fillRect(w / 2 + x * R * scale - size / 2, h / 2 + y * R * scale - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
  });

  return <canvas ref={ref} className="block w-full h-full" aria-hidden />;
}
