import { RefObject, useEffect, useRef, useState } from "react";
import { Stage } from "@/lib/gl/Stage";

export interface Scene3D {
  /**
   * Called every frame while the scene is on screen. `t` stands still when motion
   * is reduced; `still` lets a scene jump straight to its end state in that case.
   */
  frame: (t: number, dt: number, still: boolean) => void;
  /** The size of the part of the canvas that belongs to the subject. */
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

/* How sharp scenes are drawn. Goes down when this device can't keep up, and later scenes start from there. */
let quality = 1;
let settled = typeof navigator !== "undefined" && navigator.webdriver;

const share = (style: CSSStyleDeclaration, name: string, or: number) => {
  const n = parseFloat(style.getPropertyValue(name));
  return Number.isNaN(n) ? or : n;
};

/**
 * Puts a WebGL canvas in a div. It is created when the reader gets close and the browser has a
 * moment, runs only while it can be seen, and on phones is thrown away again when far off screen.
 * The CSS variables --room-x, -y, -w and -h say which part of the box the subject belongs in.
 * `failed` is true when the browser has no WebGL, so a fallback can be shown.
 */
export function useScene(build: (stage: Stage) => Scene3D): {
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
    let live: { stage: Stage; scene: Scene3D } | null = null;
    let visible = false;
    let raf = 0;
    let last = 0;
    let t = 3;
    let shown = false;
    let wait = 0;
    // For judging whether this device keeps up.
    let sum = 0;
    let count = 0;
    let before = 0;
    let step = 1;

    const resize = () => {
      const w = box.clientWidth;
      const h = box.clientHeight;
      if (!live || !w || !h) return;
      const style = getComputedStyle(box);
      live.stage.room = {
        x: share(style, "--room-x", 0),
        y: share(style, "--room-y", 0),
        w: share(style, "--room-w", 1),
        h: share(style, "--room-h", 1),
      };
      live.stage.setSize(w, h, Math.min(window.devicePixelRatio || 1, 1.75) * quality);
      live.scene.resize(w * live.stage.room.w, h * live.stage.room.h);
    };
    const judge = (ms: number) => {
      if (settled || ms > 200) return;
      sum += ms;
      if (++count < 50 && sum < 1200) return;
      const mean = sum / count;
      sum = count = 0;
      if (before) {
        // Drawing fewer pixels didn't help, so pixels weren't the problem. Keep the sharper picture.
        if (mean > before * 0.92) {
          quality = Math.min(1, quality / step);
          settled = true;
        }
        before = 0;
        resize();
      } else if (mean > 21 && quality > 0.5) {
        before = mean;
        // The slower it is, the bigger the step.
        step = Math.max(0.6, Math.min(0.85, Math.sqrt(17 / mean)));
        quality = Math.max(0.5, quality * step);
        resize();
      }
    };
    const loop = (now: number) => {
      if (!live) return;
      raf = requestAnimationFrame(loop);
      const ms = last ? now - last : 16;
      const dt = Math.min(ms / 1000, 0.05);
      last = now;
      if (!reduced.matches) t += dt;
      const r = box.getBoundingClientRect();
      const off = r.top + r.height / 2 - window.innerHeight / 2;
      live.stage.scroll = Math.max(-1, Math.min(1, -off / ((window.innerHeight + r.height) / 2)));
      live.scene.frame(t, dt, reduced.matches);
      if (live.stage.drawn && !shown) {
        shown = true;
        setReady(true);
      }
      if (shown) judge(ms);
    };
    const play = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (visible && live && !document.hidden) raf = requestAnimationFrame(loop);
    };
    const destroy = () => {
      cancelAnimationFrame(raf);
      if (!live) return;
      live.scene.dispose();
      live.stage.dispose();
      live = null;
      shown = false;
      setReady(false);
    };
    const create = () => {
      if (live) return;
      let stage: Stage;
      try {
        stage = new Stage();
      } catch {
        setFailed(true);
        return;
      }
      const canvas = stage.domElement;
      canvas.style.cssText = "display:block;width:100%;height:100%";
      canvas.setAttribute("aria-hidden", "true");
      // Phones take the picture away when memory is short. Start again rather than stay blank.
      canvas.addEventListener("webglcontextlost", (e) => {
        if (live?.stage !== stage) return;
        e.preventDefault();
        destroy();
        if (visible) create();
      });
      box.appendChild(canvas);
      live = { stage, scene: buildRef.current(stage) };
      resize();
      play();
    };
    const soon = () => {
      if (live || wait) return;
      const go = () => {
        wait = 0;
        create();
      };
      wait = window.requestIdleCallback ? window.requestIdleCallback(go, { timeout: 250 }) : window.setTimeout(go, 1);
    };

    const near = new IntersectionObserver(([e]) => e.isIntersecting && soon(), { rootMargin: "700px" });
    const far = new IntersectionObserver(([e]) => !e.isIntersecting && window.innerWidth < 768 && destroy(), {
      rootMargin: "2600px",
    });
    const seen = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        play();
      },
      // Only once it is well on screen, so that two scenes seldom run at the same time.
      { rootMargin: "-10% 0px" }
    );
    const ro = new ResizeObserver(resize);
    [near, far, seen, ro].forEach((o) => o.observe(box));
    document.addEventListener("visibilitychange", play);

    return () => {
      [near, far, seen, ro].forEach((o) => o.disconnect());
      document.removeEventListener("visibilitychange", play);
      if (wait) (window.cancelIdleCallback ?? window.clearTimeout)(wait);
      destroy();
    };
  }, []);

  return { ref, failed, ready };
}
