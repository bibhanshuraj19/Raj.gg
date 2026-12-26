import { RefObject, useEffect, useRef, useState } from "react";
import { WebGLRenderer } from "three";

export interface Scene3D {
  /**
   * Called every frame while the scene is on screen. `t` stands still when motion
   * is reduced; `still` lets a scene jump straight to its end state in that case.
   */
  frame: (t: number, dt: number, still: boolean) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

/**
 * Puts a WebGL canvas in a div. It is created when the reader gets close, runs only
 * while it can be seen, and on phones is thrown away again when far off screen.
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
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let live: { renderer: WebGLRenderer; scene: Scene3D } | null = null;
    let visible = false;
    let raf = 0;
    let last = 0;
    let t = 3;

    const resize = () => {
      const w = box.clientWidth;
      const h = box.clientHeight;
      if (!live || !w || !h) return;
      live.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 640 ? 2 : 1.75));
      live.renderer.setSize(w, h, false);
      live.scene.resize(w, h);
    };
    const loop = (now: number) => {
      if (!live) return;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
      last = now;
      if (!reduced.matches) t += dt;
      live.scene.frame(t, dt, reduced.matches);
      raf = requestAnimationFrame(loop);
    };
    const play = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (visible && live) {
        raf = requestAnimationFrame(loop);
        setReady(true);
      }
    };
    const create = () => {
      if (live) return;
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
      live = { renderer, scene: buildRef.current(renderer) };
      resize();
      play();
    };
    const destroy = () => {
      cancelAnimationFrame(raf);
      if (!live) return;
      live.scene.dispose();
      live.renderer.dispose();
      live.renderer.forceContextLoss();
      live.renderer.domElement.remove();
      live = null;
    };

    const near = new IntersectionObserver(([e]) => e.isIntersecting && create(), { rootMargin: "500px" });
    const far = new IntersectionObserver(([e]) => !e.isIntersecting && window.innerWidth < 768 && destroy(), {
      rootMargin: "2600px",
    });
    const seen = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        play();
      },
      { rootMargin: "60px" }
    );
    const ro = new ResizeObserver(resize);
    [near, far, seen, ro].forEach((o) => o.observe(box));

    return () => {
      [near, far, seen, ro].forEach((o) => o.disconnect());
      destroy();
    };
  }, []);

  return { ref, failed, ready };
}
