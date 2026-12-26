import { useEffect, useRef } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Euler,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LineSegments,
  Matrix4,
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
  WebGLRenderer,
} from "three";
import { BG, disposeAll, drawn, ease, fit, GREEN, handle, mix, random, RED } from "@/lib/sceneKit";
import { Scene3D, useScene } from "@/lib/useScene";

const DOME = 1.62;
const CENTER = new Vector3(0.95, 0, 0);
const START = new Vector3(-2.75, 0.35, 0.5);
/* Where each question enters, and where it settles among the papers. */
const PATHS = [
  { hit: new Vector3(-0.93, 0.16, 0.36), rest: new Vector3(0.75, 0.3, 0.5) },
  { hit: new Vector3(-0.9, -0.28, 0.42), rest: new Vector3(1.35, -0.35, 0.45) },
  { hit: new Vector3(-0.94, 0.1, 0.3), rest: new Vector3(0, 0, 0) },
].map((p) => ({ ...p, hit: p.hit.sub(CENTER).normalize().multiplyScalar(DOME).add(CENTER) }));

/** The outlines of a honeycomb wrapped around a sphere. */
function honeycomb(radius: number, detail: number) {
  const pos = new IcosahedronGeometry(1, detail).getAttribute("position");
  const key = (v: Vector3) => `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`;
  const edges = new Map<string, Vector3>();
  const out: number[] = [];
  for (let i = 0; i < pos.count; i += 3) {
    const v = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(pos, i + k));
    const mid = v[0].clone().add(v[1]).add(v[2]).normalize().multiplyScalar(radius);
    for (let k = 0; k < 3; k++) {
      const id = [key(v[k]), key(v[(k + 1) % 3])].sort().join("|");
      const other = edges.get(id);
      if (other) out.push(...mid.toArray(), ...other.toArray());
      else edges.set(id, mid);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(out), 3));
  return geo;
}

