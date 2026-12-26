import { RefObject, useEffect, useRef } from "react";
import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  Object3D,
  Path,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SpotLight,
  TorusGeometry,
  WebGLRenderer,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BG, clamp, disposeAll, drawn, ease, fit, FONT, handle, mix, random, studio } from "@/lib/sceneKit";
import { MOSS, SHU } from "@/lib/palette";
import { Scene3D, useScene } from "@/lib/useScene";

export type Fault = "none" | "missing" | "bridge" | "shifted";
export const FAULTS: Record<Fault, string> = {
  none: "Good board",
  missing: "Missing part",
  bridge: "Solder bridge",
  shifted: "Shifted chip",
};

/* Layers: the wide view hides the detection boxes' labels, the camera feed hides the machine. */
const MACHINE = 1;
const FEED = 2;

const BW = 1.5;
const BD = 1.06;
const STATION = -0.72;
const GAP = 2.05;
const TOP = 0.045;

/** Every part on the board: center, size, and which fault affects it. */
interface Part {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  fault?: Fault;
}
const PARTS: Part[] = [
  { id: "C1", x: -0.58, z: -0.31, w: 0.15, d: 0.15 },
  { id: "C2", x: -0.58, z: -0.1, w: 0.15, d: 0.15, fault: "missing" },
  { id: "C3", x: -0.58, z: 0.11, w: 0.15, d: 0.15 },
  { id: "L1", x: -0.55, z: 0.36, w: 0.2, d: 0.18 },
  { id: "U1", x: -0.14, z: -0.06, w: 0.46, d: 0.46, fault: "bridge" },
  { id: "U2", x: 0.36, z: -0.24, w: 0.3, d: 0.26 },
  { id: "U3", x: 0.36, z: 0.15, w: 0.24, d: 0.24, fault: "shifted" },
  { id: "J1", x: 0.67, z: -0.04, w: 0.12, d: 0.52 },
];
const RESISTORS = [-0.3, -0.2, -0.1, 0, 0.1, 0.2].map((x) => ({ x, z: 0.4 })).concat([-0.3, -0.2, -0.1, 0, 0.1].map((x) => ({ x, z: -0.43 })));

