import { RefObject } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
} from "@/lib/gl/three";
import { calendar, microphone, network, speech } from "@/lib/shapes";
import { GROUND, MOON, MOSS, rgb } from "@/lib/palette";
import { clamp } from "@/lib/sceneKit";
import type { Stage } from "@/lib/gl/Stage";
import { Scene3D, useScene } from "@/lib/useScene";

const SHAPES = [microphone, network, calendar, speech];
/* Which way each shape faces: tilt, then turn. */
const POSE = [
  [0.05, 0.25],
  [0.12, 0.5],
  [0.08, -0.5],
  [0.52, 0.3],
];

const vertexShader = `
  attribute vec4 s0, s1, s2, s3;
  attribute vec3 rnd;
  uniform float uStep, uT, uPx, uFocus, uIn;
  varying float vTone, vA, vSoft;

  // Each returns the point's place; tone (white to green) and brightness come out alongside.
  vec3 mic(vec4 a, out float tone, out float lit) {
    if (a.w < 1.5) { tone = a.w; lit = 0.85; return a.xyz; }
    float k = fract(a.y + uT * 0.16);
    float r = mix(1.15, 0.42, k);
    tone = 1.0;
    lit = sin(3.14159 * k);
    return vec3(mix(-2.5, -0.62, k) + a.z, 0.78 + sin(a.x) * r, cos(a.x) * r);
  }
  vec3 net(vec4 a, out float tone, out float lit) {
    float node = step(3.5, a.w);
    float u = fract(a.w) / 0.99;
    // One wave of activity at a time, input to output.
    float d = u - (fract(uT * 0.22) * 1.5 - 0.25);
    float pulse = exp(-d * d * mix(260.0, 60.0, node));
    tone = pulse;
    lit = mix(0.2, 0.75, node) + pulse;
    return a.xyz * (1.0 + node * pulse * 0.02);
  }
  vec3 cal(vec4 a, out float tone, out float lit) {
    tone = a.w; lit = 0.8;
    if (a.w < 1.5) return a.xyz;
    tone = 1.0; lit = 1.0;
    float up = 0.16 + 0.1 * sin(uT * 1.8);
    return a.xyz + vec3(0.0, 0.0, a.w > 2.5 ? up * 1.5 : up);
  }
  vec3 land(vec4 a, out float tone, out float lit) {
    float x = a.x, z = a.z;
    float env = exp(-x * x * 0.32) * (0.55 + 0.45 * sin(uT * 1.1 + x * 1.4));
    float h = sin(x * 3.1 - uT * 2.6 + z * 0.8) * 0.45 + sin(x * 6.3 + uT * 3.4 - z * 2.2) * 0.28 + sin(z * 3.4 + uT * 1.2) * 0.3;
    h = max(h, -0.15) * env * 1.25;
    tone = smoothstep(0.1, 0.62, h);
    lit = 0.35 + smoothstep(0.0, 0.5, h) * 0.65;
    lit *= smoothstep(2.35, 1.7, abs(x));
    return vec3(x, h - 0.15, z);
  }
  vec3 shape(int i, out float tone, out float lit) {
    if (i == 0) return mic(s0, tone, lit);
    if (i == 1) return net(s1, tone, lit);
    if (i == 2) return cal(s2, tone, lit);
    return land(s3, tone, lit);
  }

  void main() {
    int i = int(min(floor(uStep), 2.0));
    float f = clamp(uStep - float(i), 0.0, 1.0);
    // Points leave one after another, not all at once.
    float k = smoothstep(0.0, 1.0, clamp(f * 1.6 - rnd.x * 0.6, 0.0, 1.0));
    float t0, t1, l0, l1;
    vec3 a = shape(i, t0, l0);
    vec3 b = shape(i + 1, t1, l1);
    vec3 p = mix(a, b, k);
    float loose = sin(3.14159 * k);
    // Between shapes the points travel as a current, not a cloud: each follows the swirl where it is.
    vec3 q = p * 1.5 + rnd * 0.5;
    vec3 stream = vec3(sin(q.y * 1.7 + uT * 0.6) + cos(q.z * 1.3), sin(q.z * 1.9 - uT * 0.5) + cos(q.x * 1.5), sin(q.x * 1.6 + uT * 0.4) + cos(q.y * 1.4));
    p += stream * loose * 0.42 + (rnd - 0.5) * loose * 0.7;
    // At the very start the points gather out of the dark.
    p += (normalize(rnd - 0.5) * 2.6 + stream * 0.5) * uIn * uIn;
    float turn = loose * (rnd.y - 0.2) * 1.4;
    p.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p.xz;
    vTone = mix(t0, t1, k);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float near = smoothstep(-9.0, -4.5, mv.z);
    vA = mix(l0, l1, k) * mix(0.35, 1.0, near);
    // Depth of field: what is off the focal plane grows larger and fainter.
    float blur = min(abs(mv.z + uFocus) * 0.42, 1.6);
    blur = max(blur - 0.18, 0.0) * step(0.72, rnd.z) * 1.6;
    vSoft = blur;
    vA *= (1.0 - uIn * 0.8) / (1.0 + blur * blur * 3.2);
    gl_PointSize = uPx * (0.7 + rnd.z * 0.6) * (1.0 + vTone * 0.35) * (1.0 + blur * 1.8) / -mv.z;
  }`;

