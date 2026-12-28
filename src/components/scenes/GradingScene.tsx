import { useEffect, useRef } from "react";
import {
  BoxGeometry,
  Color,
  DoubleSide,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  QuadraticBezierCurve3,
  Scene,
  ShaderMaterial,
  SpotLight,
  TubeGeometry,
  Vector3,
} from "@/lib/gl/three";
import { roundedBox } from "@/lib/gl/geometry";
import { BG, clamp, disposeAll, drawn, ease, fit, FONT, handle, pond } from "@/lib/sceneKit";
import { FAULT, INK, LIT, MOON, rgb, STONE } from "@/lib/palette";
import { NUMS, Run, runs } from "@/data/twoSum";
import type { Stage } from "@/lib/gl/Stage";
import { Scene3D, useScene } from "@/lib/useScene";

const GAP = 0.66;
const xOf = (i: number) => (i - (NUMS.length - 1) / 2) * GAP;
const heightOf = (n: number) => 0.34 + n * 0.055;
const SHELF = { y: 2.0, z: -1.25 };

function build(stage: Stage, input: { current: Input }): Scene3D {
  const scene = new Scene();
  scene.background = new Color(BG);
  scene.environmentIntensity = 0.75;
  const camera = new PerspectiveCamera(32, 1, 0.1, 50);
  const rig = new Group();
  scene.add(rig);
  const key = new SpotLight("#ffffff", 90, 24, 0.6, 0.6);
  key.position.set(-3.6, 6, 3.6);
  scene.add(key, key.target);
  const water = pond(stage, scene, 0, { size: 5.2 });
  const grip = handle(stage, { rise: 1.75 });

  const label = (text: string) =>
    new MeshBasicMaterial({
      transparent: true,
      toneMapped: false,
      map: drawn(128, 128, (ctx) => {
        ctx.fillStyle = "#ffffff";
        ctx.font = `600 84px ${FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, 64, 70);
      }),
    });

  // One tower per number, as tall as the number is big. An exact grey: the tone curve makes any tint in a dark one show.
  const towers = NUMS.map((n, i) => {
    const h = heightOf(n);
    const mat = new MeshPhysicalMaterial({
      color: "#3e3e3e",
      roughness: 0.32,
      clearcoat: 0.7,
      clearcoatRoughness: 0.25,
      emissive: "#000000",
    });
    const tower = new Mesh(roundedBox(0.44, h, 0.44, 4, 0.05), mat);
    tower.position.set(xOf(i), h / 2, 0);
    const face = new Mesh(new PlaneGeometry(0.36, 0.36), label(String(n)));
    face.position.set(0, h / 2 - 0.24, 0.225);
    tower.add(face);
    rig.add(tower);
    return { mat, face: face.material, glow: new Color(), h };
  });

  // The dictionary: a glass shelf with a slot for each number it has seen.
  const shelf = new Group();
  shelf.position.set(0, SHELF.y, SHELF.z);
  const glassGeo = new BoxGeometry(GAP * NUMS.length + 0.15, 0.5, 0.42);
  shelf.add(
    new Mesh(
      glassGeo,
      new MeshPhysicalMaterial({ color: "#ffffff", transparent: true, opacity: 0.1, roughness: 0.1, side: DoubleSide, depthWrite: false })
    ),
    new LineSegments(new EdgesGeometry(glassGeo), new LineBasicMaterial({ color: STONE, transparent: true, opacity: 0.9 }))
  );
  const tokens = NUMS.map((n) => {
    const mat = new MeshPhysicalMaterial({ color: "#3e3e3e", roughness: 0.35, clearcoat: 0.6, emissive: "#000000" });
    const token = new Mesh(roundedBox(0.34, 0.34, 0.3, 3, 0.05), mat);
    const face = new Mesh(new PlaneGeometry(0.28, 0.28), label(String(n)));
    face.position.z = 0.156;
    token.add(face);
    shelf.add(token);
    return { token, mat, face: face.material };
  });
  rig.add(shelf);

  // Every comparison or lookup is a glowing arc that draws itself.
  const arcMaterial = (color: string) =>
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uP: { value: 0 }, uA: { value: 0 }, uT: { value: 0 }, uC: { value: rgb(color) } },
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uP, uA, uT; uniform vec3 uC; varying vec2 vUv;
        void main() {
          if (vUv.x > uP) discard;
          float head = exp(-pow((uP - vUv.x) * 9.0, 2.0)) * (1.0 - step(0.999, uP));
          float run = pow(0.5 + 0.5 * sin((vUv.x - uT * 0.5) * 12.566), 8.0) * 0.5;
          gl_FragColor = vec4(mix(uC, vec3(1.0), head * 0.8), clamp(uA * (0.75 + run) + head, 0.0, 1.0));
        }`,
    });
  const arcs = Object.fromEntries(
    (Object.keys(runs) as Run[]).map((name) => {
      const group = new Group();
      const list = runs[name].steps.map((s) => {
        const from = new Vector3(xOf(s.i), heightOf(NUMS[s.i]) + 0.02, 0);
        let to: Vector3;
        let mid: Vector3;
        if (name === "nested") {
          to = new Vector3(xOf(s.j!), heightOf(NUMS[s.j!]) + 0.02, 0);
          const far = Math.abs(s.i - s.j!);
          mid = from.clone().add(to).multiplyScalar(0.5);
          mid.y = Math.max(from.y, to.y) + 0.5 + far * 0.42;
          mid.z = (((s.i * 7 + s.j! * 3) % 5) - 2) * 0.22;
        } else {
          to = new Vector3(xOf(s.j ?? s.i), SHELF.y - 0.26, SHELF.z + 0.1);
          mid = from.clone().add(to).multiplyScalar(0.5);
          mid.y += 0.25;
          mid.z += s.bad ? 1.5 : 0.75;
        }
        const mat = arcMaterial(s.bad ? FAULT : s.hit ? LIT : MOON);
        const mesh = new Mesh(new TubeGeometry(new QuadraticBezierCurve3(from, mid, to), 48, s.hit || s.bad ? 0.026 : 0.011, 8), mat);
        mesh.renderOrder = s.hit || s.bad ? 3 : 2;
        group.add(mesh);
        return { mat, step: s };
      });
      rig.add(group);
      return [name, { group, list }];
    })
  ) as Record<Run, { group: Group; list: { mat: ShaderMaterial; step: (typeof runs)[Run]["steps"][number] }[] }>;

  const GLOW = { off: new Color("#000000"), on: new Color("#494949"), hit: new Color("#c5c5c5"), bad: new Color(FAULT).multiplyScalar(0.45) };
  // The number turns dark on a tower that has turned white.
  const WHITE = new Color("#ffffff");
  const DARK = new Color(INK);
  const tellNumber = (face: MeshBasicMaterial, glow: Color, k: number) => face.color.lerp(glow.equals(GLOW.hit) ? DARK : WHITE, k);
  let clock = 0;
  let playing = -1;
  let shelfIn = 0;
  let told = -1;
  let ringed = -1;

  return {
    resize(w, h) {
      const z = fit(camera, w, h, 5.9, 3.7);
      camera.position.set(0, 1.35 + z * 0.24, z);
      camera.lookAt(0, 1.28, 0);
    },
    frame(t, dt, still) {
      const { run, id, onCount } = input.current;
      if (id !== playing) {
        playing = id;
        clock = -0.35;
        told = -1;
      }
      clock += still ? 60 : dt;
      const plan = runs[run];
      const n = plan.steps.length;
      const at = clock / plan.pace;
      const count = clamp(Math.floor(at) + 1, 0, n);
      if (count !== told) {
        told = count;
        onCount(count);
      }

      // The answer lands: the towers it names send rings across the water.
      const end = plan.steps[n - 1];
      if (at >= n - 0.4 && ringed !== playing) {
        ringed = playing;
        [end.i, end.j ?? end.i].forEach((i) => water.drop(xOf(i), 0.1, 1.1));
      }

      const usesShelf = run !== "nested";
      shelfIn += ((usesShelf ? 1 : 0) - shelfIn) * Math.min(1, dt * 6);
      shelf.scale.setScalar(Math.max(0.001, shelfIn));
      shelf.visible = shelfIn > 0.01;

      towers.forEach((x) => x.glow.copy(GLOW.off));
      const slotGlow = NUMS.map(() => GLOW.off);

      (Object.keys(arcs) as Run[]).forEach((name) => (arcs[name].group.visible = name === run));
      arcs[run].list.forEach(({ mat, step }, k) => {
        const p = clamp((at - k) / (usesShelf ? 0.8 : 1.5));
        mat.uniforms.uP.value = ease(p);
        mat.uniforms.uT.value = t;
        const since = Math.max(0, at - k - 1);
        const end = step.hit || step.bad;
        mat.uniforms.uA.value = p <= 0 ? 0 : end ? 1 : usesShelf ? Math.max(0, 0.8 - since * 0.5) : 0.2 + 0.6 * Math.exp(-since * 0.5);
        const hot = at >= k && at < k + 1;
        const color = end ? (step.bad ? GLOW.bad : GLOW.hit) : GLOW.on;
        if (hot || (end && p >= 0.6)) {
          towers[step.i].glow.copy(color);
          if (step.j !== undefined) {
            if (usesShelf) slotGlow[step.j] = end ? color : GLOW.off;
            else towers[step.j].glow.copy(color);
          }
        }
      });
      const quick = Math.min(1, dt * 12);
      towers.forEach((x) => {
        x.mat.emissive.lerp(x.glow, quick);
        tellNumber(x.face, x.glow, quick);
      });

      tokens.forEach(({ token, mat, face }, i) => {
        // Stored right after its own lookup, or just before it in the buggy version.
        const when = run === "bug" ? i - 0.45 : i + 0.55;
        const stored = usesShelf && i < n && !(run === "dict" && i === n - 1);
        const k = stored ? ease((at - when) / 0.4) : 0;
        token.visible = k > 0.001;
        token.position.set(xOf(i), (1 - k) * (heightOf(NUMS[i]) - SHELF.y), (1 - k) * -SHELF.z);
        token.scale.setScalar(Math.max(0.001, 0.4 + 0.6 * k));
        mat.emissive.lerp(slotGlow[i], quick);
        tellNumber(face, slotGlow[i], quick);
      });

      grip.apply(rig, dt, 0, Math.sin(t * 0.4) * 0.16, still);
      water.render(camera, t);
    },
    dispose() {
      grip.dispose();
      disposeAll(scene);
    },
  };
}

interface Input {
  run: Run;
  /** Changes each time the animation should start over. */
  id: number;
  onCount: (n: number) => void;
}

/** Runs a two_sum solution on eight numbers, one glowing arc per comparison. */
export default function GradingScene(props: Input) {
  const input = useRef(props);
  useEffect(() => {
    input.current = props;
  });
  const { ref, ready, failed } = useScene((r) => build(r, input));
  const { run, onCount } = props;
  useEffect(() => {
    if (failed) onCount(runs[run].steps.length);
  }, [failed, run, onCount]);
  if (failed) return <span data-no-3d />;
  return <div ref={ref} className="scene" style={{ opacity: ready ? 1 : 0 }} />;
}
