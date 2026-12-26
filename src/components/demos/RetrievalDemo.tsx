import { useCallback, useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { useCanvas } from "@/lib/useCanvas";

/*
 * A ring of documents. Ask something and the matching pages come forward,
 * then each claim in the answer is checked against them.
 * A claim without a `source` is one the check throws out.
 */
interface Claim {
  text: string;
  source?: string;
}
const QUESTIONS: { q: string; claims: Claim[] }[] = [
  {
    q: "What is RAG?",
    claims: [
      { text: "It pairs a language model with a search index, so answers can draw on real documents.", source: "Retrieval-Augmented Generation" },
      { text: "It never makes mistakes." },
      { text: "The search can match by meaning, not just by shared words.", source: "Dense Passage Retrieval" },
    ],
  },
  {
    q: "How do transformers read?",
    claims: [
      { text: "They use attention instead of recurrence, so they can look at every word at once.", source: "Attention Is All You Need" },
      { text: "They only work on short sentences." },
      { text: "BERT uses the context on both sides of a word.", source: "BERT" },
    ],
  },
  {
    q: "Why does BERT hide words?",
    claims: [
      { text: "It masks 15% of the words and learns by predicting them.", source: "BERT" },
      { text: "Changing which words are hidden during training helps further.", source: "RoBERTa" },
      { text: "It was trained on the entire internet." },
    ],
  },
];

const PAGES = 18;
const PW = 0.66;
const PH = 0.9;
const LINES = 8;

type Status = "writing" | "checking" | "kept" | "removed";
interface Shown {
  text: string;
  status: Status;
}

const sourcesOf = (i: number) => QUESTIONS[i].claims.flatMap((c) => (c.source ? [c.source] : []));

export default function RetrievalDemo() {
  const [picked, setPicked] = useState(0);
  const [phase, setPhase] = useState<"idle" | "search" | "answer" | "done">("idle");
  const [shown, setShown] = useState<Shown[]>([]);
  const [focus, setFocus] = useState<string | null>(null);
  const run = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { once: true, amount: 0.45 });

  const scene = useRef({
    rot: 0,
    spin: 0.18,
    drag: null as number | null,
    first: 0,
    still: false,
    pages: Array.from({ length: PAGES }, (_, i) => ({
      out: 0,
      lift: 0,
      slot: 0,
      title: "",
      widths: Array.from({ length: LINES }, (_, l) => 0.55 + (((i * 37 + l * 53) % 41) / 41) * 0.45),
    })),
  });

  const ask = useCallback(async (i: number) => {
    const id = ++run.current;
    const s = scene.current;
    s.still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, s.still ? 0 : ms));
    const alive = () => run.current === id;

    setPicked(i);
    setShown([]);
    setFocus(null);
    setPhase("search");
    await wait(1300);
    if (!alive()) return;

    // Bring out whichever pages are nearest the front of the ring.
    const front = s.pages
      .map((_, n) => ({ n, z: Math.cos((n / PAGES) * Math.PI * 2 + s.rot) }))
      .sort((a, b) => b.z - a.z);
    const titles = sourcesOf(i);
    s.pages.forEach((p) => (p.title = ""));
    titles.forEach((title, slot) => {
      const p = s.pages[front[slot].n];
      p.title = title;
      p.slot = slot - (titles.length - 1) / 2;
    });
    setPhase("answer");
    await wait(750);

    let done: Shown[] = [];
    for (const claim of QUESTIONS[i].claims) {
      const words = claim.text.split(" ");
      setFocus(claim.source ?? null);
      for (let w = s.still ? words.length : 1; w <= words.length; w++) {
        if (!alive()) return;
        setShown([...done, { text: words.slice(0, w).join(" "), status: "writing" }]);
        await wait(55);
      }
      if (!alive()) return;
      setShown([...done, { text: claim.text, status: "checking" }]);
      await wait(650);
      if (!alive()) return;
      done = [...done, { text: claim.text, status: claim.source ? "kept" : "removed" }];
      setShown(done);
      await wait(claim.source ? 250 : 800);
    }
    if (!alive()) return;
    setFocus(null);
    setPhase("done");
  }, []);

  useEffect(() => {
    if (seen && run.current === 0) ask(0);
  }, [seen, ask]);

  useEffect(
    () => () => {
      run.current++;
    },
    []
  );

  const ref = useCanvas((ctx, w, h, t, dt) => {
    const s = scene.current;
    const out = phase === "answer" || phase === "done";
    const speed = phase === "search" ? 5.5 : out ? 0.06 : 0.18;
    s.spin += (speed - s.spin) * Math.min(1, dt * 3.5);
    if (!s.still && s.drag === null) s.rot += s.spin * dt;

    const unit = Math.min(w / 4.3, h / 2.2);
    const tilt = 0.3;
    const project = (x: number, y: number, z: number): [number, number] => {
      const y2 = y * Math.cos(tilt) - z * Math.sin(tilt);
      const z2 = y * Math.sin(tilt) + z * Math.cos(tilt);
      const k = 4.6 / (4.6 - z2);
      return [w / 2 + x * k * unit, h * 0.44 - y2 * k * unit];
    };

    const ease = s.still ? 1 : Math.min(1, dt * 5);
    const posed = s.pages.map((p, n) => {
      const isOut = out && p.title !== "";
      p.out += ((isOut ? 1 : 0) - p.out) * ease;
      p.lift += ((isOut && focus === p.title ? 1 : 0) - p.lift) * ease;
      const a = (n / PAGES) * Math.PI * 2 + s.rot;
      const o = p.out * p.out * (3 - 2 * p.out);
      // Keep yaw in -PI..PI so pages turn the short way round.
      const yaw = Math.atan2(Math.sin(a), Math.cos(a)) * (1 - o) - p.slot * 0.22 * o;
      const grow = 1 + o * 0.12 + p.lift * 0.12;
      return {
        p,
        o,
        yaw,
        grow,
        x: Math.sin(a) * 1.62 * (1 - o) + p.slot * 1.02 * o,
        y: (s.still ? 0 : Math.sin(t * 1.1 + n) * 0.025) + o * 0.4 + p.lift * 0.04,
        z: Math.cos(a) * 1.62 * (1 - o) + 1.35 * o,
      };
    });
    posed.sort((a, b) => a.o - b.o || a.z - b.z);
    posed.sort((a, b) => (a.o > 0.3 || b.o > 0.3 ? a.o - b.o : a.z - b.z));

    for (const { p, o, yaw, grow, x, y, z } of posed) {
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      // u and v run 0..1 across and down the page.
      const at = (u: number, v: number) => {
        const lx = (u - 0.5) * PW * grow;
        return project(x + lx * cy, y + (0.5 - v) * PH * grow, z - lx * sy);
      };
      const depth = Math.max(0, Math.min(1, (z + 1.7) / 3.4));
      const dim = out ? 0.3 : 1;
      const back = cy < 0;

      ctx.globalAlpha = Math.max(o, (0.18 + depth * 0.82) * dim);
      const paper = Math.round(20 + o * 217);
      ctx.fillStyle = `rgb(${paper},${paper},${paper})`;
      ctx.strokeStyle = o > 0.5 ? "rgba(52,211,153,0.9)" : "#4a4a4a";
      ctx.lineWidth = 1;
      ctx.beginPath();
      [at(0, 0), at(1, 0), at(1, 1), at(0, 1)].forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.closePath();
      if (o > 0.05) {
        ctx.shadowColor = `rgba(52,211,153,${0.25 * o + 0.45 * p.lift})`;
        ctx.shadowBlur = 18;
      }
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.stroke();
      if (back && o < 0.5) continue;

      const startLine = o > 0.5 ? 3 : 0;
      for (let l = startLine; l < LINES; l++) {
        const v = 0.13 + l * 0.105;
        const hit = o > 0.5 && (l === 4 || l === 5);
        const [x1, y1] = at(0.12, v);
        const [x2, y2] = at(0.12 + 0.76 * p.widths[l], v);
        ctx.lineWidth = Math.max(1, unit * (hit ? 0.05 : 0.022));
        ctx.strokeStyle = hit ? "#10b981" : o > 0.5 ? "#a8a8a8" : l === 0 ? "#8a8a8a" : "#484848";
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      if (o > 0.5) {
        const [ox, oy] = at(0.12, 0.08);
        const [rx, ry] = at(0.9, 0.08);
        const width = Math.hypot(rx - ox, ry - oy);
        const size = Math.max(8, unit * 0.088);
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(Math.atan2(ry - oy, rx - ox));
        ctx.globalAlpha = (o - 0.5) * 2;
        ctx.fillStyle = "#0a0a0a";
        ctx.font = `650 ${size}px "Familjen Grotesk Variable", sans-serif`;
        ctx.textBaseline = "top";
        let line = "";
        let row = 0;
        for (const word of p.title.split(/(?<=-)| /)) {
          const joined = line && !line.endsWith("-") ? `${line} ${word}` : line + word;
          if (line && ctx.measureText(joined).width > width) {
            ctx.fillText(line, 0, row++ * size * 1.08);
            line = word;
          } else line = joined;
        }
        ctx.fillText(line, 0, row * size * 1.08);
        ctx.restore();
      }

      // Text streaming from the page into the answer below.
      if (p.lift > 0.05 && phase === "answer" && !s.still) {
        const [sx, sy2] = at(0.5, 0.62);
        ctx.fillStyle = "#34d399";
        for (let i = 0; i < 26; i++) {
          const k = (t * 0.9 + i / 26) % 1;
          const spread = Math.sin(i * 12.9) * w * 0.32 * k * k;
          ctx.globalAlpha = p.lift * Math.sin(Math.PI * k) * 0.9;
          ctx.fillRect(sx + (w / 2 - sx) * k * k + spread, sy2 + (h - sy2) * k * k, 5, 1.5);
        }
      }
    }
    ctx.globalAlpha = 1;
  });

  const { claims } = QUESTIONS[picked];

  return (
    <div ref={box} className="card overflow-hidden">
      <canvas
        ref={ref}
        className="block w-full h-[250px] sm:h-[290px] cursor-grab active:cursor-grabbing"
        style={{ touchAction: "pan-y" }}
        role="img"
        aria-label="A ring of documents. The ones that answer the question come forward"
        onPointerDown={(e) => {
          scene.current.drag = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const s = scene.current;
          if (s.drag === null) return;
          s.rot += (e.clientX - s.drag) * 0.009;
          s.drag = e.clientX;
        }}
        onPointerUp={() => (scene.current.drag = null)}
        onPointerCancel={() => (scene.current.drag = null)}
      />

      <div className="px-5 pb-5 sm:px-6 sm:pb-6">
        <p className="text-lg font-semibold tracking-tight mb-2">{QUESTIONS[picked].q}</p>
        <div className="min-h-[184px] sm:min-h-[132px] text-[15px] leading-relaxed" aria-live="polite" aria-busy={phase !== "done"}>
          {phase === "search" && <p style={{ color: "var(--text-muted)" }}>Searching the documents…</p>}
          {shown.map((c, i) => {
            const source = claims[i]?.source;
            if (c.status === "removed")
              return (
                <p key={i} className="mb-1.5" style={{ color: "var(--text-muted)" }}>
                  <s className="decoration-[#f87171]">{c.text}</s>{" "}
                  <span className="text-[13px] whitespace-nowrap text-[#f87171]">No source, removed</span>
                </p>
              );
            return (
              <button
                key={i}
                type="button"
                disabled={phase !== "done" || !source}
                aria-pressed={focus === source && phase === "done"}
                onClick={() => setFocus(focus === source ? null : source ?? null)}
                className="claim"
              >
                {c.text}{" "}
                {c.status === "checking" && <span className="text-[13px] text-[var(--text-muted)]">Checking…</span>}
                {c.status === "kept" && <span className="text-[13px] text-[var(--accent)]">{source}</span>}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2 mt-4">
          {QUESTIONS.map((x, i) => (
            <button key={x.q} type="button" className="pill" aria-pressed={i === picked} onClick={() => ask(i)}>
              {x.q}
            </button>
          ))}
        </div>
        <p className="text-xs mt-4" style={{ color: "var(--text-muted)" }}>
          Tap a sentence to see its page, or drag the ring to spin it. Sample answers.
        </p>
      </div>
    </div>
  );
}
