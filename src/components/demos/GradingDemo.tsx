import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { NUMS, Run, runs, TARGET } from "@/data/twoSum";

const GradingScene = dynamic(() => import("@/components/scenes/GradingScene"), { ssr: false });

const SUBMISSIONS: { label: string; run: Run; code: string; scores: Record<string, number>; feedback: string }[] = [
  {
    label: "Nested loops",
    run: "nested",
    code: `def two_sum(nums, target):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                return [i, j]`,
    scores: { Logic: 10, Syntax: 10, Efficiency: 5 },
    feedback: "Correct, but it compares every pair until it finds the answer. A dictionary needs only one pass.",
  },
  {
    label: "Dictionary",
    run: "dict",
    code: `def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        if target - n in seen:
            return [seen[target - n], i]
        seen[n] = i`,
    scores: { Logic: 10, Syntax: 10, Efficiency: 10 },
    feedback: "Correct in a single pass. Clear use of a lookup table.",
  },
  {
    label: "Has a bug",
    run: "bug",
    code: `def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        seen[n] = i
        if target - n in seen:
            return [seen[target - n], i]`,
    scores: { Logic: 6, Syntax: 10, Efficiency: 10 },
    feedback: "It stored 12 first, then matched 12 with itself. Store the number after the check, not before.",
  },
];

/** Pick a submission, watch it run on eight numbers, and see the grade it earns. */
export default function GradingDemo() {
  const [n, setN] = useState(0);
  const [id, setId] = useState(0);
  const [count, setCount] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { once: true, amount: 0.5 });
  const s = SUBMISSIONS[n];
  const total = runs[s.run].steps.length;
  const done = count >= total;

  useEffect(() => {
    if (seen) setId(1);
  }, [seen]);

  const play = (i: number) => {
    setN(i);
    setCount(0);
    setId((x) => x + 1);
  };
  const onCount = useCallback((x: number) => setCount(x), []);

  const unit = s.run === "nested" ? "comparison" : "lookup";

  return (
    <div ref={box}>
      <div role="img" aria-label={`Eight towers for the numbers ${NUMS.join(", ")}. Arcs show each ${unit} the code makes`} className="scene-box">
        <GradingScene run={s.run} id={id} onCount={onCount} />
      </div>
      <p className="text-center text-sm text-[var(--text-muted)] mt-1 mb-6">
        Which two add up to {TARGET}?{" "}
        <span className="tabular-nums text-[var(--text-primary)]">
          {count} {count === 1 ? unit : `${unit}s`}
        </span>
        {done && (s.run === "bug" ? <span className="text-[var(--fault)]">, wrong answer</span> : <span className="text-[var(--accent)]">, found it</span>)}
      </p>

      <div className="flex flex-wrap gap-2 mb-5">
        {SUBMISSIONS.map((x, i) => (
          <button key={x.label} type="button" className="pill" aria-pressed={i === n} onClick={() => play(i)}>
            {x.label}
          </button>
        ))}
      </div>
      <div className="grid sm:grid-cols-[1.35fr_1fr] gap-x-8 gap-y-5 items-start">
        <pre
          className="font-mono text-[11px] leading-relaxed overflow-x-auto h-[112px]"
          style={{ color: "var(--text-secondary)" }}
          tabIndex={0}
          aria-label="Sample student code"
        >
          {s.code}
        </pre>
        <dl className="space-y-2.5">
          {Object.entries(s.scores).map(([name, score], i) => (
            <div key={name} className="grid grid-cols-[4.5rem_1fr_2.75rem] items-center gap-3 text-sm">
              <dt style={{ color: "var(--text-secondary)" }}>{name}</dt>
              <dd className="h-[3px] rounded-full" style={{ background: "var(--border-hover)" }} aria-hidden>
                <motion.div
                  className="h-full rounded-full origin-left"
                  style={{ background: score < 7 ? "#d9a94e" : "var(--accent)" }}
                  initial={false}
                  animate={{ scaleX: done ? score / 10 : 0 }}
                  transition={{ duration: done ? 0.7 : 0.2, delay: done ? i * 0.12 : 0, ease: [0.16, 1, 0.3, 1] }}
                />
              </dd>
              <dd className="text-right tabular-nums transition-opacity duration-300" style={{ opacity: done ? 1 : 0.25 }}>
                {done ? score : "?"}/10
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="text-[15px] mt-4 min-h-[3em] leading-[1.5]" aria-live="polite">
        {done ? s.feedback : ""}
      </p>
      <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
        Sample code and scores, to show the idea.
      </p>
    </div>
  );
}
