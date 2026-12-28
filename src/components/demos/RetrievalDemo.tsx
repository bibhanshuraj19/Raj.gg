import { useCallback, useEffect, useRef, useState } from "react";
import Mark from "@/components/Mark";
import { reveal } from "@/lib/reveal";
import { useSeen } from "@/lib/useSeen";
import { LibraryScene } from "@/components/scenes";

/*
 * A spiral of documents. Ask something and the matching pages come forward,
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

type Status = "writing" | "checking" | "kept" | "removed";
interface Shown {
  text: string;
  status: Status;
}

const titles = QUESTIONS.map((x) => x.claims.flatMap((c) => (c.source ? [c.source] : [])));

export default function RetrievalDemo() {
  const [picked, setPicked] = useState(0);
  const [phase, setPhase] = useState<"idle" | "search" | "answer" | "done">("idle");
  const [shown, setShown] = useState<Shown[]>([]);
  const [focus, setFocus] = useState<string | null>(null);
  const run = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const seen = useSeen(box, 0.45);

  const ask = useCallback(async (i: number) => {
    const id = ++run.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, still ? 0 : ms));
    const alive = () => run.current === id;

    setPicked(i);
    setShown([]);
    setFocus(null);
    setPhase("search");
    await wait(1500);
    if (!alive()) return;

    setPhase("answer");
    await wait(900);

    let done: Shown[] = [];
    for (const claim of QUESTIONS[i].claims) {
      const words = claim.text.split(" ");
      setFocus(claim.source ?? null);
      for (let w = still ? words.length : 1; w <= words.length; w++) {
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

  const { claims } = QUESTIONS[picked];

  return (
    <>
      <div ref={box} role="img" aria-label="A spiral of documents. The ones that answer the question come forward" className="show-scene">
        <LibraryScene phase={phase} titles={titles[picked]} focus={focus} />
      </div>

      <div className="show-panel" {...reveal("up", 3)}>
        <p className="text-xl font-semibold font-[family-name:var(--serif)] mb-2">{QUESTIONS[picked].q}</p>
        <div className="min-h-[184px] sm:min-h-[132px] text-[15px] leading-relaxed" aria-live="polite" aria-busy={phase !== "done"}>
          {phase === "search" && <p style={{ color: "var(--text-muted)" }}>Searching the documents…</p>}
          {shown.map((c, i) => {
            const source = claims[i]?.source;
            if (c.status === "removed")
              return (
                <p key={i} className="mb-1.5" style={{ color: "var(--text-muted)" }}>
                  <s className="decoration-[var(--fault)]">{c.text}</s>{" "}
                  <span className="text-[13px] whitespace-nowrap text-[var(--fault)]">
                    <Mark ok={false} />
                    No source, removed
                  </span>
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
                {c.status === "kept" && <span className="text-[13px] text-[var(--text-muted)]">
                    <Mark ok />
                    {source}
                  </span>}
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
          Tap a sentence to see its page, or drag the documents to spin them. Sample answers.
        </p>
      </div>
    </>
  );
}
