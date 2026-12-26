import { BufferAttribute, BufferGeometry, Color, Group, PerspectiveCamera, Points, Scene, ShaderMaterial, WebGLRenderer } from "three";
import { BG } from "@/lib/sceneKit";
import { glsl, MOON, MOSS } from "@/lib/palette";
import { Scene3D, useScene } from "@/lib/useScene";

/** A calm sea of points that swells where the pointer or finger is. */
function build(renderer: WebGLRenderer): Scene3D {
  const scene = new Scene();
  scene.background = new Color(BG);
  const camera = new PerspectiveCamera(38, 1, 0.1, 40);
  const cols = window.innerWidth < 768 ? 110 : 220;
  const rows = 46;
  const pos = new Float32Array(cols * rows * 3);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) pos.set([(c / (cols - 1) - 0.5) * 16, 0, (r / (rows - 1) - 0.5) * 6], (r * cols + c) * 3);
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uT: { value: 0 }, uX: { value: 0 }, uPx: { value: 1 }, uWide: { value: 8 } },
    vertexShader: `
      uniform float uT, uX, uPx, uWide; varying float vK, vA;
      void main() {
        vec3 p = position;
        float h = sin(p.x * 0.9 + uT * 0.8 + p.z * 0.5) * 0.16 + sin(p.x * 2.1 - uT * 1.1 + p.z * 1.3) * 0.08;
        float d = p.x - uX;
        float near = exp(-d * d * 0.55 - p.z * p.z * 0.12);
        h += near * (0.55 + 0.3 * sin(uT * 4.0 - abs(d) * 5.0 + p.z));
        p.y += h;
        vK = smoothstep(0.2, 0.75, h);
        vA = (0.22 + vK * 0.78) * smoothstep(uWide, uWide * 0.65, abs(p.x)) * smoothstep(-3.0, -0.5, p.z) ;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uPx * (1.0 + vK * 0.8) / -mv.z;
      }`,
    fragmentShader: `varying float vK, vA; void main() { if (length(gl_PointCoord - 0.5) > 0.5) discard; gl_FragColor = vec4(mix(${glsl(MOON)}, ${glsl(MOSS)}, vK), vA); }`,
  });
  const cloud = new Points(geo, mat);
  cloud.frustumCulled = false;
  const rig = new Group();
  rig.add(cloud);
  scene.add(rig);

  let aim: number | null = null;
  let idle = 0;
  const onMove = (e: PointerEvent) => {
    aim = (e.clientX / window.innerWidth) * 2 - 1;
    idle = 0;
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onMove, { passive: true });

  return {
    resize(w, h) {
      camera.aspect = w / h;
      camera.position.set(0, 1.9, 5.2);
      camera.lookAt(0, 0.1, 0);
      camera.updateProjectionMatrix();
      mat.uniforms.uWide.value = Math.min(8, Math.tan((camera.fov * Math.PI) / 360) * 5.5 * camera.aspect * 1.25);
      mat.uniforms.uPx.value = h * renderer.getPixelRatio() * 0.055;
    },
    frame(t, dt) {
      idle += dt;
      const auto = Math.sin(t * 0.35) * 0.6;
      const to = (aim !== null && idle < 3 ? aim : auto) * mat.uniforms.uWide.value * 0.85;
      mat.uniforms.uX.value += (to - mat.uniforms.uX.value) * Math.min(1, dt * 3);
      mat.uniforms.uT.value = t;
      renderer.render(scene, camera);
    },
    dispose() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      geo.dispose();
      mat.dispose();
    },
  };
}

export default function WaveField() {
  const { ref, ready, failed } = useScene(build);
  if (failed) return null;
  return <div ref={ref} aria-hidden className="h-[200px] sm:h-[280px] transition-opacity duration-1000" style={{ opacity: ready ? 1 : 0 }} />;
}
