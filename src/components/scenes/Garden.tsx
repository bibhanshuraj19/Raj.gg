import { RefObject, useEffect, useRef } from "react";
import {
  CanvasTexture,
  Color,
  CustomBlending,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  Mesh,
  MinEquation,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "@/lib/gl/three";
import { weld } from "@/lib/gl/geometry";
import type { Stage } from "@/lib/gl/Stage";
import { clamp, disposeAll, ease, mix } from "@/lib/sceneKit";
import { glsl, GROUND } from "@/lib/palette";
import { Scene3D, useScene } from "@/lib/useScene";

export type VoiceState = "idle" | "listening" | "thinking" | "speaking";

/* reach: how far the rings spread. deep: how deep they are cut. flow: which way they travel. twist: rings become a spiral. */
const LOOK: Record<VoiceState, { reach: number; deep: number; flow: number; twist: number }> = {
  idle: { reach: 1, deep: 1, flow: 0.12, twist: 0 },
  listening: { reach: 1.3, deep: 1.1, flow: -1.5, twist: 0 },
  thinking: { reach: 1.05, deep: 0.95, flow: 0.9, twist: 1 },
  speaking: { reach: 1.75, deep: 1.2, flow: 1.6, twist: 0 },
};

/* Three stones, never in a row and never the same size. x, z, radius, height, turn. */
const STONES = [
  { x: 0.42, z: -0.12, r: 0.6, h: 0.98, turn: 0.4, seed: 3.1, reach: 1.15 },
  { x: -0.98, z: 1.02, r: 0.36, h: 0.36, turn: 1.7, seed: 8.4, reach: 0.62 },
  { x: 1.72, z: 0.98, r: 0.26, h: 0.24, turn: 2.6, seed: 5.7, reach: 0.44 },
];
const SUN = new Vector3(-0.78, 0.46, -0.42).normalize();
const FIELD = 11;

const NOISE = `
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) { return noise(p) * 0.55 + noise(p * 2.1 + 3.0) * 0.28 + noise(p * 4.3 + 7.0) * 0.17; }`;

/** The outline of a maple leaf, as alpha. */
function mapleLeaf() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.translate(64, 74);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  const lobes = [-2.35, -1.62, -0.82, 0, 0.82, 1.62, 2.35];
  const long = [24, 41, 54, 62, 54, 41, 24];
  ctx.moveTo(0, 10);
  lobes.forEach((a, i) => {
    const at = (ang: number, r: number): [number, number] => [Math.sin(ang) * r, -Math.cos(ang) * r];
    const dip = i ? (lobes[i - 1] + a) / 2 : a - 0.4;
    ctx.lineTo(...at(dip, i ? 13 : 8));
    ctx.quadraticCurveTo(...at(a - 0.2, long[i] * 0.62), ...at(a, long[i]));
    ctx.quadraticCurveTo(...at(a + 0.2, long[i] * 0.62), ...at(i < 6 ? (a + lobes[i + 1]) / 2 : a + 0.4, i < 6 ? 13 : 8));
  });
  ctx.fill();
  ctx.fillRect(-1.3, 0, 2.6, 46);
  return new CanvasTexture(c);
}

interface Parts {
  state: { current: VoiceState };
  /** Goes up by one with every word the assistant says. */
  words: { current: number };
  /** The names of the stones, moved to where the stones are. */
  names: RefObject<HTMLElement>;
}

/**
 * A garden of raked sand at night. The rings around the large stone are the assistant's voice.
 * Scrolling lifts the camera until the garden is a map, with a name beside each stone.
 */
