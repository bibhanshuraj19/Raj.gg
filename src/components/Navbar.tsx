import { Download, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const LINKS = [
  { label: "Work", id: "work" },
  { label: "Projects", id: "projects" },
  { label: "Tools", id: "stack" },
  { label: "About", id: "about" },
  { label: "Contact", id: "contact" },
];

function Resume({ className }: { className: string }) {
  // Set in next.config.mjs. The link appears once public/Resume.pdf exists.
  if (!process.env.HAS_RESUME) return null;
  return (
    <a href="/Resume.pdf" download="Bibhanshu_Raj_Resume.pdf" className={className}>
      <Download aria-hidden className="w-3.5 h-3.5" />
      Resume
    </a>
  );
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!window.IntersectionObserver) return;
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
          else setActive((a) => (a === e.target.id ? "" : a));
        }),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    LINKS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="site-bar" data-solid={scrolled || open || undefined}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <nav aria-label="Main" className="max-w-6xl w-full mx-auto flex h-16 px-6 sm:px-8 items-center justify-between">
        <a href="#top" className="seal" translate="no" aria-label="Raj, back to top">
          Raj
        </a>

        <div className="hidden md:flex items-center gap-1">
          {LINKS.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              aria-current={active === l.id ? "true" : undefined}
              className="nav-link"
            >
              {l.label}
            </a>
          ))}
          <Resume className="flex items-center gap-1.5 pl-3 py-2 text-[15px]" />
        </div>

        <button
          ref={button}
          type="button"
          onClick={() => setOpen(!open)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="menu"
          className="md:hidden icon-btn -mr-3"
        >
          {open ? <X aria-hidden className="w-5 h-5" /> : <Menu aria-hidden className="w-5 h-5" />}
        </button>
      </nav>

      {/* Always here, so that it can fade both ways. While closed it is hidden from everyone, the Tab key included. */}
      <div id="menu" className="menu" data-open={open || undefined}>
        {LINKS.map((l) => (
          <a key={l.id} href={`#${l.id}`} onClick={() => setOpen(false)} className="py-3 text-3xl font-semibold font-[family-name:var(--serif)]">
            {l.label}
          </a>
        ))}
        <Resume className="flex items-center gap-2 py-3 text-lg" />
      </div>
    </header>
  );
}
