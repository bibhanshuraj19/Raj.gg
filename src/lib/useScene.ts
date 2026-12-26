import { RefObject, useEffect, useRef, useState } from "react";
import { WebGLRenderer } from "three";

export interface Scene3D {
  /** Called every frame while the scene is on screen. `t` stands still when motion is reduced. */
  frame: (t: number, dt: number) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

/**
 * Puts a WebGL canvas in a div and runs it only while it can be seen.
 * `failed` is true when the browser has no WebGL, so a fallback can be shown.
 */
export function useScene(build: (renderer: WebGLRenderer) => Scene3D): {
  ref: RefObject<HTMLDivElement>;
  failed: boolean;
  ready: boolean;
} {
  const ref = useRef<HTMLDivElement>(null);
  const buildRef = useRef(build);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      setFailed(true);
      return;
    }
    const canvas = renderer.domElement;
    canvas.style.cssText = "display:block;width:100%;height:100%";
    canvas.setAttribute("aria-hidden", "true");
    box.appendChild(canvas);

    const scene = buildRef.current(renderer);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let last = 0;
    let t = 3;

    const resize = () => {
      const w = box.clientWidth;
      const h = box.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 640 ? 2 : 1.75));
      renderer.setSize(w, h, false);
      scene.resize(w, h);
    };
    const loop = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
      last = now;
      if (!still.matches) t += dt;
      scene.frame(t, dt);
      raf = requestAnimationFrame(loop);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(box);
    const io = new IntersectionObserver(
      ([e]) => {
        cancelAnimationFrame(raf);
        last = 0;
        if (e.isIntersecting) {
          raf = requestAnimationFrame(loop);
          setReady(true);
        }
      },
      { rootMargin: "80px" }
    );
    io.observe(box);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      scene.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    };
  }, []);

  return { ref, failed, ready };
}