function build(stage: Stage, { state, words, names }: Parts): Scene3D {
  const scene = new Scene();
  scene.background = new Color(GROUND);
  const camera = new PerspectiveCamera(30, 1, 0.1, 60);
  const uMoon = { value: 0 };

  // What the visitor has raked, drawn on the graphics chip. Red is the height, green is where it is untouched.
  const rake = stage.target(1024, 1024);
  const tines = { uA: { value: [0, 0] }, uB: { value: [0, 0] } };
  const rakeScene = new Scene();
  rakeScene.background = new Color().setRGB(0.5, 1, 1, "srgb");
  rakeScene.add(
    new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        uniforms: tines,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: CustomBlending,
        blendEquation: MinEquation,
        blendEquationAlpha: MinEquation,
        vertexShader: `varying vec2 vP; void main() { vP = (position.xy * 0.5 + 0.5) * ${FIELD.toFixed(1)}; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
        fragmentShader: `
          uniform vec2 uA, uB; varying vec2 vP;
          void main() {
            vec2 ab = uB - uA; float len = length(ab); vec2 dir = ab / len;
            vec2 p = vP - uA; float along = clamp(dot(p, dir), 0.0, len);
            float away = length(p - dir * along), side = dot(p, vec2(-dir.y, dir.x));
            if (away > 0.26) discard;
            float tine = pow(0.5 + 0.5 * cos(side * 69.0), 1.6) * smoothstep(0.24, 0.2, away);
            gl_FragColor = vec4(0.5 - 0.36 * tine, 1.0 - smoothstep(0.26, 0.21, away), 1.0, 1.0);
          }`,
      })
    )
  );

  const stones = STONES.map((s) => `vec4(${s.x.toFixed(3)}, ${s.z.toFixed(3)}, ${s.r.toFixed(3)}, ${s.reach.toFixed(3)})`);
  const sand = new ShaderMaterial({
    uniforms: {
      uMoon,
      uT: { value: 0 },
      uPhase: { value: 0 },
      uReach: { value: 1 },
      uDeep: { value: 1 },
      uTwist: { value: 0 },
      uWords: { value: [-9, -9, -9, -9] },
      uTouch: { value: [0, 0, -9] },
      uSmooth: { value: new Float32Array(12) },
      uHeal: { value: 0 },
      uDrawn: { value: 0 },
      uFade: { value: new Vector2(4, 3) },
      uMid: { value: new Vector2(0.2, 0.2) },
      uFront: { value: 2 },
      uRake: { value: rake },
    },
    vertexShader: `varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      precision highp float;
      uniform float uT, uPhase, uReach, uDeep, uTwist, uDrawn, uHeal, uMoon, uWords[4]; uniform vec3 uTouch; uniform vec4 uSmooth[3]; uniform float uFront; uniform vec2 uFade, uMid; uniform sampler2D uRake; varying vec2 vP;
      ${NOISE}
      const float F = 43.0; // Grooves per unit, times two pi.
      float comb(float x) { float s = sin(x); return s * (0.82 + 0.18 * abs(s)); }

      // Height of the sand, with soft creases where one set of lines meets another.
      float sandAt(vec2 p, float calm) {
        float wob = (noise(vec3(p * 1.3, 2.0)) - 0.5) * 0.09;
        float h = comb((p.y + wob) * F);
        vec4 s[3]; s[0] = ${stones[0]}; s[1] = ${stones[1]}; s[2] = ${stones[2]};
        for (int i = 2; i >= 0; i--) {
          vec2 d = p - s[i].xy;
          float ang = atan(d.y, d.x);
          float away = length(d * vec2(1.0, 1.12)) - s[i].z * (1.0 + 0.06 * sin(ang * 3.0 + float(i) * 2.0));
          float main = i == 0 ? 1.0 : 0.0;
          float reach = s[i].w * mix(1.0 + (uReach - 1.0) * 0.45, uReach, main);
          float ph = away * F - uPhase * mix(0.35, 1.0, main);
          float ring = comb(ph);
          float curl = comb(ph + ang * 3.0);
          // Each spoken word sends one deeper ring outwards.
          float voice = 1.0;
          if (i == 0) for (int w = 0; w < 4; w++) {
            float age = uT - uWords[w], at = away - age * 1.9;
            if (age < 3.0) voice += exp(-at * at * 16.0) * exp(-age * 0.75) * 1.5;
          }
          float inside = smoothstep(reach + 0.045, reach - 0.045, away);
          h = mix(h, mix(ring, curl, uTwist * main) * voice, inside);
          h *= 1.0 - 0.75 * exp(-pow((away - reach) * 26.0, 2.0)) * calm;
        }
        return h;
      }
      void main() {
        vec2 f = (vP - uMid) / uFade;
        float open = (1.0 - smoothstep(0.55, 1.0, length(f))) * smoothstep(uFront, uFront - 1.1, vP.y);
        if (open <= 0.0) { gl_FragColor = vec4(${glsl(GROUND)}, 1.0); return; }
        vec2 uv = vP / ${FIELD.toFixed(1)} + 0.5;
        float e = 0.0045;
        float h0 = sandAt(vP, 1.0), hx = sandAt(vP + vec2(e, 0.0), 1.0), hz = sandAt(vP + vec2(0.0, e), 1.0);
        vec2 slope = vec2(hx - h0, hz - h0) / e * 0.0165 * uDeep;

        // The lines are drawn once, left to right, when the garden first appears.
        float edge = uDrawn * 9.0 - 4.5 + (noise(vec3(vP.y * 3.0, 1.0, 1.0)) - 0.5) * 0.7;
        slope *= smoothstep(edge + 0.25, edge - 0.25, vP.x);

        vec4 mine = texture2D(uRake, uv);
        float te = 1.0 / 1024.0;
        vec2 dug = vec2(texture2D(uRake, uv + vec2(te, 0.0)).r - texture2D(uRake, uv - vec2(te, 0.0)).r,
                        texture2D(uRake, uv + vec2(0.0, te)).r - texture2D(uRake, uv - vec2(0.0, te)).r) * 2.1;
        slope = mix(slope, dug, (1.0 - mine.g) * uHeal);

        // Lines too fine for the screen settle into flat sand instead of shimmering.
        float fine = length(fwidth(vP)) * F;
        slope *= 1.0 - smoothstep(0.9, 2.4, fine);
        // And everything fades to bare sand, which is the page itself.
        slope *= open;
        // Sand left smooth, for the words that are written on it.
        float plain = 0.0;
        for (int i = 0; i < 3; i++) if (uSmooth[i].z > 0.0) plain = max(plain, uSmooth[i].w * smoothstep(1.0, 0.45, length((vP - uSmooth[i].xy) / uSmooth[i].z)));
        slope *= 1.0 - plain;
        // A leaf that lands sends a faint tremor through the grains.
        vec2 td = vP - uTouch.xy; float tr = length(td) + 0.001, ta = uT - uTouch.z, tf = tr - ta * 0.75;
        if (ta < 3.0) slope += td / tr * cos(tf * 40.0) * exp(-tf * tf * 22.0) * exp(-ta * 1.6) * 0.55 * open;

        vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
        vec3 sun = vec3(${SUN.toArray().map((x) => x.toFixed(4)).join(", ")});
        float light = dot(n, sun) / sun.y;
        float up = clamp(light - 1.0, -1.0, 1.7);
        // Moonlight lies on the garden and catches one side of every ridge.
        vec3 moon = vec3(0.70, 0.74, 0.71);
        // Thin cloud passes in front of the moon.
        float cloud = smoothstep(0.3, 0.72, noise(vec3(vP * 0.34 + vec2(uT * 0.05, -uT * 0.02), uT * 0.015)) * 0.7 + noise(vec3(vP * 0.8 - uT * 0.03, 4.0)) * 0.3);
        float moonlight = uMoon * mix(0.62, 1.12, cloud) * (1.0 - plain * 0.45);
        vec3 c = ${glsl(GROUND)} + moon * open * moonlight * (0.15 + 0.58 * max(up, 0.0));
        c *= 1.0 + 0.62 * min(up, 0.0);
        float shade = 1.0;

        // Shadows that the stones throw, long and soft.
        vec4 s[3]; s[0] = ${stones[0]}; s[1] = ${stones[1]}; s[2] = ${stones[2]};
        float tall[3]; tall[0] = ${STONES[0].h.toFixed(2)}; tall[1] = ${STONES[1].h.toFixed(2)}; tall[2] = ${STONES[2].h.toFixed(2)};
        vec2 throwDir = -normalize(sun.xz);
        for (int i = 0; i < 3; i++) {
          vec2 d = vP - s[i].xy;
          float len = tall[i] * 1.15;
          float along = clamp(dot(d, throwDir), 0.0, len);
          float k = along / len;
          float away = length(d - throwDir * along) - s[i].z * mix(0.96, 0.55, k);
          shade *= 1.0 - 0.72 * smoothstep(mix(0.05, 0.3, k), mix(-0.06, -0.2, k), away) * (1.0 - k * 0.45);
          float touch = length(d) - s[i].z;
          shade *= 1.0 - 0.5 * exp(-max(touch, 0.0) * 13.0);
        }
        float grain = (hash(vec3(floor(vP * 230.0), 1.0)) - 0.5) * 0.3 * open;
        // Shadows only darken sand that the moon reaches, so the page around it stays even.
        gl_FragColor = vec4(c * mix(1.0, shade, smoothstep(0.0, 0.35, open)) * (1.0 + grain), 1.0);
      }`,
  });
  scene.add(new Mesh(new PlaneGeometry(FIELD * 2.4, FIELD * 2).rotateX(-Math.PI / 2), sand));

  // Stones: weathered, darker below, with moss where the shade keeps them damp.
  const rockMat = new ShaderMaterial({
    uniforms: { uMoon },
    vertexShader: `varying vec3 vN, vW, vL; void main() { vN = normalize(mat3(modelMatrix) * normal); vL = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      uniform float uMoon; varying vec3 vN, vW, vL; ${NOISE}
      void main() {
        vec3 n = normalize(vN);
        float g = fbm(vL * 9.0), big = fbm(vL * 2.6 + 4.0);
        n = normalize(n + (vec3(noise(vL * 26.0), noise(vL * 26.0 + 9.0), noise(vL * 26.0 + 17.0)) - 0.5) * 0.5);
        vec3 sun = vec3(${SUN.toArray().map((x) => x.toFixed(4)).join(", ")});
        float lit = max(dot(n, sun), 0.0);
        float sky = 0.5 + 0.5 * n.y;
        vec3 rock = mix(vec3(0.17, 0.185, 0.18), vec3(0.42, 0.43, 0.41), g * 0.55 + big * 0.35);
        // Grit and pale flecks, so the stone holds up from close by.
        float grit = noise(vL * 74.0);
        rock *= 0.8 + 0.4 * grit;
        rock += 0.16 * smoothstep(0.74, 0.86, noise(vL * 41.0 + 5.0));
        float damp = smoothstep(0.42, 0.66, big + n.y * 0.16 - vW.y * 0.24 + (g - 0.5) * 0.35);
        vec3 moss = mix(vec3(0.19, 0.235, 0.13), vec3(0.4, 0.45, 0.25), noise(vL * 42.0));
        vec3 base = mix(rock, moss, damp * smoothstep(-0.2, 0.35, n.y));
        vec3 c = base * (vec3(0.2, 0.22, 0.225) + 0.3 * sky + vec3(1.2, 1.28, 1.24) * lit);
        c += vec3(0.7, 0.78, 0.74) * 0.26 * pow(1.0 - max(dot(n, normalize(cameraPosition - vW)), 0.0), 3.0);
        c *= smoothstep(-0.03, 0.16, vW.y) * 0.45 + 0.55;
        gl_FragColor = vec4(mix(${glsl(GROUND)}, c, uMoon), 1.0);
      }`,
  });
  const wave = (x: number, y: number, z: number, s: number) =>
    Math.sin(x * 2.1 + s) * Math.sin(y * 1.8 + s * 1.7) * 0.5 +
    Math.sin(z * 3.4 + s * 2.3 + x) * 0.28 +
    Math.sin((x + y + z) * 5.2 + s * 3.1) * 0.13;
  const ball = weld(new IcosahedronGeometry(1, 18));
  STONES.forEach((s) => {
    const geo = ball.clone();
    const at = geo.getAttribute("position");
    const v = new Vector3();
    for (let i = 0; i < at.count; i++) {
      v.fromBufferAttribute(at, i);
      const k = 1 + wave(v.x, v.y, v.z, s.seed) * 0.2;
      // Shave the sides a little, as if the stone had split along its grain.
      const cut = Math.min(1, 0.86 / Math.max(0.001, Math.abs(v.x * 0.8 + v.z * 0.6)));
      v.multiplyScalar(k * (0.55 + 0.45 * cut));
      at.setXYZ(i, v.x * s.r * 1.04, Math.max(-0.1, v.y * s.h * 0.92 + s.h * 0.08), v.z * s.r * 0.92);
    }
    geo.computeVertexNormals();
    const mesh = new Mesh(geo, rockMat);
    mesh.position.set(s.x, 0, s.z);
    mesh.rotation.y = s.turn;
    scene.add(mesh);
  });

  // Maple leaves, falling one at a time.
  const leafMap = mapleLeaf();
  const leafVert = `varying vec2 vUv; varying vec3 vN, vW; void main() { vUv = uv; vec3 p = position; p.z += dot(p.xy, p.xy) * 1.6; vN = mat3(modelMatrix) * normalize(vec3(-p.xy * 3.2, 1.0)); vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const leaves = Array.from({ length: 6 }, (_, i) => {
    const uniforms = { uMap: { value: leafMap }, uA: { value: 0 }, uTone: { value: i / 6 }, uMoon };
    const leaf = new Mesh(
      new PlaneGeometry(0.2, 0.2, 5, 5),
      new ShaderMaterial({
        uniforms,
        side: DoubleSide,
        transparent: true,
        depthWrite: false,
        vertexShader: leafVert,
        fragmentShader: `uniform sampler2D uMap; uniform float uA, uTone, uMoon; varying vec2 vUv; varying vec3 vN, vW;
          void main() {
            float a = texture2D(uMap, vUv).a; if (a < 0.02) discard;
            vec3 n = normalize(vN); float d = dot(n, vec3(${SUN.toArray().map((x) => x.toFixed(4)).join(", ")}));
            float lit = max(d, 0.0) + max(-d, 0.0) * 0.55;
            float vein = 1.0 - 0.25 * smoothstep(0.03, 0.0, abs(vUv.x - 0.5));
            vec3 c = mix(vec3(0.72, 0.18, 0.1), vec3(0.86, 0.36, 0.12), uTone) * (0.34 + 1.0 * lit) * vein;
            gl_FragColor = vec4(c, a * uA * uMoon);
          }`,
      })
    );
    const under = new Mesh(
      new PlaneGeometry(0.26, 0.26).rotateX(-Math.PI / 2),
      new ShaderMaterial({
        uniforms: { uA: { value: 0 } },
        transparent: true,
        depthWrite: false,
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform float uA; varying vec2 vUv; void main() { gl_FragColor = vec4(0.02, 0.03, 0.03, uA * smoothstep(0.5, 0.05, length(vUv - 0.5))); }`,
      })
    );
    under.position.y = 0.006;
    leaf.renderOrder = 2;
    under.renderOrder = 1;
    const spin = new Group();
    spin.add(leaf);
    scene.add(spin, under);
    return { spin, uniforms, shade: under.material.uniforms.uA, under, x: 0, z: 0, y: 0, vx: 0, vz: 0, turn: 0, age: -1, phase: i * 1.9, down: false };
  });
  type Leaf = (typeof leaves)[number];
  const SPOTS = [
    [-0.25, 1.35],
    [1.25, 0.62],
    [-1.55, 0.1],
    [0.75, 1.55],
    [-0.45, 0.5],
    [2.0, 0.25],
  ];
  let spotAt = 0;
  const letGo = (l: Leaf, lying: boolean) => {
    [l.x, l.z] = SPOTS[spotAt++ % SPOTS.length];
    l.y = lying ? 0.02 : 2.7;
    l.down = lying;
    l.age = 0;
    l.vx = l.vz = 0;
    l.turn = l.phase * 2;
  };
  letGo(leaves[0], true);
  letGo(leaves[1], true);
  let nextLeaf = 2;
  let untilLeaf = 3.4;

  // Raking.
  const canvas = stage.domElement;
  canvas.style.touchAction = "pan-y";
  const ray = new Vector3();
  /** Where a point of the canvas, from 0 to 1, touches the ground. */
  const toGround = (px: number, py: number): [number, number] | null => {
    const { x, y, w, h } = stage.room;
    ray.set(((px - x) / w) * 2 - 1, 1 - ((py - y) / h) * 2, 0.5).unproject(camera).sub(camera.position);
    if (ray.y > -0.001) return null;
    const k = -camera.position.y / ray.y;
    return [camera.position.x + ray.x * k, camera.position.z + ray.z * k];
  };
  const strokes: [number, number, number, number][] = [];
  let from: [number, number] | null = null;
  let pressed = false;
  let fresh = 0;
  let clean = false;
  const spot = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    return toGround((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
  };
  const down = (e: PointerEvent) => {
    pressed = true;
    from = spot(e);
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" && !pressed) return;
    const to = spot(e);
    if (!to) return;
    if (from) {
      const dx = to[0] - from[0];
      const dz = to[1] - from[1];
      const len = Math.hypot(dx, dz);
      if (len < 0.02) return;
      if (len < 2.5) {
        strokes.push([...from, ...to]);
        fresh = 9;
        // The rake brushes leaves aside.
        leaves.forEach((l) => {
          if (!l.down || Math.hypot(l.x - to[0], l.z - to[1]) > 0.36) return;
          l.vx += (dx / len) * 1.1 + (l.x - to[0]);
          l.vz += (dz / len) * 1.1 + (l.z - to[1]);
        });
      }
    }
    from = to;
  };
  const end = () => {
    pressed = false;
    from = null;
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  canvas.addEventListener("pointerleave", end);

  const cur = { ...LOOK.idle };
  let drawn = 0;
  let intro = 0;
  let heard = words.current;
  let word = 0;
  let sinceWord = 9;
  let lift = -1;
  let base = { ...stage.room };
  // Two ways to look at the garden: from beside it, and from above.
  const low = { far: 6, pitch: 0.66, yaw: 0, at: new Vector3(0.25, 0.1, 0.3), fade: [4, 3], front: 2 };
  const high = { far: 9, pitch: 1.47, yaw: 0, at: new Vector3(0.36, 0, 0.42), fade: [6, 5], front: 9 };
  const look = new Vector3();
  const tan = Math.tan((camera.fov * Math.PI) / 360);
  const section = canvas.parentElement?.closest<HTMLElement>(".hero") ?? null;
  const labels = Array.from(names.current?.children ?? []) as HTMLElement[];
  const p3 = new Vector3();

  const aim = (k: number) => {
    const e = ease(k);
    const { x, y, w, h } = base;
    stage.room = { x: mix(x, 0, e), y: mix(y, 0, e), w: mix(w, 1, e), h: mix(h, 1, e) };
    camera.aspect = (stage.width * stage.room.w) / Math.max(1, stage.height * stage.room.h);
    camera.updateProjectionMatrix();
    const enter = (1 - ease(intro)) * (1 - e);
    const far = mix(low.far, high.far, e) * (1 + enter * 0.16);
    const pitch = mix(low.pitch, high.pitch, e) + enter * 0.12;
    const yaw = mix(0, high.yaw, e) - enter * 0.1;
    look.copy(low.at).lerp(high.at, e);
    camera.position.set(
      look.x + far * Math.sin(yaw) * Math.cos(pitch),
      look.y + far * Math.sin(pitch),
      look.z + far * Math.cos(yaw) * Math.cos(pitch)
    );
    camera.lookAt(look);
    camera.updateMatrixWorld();
    const u = sand.uniforms;
    u.uFade.value.set(mix(low.fade[0], high.fade[0], e), mix(low.fade[1], high.fade[1], e));
    u.uMid.value.set(mix(0.25, high.at.x, e), mix(0.1, high.at.z, e));
    u.uFront.value = mix(low.front, high.front, e * e);

    section?.style.setProperty("--climb", k.toFixed(3));
    section?.toggleAttribute("data-climbed", k > 0.45);

    // Names sit under their stones, on sand that is left smooth for them.
    const show = clamp((k - 0.5) / 0.32);
    names.current?.style.setProperty("--show", show.toFixed(3));
    names.current?.toggleAttribute("data-on", show > 0.5);
    labels.forEach((el, i) => {
      const s = STONES[i];
      if (show <= 0) return (u.uSmooth.value[i * 4 + 2] = 0);
      p3.set(s.x, 0, s.z).project(camera);
      const half = el.offsetWidth / 2 + 16;
      const px = clamp((p3.x * 0.5 + 0.5) * stage.width, half, stage.width - half);
      const unit = stage.height / (2 * tan * far);
      const py = (0.5 - p3.y * 0.5) * stage.height + s.r * unit * 1.12 + 10;
      el.style.transform = `translate(${(px - el.offsetWidth / 2).toFixed(1)}px, ${py.toFixed(1)}px)`;
      const g = toGround(px / stage.width, (py + el.offsetHeight / 2) / stage.height);
      if (g) u.uSmooth.value.set([g[0], g[1], (half / unit) * 1.25, show], i * 4);
    });
  };

  return {
    resize() {
      const { width: W, height: H } = stage;
      const box = canvas.parentElement!;
      base = { x: parseFloat(getComputedStyle(box).getPropertyValue("--room-x")) || 0, y: 0, w: 1, h: 1 };
      base.w = 1 - base.x;
      if (W < 900) {
        // On a phone the garden lies between the introduction and the question bar.
        const top = section?.querySelector<HTMLElement>(".hero-name");
        const ask = section?.querySelector<HTMLElement>(".hero-ask");
        if (top && ask) {
          const a = top.offsetTop + top.offsetHeight;
          base.y = a / H;
          base.h = Math.max(0.2, (ask.offsetTop - a) / H);
        }
      }
      const ratio = (W * base.w) / (H * base.h);
      const z = Math.max(4.4 / (2 * tan * ratio), 3.15 / (2 * tan));
      low.far = z * 1.01;
      const seen = z * tan * ratio;
      low.fade = [Math.min(5, seen * 1.06), Math.min(4.2, z * tan * 1.7)];
      // Seen from above, a tall screen gets the garden turned on its side.
      const tall = W / H < 1;
      high.yaw = tall ? -1.45 : -0.16;
      high.far = Math.max((tall ? 5.1 : 4.3) / (2 * tan), (tall ? 2.5 : 5.6) / (2 * tan * (W / H)));
      high.at.set(tall ? 0.22 : 0.36, 0, tall ? 0.46 : 0.62);
      high.fade = tall ? [4.2, 3.2] : [5.2, 4];
      lift = -1;
      // The front of the low view, where the sand has to have faded out.
      const pitch = low.pitch + Math.atan(tan);
      low.front = low.at.z + low.far * Math.cos(low.pitch) - (low.at.y + low.far * Math.sin(low.pitch)) / Math.tan(pitch) - 0.03;
    },
    frame(t, dt, still) {
      const to = LOOK[state.current];
      const k = Math.min(1, dt * 2.6);
      (Object.keys(cur) as (keyof typeof cur)[]).forEach((key) => (cur[key] += (to[key] - cur[key]) * k));
      const u = sand.uniforms;
      u.uT.value = t;
      if (!still) u.uPhase.value += cur.flow * dt * 5;
      u.uReach.value = cur.reach;
      u.uDeep.value = cur.deep;
      u.uTwist.value = cur.twist;
      if (stage.drawn || still) {
        drawn = still ? 1 : Math.min(1, drawn + dt / 3.4);
        intro = still ? 1 : Math.min(1, intro + dt / 2.6);
      }
      uMoon.value = ease(intro * 1.6);
      u.uDrawn.value = drawn * drawn * (3 - 2 * drawn) * 1.05;

      sinceWord += dt;
      if (words.current !== heard && sinceWord > 0.2 && !still) {
        heard = words.current;
        sinceWord = 0;
        u.uWords.value[word++ % 4] = t;
      }

      // How far the reader has scrolled through the opening.
      const r = section?.getBoundingClientRect();
      const path = r ? r.height - window.innerHeight : 0;
      const want = r && path > 40 ? clamp(-r.top / path / 0.86) : 0;
      const was = lift;
      lift = lift < 0 || still ? want : lift + (want - lift) * Math.min(1, dt * 9);
      if (was !== lift || intro < 1) aim(lift);

      // Rake.
      if (!clean) {
        // The first time, and after everything has healed, start from untouched sand.
        const quad = rakeScene.children[0];
        quad.visible = false;
        clean = stage.render(rakeScene, camera, { target: rake });
        quad.visible = true;
      }
      strokes.splice(0).forEach(([ax, az, bx, bz]) => {
        tines.uA.value = [ax + FIELD / 2, az + FIELD / 2];
        tines.uB.value = [bx + FIELD / 2, bz + FIELD / 2];
        stage.render(rakeScene, camera, { target: rake, keep: true });
      });
      if (fresh > 0) {
        fresh -= dt;
        // The wind slowly smooths whatever was raked.
        u.uHeal.value = clamp(fresh / 3);
        if (fresh <= 0) clean = false;
      }

      // Leaves.
      if (!still && intro >= 1) {
        untilLeaf -= dt;
        if (untilLeaf <= 0) {
          untilLeaf = 6.5;
          letGo(leaves[nextLeaf++ % leaves.length], false);
        }
      }
      leaves.forEach((l) => {
        if (l.age < 0) return;
        l.age += dt;
        l.x += l.vx * dt;
        l.z += l.vz * dt;
        const speed = Math.hypot(l.vx, l.vz);
        l.turn += speed * dt * 3;
        l.vx *= 1 - Math.min(1, dt * 2.6);
        l.vz *= 1 - Math.min(1, dt * 2.6);
        if (!l.down) {
          l.y -= dt * (0.42 + 0.16 * Math.sin(l.age * 2.6 + l.phase));
          l.turn += dt * 0.7;
          if (l.y <= 0.02) {
            l.y = 0.02;
            l.down = true;
            u.uTouch.value = [l.x, l.z, t];
          }
        }
        const air = clamp(l.y / 0.5);
        const sway = Math.sin(l.age * 1.7 + l.phase) * air;
        l.spin.position.set(l.x + sway * 0.3, l.y + Math.min(0.12, speed * 0.1), l.z + Math.cos(l.age * 1.3 + l.phase) * 0.14 * air);
        l.spin.rotation.set(-Math.PI / 2 + Math.cos(l.age * 1.7 + l.phase) * 0.75 * air + speed * 0.3, sway * 0.7, l.turn);
        l.under.position.x = l.spin.position.x + l.y * 0.5;
        l.under.position.z = l.spin.position.z + l.y * 0.27;
        // Never on top of a name.
        const smooth = u.uSmooth.value;
        let cover = 0;
        for (let i = 0; i < 12; i += 4)
          if (smooth[i + 2] > 0) cover = Math.max(cover, smooth[i + 3] * clamp(1.6 - (1.6 * Math.hypot(l.x - smooth[i], l.z - smooth[i + 1])) / smooth[i + 2]) * 2);
        const alpha = clamp(l.age / 0.8) * (1 - clamp(cover));
        l.uniforms.uA.value = alpha;
        l.shade.value = alpha * 0.75 * (1 - clamp(l.y / 1.1));
      });

      stage.render(scene, camera);
    },
    dispose() {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", end);
      canvas.removeEventListener("pointercancel", end);
      canvas.removeEventListener("pointerleave", end);
      leafMap.dispose();
      disposeAll(scene);
    },
  };
}

export default function Garden({ state, words, names }: { state: VoiceState; words: Parts["words"]; names: Parts["names"] }) {
  const live = useRef(state);
  useEffect(() => {
    live.current = state;
  }, [state]);
  const { ref, failed, ready } = useScene((s) => build(s, { state: live, words, names }));
  if (failed) return <span data-no-3d />;
  return <div ref={ref} className="hero-canvas" style={{ opacity: ready ? 1 : 0 }} />;
}