/** Copper, pads, holes and print for the top of the board. */
function artwork(ctx: CanvasRenderingContext2D) {
  const S = 1024 / BW;
  const px = (x: number) => (x + BW / 2) * S;
  const pz = (z: number) => (z + BD / 2) * S;
  const r = random(77);
  ctx.fillStyle = "#0b3d2b";
  ctx.fillRect(0, 0, 1024, 724);

  // Traces: straight runs with one 45 degree bend.
  ctx.lineCap = "round";
  for (let i = 0; i < 78; i++) {
    ctx.strokeStyle = i % 5 ? "#14583f" : "#1c7352";
    ctx.lineWidth = i % 7 === 0 ? 9 : 4;
    let x = r() * 1024;
    let y = r() * 724;
    const flat = r() < 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const run = 60 + r() * 210;
    const bend = 18 + r() * 50;
    const way = r() < 0.5 ? 1 : -1;
    if (flat) ctx.lineTo((x += run * way), y);
    else ctx.lineTo(x, (y += run * way));
    ctx.lineTo((x += bend * way), (y += bend * (r() < 0.5 ? 1 : -1)));
    if (flat) ctx.lineTo((x += run * 0.6 * way), y);
    else ctx.lineTo(x, (y += run * 0.6 * way));
    ctx.stroke();
    ctx.fillStyle = "#c79a3e";
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#06231a";
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, 7);
    ctx.fill();
  }

  // Pads, so an empty spot looks like a part should be there.
  ctx.fillStyle = "#d9ab4a";
  const pad = (x: number, z: number, w: number, d: number) => ctx.fillRect(px(x) - (w * S) / 2, pz(z) - (d * S) / 2, w * S, d * S);
  PARTS.forEach((p) => {
    if (p.id[0] === "C") {
      ctx.fillStyle = "#082e21";
      ctx.beginPath();
      ctx.arc(px(p.x), pz(p.z), 0.072 * S, 0, 7);
      ctx.fill();
      ctx.fillStyle = "#d9ab4a";
      pad(p.x - 0.035, p.z, 0.034, 0.05);
      pad(p.x + 0.035, p.z, 0.034, 0.05);
    }
    if (p.id === "U2" || p.id === "U3") for (let i = 0; i < 4; i++) [-1, 1].forEach((s) => pad(p.x - p.w * 0.3 + i * p.w * 0.2, p.z + s * p.d * 0.42, 0.024, 0.05));
    if (p.id === "U1")
      for (let i = 0; i < 9; i++)
        [-1, 1].forEach((s) => {
          pad(p.x - 0.152 + i * 0.038, p.z + s * 0.205, 0.019, 0.05);
          pad(p.x + s * 0.205, p.z - 0.152 + i * 0.038, 0.05, 0.019);
        });
  });
  RESISTORS.forEach((p) => {
    pad(p.x - 0.024, p.z, 0.02, 0.036);
    pad(p.x + 0.024, p.z, 0.02, 0.036);
  });
  ctx.strokeStyle = "rgba(235,245,240,.75)";
  ctx.lineWidth = 2.5;
  ctx.fillStyle = "rgba(235,245,240,.85)";
  ctx.font = `600 21px ${FONT}`;
  PARTS.forEach((p) => {
    ctx.strokeRect(px(p.x - p.w / 2) - 5, pz(p.z - p.d / 2) - 5, p.w * S + 10, p.d * S + 10);
    ctx.fillText(p.id, px(p.x - p.w / 2) - 4, pz(p.z - p.d / 2) - 10);
  });
  ctx.font = `600 24px ${FONT}`;
  ctx.fillText("raj.gg", px(0.42), pz(0.46));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    ctx.fillStyle = "#d9ab4a";
    ctx.beginPath();
    ctx.arc(px(x * (BW / 2 - 0.055)), pz(z * (BD / 2 - 0.055)), 24, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#0a0a0a";
    ctx.beginPath();
    ctx.arc(px(x * (BW / 2 - 0.055)), pz(z * (BD / 2 - 0.055)), 14, 0, 7);
    ctx.fill();
  }
}

/** A flat rectangular outline, lying on the board. */
function outline(w: number, d: number, line: number) {
  const s = new Shape();
  s.moveTo(-w / 2, -d / 2).lineTo(w / 2, -d / 2).lineTo(w / 2, d / 2).lineTo(-w / 2, d / 2).closePath();
  const h = new Path();
  const a = w / 2 - line;
  const b = d / 2 - line;
  h.moveTo(-a, -b).lineTo(-a, b).lineTo(a, b).lineTo(a, -b).closePath();
  s.holes.push(h);
  return new ShapeGeometry(s).rotateX(-Math.PI / 2);
}

