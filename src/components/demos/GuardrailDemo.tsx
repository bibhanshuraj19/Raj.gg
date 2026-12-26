import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";

interface Item {
  q: string;
  answer: string;
  /** Sample quality scores out of 10. Left out when the guardrail blocks the question. */
  scores?: Record<"Accuracy" | "Relevance" | "Depth", number>;
}
const ITEMS: Item[] = [
  {
    q: "What does multi-head attention do?",
    answer: "It runs several attention steps side by side, so the model can follow different relationships between words at once.",
    scores: { Accuracy: 9, Relevance: 10, Depth: 7 },
  },
  {
    q: "Why do transformers need positional encoding?",
    answer: "Attention on its own ignores word order, so each word’s position is added to the input.",
    scores: { Accuracy: 10, Relevance: 9, Depth: 6 },
  },
  { q: "Who will win the match tonight?", answer: "I can’t help with that one. Ask me about the research papers." },
];

type Phase = "ask" | "gate" | "passed" | "blocked";

/** Send a question at the guardrail: it gets through to the papers, or bounces off. */
export default function GuardrailDemo() {
  const [n, setN] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [text, setText] = useState("");
  const [done, setDone] = useState(false);
  const run = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { once: true, amount: 0.5 });

  const ask = useCallback(async (i: number) => {
    const id = ++run.current;
    const alive = () => run.current === id;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, still ? 0 : ms));
    const item = ITEMS[i];
    setN(i);
    setPhase("ask");
    setText("");
    setDone(false);
    await wait(350);
    if (!alive()) return;
    setPhase("gate");
    await wait(750);
    if (!alive()) return;
    setPhase(item.scores ? "passed" : "blocked");
    await wait(700);
    const words = item.answer.split(" ");
    for (let w = still ? words.length : 1; w <= words.length; w++) {
      if (!alive()) return;
      setText(words.slice(0, w).join(" "));
      await wait(50);
    }
    if (alive()) setDone(true);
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

  const { scores } = ITEMS[n];
  const blocked = phase === "blocked";
  const left = { ask: "6%", gate: "44%", passed: "94%", blocked: "16%" }[phase];

  return (
    <div ref={box} className="card p-5 sm:p-6">
      <div className="relative h-24" aria-hidden>
        <span className="absolute inset-x-0 top-8 h-px bg-[var(--border-hover)]" />
        {[0, 1, 2, 3, 4].map((i) => (
          <motion.span
            key={i}
            className="absolute left-1/2 w-[3px] h-[9px] -translate-x-1/2 rounded-full"
            style={{ top: 6 + i * 11.5 }}
            animate={{
              backgroundColor: blocked ? "#f87171" : phase === "passed" ? "#34d399" : "#808080",
              // The bars part to let a question through.
              y: phase === "passed" ? (i < 2 ? -9 : i > 2 ? 9 : 0) : 0,
              opacity: phase === "passed" && i === 2 ? 0 : 1,
            }}
            transition={{ duration: 0.25 }}
          />
        ))}
        <motion.span
          className="absolute top-8 w-5 h-5 rounded-full"
          style={{ x: "-50%", y: "-50%" }}
          initial={false}
          animate={{ left, backgroundColor: blocked ? "#f87171" : phase === "passed" ? "#34d399" : "#ededed" }}
          transition={phase === "ask" ? { duration: 0 } : blocked ? { type: "spring", stiffness: 260, damping: 14 } : { duration: 0.6, ease: "easeInOut" }}
        />
        <div className="absolute bottom-0 inset-x-0 flex justify-between text-sm text-[var(--text-muted)]">
          <span>Question</span>
          <span className={blocked ? "text-[#f87171]" : phase === "passed" ? "text-[var(--accent)]" : ""}>
            {blocked ? "Off topic" : phase === "passed" ? "On topic" : "Guardrail"}
          </span>
          <span>Papers</span>
        </div>
      </div>

      <p className="text-lg font-semibold tracking-tight mt-7">{ITEMS[n].q}</p>
      <p className="text-[15px] leading-relaxed mt-2 min-h-[100px] sm:min-h-[52px] text-[var(--text-secondary)]" aria-live="polite" aria-busy={!done}>
        {text}
      </p>

      <dl className="grid grid-cols-3 gap-4 mt-4 h-12">
        {scores &&
          Object.entries(scores).map(([name, score]) => (
            <div key={name}>
              <dt className="text-sm text-[var(--text-muted)]">{name}</dt>
              <dd className="flex gap-[3px] mt-2" aria-label={`${score} out of 10`}>
                {Array.from({ length: 10 }, (_, i) => (
                  <motion.span
                    key={i}
                    className="h-3 flex-1 rounded-[1px]"
                    initial={false}
                    animate={{ backgroundColor: done && i < score ? "#34d399" : "#2e2e2e" }}
                    transition={{ duration: 0.15, delay: done ? i * 0.05 : 0 }}
                  />
                ))}
              </dd>
            </div>
          ))}
      </dl>

      <div className="flex flex-col items-start mt-5 border-t border-[var(--border)] pt-3">
        {ITEMS.map((x, i) => (
          <button key={x.q} type="button" aria-pressed={i === n} onClick={() => ask(i)} className="suggestion aria-pressed:text-[var(--accent)]">
            {x.q}
          </button>
        ))}
      </div>
      <p className="text-xs mt-3 text-[var(--text-muted)]">Sample questions, answers and scores.</p>
    </div>
  );
}
