import { Download, Menu, X } from "lucide-react";
import { motion, useScroll } from "framer-motion";
import { useEffect, useState } from "react";

const LINKS = [
  { label: "Voice", id: "voice" },
  { label: "Research", id: "research" },
  { label: "Projects", id: "projects" },
  { label: "About", id: "about" },
  { label: "Skills", id: "skills" },
  { label: "Experience", id: "experience" },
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
  const { scrollYProgress } = useScroll();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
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
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 border-b transition-colors duration-300 ${
        scrolled || open ? "bg-[#0a0a0a] border-[var(--border)]" : "border-transparent"
      }`}
    >
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <nav aria-label="Main" className="max-w-6xl w-full mx-auto flex h-16 px-6 sm:px-8 items-center justify-between">
        <a href="#top" className="font-semibold text-lg py-2" translate="no">
          raj.gg
        </a>

        <div className="hidden md:flex items-center gap-1">
          {LINKS.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              aria-current={active === l.id ? "true" : undefined}
              className={`px-3 py-2 text-[15px] transition-colors duration-200 hover:text-[var(--text-primary)] ${
                active === l.id ? "text-[var(--accent)]" : "text-[var(--text-secondary)]"
              }`}
            >
              {l.label}
            </a>
          ))}
          <Resume className="flex items-center gap-1.5 pl-3 py-2 text-[15px]" />
        </div>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          className="md:hidden icon-btn -mr-3"
        >
          {open ? <X aria-hidden className="w-5 h-5" /> : <Menu aria-hidden className="w-5 h-5" />}
        </button>
      </nav>
      <motion.div
        aria-hidden
        className="absolute bottom-0 inset-x-0 h-px origin-left"
        style={{ scaleX: scrollYProgress, background: "var(--accent)" }}
      />

      {open && (
        <div className="md:hidden absolute top-full inset-x-0 px-6 pb-6 pt-2 bg-[#0a0a0a] border-b border-[var(--border)] flex flex-col">
          {LINKS.map((l) => (
            <a key={l.id} href={`#${l.id}`} onClick={() => setOpen(false)} className="py-3 text-2xl font-medium">
              {l.label}
            </a>
          ))}
          <Resume className="flex items-center gap-2 py-3 text-lg" />
        </div>
      )}
    </header>
  );
}
