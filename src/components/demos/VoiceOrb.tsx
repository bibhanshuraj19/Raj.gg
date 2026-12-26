import { useEffect, useMemo, useRef, useState } from "react";
import { useCanvas } from "@/lib/useCanvas";

const STATES = [
  { label: "Listening", amp: 0.05, freq: 2.2, speed: 1.1, spin: 0.15 },
  { label: "Thinking", amp: 0.025, freq: 5, speed: 2.6, spin: 0.75 },
  { label: "Speaking", amp: 0.17, freq: 3, speed: 3.6, spin: 0.25 },
];
const COUNT = 900;

/** A sphere of points that moves like a voice agent: listening, thinking, speaking. */
export default function VoiceOrb() {
  const [state, setState] = useState(0);
  const cur = useRef({ ...STATES[0], phase: 0, angle: 0, tiltX: 0, tiltY: 0 });
  const pointer = useRef({ x: 0, y: 0 });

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
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setTimeout(() => setState((s) => (s + 1) % STATES.length), 4200);
    return () => clearTimeout(id);
  }, [state]);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: (e.clientY / window.innerHeight) * 2 - 1,
      };
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  const moving = useRef(true);
  useEffect(() => {
    moving.current = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const ref = useCanvas((ctx, w, h, _t, dt) => {
    const c = cur.current;
    const target = STATES[state];
    const k = Math.min(1, dt * 3);
    c.amp += (target.amp - c.amp) * k;
    c.freq += (target.freq - c.freq) * k;
    c.speed += (target.speed - c.speed) * k;
    c.spin += (target.spin - c.spin) * k;
    if (moving.current) {
      c.phase += c.speed * dt;
      c.angle += c.spin * dt;
      c.tiltX += (pointer.current.y * 0.4 - c.tiltX) * k;
      c.tiltY += (pointer.current.x * 0.6 - c.tiltY) * k;
    }

    const R = Math.min(w, h) * 0.37;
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
      const size = 0.7 + depth * 1.5;
      ctx.globalAlpha = 0.08 + depth * depth * 0.85;
      ctx.fillStyle = wave > 0.55 ? "#34d399" : "#ededed";
      ctx.fillRect(w / 2 + x * R * scale - size / 2, h / 2 + y * R * scale - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
  });

  return (
    <button
      type="button"
      onClick={() => setState((s) => (s + 1) % STATES.length)}
      aria-label="Animated voice orb. Tap to change what it is doing"
      className="block w-full max-w-[420px] mx-auto rounded-2xl"
    >
      <canvas ref={ref} className="block w-full aspect-square" aria-hidden />
      <span className="flex justify-center gap-5 text-[13px]" aria-hidden>
        {STATES.map((s, i) => (
          <span
            key={s.label}
            className="transition-colors duration-500"
            style={{ color: i === state ? "var(--accent)" : "var(--text-muted)" }}
          >
            {s.label}
          </span>
        ))}
      </span>
    </button>
  );
}