const fragmentShader = `
  uniform vec3 uWhite, uGreen;
  varying float vTone, vA, vSoft;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(mix(uWhite, uGreen, clamp(vTone, 0.0, 1.0)), min(vA, 1.0) * mix(0.9, 0.68, clamp(vTone, 0.0, 1.0)) * smoothstep(0.5, mix(0.3, 0.1, clamp(vSoft, 0.0, 1.0)), d));
  }`;

function build(stage: Stage, steps: RefObject<HTMLElement>): Scene3D {
  const scene = new Scene();
  scene.background = new Color(GROUND);
  const camera = new PerspectiveCamera(34, 1, 0.1, 40);
  const small = window.innerWidth < 1024;
  const n = small ? 22000 : 48000;

  const geo = new BufferGeometry();
  const rnd = new Float32Array(n * 3).map(() => Math.random());
  geo.setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute("rnd", new BufferAttribute(rnd, 3));
  SHAPES.forEach((make, i) => geo.setAttribute(`s${i}`, new BufferAttribute(make(n), 4)));

  const mat = new ShaderMaterial({
    uniforms: {
      uStep: { value: 0 },
      uT: { value: 0 },
      uPx: { value: 1 },
      uFocus: { value: 7 },
      uIn: { value: 1 },
      uWhite: { value: rgb(MOON) },
      uGreen: { value: rgb(MOSS) },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const cloud = new Points(geo, mat);
  cloud.frustumCulled = false;
  const rig = new Group();
  rig.add(cloud);
  scene.add(rig);

  let step = -1;
  let drag: number | null = null;
  let spin = 0;
  const canvas = stage.domElement;
  canvas.style.touchAction = "pan-y";
  canvas.style.cursor = "grab";
  const down = (e: PointerEvent) => {
    drag = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (drag === null) return;
    spin += (e.clientX - drag) * 0.008;
    drag = e.clientX;
  };
  const up = () => (drag = null);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);

  /** Where the reader is: 0 at the first step, 3 at the last, holding still while a step is centered. */
  const readStep = () => {
    const items = steps.current?.children;
    if (!items?.length) return 0;
    const line = window.innerHeight * (window.innerWidth < 1024 ? 0.65 : 0.46);
    const mids = Array.from(items, (el) => {
      const r = (el.firstElementChild ?? el).getBoundingClientRect();
      return r.top + r.height / 2;
    });
    if (line <= mids[0]) return 0;
    for (let i = 0; i < mids.length - 1; i++) {
      if (line < mids[i + 1]) {
        const f = (line - mids[i]) / (mids[i + 1] - mids[i]);
        return i + Math.min(1, Math.max(0, (f - 0.22) / 0.56));
      }
    }
    return mids.length - 1;
  };

  return {
    resize(w, h) {
      camera.aspect = w / h;
      const half = Math.tan((camera.fov * Math.PI) / 360);
      camera.position.z = Math.max(3.75 / (2 * half), 4.7 / (2 * half * camera.aspect));
      camera.updateProjectionMatrix();
      mat.uniforms.uFocus.value = camera.position.z - 0.35;
      mat.uniforms.uPx.value = Math.max(h, w * 0.8) * stage.getPixelRatio() * (small ? 0.0235 : 0.0165);
    },
    frame(t, dt, still) {
      const to = readStep();
      step = step < 0 ? to : step + (to - step) * Math.min(1, dt * 6);
      mat.uniforms.uStep.value = step;
      // Gathers as the stage arrives, and lets go again when it leaves.
      const gone = still ? 0 : clamp((Math.abs(stage.scroll) - 0.12) / 0.7);
      mat.uniforms.uIn.value += (gone - mat.uniforms.uIn.value) * (still ? 1 : Math.min(1, dt * 5));
      // Only the step being told is lit.
      Array.from(steps.current?.children ?? []).forEach((el, i) => {
        (el as HTMLElement).style.opacity = still ? "" : clamp(1.25 - Math.abs(step - i) * 2.4, 0.06, 1).toFixed(3);
      });
      mat.uniforms.uT.value = t;
      if (drag === null) spin *= 1 - Math.min(1, dt * 1.2);

      const i = Math.min(Math.floor(step), POSE.length - 2);
      const f = step - i;
      const e = f * f * (3 - 2 * f);
      rig.rotation.x = POSE[i][0] + (POSE[i + 1][0] - POSE[i][0]) * e;
      rig.rotation.y = -stage.scroll * 0.6 + POSE[i][1] + (POSE[i + 1][1] - POSE[i][1]) * e + Math.sin(t * 0.45) * 0.22 + spin;
      stage.render(scene, camera);
    },
    dispose() {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      geo.dispose();
      mat.dispose();
    },
  };
}

/** One cloud of points that becomes each step of the story as the reader scrolls. */
export default function StoryScene({ steps }: { steps: RefObject<HTMLElement> }) {
  const { ref, ready, failed } = useScene((s) => build(s, steps));
  // Without WebGL the stage is hidden (see .story-stage) and the text stands on its own.
  if (failed) return <span data-no-3d />;
  return <div ref={ref} className="w-full h-full transition-opacity duration-1000" style={{ opacity: ready ? 1 : 0 }} />;
}
