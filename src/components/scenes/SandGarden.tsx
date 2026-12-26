import { useEffect, useRef } from "react";
import {
  BufferGeometry,
  CanvasTexture,
  Color,
  IcosahedronGeometry,
  LinearFilter,
  Mesh,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { disposeAll } from "@/lib/sceneKit";
import { glsl, GROUND } from "@/lib/palette";
import { Scene3D, useScene } from "@/lib/useScene";

export type VoiceState = "idle" | "listening" | "thinking" | "speaking";

/* reach: how far the rings spread. deep: how deep they are cut. flow: which way they travel. twist: rings become a spiral. */
const LOOK: Record<VoiceState, { reach: number; deep: number; flow: number; twist: number; beat: number }> = {
  idle: { reach: 1, deep: 1, flow: 0.12, twist: 0, beat: 0 },
  listening: { reach: 1.3, deep: 1.1, flow: -1.5, twist: 0, beat: 0.25 },
  thinking: { reach: 1.05, deep: 0.95, flow: 0.9, twist: 1, beat: 0 },
  speaking: { reach: 1.75, deep: 1.25, flow: 2.1, twist: 0, beat: 1 },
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

/** A field of raked sand around three stones. The rings around the stones are the assistant's voice. */
function build(renderer: WebGLRenderer, state: { current: VoiceState }): Scene3D {
  const scene = new Scene();
  scene.background = new Color(GROUND);
  const camera = new PerspectiveCamera(30, 1, 0.1, 60);

  // What the visitor has raked. Red is the groove height, green is how much it replaces the pattern.
  const rake = document.createElement("canvas");
  rake.width = rake.height = 1024;
  const pen = rake.getContext("2d")!;
  pen.fillStyle = "rgb(128,0,0)";
  pen.fillRect(0, 0, 1024, 1024);
  const rakeMap = new CanvasTexture(rake);
  rakeMap.minFilter = LinearFilter;
  rakeMap.generateMipmaps = false;

  const stones = STONES.map((s) => `vec4(${s.x.toFixed(3)}, ${s.z.toFixed(3)}, ${s.r.toFixed(3)}, ${s.reach.toFixed(3)})`);
  const sand = new ShaderMaterial({
    uniforms: {
      uT: { value: 0 },
      uPhase: { value: 0 },
      uReach: { value: 1 },
      uDeep: { value: 1 },
      uTwist: { value: 0 },
      uBeat: { value: 0 },
      uDrawn: { value: 0 },
      uFade: { value: new Vector2(4, 3) },
      uMid: { value: new Vector2(0.2, 0.2) },
      uFront: { value: 2 },
      uRake: { value: rakeMap },
    },
    vertexShader: `varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      precision highp float;
      uniform float uT, uPhase, uReach, uDeep, uTwist, uBeat, uDrawn; uniform float uFront; uniform vec2 uFade, uMid; uniform sampler2D uRake; varying vec2 vP;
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
          float voice = 1.0 + uBeat * main * 0.75 * sin(away * 5.0 - uT * 7.0) * exp(-away * 0.7);
          float inside = smoothstep(reach + 0.045, reach - 0.045, away);
          h = mix(h, mix(ring, curl, uTwist * main) * voice, inside);
          h *= 1.0 - 0.75 * exp(-pow((away - reach) * 26.0, 2.0)) * calm;
        }
        return h;
      }
      void main() {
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
        slope = mix(slope, dug, smoothstep(0.05, 0.5, mine.g));

        // Lines too fine for the screen settle into flat sand instead of shimmering.
        float fine = length(fwidth(vP)) * F;
        slope *= 1.0 - smoothstep(0.9, 2.4, fine);
        // And everything fades to bare sand, which is the page itself.
        vec2 f = (vP - uMid) / uFade;
        float open = (1.0 - smoothstep(0.55, 1.0, length(f))) * smoothstep(uFront, uFront - 1.1, vP.y);
        slope *= open;

        vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
        vec3 sun = vec3(${SUN.toArray().map((x) => x.toFixed(4)).join(", ")});
        float light = dot(n, sun) / sun.y;
        float up = clamp(light - 1.0, -1.0, 1.7);
        // Moonlight lies on the garden and catches one side of every ridge.
        vec3 moon = vec3(0.70, 0.74, 0.71);
        vec3 c = ${glsl(GROUND)} + moon * open * (0.15 + 0.58 * max(up, 0.0));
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
    vertexShader: `varying vec3 vN, vW, vL; void main() { vN = normalize(mat3(modelMatrix) * normal); vL = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      varying vec3 vN, vW, vL; ${NOISE}
      void main() {
        vec3 n = normalize(vN);
        float g = fbm(vL * 9.0), big = fbm(vL * 2.6 + 4.0);
        n = normalize(n + (vec3(noise(vL * 26.0), noise(vL * 26.0 + 9.0), noise(vL * 26.0 + 17.0)) - 0.5) * 0.5);
        vec3 sun = vec3(${SUN.toArray().map((x) => x.toFixed(4)).join(", ")});
        float lit = max(dot(n, sun), 0.0);
        float sky = 0.5 + 0.5 * n.y;
        vec3 rock = mix(vec3(0.17, 0.185, 0.18), vec3(0.42, 0.43, 0.41), g * 0.55 + big * 0.35);
        float damp = smoothstep(0.42, 0.66, big + n.y * 0.16 - vW.y * 0.24 + (g - 0.5) * 0.35);
        vec3 moss = mix(vec3(0.19, 0.235, 0.13), vec3(0.4, 0.45, 0.25), noise(vL * 42.0));
        vec3 base = mix(rock, moss, damp * smoothstep(-0.2, 0.35, n.y));
        vec3 c = base * (vec3(0.2, 0.22, 0.225) + 0.3 * sky + vec3(1.2, 1.28, 1.24) * lit);
        c += vec3(0.7, 0.78, 0.74) * 0.26 * pow(1.0 - max(dot(n, normalize(cameraPosition - vW)), 0.0), 3.0);
        c *= smoothstep(-0.03, 0.16, vW.y) * 0.45 + 0.55;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const wave = (x: number, y: number, z: number, s: number) =>
    Math.sin(x * 2.1 + s) * Math.sin(y * 1.8 + s * 1.7) * 0.5 +
    Math.sin(z * 3.4 + s * 2.3 + x) * 0.28 +
    Math.sin((x + y + z) * 5.2 + s * 3.1) * 0.13;
  const rocks = STONES.map((s) => {
    const ico = new IcosahedronGeometry(1, 22);
    ico.deleteAttribute("normal");
    ico.deleteAttribute("uv");
    const geo: BufferGeometry = mergeVertices(ico, 1e-4);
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
    return mesh;
  });

  // Raking.
  const canvas = renderer.domElement;
  canvas.style.touchAction = "pan-y";
  const ray = new Raycaster();
  const ground = new Plane(new Vector3(0, 1, 0), 0);
  const hit = new Vector3();
  const spot = (e: PointerEvent): [number, number] | null => {
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), camera);
    if (!ray.ray.intersectPlane(ground, hit)) return null;
    return [(hit.x / FIELD + 0.5) * 1024, (0.5 - hit.z / FIELD) * 1024];
  };
  let from: [number, number] | null = null;
  let pressed = false;
  let fresh = 0;
  const TEETH = 5;
  const comb = (a: [number, number], b: [number, number]) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    if (len < 1.5) return false;
    const nx = -dy / len;
    const ny = dx / len;
    pen.lineCap = "round";
    // Clearing the old pattern only touches green, so it leaves the grooves just raked alone.
    pen.globalCompositeOperation = "lighter";
    pen.strokeStyle = "rgb(0,255,0)";
    pen.lineWidth = TEETH * 9;
    pen.beginPath();
    pen.moveTo(...a);
    pen.lineTo(...b);
    pen.stroke();
    // Keep whichever cut is deeper, so one stroke runs smoothly into the next.
    pen.globalCompositeOperation = "darken";
    for (let i = 0; i < TEETH; i++) {
      const o = (i - (TEETH - 1) / 2) * 8.4;
      for (const [w, c] of [[6.4, "rgb(92,255,0)"], [3, "rgb(44,255,0)"]] as const) {
        pen.strokeStyle = c;
        pen.lineWidth = w;
        pen.beginPath();
        pen.moveTo(a[0] + nx * o, a[1] + ny * o);
        pen.lineTo(b[0] + nx * o, b[1] + ny * o);
        pen.stroke();
      }
    }
    pen.globalCompositeOperation = "source-over";
    fresh = 9;
    return true;
  };
  const down = (e: PointerEvent) => {
    pressed = true;
    from = spot(e);
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" && !pressed) return;
    const to = spot(e);
    if (!to) return;
    if (!from || comb(from, to)) from = to;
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
  let heal = 0;

  return {
    resize(w, h) {
      camera.aspect = w / h;
      const wide = camera.aspect > 1.25;
      // Enough field to show all three stones, whatever the shape of the screen.
      const half = Math.tan((camera.fov * Math.PI) / 360);
      const z = Math.max(4.4 / (2 * half * camera.aspect), 3.15 / (2 * half));
      camera.position.set(0.25, z * 0.62, z * 0.8 + 0.25);
      camera.lookAt(0.25, 0.1, wide ? 0.3 : 0.25);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      const seen = z * half * camera.aspect;
      sand.uniforms.uFade.value.set(Math.min(5, seen * 1.02), Math.min(4.2, z * half * 1.7));
      sand.uniforms.uMid.value.set(0.25, 0.1);
      // Where the bottom of the picture meets the ground.
      ray.setFromCamera(new Vector2(0, -1), camera);
      if (ray.ray.intersectPlane(ground, hit)) sand.uniforms.uFront.value = hit.z - 0.03;
    },
    frame(t, dt, still) {
      const to = LOOK[state.current];
      const k = Math.min(1, dt * 2.6);
      (Object.keys(cur) as (keyof typeof cur)[]).forEach((key) => (cur[key] += (to[key] - cur[key]) * k));
      const u = sand.uniforms;
      u.uT.value = t;
      if (!still) u.uPhase.value += cur.flow * dt * 5;
      u.uReach.value = cur.reach + (still ? 0 : cur.beat * 0.08 * Math.sin(t * 5.2));
      u.uDeep.value = cur.deep;
      u.uTwist.value = cur.twist;
      u.uBeat.value = still ? 0 : cur.beat;
      drawn = still ? 1 : Math.min(1, drawn + dt / 3.4);
      u.uDrawn.value = drawn * drawn * (3 - 2 * drawn) * 1.05;

      // The wind slowly smooths whatever was raked.
      if (fresh > 0) {
        fresh -= dt;
        heal += dt;
        if (heal > 0.12) {
          heal = 0;
          pen.fillStyle = fresh < 5 ? "rgba(128,0,0,.07)" : "rgba(128,0,0,.004)";
          pen.fillRect(0, 0, 1024, 1024);
        }
        if (fresh <= 0) {
          pen.fillStyle = "rgb(128,0,0)";
          pen.fillRect(0, 0, 1024, 1024);
        }
        rakeMap.needsUpdate = true;
      }
      renderer.render(scene, camera);
    },
    dispose() {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", end);
      canvas.removeEventListener("pointercancel", end);
      canvas.removeEventListener("pointerleave", end);
      rakeMap.dispose();
      rocks.forEach((r) => r.geometry.dispose());
      disposeAll(scene);
    },
  };
}

export default function SandGarden({ state }: { state: VoiceState }) {
  const live = useRef(state);
  useEffect(() => {
    live.current = state;
  }, [state]);
  const { ref, failed, ready } = useScene((r) => build(r, live));
  if (failed) return <span data-no-3d />;
  return <div ref={ref} className="w-full h-full transition-opacity duration-1000" style={{ opacity: ready ? 1 : 0 }} />;
}
