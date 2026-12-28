import { useCallback, useEffect, useRef, useState } from "react";
import Mark from "@/components/Mark";
import { reveal } from "@/lib/reveal";
import { useSeen } from "@/lib/useSeen";
import { ShieldScene } from "@/components/scenes";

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
  const [asked, setAsked] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [text, setText] = useState("");
  const [done, setDone] = useState(false);
  const run = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const seen = useSeen(box, 0.5);

  const ask = useCallback(async (i: number) => {
    const id = ++run.current;
    const alive = () => run.current === id;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, still ? 0 : ms));
    const item = ITEMS[i];
    setN(i);
    setAsked(id);
    setPhase("ask");
    setText("");
    setDone(false);
    await wait(600);
    if (!alive()) return;
    setPhase("gate");
    await wait(750);
    if (!alive()) return;
    setPhase(item.scores ? "passed" : "blocked");
    await wait(1100);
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

  return (
    <>
      <div ref={box} role="img" aria-label="A question flies at a shield around the research papers" className="show-scene">
        <ShieldScene phase={phase} n={n} id={asked} />
      </div>
      <div className="show-panel" {...reveal("up", 3)}>
      <p className="text-sm transition-colors duration-300" style={{ color: blocked ? "var(--fault)" : phase === "passed" ? "var(--accent)" : "var(--text-muted)" }}>
        {(blocked || phase === "passed") && <Mark ok={!blocked} />}
        {blocked ? "Off topic, so the guardrail stops it" : phase === "passed" ? "On topic, so it reaches the papers" : "Checking the question…"}
      </p>

      <p className="text-xl font-semibold font-[family-name:var(--serif)] mt-3">{ITEMS[n].q}</p>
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
                  <span
                    key={i}
                    className="h-3 flex-1 rounded-[1px]"
                    style={{
                      background: done && i < score ? "var(--accent)" : "var(--border-hover)",
                      transition: `background-color 0.15s ${done ? i * 0.05 : 0}s`,
                    }}
                  />
                ))}
              </dd>
            </div>
          ))}
      </dl>

      <div className="flex flex-col items-start mt-4">
        {ITEMS.map((x, i) => (
          <button key={x.q} type="button" aria-pressed={i === n} onClick={() => ask(i)} className="suggestion">
            {x.q}
          </button>
        ))}
      </div>
      <p className="text-xs mt-3 text-[var(--text-muted)]">Sample questions, answers and scores.</p>
      </div>
    </>
  );
}
