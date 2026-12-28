import { InspectionScene } from "@/components/scenes";
import Mark from "@/components/Mark";
import { reveal } from "@/lib/reveal";
import { useCallback, useState } from "react";
import type { Fault, Verdict } from "@/components/scenes/InspectionScene";

const CHOICES: { fault: Fault; label: string }[] = [
  { fault: "missing", label: "Missing part" },
  { fault: "bridge", label: "Solder bridge" },
  { fault: "shifted", label: "Shifted chip" },
  { fault: "none", label: "Good board" },
];
const FOUND: Record<Fault, string> = {
  none: "Every part is where it should be. The board passes.",
  missing: "C2 is missing. Its pads are empty, so the board is rejected.",
  bridge: "Solder joins pins on U1 that should be separate. The board is rejected.",
  shifted: "U3 is twisted off its pads. The board is rejected.",
};

/** Boards pass under a camera. Choose what is wrong with the next one. */
export default function InspectionDemo() {
  const [request, setRequest] = useState<{ id: number; fault: Fault }>({ id: 0, fault: "none" });
  const [verdict, setVerdict] = useState<Verdict>({ phase: "scan", fault: "none" });
  const [waiting, setWaiting] = useState(false);
  const onVerdict = useCallback((v: Verdict) => {
    setVerdict(v);
    if (v.phase === "scan") setWaiting(false);
  }, []);

  const color = verdict.phase === "fail" ? "var(--fault)" : verdict.phase === "pass" ? "var(--accent)" : "var(--text-muted)";

  return (
    <>
      <div role="img" aria-label="Circuit boards move along a belt under a camera, which outlines each part and marks faults in red" className="show-scene show-line">
        <InspectionScene request={request} onVerdict={onVerdict} />
      </div>
      <div className="show-panel" {...reveal("up", 3)}>
      <p className="text-xl font-semibold font-[family-name:var(--serif)] transition-colors duration-200" style={{ color }}>
        {verdict.phase !== "scan" && <Mark ok={verdict.phase === "pass"} />}
        {verdict.phase === "scan" ? "Scanning…" : verdict.phase === "pass" ? "Passed" : "Fault found"}
      </p>
      <p className="text-[15px] leading-relaxed mt-1 min-h-[3.25em] sm:min-h-[1.7em]">
        {verdict.phase === "scan" ? "" : FOUND[verdict.fault]}
      </p>
      <p className="text-sm mt-4 mb-3 text-[var(--text-muted)]" aria-live="polite">
        {waiting ? "It’s on the next board." : "Choose what’s wrong with the next board:"}
      </p>
      <div className="flex flex-wrap gap-2">
        {CHOICES.map((c) => (
          <button
            key={c.fault}
            type="button"
            className="pill"
            aria-pressed={waiting && request.fault === c.fault}
            onClick={() => {
              setRequest((r) => ({ id: r.id + 1, fault: c.fault }));
              setWaiting(true);
            }}
          >
            {c.label}
          </button>
        ))}
      </div>
      <p className="text-xs mt-4 text-[var(--text-muted)]">A simulation of how it works, not footage from the factory.</p>
      </div>
    </>
  );
}
