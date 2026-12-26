import { useEffect, useState } from "react";

const QUESTIONS = [
  {
    q: "What does multi-head attention do?",
    ok: true,
    a: "It lets the model attend to different parts of the input at the same time.",
  },
  {
    q: "Why do transformers need positional encoding?",
    ok: true,
    a: "Attention alone ignores word order, so position has to be added to the input.",
  },
  { q: "Who will win the match tonight?", ok: false, a: "That's off topic. I can only help with the research papers." },
];
const STEPS = ["Question", "Guardrail", "Papers", "Answer"];

/** Ask something on or off topic and see where the guardrail stops it. */
export default function GuardrailDemo() {
  const [n, setN] = useState(0);
  const [step, setStep] = useState(3);
  const item = QUESTIONS[n];
  const end = item.ok ? 3 : 1;

  useEffect(() => {
    if (step >= end) return;
    const id = setTimeout(() => setStep(step + 1), 550);
    return () => clearTimeout(id);
  }, [step, end]);

  const blocked = !item.ok && step >= 1;

  return (
    <div className="card p-5">
      <div className="space-y-1">
        {QUESTIONS.map((x, i) => (
          <button
            key={x.q}
            type="button"
            aria-pressed={i === n}
            onClick={() => {
              setN(i);
              setStep(0);
            }}
            className="block w-full text-left text-sm py-2.5 transition-colors duration-200 hover:text-[var(--text-primary)]"
            style={{ color: i === n ? "var(--text-primary)" : "var(--text-muted)" }}
          >
            {x.q}
          </button>
        ))}
      </div>
      <ol className="grid grid-cols-4 gap-2 mt-4">
        {STEPS.map((s, i) => {
          const stop = blocked && i === 1;
          const on = i <= Math.min(step, end);
          return (
            <li
              key={s}
              className="pt-2.5 text-xs transition-colors duration-300"
              style={{
                borderTop: `2px solid ${stop ? "#f87171" : on ? "var(--accent)" : "var(--border-hover)"}`,
                color: on ? "var(--text-primary)" : "var(--text-muted)",
              }}
            >
              {stop ? "Blocked" : s}
            </li>
          );
        })}
      </ol>
      <p
        className="text-sm mt-5 min-h-[3.9em] leading-[1.3] transition-opacity duration-300"
        style={{ opacity: step >= end ? 1 : 0 }}
        aria-live="polite"
      >
        {step >= end ? item.a : ""}
      </p>
      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
        Sample questions and answers.
      </p>
    </div>
  );
}
