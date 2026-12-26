import dynamic from "next/dynamic";
import { useState } from "react";

const WaveField = dynamic(() => import("@/components/scenes/WaveField"), { ssr: false });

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
    <section id="contact" className="max-w-6xl w-full mx-auto px-6 sm:px-8 pt-20">
      <div className="separator mb-20" />
      <h2 className="section-title">Let&apos;s Build Something</h2>
      <p className="section-lead mb-10">Have a project in mind? I&apos;m always open to discussing new opportunities.</p>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-4 mb-14">
        <a href={`mailto:${EMAIL}`} className="link text-[22px] sm:text-4xl font-semibold tracking-tight" translate="no">
          {EMAIL}
        </a>
        <button type="button" className="pill" onClick={copy}>
          <span aria-live="polite">{copied ? "Copied" : "Copy email"}</span>
        </button>
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-5">
        {SOCIALS.map((s) => (
          <div key={s.name}>
            <dt className="text-sm" style={{ color: "var(--text-muted)" }}>
              {s.name}
            </dt>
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
      <div className="wave-band">
        <WaveField />
      </div>
    </section>
  );
}
