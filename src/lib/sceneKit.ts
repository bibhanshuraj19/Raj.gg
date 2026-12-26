import { CanvasTexture, Group, Material, Mesh, Object3D, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, SRGBColorSpace, Vector4 } from "@/lib/gl/three";
import { Stage, Target } from "@/lib/gl/Stage";
import { glsl, GROUND, PAPER } from "@/lib/palette";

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

/**
 * Turns a group with the pointer, lets the reader drag to spin it, and brings it on stage: as the
 * page scrolls, the subject swings round to face the reader and, with `rise`, comes up out of the water.
 */
export function handle(stage: Stage, { reach = 0.25, rise = 0, swing = 0.7 } = {}) {
  const canvas = stage.domElement;
  const p = { x: 0, y: 0, tx: 0, ty: 0, spin: 0, drag: null as number | null, up: 0 };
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
    apply(rig: Group, dt: number, baseX: number, baseY: number, still = false, relax = 1.2) {
      const k = Math.min(1, dt * 4);
      p.x += (p.tx - p.x) * k;
      p.y += (p.ty - p.y) * k;
      if (p.drag === null) p.spin *= 1 - Math.min(1, dt * relax);
      const away = still ? 0 : stage.scroll * Math.abs(stage.scroll);
      rig.rotation.set(baseX + p.y * reach * 0.4, baseY + p.x * reach + p.spin - away * swing, 0);
      // Rises once, and stays up when the reader scrolls on.
      const want = still ? 1 : ease((stage.scroll + 0.82) / 0.6);
      p.up += (want - p.up) * (still ? 1 : Math.min(1, dt * 7));
      rig.position.y = -(1 - p.up) * rise;
      stage.zoom = 1 - Math.abs(away) * 0.16;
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

/**
 * Still water at night. It mirrors whatever stands on it, and `drop` sends out a ring.
 * Its edges fade into the page.
 */
export function pond(stage: Stage, scene: Scene, y: number, { size = 6, shine = 1, x = 0, z = 0 } = {}) {
  let mirror: Target | null = null;
  const drops = Array.from({ length: 5 }, () => new Vector4(0, 0, -99, 0));
  const uniforms = {
    uMirror: { value: null as Target | null },
    uRes: { value: [1, 1] },
    uT: { value: 0 },
    uDrops: { value: [] as number[] },
    uSize: { value: size },
    uShine: { value: shine },
    uMid: { value: [x, z] },
  };
  const water = new Mesh(
    new PlaneGeometry(80, 60).rotateX(-Math.PI / 2),
    new ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `
        uniform sampler2D uMirror; uniform vec2 uRes, uMid; uniform float uT, uSize, uShine; uniform vec4 uDrops[5]; varying vec3 vW;
        vec2 slope(vec2 p) {
          vec2 s = vec2(cos(p.x * 2.3 + uT * 0.5 + p.y * 1.1), cos(p.y * 3.1 - uT * 0.6 + p.x * 0.9)) * 0.010;
          s += vec2(cos(p.x * 7.0 + uT * 1.1 + sin(p.y * 4.0 + uT * 0.7)), cos(p.y * 9.0 - uT * 0.9 + sin(p.x * 5.0))) * 0.006;
          for (int i = 0; i < 5; i++) {
            float age = uT - uDrops[i].z;
            if (age < 0.0 || age > 5.0) continue;
            vec2 d = p - uDrops[i].xy; float r = length(d) + 0.001; float front = r - age * 1.25;
            float env = exp(-front * front * 5.0) * exp(-age * 0.85) * smoothstep(0.0, 0.12, age) * uDrops[i].w;
            s += d / r * cos(front * 17.0) * env * 0.32;
          }
          return s;
        }
        void main() {
          vec3 ground = ${glsl(GROUND)};
          vec2 at = (vW.xz - uMid) / uSize;
          float fade = smoothstep(1.0, 0.25, length(at * vec2(0.62, 1.0)));
          if (fade <= 0.0) { gl_FragColor = vec4(ground, 1.0); return; }
          vec2 s = slope(vW.xz);
          vec3 v = normalize(cameraPosition - vW), n = normalize(vec3(-s.x, 1.0, -s.y));
          vec2 uv = gl_FragCoord.xy / uRes + vec2(s.x * 0.45, s.y * 0.7 - abs(s.x) * 0.1);
          // Softer the further the mirrored thing is from the surface, as on real water.
          vec3 r = vec3(0.0); float soft = 0.0035;
          r += texture2D(uMirror, uv).rgb * 0.28;
          r += (texture2D(uMirror, uv + vec2(soft * 0.4, soft)).rgb + texture2D(uMirror, uv - vec2(soft * 0.4, soft)).rgb) * 0.2;
          r += (texture2D(uMirror, uv + vec2(-soft * 0.6, soft * 2.4)).rgb + texture2D(uMirror, uv - vec2(-soft * 0.6, soft * 2.4)).rgb) * 0.16;
          float glance = pow(1.0 - max(dot(n, v), 0.0), 3.0);
          vec3 c = mix(ground * 0.72, r, 0.34 + 0.5 * glance);
          // Moonlight on the slopes.
          vec3 back = reflect(-v, n);
          float moon = pow(max(dot(back, normalize(vec3(-0.35, 0.52, -0.78))), 0.0), 60.0);
          c += vec3(0.62, 0.7, 0.67) * (moon * 0.4 + max(s.x * -0.6 - s.y * 0.8, 0.0) * 1.1 + 0.022) * uShine;
          float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
          gl_FragColor = vec4(mix(ground, c, fade) + grain * 0.006 * fade, 1.0);
        }`,
    })
  );
  water.position.y = y;
  scene.add(water);
  let next = 0;
  let clock = 0;
  return {
    uniforms,
    /** Something touched the water at x, z. */
    drop(dx: number, dz: number, power = 1) {
      drops[next++ % drops.length].set(dx, dz, clock, power);
    },
    render(camera: PerspectiveCamera, t: number) {
      clock = t;
      const { width: w, height: h } = stage.domElement;
      const mw = Math.max(2, Math.round(w / 2));
      const mh = Math.max(2, Math.round(h / 2));
      if (!mirror || mirror.w !== mw || mirror.h !== mh) {
        if (mirror) stage.free(mirror);
        mirror = stage.target(mw, mh);
      }
      uniforms.uT.value = t;
      uniforms.uRes.value = [w, h];
      uniforms.uDrops.value = drops.flatMap((d) => d.toArray());
      uniforms.uMirror.value = mirror;
      water.visible = false;
      const ok = stage.render(scene, camera, { target: mirror, mirror: y });
      water.visible = true;
      return ok && stage.render(scene, camera);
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
