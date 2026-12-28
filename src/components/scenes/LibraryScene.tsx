import { useEffect, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Euler,
  Fog,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Quaternion,
  RingGeometry,
  Scene,
  ShaderMaterial,
  Vector3,
} from "@/lib/gl/three";
import { BG, disposeAll, drawn, ease, fit, FONT, handle, mix, pond, random, sheet } from "@/lib/sceneKit";
import { glsl, GROUND, INK, LIT, PAPER } from "@/lib/palette";
import type { Stage } from "@/lib/gl/Stage";
import { Scene3D, useScene } from "@/lib/useScene";

const R = 1.32;
const H = 3.3;
const TURN = 0.38;

/** Documents in a double spiral. A light scans them, then the pages that match fly out. */
function build(stage: Stage, input: { current: Input }): Scene3D {
  const scene = new Scene();
  scene.background = new Color(BG);
  scene.fog = new Fog(BG, 5.4, 9.6);
  const camera = new PerspectiveCamera(32, 1, 0.1, 50);
  const rig = new Group();
  scene.add(rig);
  const grip = handle(stage, { reach: 0.12, rise: 3.4, swing: 1.2 });
  const water = pond(stage, scene, -H / 2 - 0.32, { size: 4.6 });
  const n = 96;
  const r = random(19);

  const tower = new InstancedMesh(
    new PlaneGeometry(0.4, 0.53),
    new MeshBasicMaterial({ map: sheet(), side: DoubleSide, toneMapped: false }),
    n
  );
  tower.frustumCulled = false;
  rig.add(tower);
  const pages = Array.from({ length: n }, (_, i) => ({
    // Two strands, half a turn apart.
    a: Math.floor(i / 2) * TURN + (i % 2) * Math.PI,
    y: (Math.floor(i / 2) / (n / 2 - 1) - 0.5) * H,
    lean: (r() - 0.5) * 0.16,
    far: 1 + (r() - 0.5) * 0.06,
    hide: 0,
  }));

  // The scanning light.
  const ring = new Mesh(
    new RingGeometry(R * 0.55, R * 1.35, 96, 1),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: { uA: { value: 0 } },
      vertexShader: `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uA; varying vec3 vP; void main() { float d = abs(length(vP.xy) - ${R.toFixed(2)}); gl_FragColor = vec4(${glsl(LIT)}, uA * (exp(-d * d * 60.0) * 0.75 + 0.08)); }`,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  rig.add(ring);

  // Pages that come forward. Three is the most an answer uses.
  const glowMap = drawn(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 20, 128, 128, 128);
    g.addColorStop(0, "rgba(4,4,4,.85)");
    g.addColorStop(1, "rgba(4,4,4,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  });
  const picks = Array.from({ length: 3 }, () => {
    const group = new Group();
    const glow = new Mesh(
      new PlaneGeometry(1.95, 2.35),
      new MeshBasicMaterial({ map: glowMap, transparent: true, depthWrite: false, fog: false, toneMapped: false })
    );
    glow.position.set(0.05, -0.09, -0.03);
    const page = new Mesh(new PlaneGeometry(1.2, 1.56), new MeshBasicMaterial({ fog: false, toneMapped: false, side: DoubleSide }));
    group.add(glow, page);
    group.visible = false;
    scene.add(group);
    return { group, glow, page, title: "", home: 0, k: 0, lift: 0, slot: 0 };
  });

  const paint = (title: string, seed: number) =>
    drawn(480, 624, (ctx) => {
      const q = random(seed + 5);
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, 480, 624);
      ctx.fillStyle = INK;
      ctx.font = `700 47px ${FONT}`;
      ctx.textBaseline = "top";
      let line = "";
      let y = 44;
      for (const word of title.split(/(?<=-)| /)) {
        const next = line && !line.endsWith("-") ? `${line} ${word}` : line + word;
        if (line && ctx.measureText(next).width > 396) {
          ctx.fillText(line, 42, y);
          y += 52;
          line = word;
        } else line = next;
      }
      ctx.fillText(line, 42, y);
      for (let i = 0; i < 9; i++) {
        const top = 238 + i * 38;
        const hit = i === 3 || i === 4;
        const width = 250 + q() * 146;
        if (hit) {
          // The cited passage: darker words, with a marker drawn over them.
          ctx.fillStyle = "#cfcfcf";
          ctx.fillRect(34, top - 14, 396, 38);
        }
        ctx.fillStyle = hit ? INK : "#bababa";
        ctx.fillRect(42, top, width, 9);
      }
    });

  // Words streaming down from the page in use into the answer.
  const M = 90;
  const seeds = new Float32Array(M * 3).map(() => r());
  const streamGeo = new BufferGeometry();
  streamGeo.setAttribute("position", new BufferAttribute(new Float32Array(M * 3), 3));
  streamGeo.setAttribute("seed", new BufferAttribute(seeds, 3));
  const streamMat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uT: { value: 0 }, uA: { value: 0 }, uFrom: { value: new Vector3() }, uDown: { value: -2 }, uPx: { value: 1 } },
    vertexShader: `
      attribute vec3 seed; uniform float uT, uDown, uPx; uniform vec3 uFrom; varying float vA;
      void main() {
        float k = fract(seed.x + uT * (0.45 + seed.y * 0.3));
        vec3 p = uFrom + vec3((seed.z - 0.5) * 0.8, -0.62 - seed.y * 0.1, 0.05);
        p.x = mix(p.x, (seed.z - 0.5) * 3.2, k * k) + sin(k * 9.0 + seed.y * 6.3) * 0.08;
        p.y = mix(p.y, uDown, k * k);
        vA = sin(3.14159 * k);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uPx * (0.6 + seed.y) / -mv.z;
      }`,
    fragmentShader: `uniform float uA; varying float vA; void main() { vec2 p = abs(gl_PointCoord - 0.5); if (p.y > 0.14) discard; gl_FragColor = vec4(${glsl(LIT)}, vA * uA); }`,
  });
  const stream = new Points(streamGeo, streamMat);
  stream.frustumCulled = false;
  scene.add(stream);

  const m = new Matrix4();
  const q = new Quaternion();
  const e = new Euler();
  const p = new Vector3();
  const s = new Vector3();
  const c = new Color();
  const bright = new Color("#ffffff");
  const night = new Color(GROUND);
  const homePos = new Vector3();
  const homeRot = new Quaternion();
  const slotPos = new Vector3();
  const slotRot = new Quaternion();
  let rot = 0;
  let speed = 0.15;
  let scan = 0;
  let scanA = 0;
  let quiet = 0;
  let shown = "";
  let wide = 1;

  return {
    resize(w, h) {
      const z = fit(camera, w, h, 4.3, 4.55);
      camera.position.set(0, 0.35, z);
      camera.lookAt(0, -0.18, 0);
      wide = Math.min(1, w / h / 1.3);
      (scene.fog as Fog).near = z - 0.9;
      (scene.fog as Fog).far = z + 2.3;
      streamMat.uniforms.uDown.value = -Math.tan((camera.fov * Math.PI) / 360) * (z - 1.6) - 0.1;
      streamMat.uniforms.uPx.value = h * stage.getPixelRatio() * 0.085;
    },
    frame(t, dt, still) {
      const { phase, titles, focus } = input.current;
      const searching = phase === "search";
      const out = phase === "answer" || phase === "done";
      const k5 = still ? 1 : Math.min(1, dt * 5);

      speed += ((searching ? 3.4 : out ? 0.05 : 0.18) - speed) * Math.min(1, dt * 3);
      if (!still) rot += speed * dt;
      scan = searching ? (scan + dt * 1.05) % 1.15 : 0;
      scanA += ((searching ? 1 : 0) - scanA) * Math.min(1, dt * 8);
      quiet += ((out ? 1 : 0) - quiet) * k5;
      const scanY = mix(H * 0.55, -H * 0.55, scan / 1.15);
      ring.position.y = scanY;
      (ring.material as ShaderMaterial).uniforms.uA.value = scanA;
      ring.visible = scanA > 0.01;

      const wanted = out ? titles.join("|") : "";
      if (wanted !== shown) {
        shown = wanted;
        if (out) {
          // Take pages from the front of the tower, near eye level.
          const front = pages
            .map((x, i) => ({ i, score: Math.cos(x.a + rot + rig.rotation.y) - Math.abs(x.y) * 0.6 }))
            .sort((a, b) => b.score - a.score);
          picks.forEach((x, i) => {
            x.title = titles[i] ?? "";
            if (!x.title) return;
            x.home = front[i * 2].i;
            x.k = 0;
            x.slot = i - (titles.length - 1) / 2;
            const mat = x.page.material as MeshBasicMaterial;
            mat.map?.dispose();
            mat.map = paint(x.title, i * 31 + x.title.length);
            mat.needsUpdate = true;
          });
        }
      }

      grip.apply(rig, dt, 0.06, 0, still, 0);
      pages.forEach((x, i) => {
        const a = x.a + rot;
        const used = picks.some((y) => y.title && y.home === i && y.k > 0.02);
        x.hide += ((used ? 1 : 0) - x.hide) * Math.min(1, dt * 12);
        const rad = R * x.far * (1 + quiet * 0.12);
        const lit = Math.exp(-((x.y - scanY) ** 2) * 22) * scanA;
        p.set(Math.sin(a) * rad, x.y + (still ? 0 : Math.sin(t * 0.8 + i) * 0.02), Math.cos(a) * rad);
        q.setFromEuler(e.set(x.lean, a, x.lean * 0.6));
        s.setScalar(Math.max(0.001, (1 - x.hide) * (1 + lit * 0.18)));
        tower.setMatrixAt(i, m.compose(p, q, s));
        c.copy(bright).lerp(night, 0.5 + quiet * 0.45).lerp(bright, Math.min(1, lit));
        tower.setColorAt(i, c);
      });
      tower.instanceMatrix.needsUpdate = true;
      if (tower.instanceColor) tower.instanceColor.needsUpdate = true;

      let from: Vector3 | null = null;
      picks.forEach((x) => {
        const on = out && x.title !== "";
        x.k += ((on ? 1 : 0) - x.k) * (still ? 1 : Math.min(1, dt * (on ? 3.6 : 7)));
        x.group.visible = x.k > 0.02 && x.title !== "";
        if (!x.group.visible) return;
        const mine = focus === x.title;
        x.lift += ((mine ? 1 : 0) - x.lift) * k5;
        const src = pages[x.home];
        const a = src.a + rot + rig.rotation.y;
        homePos.set(Math.sin(a) * R, src.y, Math.cos(a) * R);
        homeRot.setFromEuler(e.set(0, a, 0));
        slotPos.set(x.slot * 1.45 * wide, 0.16 + x.lift * 0.06 + Math.sin(t * 1.2 + x.slot * 3) * 0.03, 2 + x.lift * 0.3);
        slotRot.setFromEuler(e.set(-0.04, -x.slot * 0.34 + Math.sin(t * 0.7 + x.slot) * 0.06, 0));
        const kk = ease(x.k);
        x.group.position.lerpVectors(homePos, slotPos, kk);
        x.group.quaternion.slerpQuaternions(homeRot, slotRot, kk);
        x.group.scale.setScalar(mix(0.33, 0.86 + x.lift * 0.05, kk) * mix(0.82, 1, wide));
        (x.glow.material as MeshBasicMaterial).opacity = kk * (0.55 + x.lift * 0.4);
        if (mine && phase === "answer") from = x.group.position;
      });
      if (from) streamMat.uniforms.uFrom.value.copy(from);
      streamMat.uniforms.uA.value += ((from && !still ? 1 : 0) - streamMat.uniforms.uA.value) * Math.min(1, dt * 5);
      streamMat.uniforms.uT.value = t;

      water.render(camera, t);
    },
    dispose() {
      grip.dispose();
      glowMap.dispose();
      disposeAll(scene);
    },
  };
}

interface Input {
  phase: "idle" | "search" | "answer" | "done";
  titles: string[];
  focus: string | null;
}

export default function LibraryScene(props: Input) {
  const input = useRef(props);
  useEffect(() => {
    input.current = props;
  });
  const { ref, ready, failed } = useScene((r) => build(r, input));
  if (failed) return <span data-no-3d />;
  return <div ref={ref} className="scene" style={{ opacity: ready ? 1 : 0 }} />;
}