/** A question flies at a shield around the papers. On topic it gets in, off topic it bounces off. */
function build(renderer: WebGLRenderer, input: { current: Input }): Scene3D {
  const scene = new Scene();
  scene.background = new Color(BG);
  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  const rig = new Group();
  scene.add(rig);
  const grip = handle(renderer.domElement, 0.2);
  const dome = new Group();
  dome.position.copy(CENTER);
  rig.add(dome);

  const shieldUniforms = {
    uHit: { value: new Vector3(-1, 0, 0) },
    uAge: { value: 9 },
    uC: { value: new Color(GREEN).toArray() },
    uT: { value: 0 },
    uBlock: { value: 0 },
  };
  const rippleGlsl = `
    uniform vec3 uHit, uC; uniform float uAge, uT, uBlock; varying vec3 vP; varying vec3 vN; varying vec3 vV;
    float ripple() {
      float d = acos(clamp(dot(normalize(vP), normalize(uHit)), -1.0, 1.0));
      float wave = exp(-pow((d - uAge * 1.9) * 5.0, 2.0)) * exp(-uAge * 0.9);
      float burn = exp(-d * d * mix(9.0, 3.5, uBlock)) * exp(-uAge * mix(1.6, 0.7, uBlock));
      return wave + burn;
    }`;
  const shieldVert = `varying vec3 vP; varying vec3 vN; varying vec3 vV;
    void main() { vP = position; vN = normalMatrix * normalize(position); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;
  const shieldLines = new LineSegments(
    honeycomb(DOME, 7),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: shieldUniforms,
      vertexShader: shieldVert,
      fragmentShader: `${rippleGlsl}
        void main() {
          float facing = abs(dot(normalize(vN), normalize(vV)));
          float r = ripple();
          float idle = 0.10 + 0.05 * sin(uT * 1.3 + vP.y * 3.0) + pow(1.0 - facing, 2.0) * 0.38;
          float front = dot(normalize(vN), normalize(vV)) > 0.0 ? 1.0 : 0.4;
          gl_FragColor = vec4(mix(vec3(0.62, 0.72, 0.68), uC, clamp(r * 2.0, 0.0, 1.0)), clamp((idle + r * 1.5) * front, 0.0, 1.0));
        }`,
    })
  );
  const shieldSkin = new Mesh(
    new SphereGeometry(DOME, 64, 48),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: shieldUniforms,
      vertexShader: shieldVert,
      fragmentShader: `${rippleGlsl}
        void main() {
          float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 3.0);
          float r = ripple();
          gl_FragColor = vec4(mix(vec3(0.30, 0.55, 0.46), uC, clamp(r, 0.0, 1.0)), rim * 0.35 + r * 0.30);
        }`,
    })
  );
  dome.add(shieldSkin, shieldLines);

  // Papers drifting inside.
  const N = 64;
  const r = random(41);
  const papers = Array.from({ length: N }, () => {
    const y = r() * 2 - 1;
    const a = r() * Math.PI * 2;
    const rad = 0.35 + Math.cbrt(r()) * 0.85;
    const s = Math.sqrt(1 - y * y);
    return {
      at: new Vector3(Math.cos(a) * s, y * 0.95, Math.sin(a) * s).multiplyScalar(rad),
      rot: new Euler((r() - 0.5) * 0.7, (r() - 0.5) * 1.5, (r() - 0.5) * 0.5),
      phase: r() * 6.28,
      glow: 0,
      world: new Vector3(),
    };
  });
  const sheets = new InstancedMesh(
    new PlaneGeometry(0.2, 0.26),
    new MeshBasicMaterial({
      side: DoubleSide,
      toneMapped: false,
      map: drawn(128, 168, (ctx) => {
        ctx.fillStyle = "#666";
        ctx.fillRect(0, 0, 128, 168);
        ctx.fillStyle = "#fff";
        ctx.fillRect(16, 18, 62, 9);
        for (let i = 0; i < 7; i++) ctx.fillRect(16, 42 + i * 16, 60 + ((i * 29) % 36), 5);
      }),
    }),
    N
  );
  sheets.frustumCulled = false;
  dome.add(sheets);

  // Links from the question to its four closest papers.
  const beams = Array.from({ length: 4 }, () => {
    const beam = new Mesh(
      new CylinderGeometry(0.008, 0.008, 1, 8),
      new MeshBasicMaterial({ color: GREEN, transparent: true, depthWrite: false, toneMapped: false })
    );
    dome.add(beam);
    return beam;
  });

  // The question itself: a bright core, a halo and a trail.
  const ball = new Group();
  const coreMat = new MeshBasicMaterial({ color: "#ffffff", toneMapped: false });
  ball.add(new Mesh(new SphereGeometry(0.095, 32, 24), coreMat));
  const haloMat = new MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
    map: drawn(128, 128, (ctx) => {
      const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
      g.addColorStop(0, "rgba(255,255,255,.9)");
      g.addColorStop(0.35, "rgba(255,255,255,.25)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    }),
  });
  const halo = new Mesh(new PlaneGeometry(0.85, 0.85), haloMat);
  ball.add(halo);
  rig.add(ball);

  const TRAIL = 46;
  const trailPos = new Float32Array(TRAIL * 3);
  const trailGeo = new BufferGeometry();
  trailGeo.setAttribute("position", new BufferAttribute(trailPos, 3));
  trailGeo.setAttribute("k", new BufferAttribute(new Float32Array(TRAIL).map((_, i) => 1 - i / TRAIL), 1));
  const trailMat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uPx: { value: 1 }, uC: { value: [1, 1, 1] } },
    vertexShader: `attribute float k; uniform float uPx; varying float vK; void main() { vK = k; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uPx * (0.25 + k) / -mv.z; }`,
    fragmentShader: `uniform vec3 uC; varying float vK; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(uC, smoothstep(0.5, 0.0, d) * vK * vK * 0.55); }`,
  });
  const trail = new Points(trailGeo, trailMat);
  trail.frustumCulled = false;
  rig.add(trail);

  const COLORS = { ask: new Color("#ffffff"), gate: new Color("#ffffff"), passed: new Color(GREEN), blocked: new Color(RED) };
  const tint = new Color("#ffffff");
  const m = new Matrix4();
  const q = new Quaternion();
  const s = new Vector3();
  const v = new Vector3();
  const pos = START.clone();
  const local = new Vector3();
  const up = new Vector3(0, 1, 0);
  const paint = new Color();
  const lit = new Color(0.32, 1.55, 1.1);
  let last = "";
  let clock = 0;
  let age = 9;
  let linked = 0;
  let nearest: number[] = [];

  return {
    resize(w, h) {
      const z = fit(camera, w, h, 6.1, 3.7);
      camera.position.set(0, 0.5, z);
      camera.lookAt(0, 0, 0);
      trailMat.uniforms.uPx.value = h * renderer.getPixelRatio() * 0.5;
    },
    frame(t, dt, still) {
      const { phase, n, id } = input.current;
      const path = PATHS[n % PATHS.length];
      const now = `${id}${phase}`;
      if (now !== last) {
        if (phase === "ask") {
          pos.copy(START);
          for (let i = 0; i < TRAIL; i++) trailPos.set(START.toArray(), i * 3);
        }
        if (phase === "passed" || phase === "blocked") {
          age = 0;
          shieldUniforms.uHit.value.copy(path.hit).sub(CENTER);
          shieldUniforms.uC.value = COLORS[phase].toArray();
          shieldUniforms.uBlock.value = phase === "blocked" ? 1 : 0;
          const goal = path.rest.clone().sub(CENTER);
          nearest = papers
            .map((x, i) => ({ i, d: x.at.distanceTo(goal) }))
            .sort((a, b) => a.d - b.d)
            .slice(0, 4)
            .map((x) => x.i);
        }
        last = now;
        clock = 0;
      }
      clock += still ? 9 : dt;
      age += still ? 9 : dt;
      shieldUniforms.uAge.value = age;
      shieldUniforms.uT.value = t;

      const float = still ? 0 : Math.sin(t * 1.7) * 0.05;
      if (phase === "ask") {
        pos.copy(START);
      } else if (phase === "gate") {
        const k = Math.min(1, clock / 0.75);
        pos.lerpVectors(START, path.hit, k * k);
      } else if (phase === "passed") {
        pos.lerpVectors(path.hit, path.rest, ease(clock / 0.9));
      } else {
        // Thrown back, losing speed, then hanging there.
        const k = 1 - Math.exp(-clock * 3.2);
        pos.set(mix(path.hit.x, -2.35, k), path.hit.y + Math.sin(Math.min(1, clock / 0.9) * Math.PI) * 0.75 - k * 0.45, mix(path.hit.z, 0.9, k));
      }
      ball.position.set(pos.x, pos.y + float, pos.z);
      tint.lerp(COLORS[phase], still ? 1 : Math.min(1, dt * 9));
      coreMat.color.copy(tint).lerp(COLORS.ask, 0.55);
      haloMat.color.copy(tint);
      const pop = 1 + Math.exp(-age * 5) * 0.9;
      ball.scale.setScalar((phase === "ask" ? ease(clock / 0.3) : 1) * pop + 0.001);

      for (let i = TRAIL - 1; i > 0; i--) {
        for (let d = 0; d < 3; d++) trailPos[i * 3 + d] += (trailPos[(i - 1) * 3 + d] - trailPos[i * 3 + d]) * Math.min(1, dt * 42);
      }
      trailPos.set(ball.position.toArray(), 0);
      trailGeo.attributes.position.needsUpdate = true;
      trailMat.uniforms.uC.value = tint.toArray();

      linked += ((phase === "passed" && clock > 0.55 ? 1 : 0) - linked) * (still ? 1 : Math.min(1, dt * 4));
      papers.forEach((x, i) => {
        const on = nearest.includes(i) ? linked : 0;
        x.glow += (on - x.glow) * Math.min(1, dt * 8);
        x.world.copy(x.at);
        x.world.y += still ? 0 : Math.sin(t * 0.7 + x.phase) * 0.035;
        q.setFromEuler(x.rot);
        s.setScalar(1 + x.glow * 0.5);
        sheets.setMatrixAt(i, m.compose(x.world, q, s));
        const base = mix(0.42, 0.2, linked) * mix(0.55, 1, (x.at.z + 1.2) / 2.4);
        sheets.setColorAt(i, paint.setRGB(base, base, base).lerp(lit, x.glow));
      });
      sheets.instanceMatrix.needsUpdate = true;
      if (sheets.instanceColor) sheets.instanceColor.needsUpdate = true;

      local.copy(ball.position).sub(CENTER);
      beams.forEach((beam, k) => {
        const to = nearest[k] === undefined ? null : papers[nearest[k]].world;
        beam.visible = !!to && linked > 0.02;
        if (!to || !beam.visible) return;
        v.copy(to).sub(local);
        const len = v.length() * ease(linked * 1.3 - k * 0.08);
        v.normalize();
        beam.quaternion.setFromUnitVectors(up, v);
        beam.position.copy(local).addScaledVector(v, len / 2);
        beam.scale.set(1, Math.max(0.001, len), 1);
        (beam.material as MeshBasicMaterial).opacity = linked * (0.6 + 0.3 * Math.sin(t * 5 + k * 1.6));
      });

      dome.rotation.y = 0;
      shieldLines.rotation.y = t * 0.03;
      grip.apply(rig, dt, 0, Math.sin(t * 0.35) * 0.14);
      halo.quaternion.copy(rig.quaternion).invert();
      renderer.render(scene, camera);
    },
    dispose() {
      grip.dispose();
      disposeAll(scene);
    },
  };
}

interface Input {
  phase: "ask" | "gate" | "passed" | "blocked";
  /** Which question. */
  n: number;
  /** Changes each time a question is asked. */
  id: number;
}

export default function ShieldScene(props: Input) {
  const input = useRef(props);
  useEffect(() => {
    input.current = props;
  });
  const { ref, ready, failed } = useScene((r) => build(r, input));
  if (failed) return <span data-no-3d />;
  return <div ref={ref} className="scene" style={{ opacity: ready ? 1 : 0 }} />;
}
