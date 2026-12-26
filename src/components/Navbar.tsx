import Link from "next/link";
import { Download, Menu, X } from "lucide-react";
import { motion, useScroll } from "framer-motion";
import { useState, useEffect } from "react";

const navLinks = [
  { label: "Voice", id: "voice" },
  { label: "Projects", id: "projects" },
  { label: "About", id: "about" },
  { label: "Skills", id: "skills" },
  { label: "Experience", id: "experience" },
  { label: "Contact", id: "contact" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [active, setActive] = useState("");
  const { scrollYProgress } = useScroll();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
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
    navLinks.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  const scrollTo = (id: string) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top });
    }
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-[#0a0a0a]/90 backdrop-blur-xl border-b border-[#1a1a1a]"
          : "bg-transparent"
      }`}
    >
      <nav className="max-w-6xl w-full mx-auto flex h-16 px-6 sm:px-8 items-center justify-between">
        {/* Logo */}
        <span
          className="font-bold text-base tracking-wider cursor-pointer"
          style={{ color: "var(--text-primary)" }}
          onClick={() => window.scrollTo({ top: 0 })}
        >
          raj.gg
        </span>

        {/* Center Nav Links */}
        <div className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => (
            <button
              key={link.id}
              onClick={() => scrollTo(link.id)}
              aria-current={active === link.id ? "true" : undefined}
              className={`px-3.5 py-2 text-[13px] font-medium rounded-lg transition-colors duration-200 hover:text-[var(--text-primary)] ${
                active === link.id ? "text-[var(--accent)]" : "text-[var(--text-secondary)]"
              }`}
            >
              {link.label}
            </button>
          ))}
        </div>

        {/* Right Side */}
        <div className="hidden md:flex items-center gap-4">
          <Link
            draggable={false}
            href="/Resume.pdf"
            download="Bibhanshu_Raj_Resume.pdf"
            className="flex items-center gap-1.5 text-[13px] font-medium transition-colors duration-200"
            style={{ color: "var(--text-secondary)" }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.color = "var(--text-primary)")
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.color = "var(--text-secondary)")
            }
          >
            <Download className="w-3.5 h-3.5" />
            Resume
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          className="md:hidden p-2 transition-colors duration-200"
          style={{ color: "var(--text-secondary)" }}
        >
          {mobileOpen ? (
            <X className="w-5 h-5" />
          ) : (
            <Menu className="w-5 h-5" />
          )}
        </button>
      </nav>
      <motion.div
        aria-hidden
        className="absolute bottom-0 inset-x-0 h-px origin-left"
        style={{ scaleX: scrollYProgress, background: "var(--accent)" }}
      />

      {/* Mobile Menu */}
      {mobileOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm md:hidden z-40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed inset-x-0 top-16 p-4 md:hidden z-50 bg-[#0a0a0a] border-b border-[#1a1a1a]">
            <div className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <button
                  key={link.id}
                  onClick={() => scrollTo(link.id)}
                  className="px-4 py-3 text-left text-sm rounded-lg transition-colors duration-200 hover:bg-white/[0.04]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {link.label}
                </button>
              ))}
              <div className="separator my-2" />
              <Link
                href="/Resume.pdf"
                download="Bibhanshu_Raj_Resume.pdf"
                className="flex items-center gap-2 px-4 py-3 text-sm rounded-lg transition-colors duration-200 hover:bg-white/[0.04]"
                style={{ color: "var(--text-secondary)" }}
              >
                <Download className="w-3.5 h-3.5" />
                Resume
              </Link>
            </div>
          </div>
        </>
      )}
    </header>
  );
}
