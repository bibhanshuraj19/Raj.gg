import { useEffect, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PMREMGenerator,
  PointLight,
  Points,
  Quaternion,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import VoiceOrb, { OrbState } from "@/components/demos/VoiceOrb";
import { Scene3D, useScene } from "@/lib/useScene";

/* How each state looks: bar height before and after the orb, flow speed, and how wild the core is. */
const LOOK: Record<OrbState, { in: number; out: number; flow: number; core: number }> = {
  idle: { in: 0.34, out: 0.34, flow: 0.45, core: 0.25 },
  listening: { in: 1, out: 0.05, flow: 0.9, core: 0.4 },
  thinking: { in: 0.05, out: 0.05, flow: 0.25, core: 1 },
  speaking: { in: 0.05, out: 1, flow: 0.9, core: 0.55 },
};

const BARS = 76;
const GAP = 0.105;
const HALF = (BARS * GAP) / 2;

const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
const smooth = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** Sound flows in from the left, through a glass orb, and out to the right as the reply. */
function build(renderer: WebGLRenderer, state: { current: OrbState }): Scene3D {
  renderer.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  scene.background = new Color("#0a0a0a");
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.03).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.55;

  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  const rig = new Group();
  scene.add(rig);

  const glass = new Mesh(
    new SphereGeometry(1, 96, 64),
    new MeshPhysicalMaterial({
      transmission: 1,
      roughness: 0.04,
      thickness: 0.9,
      ior: 1.18,
      attenuationColor: new Color("#8ff0c8"),
      attenuationDistance: 3.5,
      specularIntensity: 1,
      envMapIntensity: 1.5,
      dispersion: 0.6,
    })
  );
  rig.add(glass);

  const bars = new InstancedMesh(
    new CapsuleGeometry(0.026, 1, 6, 12),
    new MeshStandardMaterial({ roughness: 0.35, metalness: 0.1, emissive: "#ffffff", emissiveIntensity: 0.12 }),
    BARS
  );
  bars.frustumCulled = false;
  rig.add(bars);

  // The core: points on a sphere, pushed around by layered waves.
  const COUNT = 1500;
  const pos = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    const y = 1 - (2 * (i + 0.5)) / COUNT;
    const r = Math.sqrt(1 - y * y);
    const a = i * Math.PI * (3 - Math.sqrt(5));
    pos.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3);
  }
  const coreGeo = new BufferGeometry();
  coreGeo.setAttribute("position", new BufferAttribute(pos, 3));
  const coreMat = new ShaderMaterial({
    uniforms: { uT: { value: 0 }, uWild: { value: 0.3 }, uPx: { value: 1 } },
    vertexShader: `
      uniform float uT, uWild, uPx;
      varying float vK;
      void main() {
        vec3 p = position;
        float n = sin(p.y * 4.0 + uT * 1.7) * 0.5 + sin(p.x * 5.0 - uT * 2.1) * cos(p.z * 4.0 + uT * 1.3);
        vK = smoothstep(-0.4, 1.1, n);
        float a = uT * (0.5 + uWild * 0.7) * (0.6 + 0.4 * p.y);
        p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
        p *= 0.5 + n * (0.03 + uWild * 0.11);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uPx * (0.55 + vK * 0.75) / -mv.z;
      }`,
    fragmentShader: `
      varying float vK;
      void main() {
        if (length(gl_PointCoord - 0.5) > 0.5) discard;
        gl_FragColor = vec4(mix(vec3(0.03, 0.14, 0.10), vec3(0.30, 0.86, 0.62), vK), 1.0);
      }`,
  });
  const core = new Points(coreGeo, coreMat);
  rig.add(core);

  const glow = new PointLight("#34d399", 6, 6);
  rig.add(glow);
  const key = new PointLight("#ffffff", 30, 20);
  key.position.set(-3, 3, 4);
  scene.add(key);

  const cur = { ...LOOK.idle, x: 0, tx: 0, ty: 0 };
  const pointer = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  const m = new Matrix4();
  const q = new Quaternion();
  const p = new Vector3();
  const s = new Vector3();
  const white = new Color("#f2f2f2");
  const green = new Color("#22c98d");
  const c = new Color();
  let lastT = 0;
  let reach = HALF;

  return {
    resize(w, h) {
      camera.aspect = w / h;
      // Keep the orb a steady size, and let wide screens see more of the sound.
      camera.position.z = Math.max(4.9, 4.4 / camera.aspect);
      camera.updateProjectionMatrix();
      // Fade the sound out before it meets the edge of the canvas.
      reach = Math.min(HALF, Math.tan((camera.fov * Math.PI) / 360) * camera.position.z * camera.aspect * 0.97);
      coreMat.uniforms.uPx.value = h * renderer.getPixelRatio() * 0.03;
    },
    frame(t, dt) {
      const moved = t - lastT;
      lastT = t;
      const to = LOOK[state.current];
      const k = Math.min(1, dt * 4);
      cur.in += (to.in - cur.in) * k;
      cur.out += (to.out - cur.out) * k;
      cur.flow += (to.flow - cur.flow) * k;
      cur.core += (to.core - cur.core) * k;
      cur.x += cur.flow * Math.min(moved, 0.05);
      cur.tx += (pointer.x * 0.28 - cur.tx) * k;
      cur.ty += (pointer.y * 0.16 - cur.ty) * k;

      const shift = Math.floor(cur.x / GAP);
      const rest = cur.x - shift * GAP;
      for (let i = 0; i < BARS; i++) {
        const x = -HALF + i * GAP + rest;
        const id = i - shift;
        // Loudness that comes and goes like syllables.
        const voice = 0.25 + 0.75 * Math.abs(Math.sin(id * 0.23) * Math.sin(id * 0.071 + 1.3));
        const amp = cur.in + (cur.out - cur.in) * smooth(-0.35, 0.35, x);
        const edge = 1 - smooth(reach * 0.62, reach, Math.abs(x));
        const calm = 1 - 0.66 * (1 - smooth(0.6, 1.1, Math.abs(x)));
        const height = (0.03 + voice * (0.35 + hash(id) * 0.65) * amp * 1.35 * calm) * edge;
        p.set(x, 0, 0);
        s.set(edge, Math.max(0.0001, height), edge);
        m.compose(p, q, s);
        bars.setMatrixAt(i, m);
        bars.setColorAt(i, c.copy(white).lerp(green, smooth(-0.3, 0.4, x)));
      }
      bars.instanceMatrix.needsUpdate = true;
      if (bars.instanceColor) bars.instanceColor.needsUpdate = true;

      coreMat.uniforms.uT.value = t;
      coreMat.uniforms.uWild.value = cur.core;
      glow.intensity = 3 + cur.core * 7 + cur.out * 3;
      const beat = 1 + Math.sin(t * 7) * 0.012 * (cur.in + cur.out);
      glass.scale.setScalar(beat);
      rig.rotation.set(0.1 + cur.ty, -0.34 + cur.tx + Math.sin(t * 0.35) * 0.06, 0);
      renderer.render(scene, camera);
    },
    dispose() {
      window.removeEventListener("pointermove", onMove);
      [glass, bars, core].forEach((o) => {
        o.geometry.dispose();
        (o.material as { dispose(): void }).dispose();
      });
      bars.dispose();
      env.dispose();
      room.dispose();
      pmrem.dispose();
    },
  };
}

export default function VoiceOrb3D({ state }: { state: OrbState }) {
  const live = useRef(state);
  useEffect(() => {
    live.current = state;
  }, [state]);
  const { ref, failed, ready } = useScene((r) => build(r, live));

  if (failed) return <VoiceOrb state={state} />;
  return <div ref={ref} className="w-full h-full transition-opacity duration-1000" style={{ opacity: ready ? 1 : 0 }} />;
}
