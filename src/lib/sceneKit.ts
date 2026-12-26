import {
  CanvasTexture,
  Group,
  Material,
  Mesh,
  Object3D,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from "three";
import { PAPER } from "@/lib/palette";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/* Small pieces the project scenes share. */

export { GROUND as BG } from "@/lib/palette";
export const FONT = '"Zen Kaku Gothic New", sans-serif';

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const ease = (k: number) => {
  const x = clamp(k);
  return x * x * (3 - 2 * x);
};

export function random(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Soft studio lighting for shiny materials. */
export function studio(renderer: WebGLRenderer, scene: Scene, intensity: number) {
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = intensity;
  return () => {
    env.dispose();
    room.dispose();
    pmrem.dispose();
  };
}

/** A texture drawn with canvas. Drawn again once the site's font has loaded. */
export function drawn(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  const paint = () => {
    ctx.clearRect(0, 0, w, h);
    draw(ctx);
    texture.needsUpdate = true;
  };
  paint();
  document.fonts?.load(`700 40px ${FONT}`).then(paint, () => {});
  return texture;
}

/** A small sheet of paper with lines of text, for piles and spirals of documents. */
export const sheet = () =>
  drawn(256, 340, (ctx) => {
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, 256, 340);
    ctx.strokeStyle = "#b4b8ad";
    ctx.lineWidth = 5;
    ctx.strokeRect(2, 2, 252, 336);
    ctx.fillStyle = "#4f554e";
    ctx.fillRect(28, 34, 128, 14);
    ctx.fillStyle = "#a3a89d";
    for (let i = 0; i < 11; i++) ctx.fillRect(28, 74 + i * 22, 120 + ((i * 53) % 80), 7);
  });

/** Turns a group with the pointer, and lets the reader drag to spin it. */
export function handle(canvas: HTMLCanvasElement, reach = 0.25) {
  const p = { x: 0, y: 0, tx: 0, ty: 0, spin: 0, drag: null as number | null };
  canvas.style.touchAction = "pan-y";
  canvas.style.cursor = "grab";
  const hover = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    p.tx = (e.clientX / window.innerWidth) * 2 - 1;
    p.ty = (e.clientY / window.innerHeight) * 2 - 1;
  };
  const down = (e: PointerEvent) => {
    p.drag = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (p.drag === null) return;
    p.spin += (e.clientX - p.drag) * 0.008;
    p.drag = e.clientX;
  };
  const up = () => (p.drag = null);
  window.addEventListener("pointermove", hover, { passive: true });
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  return {
    p,
    /** `relax` is how fast a drag springs back. 0 keeps it. */
    apply(rig: Group, dt: number, baseX: number, baseY: number, relax = 1.2) {
      const k = Math.min(1, dt * 4);
      p.x += (p.tx - p.x) * k;
      p.y += (p.ty - p.y) * k;
      if (p.drag === null) p.spin *= 1 - Math.min(1, dt * relax);
      rig.rotation.set(baseX + p.y * reach * 0.4, baseY + p.x * reach + p.spin, 0);
    },
    dispose() {
      window.removeEventListener("pointermove", hover);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
    },
  };
}

/** Moves the camera back until a box of this size fits. */
export function fit(camera: PerspectiveCamera, w: number, h: number, width: number, height: number) {
  camera.aspect = w / h;
  const half = Math.tan((camera.fov * Math.PI) / 360);
  const z = Math.max(height / (2 * half), width / (2 * half * camera.aspect));
  camera.updateProjectionMatrix();
  return z;
}

export function disposeAll(root: Object3D) {
  root.traverse((o) => {
    const m = o as Mesh;
    m.geometry?.dispose();
    const mats = (Array.isArray(m.material) ? m.material : [m.material]) as (Material & { map?: { dispose(): void } })[];
    mats.forEach((x) => {
      x?.map?.dispose();
      x?.dispose();
    });
  });
}
