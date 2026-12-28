import { CSSProperties, useEffect } from "react";

/*
 * Things that appear once, when they first scroll into view. The movement itself is in globals.css.
 *
 * Nothing is hidden unless <html> has the class "motion". A small script in _document.tsx adds it, only if the
 * browser can do this and the visitor hasn't asked for less motion, and takes it away again if this file never runs.
 */
type Kind =
  | "up" // fades and rises
  | "in" // only fades
  | "title" // rises from behind an edge
  | "rule" // a line, drawn from the left
  | "group"; // its children rise one after another

/** Props for an element that should appear. `i` is its place in a list: each waits a little longer, up to a limit. */
export const reveal = (kind: Kind, i = 0) => ({
  "data-reveal": kind,
  ...(i ? { style: { "--reveal-delay": `${Math.min(i, 5) * 70}ms` } as CSSProperties } : {}),
});

/** Watches everything on the page that should appear. `page` is the current path. */
export function useReveals(page: string) {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.reveals = "on";
    if (!root.classList.contains("motion")) return;
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("seen");
          io.unobserve(e.target);
        }),
      { rootMargin: "0px 0px -40px 0px" }
    );
    document.querySelectorAll("[data-reveal]:not(.seen)").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [page]);
}
