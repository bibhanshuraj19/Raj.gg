import { Check, X } from "lucide-react";

/** A tick or a cross beside a result, so that it never depends on color alone. */
export default function Mark({ ok }: { ok: boolean }) {
  const Icon = ok ? Check : X;
  return <Icon aria-hidden className="mark" strokeWidth={2.5} />;
}
