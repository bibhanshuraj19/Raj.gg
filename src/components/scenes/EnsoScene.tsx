import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Group, PerspectiveCamera, Points, Scene, ShaderMaterial } from "@/lib/gl/three";
import type { Stage } from "@/lib/gl/Stage";
import { glsl, GROUND, MOON, MOSS } from "@/lib/palette";
import { clamp, ease, pond, random } from "@/lib/sceneKit";
import { Scene3D, useScene } from "@/lib/useScene";

const BRISTLES = 58;

/** An enso, the circle a zen monk draws in one breath. Here the ink is light, and it is drawn as the reader arrives. */
function build(stage: Stage): Scene3D {
  const scene = new Scene();
  scene.background = new Color(GROUND);
  const camera = new PerspectiveCamera(30, 1, 0.1, 40);
  const water = pond(stage, scene, -1.36, { size: 6.2, shine: 0.9 });

  // Each point belongs to a bristle of the brush. Some bristles run dry before the stroke ends.
  const n = window.innerWidth < 768 ? 22000 : 46000;
  const r = random(77);
  const dry = Array.from({ length: BRISTLES }, (_, i) => {
    const edge = Math.abs(i / (BRISTLES - 1) - 0.5) * 2;
    return { end: 1 - r() ** 2 * (0.3 + edge * 0.5), gap: r(), load: 0.12 + r() ** 1.7 * 0.88 };
  });
  const ink = new Float32Array(n * 4);
  const rnd = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const b = Math.floor(r() * BRISTLES);
    // Points gather into streaks along the stroke, as wet ink does.
    const at = Math.min(1, Math.max(0, r() ** 0.92));
    const d = dry[b];
    const breaks = Math.sin(at * 90 * (0.4 + d.gap) + d.gap * 40) > 1.25 - at * 1.5 ? 0.25 : 1;
    const wet = at < d.end ? 1 : Math.max(0, 1 - (at - d.end) * 9);
    ink.set([at, (b / (BRISTLES - 1) - 0.5) * 2 + (r() - 0.5) * 0.014, d.load * wet * breaks, r()], i * 4);
    rnd.set([r() - 0.5, r() - 0.5, r() - 0.5], i * 3);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(rnd, 3));
  geo.setAttribute("ink", new BufferAttribute(ink, 4));
  const uniforms = {
    uT: { value: 0 },
    uDraw: { value: 0 },
    uPx: { value: 1 },
    uAt: { value: [9, 9] },
    uPush: { value: 0 },
  };
  const brush = new Points(
    geo,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: `
        attribute vec4 ink; uniform float uT, uDraw, uPx, uPush; uniform vec2 uAt; varying float vA, vHot;
        void main() {
          float at = ink.x, side = ink.y;
          // The brush lands heavy, thins through the turn, and lifts at the end.
          float wide = 0.17 * smoothstep(-0.02, 0.05, at) * mix(1.0, 0.42, smoothstep(0.05, 0.75, at)) * (1.0 + 0.16 * sin(at * 11.0));
          float a = -2.05 - at * 5.95;
          float r = 1.2 + 0.035 * sin(a * 2.0 + 0.7) + side * wide - at * 0.05;
          vec3 p = vec3(cos(a) * r + 0.05, sin(a) * r, position.z * 0.05 + sin(at * 6.28 + uT * 0.5) * 0.035);
          // Ahead of the brush there is nothing. At its tip the ink is still in the air.
          float since = uDraw * 1.12 - at;
          float wetness = exp(-max(since, 0.0) * 16.0);
          p += (position + vec3(0.0, 0.25, 0.4)) * wetness * 0.55;
          // It is breath, not paint: it drifts a little.
          p.xy += vec2(sin(uT * 0.7 + p.y * 4.0 + ink.w * 6.0), cos(uT * 0.6 + p.x * 4.0 + ink.w * 6.0)) * 0.006;
          // The pointer parts it.
          vec2 d = p.xy - uAt; float k = exp(-dot(d, d) * 9.0) * uPush;
          p.xy += normalize(d + 0.0001) * k * 0.2 + vec2(-d.y, d.x) * k * 0.9;
          p.z += k * position.x * 0.8;
          vHot = clamp(wetness + k * 0.7, 0.0, 1.0);
          vA = ink.z * step(0.0, since) * (0.5 + ink.w * 0.5) * (1.0 - 0.35 * k);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uPx * (0.6 + ink.w * 0.8) * (1.0 + vHot * 0.7) / -mv.z;
        }`,
      fragmentShader: `varying float vA, vHot; void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5 || vA < 0.01) discard; gl_FragColor = vec4(mix(${glsl(MOON)}, ${glsl(MOSS)}, vHot), vA * smoothstep(0.5, 0.2, d) * 0.85); }`,
    })
  );
  const rig = new Group();
  rig.position.y = 0.12;
  rig.add(brush);
  scene.add(rig);

  let push = 0;
  let to = [9, 9];
  let tilt = [0, 0];
  const canvas = stage.domElement;
  const onMove = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    if (e.clientY < b.top || e.clientY > b.bottom) return;
    const high = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    const x = ((e.clientX - b.left) / b.width) * 2 - 1;
    const y = 1 - ((e.clientY - b.top) / b.height) * 2;
    if (push < 0.02) uniforms.uAt.value = [x * high * camera.aspect, y * high];
    to = [x * high * camera.aspect, y * high];
    tilt = [x, y];
    push = 1;
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onMove, { passive: true });

  let draw = 0;
  let seen = false;
  let ripple = 2;

  return {
    resize(w, h) {
      camera.aspect = w / h;
      const half = Math.tan((camera.fov * Math.PI) / 360);
      camera.position.set(0, 0.16, Math.max(3.7 / (2 * half), 2.95 / (2 * half * camera.aspect)));
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      uniforms.uPx.value = h * stage.getPixelRatio() * (n > 30000 ? 0.0155 : 0.02);
    },
    frame(t, dt, still) {
      if (stage.scroll > -0.45) seen = true;
      if (seen) draw = still ? 1 : Math.min(1, draw + dt / 2.8);
      // One breath: quick through the turn, slow at both ends.
      uniforms.uDraw.value = mixEase(draw);
      uniforms.uT.value = t;
      push *= 1 - Math.min(1, dt * 0.9);
      uniforms.uPush.value += (push - uniforms.uPush.value) * Math.min(1, dt * 6);
      const at = uniforms.uAt.value;
      uniforms.uAt.value = [0, 1].map((i) => at[i] + (to[i] - at[i]) * Math.min(1, dt * 7));
      rig.rotation.y += ((still ? 0 : Math.sin(t * 0.3) * 0.1 + tilt[0] * 0.12) - rig.rotation.y) * Math.min(1, dt * 2);
      rig.rotation.x += ((still ? 0 : -tilt[1] * 0.06) - rig.rotation.x) * Math.min(1, dt * 2);
      ripple -= dt;
      if (ripple <= 0 && draw >= 1 && !still) {
        ripple = 3.4;
        water.drop(Math.sin(t) * 0.5, 0.1, 0.5);
      }
      water.render(camera, t);
    },
    dispose() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      geo.dispose();
    },
  };
}
const mixEase = (k: number) => clamp(ease(k) * 0.75 + k * 0.25);

export default function EnsoScene() {
  const { ref, ready, failed } = useScene(build);
  if (failed) return <span data-no-3d />;
  return <div ref={ref} aria-hidden className="scene" style={{ opacity: ready ? 1 : 0 }} />;
}
