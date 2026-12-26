import { EnsoScene } from "@/components/scenes";
import { useState } from "react";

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
    <section id="contact" className="finale">
      <div className="finale-ring">
        <EnsoScene />
      </div>
      <div className="finale-words">
        <h2>Say hello</h2>
        <p>Have a project or a role in mind?</p>
        <a href={`mailto:${EMAIL}`} className="link finale-mail" translate="no">
          {EMAIL}
        </a>
        <button type="button" className="pill" onClick={copy}>
          <span aria-live="polite">{copied ? "Copied" : "Copy email"}</span>
        </button>
      </div>

      <dl className="finale-links">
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
