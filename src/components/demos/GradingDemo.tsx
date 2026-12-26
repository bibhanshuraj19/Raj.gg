import { useState } from "react";
import { motion } from "framer-motion";

const SUBMISSIONS = [
  {
    label: "Nested loops",
    code: `def two_sum(nums, target):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                return [i, j]`,
    scores: { Logic: 10, Syntax: 10, Efficiency: 5 },
    feedback: "Correct, but it checks every pair. A dictionary would need only one pass.",
  },
  {
    label: "Dictionary",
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
    code: `def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        seen[n] = i
        if target - n in seen:
            return [seen[target - n], i]`,
    scores: { Logic: 6, Syntax: 10, Efficiency: 10 },
    feedback: "It can match a number with itself. Store the number after the check, not before.",
  },
];

/** Pick a submission and watch its rubric scores change. */
export default function GradingDemo() {
  const [n, setN] = useState(0);
  const s = SUBMISSIONS[n];

  return (
    <div className="card p-5">
      <div className="flex flex-wrap gap-2 mb-4">
        {SUBMISSIONS.map((x, i) => (
          <button key={x.label} type="button" className="pill" aria-pressed={i === n} onClick={() => setN(i)}>
            {x.label}
          </button>
        ))}
      </div>
      <pre
        className="font-mono text-[11px] sm:text-xs leading-relaxed overflow-x-auto h-[118px]"
        style={{ color: "var(--text-secondary)" }}
        tabIndex={0}
        aria-label="Sample student code"
      >
        {s.code}
      </pre>
      <dl className="mt-4 space-y-2.5">
        {Object.entries(s.scores).map(([name, score]) => (
          <div key={name} className="grid grid-cols-[5rem_1fr_2.5rem] items-center gap-3 text-sm">
            <dt style={{ color: "var(--text-secondary)" }}>{name}</dt>
            <dd className="h-[3px] rounded-full" style={{ background: "var(--border-hover)" }} aria-hidden>
              <motion.div
                className="h-full rounded-full origin-left"
                style={{ background: "var(--accent)" }}
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: score / 10 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              />
            </dd>
            <dd className="text-right tabular-nums">{score}/10</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm mt-4 min-h-[3.9em] sm:min-h-[2.6em] leading-[1.3]" aria-live="polite">
        {s.feedback}
      </p>
      <p className="text-xs mt-2" style={{ color: "var(--text-muted)" }}>
        Sample code and scores, to show the idea.
      </p>
    </div>
  );
}
