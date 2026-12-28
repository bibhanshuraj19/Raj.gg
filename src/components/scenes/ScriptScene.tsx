import { useEffect, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Quaternion,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from "@/lib/gl/three";
import { BG, clamp, disposeAll, drawn, ease, fit, FONT, handle, mix, pond } from "@/lib/sceneKit";
import { glsl, INK, LIT, PAPER, STONE } from "@/lib/palette";
import type { Stage } from "@/lib/gl/Stage";
import { Scene3D, useScene } from "@/lib/useScene";

const R = 1.12;
const GLOBE = new Vector3(0, 0.66, -0.8);
const TAU = Math.PI * 2;
const W = 0.96;
const H = 0.62;

/** A globe of web pages. The useful ones light up and drop into the frames of a video script. */
function build(stage: Stage, input: { current: Input }): Scene3D {
  const scene = new Scene();
  scene.background = new Color(BG);
  const camera = new PerspectiveCamera(31, 1, 0.1, 50);
  const rig = new Group();
  scene.add(rig);
  const grip = handle(stage, { reach: 0.18, rise: 2.6 });
  const water = pond(stage, scene, -1.42, { size: 5 });
  const labels = input.current.labels;
  const count = labels.length;

  const globe = new Group();
  globe.position.copy(GLOBE);
  rig.add(globe);

  // Surface: points spread evenly, lit by a band of light that sweeps while it searches.
  const N = 1500;
  const at = (i: number, n: number, r: number) => {
    const y = 1 - (2 * (i + 0.5)) / n;
    const s = Math.sqrt(1 - y * y);
    const a = i * Math.PI * (3 - Math.sqrt(5));
    return new Vector3(Math.cos(a) * s * r, y * r, Math.sin(a) * s * r);
  };
  const dots = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) dots.set(at(i, N, R).toArray(), i * 3);
  const dotGeo = new BufferGeometry();
  dotGeo.setAttribute("position", new BufferAttribute(dots, 3));
  const dotMat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uT: { value: 0 }, uScan: { value: 0 }, uPx: { value: 1 } },
    vertexShader: `
      uniform float uT, uScan, uPx; varying float vK, vA;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * normalize(position));
        float band = position.x * 0.5 + position.y - sin(uT * 3.2) * 1.15;
        vK = exp(-band * band * 22.0) * uScan;
        vA = mix(0.14, 1.0, smoothstep(-0.25, 0.75, n.z)) + vK;
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uPx * (1.0 + vK * 1.3) / -mv.z;
      }`,
    fragmentShader: `varying float vK, vA; void main() { if (length(gl_PointCoord - 0.5) > 0.5) discard; gl_FragColor = vec4(mix(${glsl(STONE)}, ${glsl(LIT)}, clamp(vK * 1.4, 0.0, 1.0)), min(vA, 1.0)); }`,
  });
  globe.add(new Points(dotGeo, dotMat));

  // Dark core, so the far side stays quiet, and faint lines of latitude and longitude.
  globe.add(new Mesh(new SphereGeometry(R * 0.985, 48, 32), new MeshBasicMaterial({ color: BG, transparent: true, opacity: 0.6 })));
  const lines: number[] = [];
  const seg = 72;
  for (let k = 0; k < 6; k++)
    for (let i = 0; i < seg; i++)
      for (const j of [i, i + 1]) {
        const a = (j / seg) * TAU;
        const v = new Vector3(Math.cos(a), Math.sin(a), 0).applyAxisAngle(new Vector3(0, 1, 0), (k / 6) * Math.PI);
        lines.push(...v.multiplyScalar(R).toArray());
      }
  for (const lat of [-0.9, -0.45, 0, 0.45, 0.9])
    for (let i = 0; i < seg; i++)
      for (const j of [i, i + 1]) {
        const a = (j / seg) * TAU;
        lines.push(Math.cos(a) * Math.cos(lat) * R, Math.sin(lat) * R, Math.sin(a) * Math.cos(lat) * R);
      }
  const lineGeo = new BufferGeometry();
  lineGeo.setAttribute("position", new BufferAttribute(new Float32Array(lines), 3));
  globe.add(new LineSegments(lineGeo, new LineBasicMaterial({ color: STONE, transparent: true, opacity: 0.3, depthWrite: false })));

  // One source per frame: a pin that rises from the globe.
  const up = new Vector3(0, 1, 0);
  const glow = () =>
    new MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      map: drawn(96, 96, (ctx) => {
        const g = ctx.createRadialGradient(48, 48, 3, 48, 48, 48);
        g.addColorStop(0, "rgba(244,244,241,1)");
        g.addColorStop(0.3, "rgba(244,244,241,.4)");
        g.addColorStop(1, "rgba(244,244,241,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 96, 96);
      }),
    });
  const pins = labels.map((_, i) => {
    // Spread across the half that faces the reader when the search ends.
    const dir = new Vector3(Math.sin((i / (count - 1) - 0.5) * 2) * 0.85, [0.35, -0.25, 0.6, -0.1, 0.45][i % 5], 0.75).normalize();
    const pin = new Group();
    pin.position.copy(dir).multiplyScalar(R);
    pin.quaternion.copy(new Quaternion().setFromUnitVectors(up, dir));
    const stem = new Mesh(new CylinderGeometry(0.008, 0.008, 0.24, 8), new MeshBasicMaterial({ color: LIT, toneMapped: false }));
    stem.position.y = 0.12;
    const head = new Mesh(new SphereGeometry(0.036, 20, 14), new MeshBasicMaterial({ color: LIT, toneMapped: false }));
    head.position.y = 0.24;
    pin.add(stem, head);
    globe.add(pin);
    return { pin, k: 0, tip: dir.clone().multiplyScalar(R + 0.24) };
  });

  // The frames of the video, in a gentle arc. Each turns over when its part is written.
  const rounded = (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath();
    ctx.roundRect(6, 6, 468, 298, 26);
  };
  const cards = labels.map((text, i) => {
    const off = i - (count - 1) / 2;
    const group = new Group();
    // Empty frames are dark. They turn white when their part is written.
    const blank = new Mesh(
      new PlaneGeometry(W, H),
      new MeshBasicMaterial({
        transparent: true,
        toneMapped: false,
        map: drawn(480, 310, (ctx) => {
          rounded(ctx);
          ctx.fillStyle = "#171717";
          ctx.fill();
          ctx.strokeStyle = "#494949";
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(218, 122);
          ctx.lineTo(276, 155);
          ctx.lineTo(218, 188);
          ctx.closePath();
          ctx.fillStyle = STONE;
          ctx.fill();
        }),
      })
    );
    const written = new Mesh(
      new PlaneGeometry(W, H),
      new MeshBasicMaterial({
        transparent: true,
        toneMapped: false,
        map: drawn(480, 310, (ctx) => {
          rounded(ctx);
          ctx.fillStyle = PAPER;
          ctx.fill();
          ctx.strokeStyle = "#a8a8a8";
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.fillStyle = INK;
          ctx.font = `700 62px ${FONT}`;
          ctx.textBaseline = "top";
          ctx.fillText(text, 38, 42);
          [330, 380, 250].forEach((w, l) => {
            ctx.fillStyle = l === 0 ? "#494949" : "#bababa";
            ctx.fillRect(38, 146 + l * 44, w, l === 0 ? 20 : 12);
          });
        }),
      })
    );
    written.rotation.x = Math.PI;
    written.position.z = -0.004;
    group.add(blank, written);
    rig.add(group);
    return { group, off, k: 0, lift: 0, down: false };
  });

  // What each source found, flying down to its frame.
  const drops = labels.map(() => {
    const drop = new Mesh(new PlaneGeometry(0.34, 0.34), glow());
    rig.add(drop);
    return { drop, clock: 9 };
  });

  // The playhead that runs along the finished video.
  const head = new Mesh(new PlaneGeometry(0.012, H * 1.55), new MeshBasicMaterial({ color: LIT, transparent: true, toneMapped: false }));
  const headGlow = new Mesh(new PlaneGeometry(0.5, H * 2), glow());
  head.add(headGlow);
  rig.add(head);

  const from = new Vector3();
  const to = new Vector3();
  const mid = new Vector3();
  let turn = 0;
  let scan = 0;
  let gap = 1.04;
  let play = 0;
  let playing = 0;
  let last = -1;
  let filled = 0;

  const place = (off: number, out: Vector3) => out.set(off * gap, -0.98 + Math.abs(off) * 0.02, 0.75 - off * off * 0.1);

  return {
    resize(w, h) {
      const narrow = w / h < 1.45;
      gap = narrow ? 0.92 : 1.04;
      const z = fit(camera, w, h, narrow ? 5.35 : 6.1, 3.55);
      camera.position.set(0, 0.25, z + 0.4);
      camera.lookAt(0, 0.05, 0);
      dotMat.uniforms.uPx.value = h * stage.getPixelRatio() * 0.05;
    },
    frame(t, dt, still) {
      const { phase, id } = input.current;
      if (id !== last) {
        last = id;
        filled = 0;
        play = 0;
        drops.forEach((d) => (d.clock = 9));
      }
      const now = phase === "search" ? 0 : input.current.filled;
      for (let i = filled; i < now; i++) drops[i].clock = 0;
      filled = now;

      const searching = phase === "search";
      scan += ((searching ? 1 : 0) - scan) * Math.min(1, dt * 5);
      dotMat.uniforms.uScan.value = scan;
      dotMat.uniforms.uT.value = t;
      // Spin while searching, then settle with the pins facing the reader.
      if (searching) turn += dt * 3.4;
      else {
        const rest = Math.round(turn / TAU) * TAU + Math.sin(t * 0.4) * 0.22;
        turn += (rest - turn) * (still ? 1 : Math.min(1, dt * 3));
      }
      globe.rotation.y = turn;
      globe.updateMatrixWorld();

      pins.forEach((p, i) => {
        const want = !searching && phase !== "idle" ? 1 : 0;
        p.k += (want - p.k) * (still ? 1 : Math.min(1, dt * (5 - i * 0.5)));
        p.pin.scale.setScalar(Math.max(0.001, p.k * (1 + 0.08 * Math.sin(t * 4 + i))));
      });

      const done = phase === "done";
      playing += ((done ? 1 : 0) - playing) * Math.min(1, dt * 4);
      if (done && !still) play = (play + dt * 0.75) % (count + 0.6);
      const headAt = play - 0.5 - (count - 1) / 2;
      place(headAt, to);
      head.position.set(to.x, to.y, to.z + 0.12);
      (head.material as MeshBasicMaterial).opacity = playing * (play > count ? clamp(1 - (play - count) * 3) : 1);
      (headGlow.material as MeshBasicMaterial).opacity = (head.material as MeshBasicMaterial).opacity * 0.45;
      head.visible = playing > 0.02 && !still;

      cards.forEach((c, i) => {
        const landed = i < filled && (drops[i].clock > 0.62 || still);
        if (landed && !c.down && !still) water.drop(c.group.position.x, c.group.position.z, 0.9);
        c.down = landed;
        c.k += ((landed ? 1 : 0) - c.k) * (still ? 1 : Math.min(1, dt * 6));
        const near = done && !still ? Math.exp(-((headAt - c.off) ** 2) * 5) * playing : 0;
        c.lift += (near - c.lift) * Math.min(1, dt * 8);
        place(c.off, c.group.position);
        c.group.position.y += c.lift * 0.1 + Math.sin(ease(c.k) * Math.PI) * 0.22 + (still ? 0 : Math.sin(t * 1.1 + i) * 0.012);
        c.group.position.z += c.lift * 0.12;
        c.group.rotation.set(Math.PI * ease(c.k), 0, 0);
        c.group.rotation.y = -c.off * 0.13 * Math.cos(Math.PI * ease(c.k));
        c.group.scale.setScalar(gap / 1.04);
      });

      drops.forEach((d, i) => {
        d.clock += still ? 9 : dt;
        const k = clamp(d.clock / 0.7);
        d.drop.visible = k < 1;
        if (k >= 1) return;
        from.copy(pins[i].tip).applyMatrix4(globe.matrix);
        place(cards[i].off, to);
        mid.copy(from).add(to).multiplyScalar(0.5);
        mid.z += 1;
        mid.y += 0.35;
        const e = k * k * (3 - 2 * k);
        const a = (1 - e) * (1 - e);
        const b = 2 * (1 - e) * e;
        d.drop.position.set(
          from.x * a + mid.x * b + to.x * e * e,
          from.y * a + mid.y * b + to.y * e * e,
          from.z * a + mid.z * b + (to.z + 0.1) * e * e
        );
        d.drop.scale.setScalar(mix(0.7, 1.5, Math.sin(Math.PI * k)));
      });

      grip.apply(rig, dt, 0, 0, still);
      water.render(camera, t);
    },
    dispose() {
      grip.dispose();
      disposeAll(scene);
    },
  };
}

interface Input {
  phase: "idle" | "search" | "write" | "done";
  /** How many parts of the script are written or being written. */
  filled: number;
  /** Changes each time a topic is picked. */
  id: number;
  labels: string[];
}

export default function ScriptScene(props: Input) {
  const input = useRef(props);
  useEffect(() => {
    input.current = props;
  });
  const { ref, ready, failed } = useScene((r) => build(r, input));
  if (failed) return <span data-no-3d />;
  return <div ref={ref} className="scene" style={{ opacity: ready ? 1 : 0 }} />;
}
