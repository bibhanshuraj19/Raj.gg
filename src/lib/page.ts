import type { NextRouter } from "next/router";
import { useEffect } from "react";

/** Marks everything with `data-reveal` as seen when it first comes into view. The styles do the rest. */
export function useReveal(page: string) {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("seen");
          io.unobserve(e.target);
        }),
      { rootMargin: "0px 0px -12% 0px" }
    );
    document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [page]);
}

/** Moving to another page opens it as a ring that spreads from where the reader tapped. */
export function useRipplePages(router: NextRouter) {
  useEffect(() => {
    if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="/"]');
      if (!a || a.target || a.download || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      e.stopPropagation();
      const root = document.documentElement.style;
      const b = a.getBoundingClientRect();
      root.setProperty("--tap-x", `${e.clientX || b.left + b.width / 2}px`);
      root.setProperty("--tap-y", `${e.clientY || b.top + b.height / 2}px`);
      document.startViewTransition(async () => {
        await router.push(a.getAttribute("href")!);
      });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);
}