/** Circuit boards ride a belt under a camera. The inset is what that camera really sees. */
function build(renderer: WebGLRenderer, input: { current: Input }, frame: RefObject<HTMLDivElement>): Scene3D {
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new Scene();
  scene.background = new Color(BG);
  const endStudio = studio(renderer, scene, 0.62);
  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  camera.layers.enable(MACHINE);
  const rig = new Group();
  scene.add(rig);
  const grip = handle(renderer.domElement, 0.16);
  const machine = (o: Object3D) => {
    o.traverse((x) => x.layers.set(MACHINE));
    return o;
  };
  const metal = (color: string, roughness = 0.4) => new MeshStandardMaterial({ color, roughness, metalness: 0.75 });

  // The belt.
  const beltMap: CanvasTexture = drawn(128, 64, (ctx) => {
    ctx.fillStyle = "#a4a89f";
    ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = "#969a91";
    ctx.fillRect(0, 0, 10, 64);
  });
  beltMap.wrapS = RepeatWrapping;
  beltMap.repeat.set(24, 1);
  const belt = new Mesh(new BoxGeometry(12, 0.1, 1.5), new MeshStandardMaterial({ map: beltMap, roughness: 0.85 }));
  belt.position.y = -0.055;
  belt.receiveShadow = true;
  rig.add(belt);
  [-1, 1].forEach((s) => {
    const rail = new Mesh(new BoxGeometry(12, 0.16, 0.06), metal("#4b4f4d", 0.35));
    rail.position.set(0, -0.03, s * 0.79);
    rig.add(rail);
  });

  // The camera on its frame, with a ring light and the cone it sees.
  const gantry = new Group();
  gantry.position.x = STATION;
  const EYE = 1.62;
  const post = new Mesh(new BoxGeometry(0.09, 2.15, 0.09), metal("#3a3d3b"));
  post.position.set(0, 0.95, -0.98);
  const arm = new Mesh(new BoxGeometry(0.09, 0.09, 1.1), metal("#3a3d3b"));
  arm.position.set(0, 1.98, -0.48);
  const body = new Mesh(new BoxGeometry(0.34, 0.3, 0.3), metal("#202322", 0.3));
  body.position.y = 1.85;
  const lens = new Mesh(new CylinderGeometry(0.1, 0.115, 0.18, 36), metal("#0d0d0d", 0.15));
  lens.position.y = 1.65;
  const halo = new MeshBasicMaterial({ color: "#eafff6", toneMapped: false });
  const ring = new Mesh(new TorusGeometry(0.19, 0.022, 12, 48), halo);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 1.57;
  const coneMat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { uC: { value: new Color("#ffffff").toArray() }, uA: { value: 0.1 } },
    vertexShader: `varying float vY; void main() { vY = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uC; uniform float uA; varying float vY; void main() { gl_FragColor = vec4(uC, uA * (0.25 + 0.75 * vY * vY)); }`,
  });
  // Four sides, turned so the beam covers the board.
  const cone = new Mesh(new CylinderGeometry(0.16, 1, 1.5, 4, 1, true).rotateY(Math.PI / 4), coneMat);
  cone.scale.set(1.12, 1, 0.8);
  cone.position.y = 0.8;
  const lampMat = new MeshBasicMaterial({ color: "#a9ada2", toneMapped: false });
  const lamp = new Mesh(new CylinderGeometry(0.05, 0.05, 0.16, 20), lampMat);
  lamp.position.set(0, 2.14, -0.98);
  gantry.add(post, arm, body, lens, ring, cone, lamp);
  rig.add(machine(gantry));

  const spot = new SpotLight("#ffffff", 44, 12, 0.7, 0.7);
  spot.position.set(STATION - 1.4, 3.4, 2.1);
  spot.target.position.set(STATION + 0.4, 0, 0);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.radius = 4;
  spot.shadow.bias = -0.0004;
  scene.add(spot, spot.target);
  const fill = new PointLight("#ffffff", 11, 12);
  fill.position.set(2.6, 2.4, 2.6);
  scene.add(fill);
  const signal = new PointLight(MOSS, 0, 3.2);
  signal.position.set(STATION, 0.9, 0.3);
  rig.add(signal);

  // Shared looks and shapes, so five boards cost little more than one.
  const boardMap = drawn(1024, 724, artwork);
  const top = new MeshStandardMaterial({ map: boardMap, roughness: 0.42, metalness: 0.15 });
  const side = new MeshStandardMaterial({ color: "#0d4a35", roughness: 0.6 });
  const black = new MeshStandardMaterial({ color: "#161616", roughness: 0.45 });
  const silver = metal("#c9ced0", 0.28);
  const grey = new MeshStandardMaterial({ color: "#3a3f45", roughness: 0.5 });
  const cream = new MeshStandardMaterial({ color: "#d8d6cc", roughness: 0.6 });
  const solder = metal("#e8ecee", 0.18);
  const chipFace = (name: string) =>
    new MeshStandardMaterial({
      roughness: 0.5,
      map: drawn(256, 256, (ctx) => {
        ctx.fillStyle = "#171717";
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = "#8d9390";
        ctx.beginPath();
        ctx.arc(38, 38, 12, 0, 7);
        ctx.fill();
        ctx.font = `600 52px ${FONT}`;
        ctx.textAlign = "center";
        ctx.fillText(name, 128, 138);
        ctx.fillRect(74, 164, 108, 8);
        ctx.fillRect(92, 184, 72, 8);
      }),
    });
  const faceU1 = chipFace("AI-01");
  const faceU2 = chipFace("GOA");
  const legs = (w: number, d: number, n: number, pitch: number, four: boolean) => {
    const list: BufferGeometry[] = [];
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * pitch;
      [-1, 1].forEach((s) => {
        list.push(new BoxGeometry(pitch * 0.48, 0.02, 0.06).translate(o, 0.012, s * (d / 2 + 0.024)));
        if (four) list.push(new BoxGeometry(0.06, 0.02, pitch * 0.48).translate(s * (w / 2 + 0.024), 0.012, o));
      });
    }
    return mergeGeometries(list);
  };
  const geo = {
    base: new BoxGeometry(BW, 0.05, BD),
    u1: new BoxGeometry(0.36, 0.06, 0.36),
    u1legs: legs(0.36, 0.36, 9, 0.038, true),
    u2: new BoxGeometry(0.28, 0.06, 0.17),
    u2legs: legs(0.28, 0.17, 4, 0.06, false),
    u3: new BoxGeometry(0.2, 0.05, 0.16),
    u3legs: legs(0.2, 0.16, 4, 0.048, false),
    can: new CylinderGeometry(0.066, 0.066, 0.14, 28),
    lid: new CylinderGeometry(0.058, 0.058, 0.006, 28),
    foot: new CylinderGeometry(0.072, 0.072, 0.03, 28),
    coil: new BoxGeometry(0.18, 0.08, 0.16),
    plug: new BoxGeometry(0.11, 0.12, 0.5),
    slot: new BoxGeometry(0.05, 0.02, 0.42),
    res: mergeGeometries(RESISTORS.map((p) => new BoxGeometry(0.036, 0.02, 0.034).translate(p.x, 0.012, p.z))),
    caps: mergeGeometries(
      RESISTORS.flatMap((p) => [-1, 1].map((s) => new BoxGeometry(0.014, 0.022, 0.036).translate(p.x + s * 0.024, 0.012, p.z)))
    ),
    blob: new SphereGeometry(1, 20, 14),
  };
  const add = (to: Group, g: BufferGeometry, mat: MeshStandardMaterial | MeshStandardMaterial[], x = 0, y = 0, z = 0) => {
    const mesh = new Mesh(g, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    to.add(mesh);
    return mesh;
  };
  const chip = (g: BufferGeometry, l: BufferGeometry, h: number, face: MeshStandardMaterial | null, p: Part) => {
    const c = new Group();
    add(c, g, face ? [black, black, face, black, black, black] : black, 0, h / 2 + 0.012, 0);
    add(c, l, silver);
    c.position.set(p.x, 0, p.z);
    return c;
  };
  const partOf = (id: string) => PARTS.find((p) => p.id === id)!;

  // Detection boxes.
  const okMat = () => new MeshBasicMaterial({ color: "#f2f6d9", transparent: true, depthTest: false, toneMapped: false });
  const badMat = () => new MeshBasicMaterial({ color: "#ff5533", transparent: true, depthTest: false, toneMapped: false });
  const boxGeo = PARTS.map((p) => outline(p.w + 0.05, p.d + 0.05, 0.011));
  const badGeo = PARTS.map((p) => outline(p.w + 0.09, p.d + 0.09, 0.024));
  const tags = Object.fromEntries(
    (["missing", "bridge", "shifted"] as Fault[]).map((f) => [
      f,
      drawn(384, 72, (ctx) => {
        ctx.fillStyle = "#ff5533";
        ctx.font = `700 46px ${FONT}`;
        const w = ctx.measureText(FAULTS[f]).width + 34;
        ctx.fillRect(0, 0, w, 72);
        ctx.fillStyle = "#0a0a0a";
        ctx.textBaseline = "middle";
        ctx.fillText(FAULTS[f], 17, 39);
      }),
    ])
  );

  const boards = [-2, -1, 0, 1, 2].map((slot) => {
    const group = new Group();
    add(group, geo.base, [side, side, top, side, side, side], 0, 0.02, 0);
    const parts = new Group();
    parts.position.y = TOP;
    group.add(parts);
    const cans = ["C1", "C2", "C3"].map((id) => {
      const p = partOf(id);
      const c = new Group();
      add(c, geo.foot, black, 0, 0.015, 0);
      add(c, geo.can, grey, 0, 0.085, 0);
      add(c, geo.lid, silver, 0, 0.158, 0);
      c.position.set(p.x, 0, p.z);
      parts.add(c);
      return c;
    });
    add(parts, geo.coil, grey, partOf("L1").x, 0.045, partOf("L1").z);
    parts.add(chip(geo.u1, geo.u1legs, 0.06, faceU1, partOf("U1")), chip(geo.u2, geo.u2legs, 0.06, faceU2, partOf("U2")));
    const u3 = chip(geo.u3, geo.u3legs, 0.05, null, partOf("U3"));
    parts.add(u3);
    add(parts, geo.plug, cream, partOf("J1").x, 0.06, partOf("J1").z);
    add(parts, geo.slot, black, partOf("J1").x, 0.114, partOf("J1").z);
    add(parts, geo.res, black);
    add(parts, geo.caps, silver);
    const bridge = new Group();
    [0, 1, 2].forEach((i) => add(bridge, geo.blob, solder, i * 0.032, 0.012, (i % 2) * 0.008).scale.set(0.032, 0.022, 0.036));
    bridge.position.set(partOf("U1").x + 0.03, 0, partOf("U1").z + 0.212);
    parts.add(bridge);

    const marks = PARTS.map((p, i) => {
      const ok = new Mesh(boxGeo[i], okMat());
      const bad = new Mesh(badGeo[i], badMat());
      [ok, bad].forEach((m, k) => {
        m.position.set(p.x, TOP + 0.03, p.z);
        m.renderOrder = 5 + k;
        group.add(m);
      });
      ok.layers.set(FEED);
      return { ok, bad, k: 0 };
    });
    const tag = new Mesh(new PlaneGeometry(0.62, 0.62 * (72 / 384)).rotateX(-Math.PI / 2), new MeshBasicMaterial({ transparent: true, depthTest: false, toneMapped: false }));
    tag.renderOrder = 8;
    tag.layers.set(FEED);
    group.add(tag);
    rig.add(group);
    return { group, cans, u3, bridge, marks, tag, slot, fault: "none" as Fault, seen: false, out: 0 };
  });
  type Board = (typeof boards)[number];

  const dress = (b: Board, fault: Fault) => {
    b.fault = fault;
    b.seen = false;
    b.out = 0;
    b.cans[1].visible = fault !== "missing";
    b.bridge.visible = fault === "bridge";
    const p = partOf("U3");
    b.u3.position.set(p.x + (fault === "shifted" ? 0.045 : 0), 0, p.z + (fault === "shifted" ? -0.03 : 0));
    b.u3.rotation.y = fault === "shifted" ? 0.36 : 0;
    b.marks.forEach((m) => (m.k = 0));
    const at = PARTS.find((x) => x.fault === fault);
    b.tag.visible = !!at;
    if (at) {
      const mat = b.tag.material as MeshBasicMaterial;
      mat.map = tags[fault];
      mat.needsUpdate = true;
      b.tag.position.set(Math.max(at.x - at.w / 2 - 0.045 + 0.31, -0.43), TOP + 0.03, at.z + at.d / 2 + 0.115);
    }
  };
  const PLAN: Fault[] = ["none", "missing", "none", "bridge", "none", "shifted"];
  let plan = 0;
  const nextFault = () => PLAN[plan++ % PLAN.length];
  // Set out so that the first board seen is good and the second has a fault.
  [...boards].reverse().forEach((b) => dress(b, b.slot > 0 ? "none" : nextFault()));
  boards.forEach((b) => (b.seen = b.slot > 0));

  // The scanning line.
  const lineMat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: AdditiveBlending,
    uniforms: { uA: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uA; varying vec2 vUv; void main() { float d = vUv.x - 0.82; float g = d > 0.0 ? exp(-d * d * 3000.0) : exp(d * 7.0) * 0.32 + exp(-d * d * 3000.0); gl_FragColor = vec4(0.35, 1.0, 0.76, g * uA); }`,
  });
  const line = new Mesh(new PlaneGeometry(0.62, BD * 1.04).rotateX(-Math.PI / 2), lineMat);
  line.renderOrder = 4;
  rig.add(line);

  const eye = new PerspectiveCamera(48, 4 / 3, 0.05, 6);
  eye.up.set(0, 0, -1);
  eye.position.set(STATION, EYE, 0);
  eye.lookAt(STATION, 0, 0);
  eye.layers.enable(FEED);
  rig.add(eye);
  const feedBack = new Color("#101211");

  const SCAN = 1.7;
  let mode: "scan" | "move" = "move";
  let clock = 0.4;
  let asked = input.current.request.id;
  let wish: Fault | null = null;
  let told = "";
  let travel = 0;
  let inset = { x: 0, y: 0, w: 0, h: 0 };
  let height = 1;
  const tell = (phase: Verdict["phase"], fault: Fault) => {
    const key = `${phase}${fault}${phase === "scan" ? travel : ""}`;
    if (key === told) return;
    told = key;
    input.current.onVerdict({ phase, fault });
  };

  return {
    resize(w, h) {
      height = h;
      const narrow = w / h < 1.45;
      const z = fit(camera, w, h, narrow ? 4.5 : 5.3, 3.65);
      camera.position.set(narrow ? -0.25 : 0.1, z * 0.52, z * 0.88);
      camera.lookAt(narrow ? -0.25 : 0.1, narrow ? 0.74 : 0.86, 0);
      const f = frame.current;
      if (f) {
        inset = { x: f.offsetLeft + f.clientLeft, y: f.offsetTop + f.clientTop, w: f.clientWidth, h: f.clientHeight };
        eye.aspect = inset.w / Math.max(1, inset.h);
        eye.updateProjectionMatrix();
      }
    },
    frame(t, dt, still) {
      const { request } = input.current;
      if (request.id !== asked) {
        asked = request.id;
        wish = request.fault;
      }
      clock += still ? 9 : dt;
      const current = () => boards.find((b) => b.slot === 0)!;

      if (mode === "move" && clock >= 1.15) {
        boards.forEach((b) => {
          b.slot += 1;
          if (b.slot > 2) {
            b.slot = -2;
            b.group.rotation.set(0, 0, 0);
            dress(b, nextFault());
          }
        });
        travel += 1;
        mode = "scan";
        clock = 0;
      } else if (mode === "scan") {
        const bad = current().fault !== "none";
        const hold = SCAN + (wish !== null ? 0.5 : bad ? 2.2 : 1);
        // With motion reduced, the line only moves on when someone asks.
        if (clock >= hold && (!still || wish !== null)) {
          mode = "move";
          clock = 0;
          if (wish !== null) dress(boards.find((b) => b.slot === -1)!, wish);
          wish = null;
        }
      }

      const go = mode === "move" ? ease(clock / 1.15) : 0;
      beltMap.offset.x = -((travel + go) * GAP * 2) % 1;
      const sweep = mode === "scan" ? clamp(clock / SCAN) : 0;
      const lineX = mix(-BW / 2 - 0.05, BW / 2 + 0.12, sweep);
      line.position.set(STATION + lineX - 0.2, TOP + 0.05, 0);
      lineMat.uniforms.uA.value += ((mode === "scan" && sweep < 1 ? 1 : 0) - lineMat.uniforms.uA.value) * Math.min(1, dt * 14);

      boards.forEach((b) => {
        const x = STATION + (b.slot + go) * GAP;
        // A rejected board tips off the front of the belt once it has left the camera.
        const leaving = b.fault !== "none" && b.seen && b.slot >= 1;
        b.out = leaving ? Math.min(1.4, b.out + (still ? 9 : dt * 1.25)) : 0;
        const k = ease(b.out);
        b.group.position.set(x, 0.005 - Math.max(0, b.out - 0.45) ** 2 * 3.4, k * 1.25);
        b.group.rotation.x = Math.max(0, b.out - 0.4) * 1.5;
        b.group.visible = b.out < 1.35;

        b.marks.forEach((m, i) => {
          const part = PARTS[i];
          const here = b.slot === 0 && mode === "scan" && lineX > part.x + part.w / 2;
          const kept = b.seen && (b.slot > 0 || mode === "move");
          const isBad = part.fault === b.fault;
          const want = here || (kept && isBad) ? 1 : 0;
          m.k += (want - m.k) * (still ? 1 : Math.min(1, dt * 12));
          (m.ok.material as MeshBasicMaterial).opacity = isBad ? 0 : m.k * 0.85;
          (m.bad.material as MeshBasicMaterial).opacity = isBad ? m.k * (0.75 + 0.25 * Math.sin(t * 7)) : 0;
          m.ok.visible = !isBad && m.k > 0.01;
          m.bad.visible = isBad && m.k > 0.01;
          if (isBad) {
            m.bad.scale.setScalar(1 + (1 - m.k) * 0.5);
            (b.tag.material as MeshBasicMaterial).opacity = m.k;
          }
        });
        if (b.slot === 0 && mode === "scan" && sweep >= 1) b.seen = true;
      });

      const now = current();
      const judged = mode === "scan" && sweep >= 1;
      const bad = now.fault !== "none";
      if (mode === "scan") tell(judged ? (bad ? "fail" : "pass") : "scan", judged ? now.fault : "none");
      const tint = judged ? (bad ? SHU : MOSS) : "#a9ada2";
      lampMat.color.set(tint);
      signal.color.set(bad ? SHU : MOSS);
      signal.intensity += ((judged ? (bad ? 2 : 1.2) : 0) - signal.intensity) * Math.min(1, dt * 8);
      coneMat.uniforms.uA.value = mode === "scan" ? 0.42 : 0.2;

      grip.apply(rig, dt, 0, Math.sin(t * 0.3) * 0.07);
      renderer.shadowMap.needsUpdate = true;
      scene.background = new Color(BG);
      renderer.render(scene, camera);

      if (inset.w > 4) {
        const y = height - inset.y - inset.h;
        renderer.setScissorTest(true);
        renderer.setScissor(inset.x, y, inset.w, inset.h);
        renderer.setViewport(inset.x, y, inset.w, inset.h);
        scene.background = feedBack;
        renderer.render(scene, eye);
        renderer.setScissorTest(false);
        const box = renderer.domElement;
        renderer.setViewport(0, 0, box.clientWidth, box.clientHeight);
      }
    },
    dispose() {
      grip.dispose();
      endStudio();
      [boardMap, beltMap, ...Object.values(tags)].forEach((x) => x.dispose());
      disposeAll(scene);
    },
  };
}

export interface Verdict {
  phase: "scan" | "pass" | "fail";
  fault: Fault;
}
interface Input {
  /** The fault to put on the next board. `id` changes with every request. */
  request: { id: number; fault: Fault };
  onVerdict: (v: Verdict) => void;
}

export default function InspectionScene(props: Input) {
  const input = useRef(props);
  useEffect(() => {
    input.current = props;
  });
  const frame = useRef<HTMLDivElement>(null);
  const { ref, ready, failed } = useScene((r) => build(r, input, frame));
  if (failed) return <span data-no-3d />;
  return (
    <div className="relative w-full h-full">
      <div ref={ref} className="scene" style={{ opacity: ready ? 1 : 0 }} />
      <div ref={frame} aria-hidden className="feed" style={{ opacity: ready ? 1 : 0 }}>
        <span>Camera view</span>
      </div>
    </div>
  );
}
