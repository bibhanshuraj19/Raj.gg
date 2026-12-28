import { useState } from "react";
import RakedLine from "@/components/RakedLine";
import { reveal } from "@/lib/reveal";

const EMAIL = "rajbibhanshu19@gmail.com";

// Leave `href` out for a handle that has no page to link to.
const SOCIALS: { name: string; value: string; href?: string }[] = [
  { name: "GitHub", value: "bibhanshuraj19", href: "https://github.com/bibhanshuraj19" },
  { name: "LinkedIn", value: "Bibhanshu Raj", href: "https://www.linkedin.com/in/bibhanshu-raj-64b547283/" },
  { name: "Twitter", value: "@bibhanshuraj19", href: "https://x.com/bibhanshuraj19" },
  { name: "Discord", value: "bibhanshuraj" },
];

export default function Contact() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  };

  return (
    <section id="contact" className="wrap space pb-10">
      <h2 className="section-title" {...reveal("title")}>Say hello</h2>
      <p className="section-lead" {...reveal("up", 2)}>Have a project or a role in mind?</p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4 mt-6 mb-14" {...reveal("up", 3)}>
        <a href={`mailto:${EMAIL}`} className="link email" translate="no">
          {EMAIL}
        </a>
        <button type="button" className="pill" onClick={copy}>
          <span aria-live="polite">{copied ? "Copied" : "Copy email"}</span>
        </button>
      </div>

      <RakedLine at={0.62} />
      <dl className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-3 mt-4" {...reveal("group")}>
        {SOCIALS.map((s) => (
          <div key={s.name}>
            <dt className="text-sm text-[var(--text-muted)]">{s.name}</dt>
            <dd translate="no">
              {s.href ? (
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="link inline-block py-1">
                  {s.value}
                </a>
              ) : (
                <span className="inline-block py-1">{s.value}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
