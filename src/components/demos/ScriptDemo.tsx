import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";

const ScriptScene = dynamic(() => import("@/components/scenes/ScriptScene"), { ssr: false });

const PARTS = ["Hook", "Point 1", "Point 2", "Point 3", "Outro"];
const TOPICS: { topic: string; script: string[] }[] = [
  {
    topic: "How does RAG work?",
    script: [
      "Your chatbot sounds sure of itself. But where did that answer come from?",
      "RAG looks things up before it answers.",
      "It turns documents into vectors, so it can search by meaning.",
      "The best passages go to the model along with your question.",
      "So next time, ask your AI for its sources.",
    ],
  },
  {
    topic: "What is barge-in?",
    script: [
      "Ever tried to interrupt a phone bot and been ignored?",
      "Barge-in lets you talk over a voice agent.",
      "It keeps listening, even while it speaks.",
      "When it hears you, it stops and drops the rest of its reply.",
      "That one feature makes it feel like a real conversation.",
    ],
  },
  {
    topic: "Why does AI make things up?",
    script: [
      "An AI can be completely wrong and sound completely certain.",
      "It predicts likely words. It doesn’t check facts.",
      "When it has a gap, it fills it with a good guess.",
      "Giving it sources to read makes that happen less.",
      "So treat it like a smart friend, and ask how it knows.",
    ],
  },
];

/** Pick a topic and watch research turn into a video script. */
export default function ScriptDemo() {
  const [n, setN] = useState(0);
  const [asked, setAsked] = useState(0);
  const [phase, setPhase] = useState<"idle" | "search" | "write" | "done">("idle");
  const [lines, setLines] = useState<string[]>([]);
  const run = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { once: true, amount: 0.45 });

  const make = useCallback(async (i: number) => {
    const id = ++run.current;
    const alive = () => run.current === id;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, still ? 0 : ms));

    setN(i);
    setAsked(id);
    setLines([]);
    setPhase("search");
    await wait(1700);
    if (!alive()) return;
    setPhase("write");
    await wait(700);
    const done: string[] = [];
    for (const line of TOPICS[i].script) {
      if (!alive()) return;
      setLines([...done, ""]);
      await wait(650);
      const words = line.split(" ");
      for (let w = still ? words.length : 1; w <= words.length; w++) {
        if (!alive()) return;
        setLines([...done, words.slice(0, w).join(" ")]);
        await wait(45);
      }
      done.push(line);
    }
    if (alive()) setPhase("done");
  }, []);

  useEffect(() => {
    if (seen && run.current === 0) make(0);
  }, [seen, make]);
  useEffect(
    () => () => {
      run.current++;
    },
    []
  );

  return (
    <div ref={box}>
      <div role="img" aria-label="A globe of web pages. The useful ones light up and drop into five frames of a video script" className="scene-box">
        <ScriptScene phase={phase} filled={lines.length} id={asked} labels={PARTS} />
      </div>

      <p className="text-xl font-semibold font-[family-name:var(--serif)] mt-5 mb-3">{TOPICS[n].topic}</p>
      <dl className="min-h-[250px] sm:min-h-[168px] text-[15px] leading-relaxed" aria-live="polite" aria-busy={phase !== "done"}>
        {phase === "search" && <p style={{ color: "var(--text-muted)" }}>Reading the web…</p>}
        {lines.map((line, i) => (
          <div key={PARTS[i]} className="grid grid-cols-[4rem_1fr] gap-3 mb-2">
            <dt style={{ color: "var(--accent)" }}>{PARTS[i]}</dt>
            <dd>{line}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap gap-2 mt-4">
        {TOPICS.map((x, i) => (
          <button key={x.topic} type="button" className="pill" aria-pressed={i === n} onClick={() => make(i)}>
            {x.topic}
          </button>
        ))}
      </div>
      <p className="text-xs mt-4" style={{ color: "var(--text-muted)" }}>
        A preview of what it will do, with sample scripts.
      </p>
    </div>
  );
}
