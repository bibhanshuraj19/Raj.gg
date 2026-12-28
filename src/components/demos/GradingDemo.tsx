import { GradingScene } from "@/components/scenes";
import { useCallback, useEffect, useRef, useState } from "react";
import Mark from "@/components/Mark";
import { reveal } from "@/lib/reveal";
import { useSeen } from "@/lib/useSeen";
import { NUMS, Run, runs, TARGET } from "@/data/twoSum";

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
  const seen = useSeen(box, 0.5);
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
    <>
      <div ref={box} role="img" aria-label={`Eight towers for the numbers ${NUMS.join(", ")}. Arcs show each ${unit} the code makes`} className="show-scene">
        <GradingScene run={s.run} id={id} onCount={onCount} />
      </div>
      <div className="show-panel" {...reveal("up", 3)}>
      <p className="text-sm text-[var(--text-muted)] mb-4">
        Which two add up to {TARGET}?{" "}
        <span className="tabular-nums text-[var(--text-primary)]">
          {count} {count === 1 ? unit : `${unit}s`}
        </span>
        {done && (
          <span className={s.run === "bug" ? "text-[var(--fault)]" : "text-[var(--accent)]"}>
            , <Mark ok={s.run !== "bug"} />
            {s.run === "bug" ? "wrong answer" : "found it"}
          </span>
        )}
      </p>

      <div className="flex flex-wrap gap-2 mb-5">
        {SUBMISSIONS.map((x, i) => (
          <button key={x.label} type="button" className="pill" aria-pressed={i === n} onClick={() => play(i)}>
            {x.label}
          </button>
        ))}
      </div>
      <pre
        className="font-mono text-xs leading-relaxed overflow-x-auto h-[122px] text-[var(--text-secondary)]"
        tabIndex={0}
        aria-label="Sample student code"
      >
        {s.code}
      </pre>
      <dl className="grid grid-cols-3 gap-5 mt-4 text-sm">
        {Object.entries(s.scores).map(([name, score], i) => (
          <div key={name}>
            <div className="flex justify-between">
              <dt className="text-[var(--text-secondary)]">{name}</dt>
              <dd className="tabular-nums transition-opacity duration-300" style={{ opacity: done ? 1 : 0.4 }}>
                {done ? score : "?"}/10
              </dd>
            </div>
            <div className="h-[3px] rounded-full mt-1.5 bg-[var(--border)]" aria-hidden>
              <div
                className="h-full rounded-full origin-left"
                style={{
                  background: score < 7 ? "var(--stone)" : "var(--accent)",
                  transform: `scaleX(${done ? score / 10 : 0})`,
                  transition: `transform ${done ? 0.7 : 0.2}s cubic-bezier(0.16, 1, 0.3, 1) ${done ? i * 0.12 : 0}s`,
                }}
              />
            </div>
          </div>
        ))}
      </dl>
      <p className="text-[15px] mt-4 min-h-[3em] leading-[1.5]" aria-live="polite">
        {done ? s.feedback : ""}
      </p>
      <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
        Sample code and scores, to show the idea.
      </p>
      </div>
    </>
  );
}
