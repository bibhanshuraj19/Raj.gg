import { RefObject, useEffect, useState } from "react";

/** True from the first moment that this share of the element can be seen. */
export function useSeen(ref: RefObject<HTMLElement>, share = 0.4): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    if (!window.IntersectionObserver) return setSeen(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: share });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, share, seen]);
  return seen;
}
