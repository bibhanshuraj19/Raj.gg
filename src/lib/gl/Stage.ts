import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  CustomBlending,
  DoubleSide,
  Fog,
  InstancedMesh,
  LineSegments,
  Material,
  Matrix3,
  Matrix4,
  MaxEquation,
  Mesh,
  MinEquation,
  Object3D,
  PerspectiveCamera,
  PointLight,
  Points,
  RepeatWrapping,
  Scene,
  SpotLight,
  SRGBColorSpace,
  Texture,
  Vector3,
  Vector4,
} from "./three";
import { depthFrag, depthVert, flatFrag, flatVert, FRAG, litFrag, litVert, VERT } from "./shaders";

type Drawable = (Mesh | Points | LineSegments) & { geometry: BufferGeometry };
/* What this file reads from any material, whichever kind it is. */
type Look = Material & {
  isShaderMaterial?: boolean;
  isMeshStandardMaterial?: boolean;
  vertexShader?: string;
  fragmentShader?: string;
  uniforms?: Record<string, { value: unknown }>;
  color?: Color;
  emissive?: Color;
  map?: Texture | null;
  roughness?: number;
  metalness?: number;
  clearcoat?: number;
  fog?: boolean;
};
interface Program {
  id: WebGLProgram;
  ready: boolean;
  slots: Map<string, number>;
  uniforms: Map<string, { at: WebGLUniformLocation; type: number; size: number; unit: number }>;
}
interface Item {
  o: Drawable;
  m: Look;
  z: number;
  start: number;
  count: number;
}

/** A picture drawn off screen, to be used by a shader. */
export interface Target {
  tex: WebGLTexture;
  fbo: WebGLFramebuffer;
  depth: WebGLRenderbuffer;
  w: number;
  h: number;
}
export interface RenderOptions {
  /** Draw into this instead of the screen. */
  target?: Target;
  /** Draw the scene as a mirror lying at this height would show it. */
  mirror?: number;
  /** Draw only into this box of the canvas, in CSS pixels. */
  inset?: { x: number; y: number; w: number; h: number };
  background?: Color;
  /** Keep what the target already holds. */
  keep?: boolean;
}

const SHADOW = 1024;
const v3 = new Vector3();
const reflect = new Matrix4();
const view = new Matrix4();
const modelView = new Matrix4();
const proj = new Matrix4();
const turn = new Matrix3();

/** Draws a three.js scene tree with WebGL 2. Small on purpose: it knows only what this site needs. */
export class Stage {
  readonly domElement = document.createElement("canvas");
  readonly gl: WebGL2RenderingContext;
  width = 1;
  height = 1;
  /** Where the subject sits inside the canvas, as shares of its size. The rest is room around it. */
  room = { x: 0, y: 0, w: 1, h: 1 };
  /** Where the canvas is on screen: -1 just below, 0 in the middle, 1 just above. */
  scroll = 0;
  zoom = 1;
  shadows = false;
  /** False until every shader in the last scene was ready and it was drawn. */
  drawn = false;
  private ratio = 1;
  private programs = new Map<string, Program>();
  private buffers = new WeakMap<BufferAttribute, { id: WebGLBuffer; version: number }>();
  private arrays = new WeakMap<object, Map<Program, WebGLVertexArrayObject>>();
  private textures = new WeakMap<Texture, { id: WebGLTexture; version: number }>();
  private keys = new WeakMap<Material, string>();
  private parallel: { COMPLETION_STATUS_KHR: number } | null;
  private shadow: { fbo: WebGLFramebuffer; tex: WebGLTexture } | null = null;
  private shadowM = new Matrix4();
  private blank: WebGLTexture;

  constructor() {
    const gl = this.domElement.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL 2 is not available");
    this.gl = gl;
    this.parallel = gl.getExtension("KHR_parallel_shader_compile");
    this.blank = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.blank);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  }

  getPixelRatio() {
    return this.ratio;
  }
  setSize(w: number, h: number, ratio: number) {
    this.width = w;
    this.height = h;
    this.ratio = ratio;
    this.domElement.width = Math.round(w * ratio);
    this.domElement.height = Math.round(h * ratio);
  }

  target(w: number, h: number): Target {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    const depth = gl.createRenderbuffer()!;
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { tex, fbo, depth, w, h };
  }

  free(t: Target) {
    this.gl.deleteTexture(t.tex);
    this.gl.deleteFramebuffer(t.fbo);
    this.gl.deleteRenderbuffer(t.depth);
  }

  /** Returns false when a shader is still being prepared. The page stays smooth meanwhile. */
  render(scene: Scene, camera: PerspectiveCamera, opts: RenderOptions = {}): boolean {
    const gl = this.gl;
    scene.updateMatrixWorld();
    if (!camera.parent) camera.updateMatrixWorld();

    view.copy(camera.matrixWorldInverse);
    const eye = v3.setFromMatrixPosition(camera.matrixWorld).clone();
    const mirrored = opts.mirror !== undefined;
    if (mirrored) {
      view.multiply(reflect.set(1, 0, 0, 0, 0, -1, 0, 2 * opts.mirror!, 0, 0, 1, 0, 0, 0, 0, 1));
      eye.y = 2 * opts.mirror! - eye.y;
    }
    proj.copy(camera.projectionMatrix);
    if (!opts.inset) {
      // Slide and scale the picture so that it fills the subject's part of the canvas.
      const { x, y, w, h } = this.room;
      const e = proj.elements;
      const ox = 2 * x + w - 1;
      const oy = 1 - 2 * y - h;
      for (let c = 0; c < 4; c++) {
        e[c * 4] = e[c * 4] * w * this.zoom + ox * e[c * 4 + 3];
        e[c * 4 + 1] = e[c * 4 + 1] * h * this.zoom + oy * e[c * 4 + 3];
      }
    }

    if (mirrored) this.clipAt(opts.mirror!, camera);

    const solid: Item[] = [];
    const clear: Item[] = [];
    let spot: SpotLight | null = null;
    const points: PointLight[] = [];
    scene.traverseVisible((x: Object3D) => {
      if ((x as SpotLight).isSpotLight) spot = x as SpotLight;
      else if ((x as PointLight).isPointLight) points.push(x as PointLight);
      const o = x as Drawable;
      if (!o.geometry || !o.layers.test(camera.layers)) return;
      const all = (o.geometry.index ?? o.geometry.getAttribute("position")).count;
      const z = v3.setFromMatrixPosition(o.matrixWorld).applyMatrix4(view).z;
      const put = (m: Look, start: number, count: number) => (m.transparent ? clear : solid).push({ o, m, z, start, count });
      if (Array.isArray(o.material)) o.geometry.groups.forEach((g) => put((o.material as Look[])[g.materialIndex!], g.start, g.count));
      else put(o.material as Look, 0, all);
    });
    clear.sort((a, b) => a.o.renderOrder - b.o.renderOrder || a.z - b.z);
    const items = solid.concat(clear);

    // Ask for every shader first, then wait for all of them, so the browser can prepare them side by side.
    const programs = items.map((i) => this.program(i, mirrored));
    if (this.shadows && spot) this.make("depth", depthVert, depthFrag);
    if (![...this.programs.values()].every((p) => this.check(p))) return false;

    if (this.shadows && spot && !opts.inset && !mirrored) this.drawShadow(spot, items);

    const t = opts.target;
    const W = t ? t.w : this.domElement.width;
    const H = t ? t.h : this.domElement.height;
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fbo : null);
    if (opts.inset) {
      const { x, y, w, h } = opts.inset;
      const box = [x, this.height - y - h, w, h].map((n) => Math.round(n * this.ratio)) as [number, number, number, number];
      gl.viewport(...box);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(...box);
    } else gl.viewport(0, 0, W, H);
    gl.depthMask(true);
    if (!opts.keep) {
      const c = (opts.background ?? (scene.background as Color)).getHex();
      gl.clearColor(((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    }
    gl.frontFace(mirrored ? gl.CW : gl.CCW);

    let last: Program | null = null;
    items.forEach((item, n) => {
      const p = programs[n];
      const { o, m } = item;
      const set = (name: string, value: unknown) => this.set(p, name, value);
      if (p !== last) {
        gl.useProgram(p.id);
        last = p;
        set("viewMatrix", view.elements);
        set("projectionMatrix", proj.elements);
        set("cameraPosition", [eye.x, eye.y, eye.z]);
        if (m.isMeshStandardMaterial) this.lights(p, spot, points, scene.environmentIntensity);
      }
      set("modelMatrix", o.matrixWorld.elements);
      if (p.uniforms.has("modelViewMatrix") || p.uniforms.has("normalMatrix")) {
        modelView.multiplyMatrices(view, o.matrixWorld);
        set("modelViewMatrix", modelView.elements);
        set("normalMatrix", turn.getNormalMatrix(modelView).elements);
      }
      if (m.isShaderMaterial) for (const k in m.uniforms) set(k, m.uniforms[k].value);
      else {
        const c = m.color!;
        set("uColor", [c.r, c.g, c.b]);
        set("uOpacity", m.opacity);
        if (m.map) {
          set("uMap", m.map);
          set("uMapT", [m.map.repeat.x, m.map.repeat.y, m.map.offset.x, m.map.offset.y]);
        }
        if (m.isMeshStandardMaterial) {
          set("uTurn", turn.getNormalMatrix(o.matrixWorld).elements);
          set("uEmissive", [m.emissive!.r, m.emissive!.g, m.emissive!.b]);
          set("uRough", m.roughness);
          set("uMetal", m.metalness);
          set("uCoat", m.clearcoat ?? 0);
        } else {
          const fog = m.fog ? (scene.fog as Fog | null) : null;
          set("uFogAt", fog ? [fog.near, fog.far] : [0, 0]);
          if (fog) set("uFog", [fog.color.r, fog.color.g, fog.color.b]);
        }
      }
      this.state(m);
      this.draw(item, p);
    });
    gl.disable(gl.SCISSOR_TEST);
    if (!t) this.drawn = true;
    return true;
  }

  dispose() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
    this.domElement.remove();
  }

  /** Cuts away what is under the mirror, by tilting the near side of the view until it lies on it. */
  private clipAt(y: number, camera: PerspectiveCamera) {
    // The plane as the camera sees it. In the mirrored world, the part to keep is below it.
    const m = camera.matrixWorldInverse.elements;
    const n = [-m[4], -m[5], -m[6]];
    const at = [m[4] * y + m[12], m[5] * y + m[13], m[6] * y + m[14]];
    const plane = new Vector4(n[0], n[1], n[2], -(n[0] * at[0] + n[1] * at[1] + n[2] * at[2]));
    const back = proj.clone().invert();
    const seen = plane.clone().applyMatrix4(back.clone().transpose());
    const corner = new Vector4(Math.sign(seen.x), Math.sign(seen.y), 1, 1).applyMatrix4(back);
    plane.multiplyScalar(2 / plane.dot(corner));
    const e = proj.elements;
    e[2] = plane.x - e[3];
    e[6] = plane.y - e[7];
    e[10] = plane.z - e[11];
    e[14] = plane.w - e[15];
  }

  private program(item: Item, mirrored: boolean): Program {
    const { o, m } = item;
    if (m.isShaderMaterial) {
      let key = this.keys.get(m);
      if (!key) this.keys.set(m, (key = m.vertexShader! + m.fragmentShader!));
      return this.make(key, m.vertexShader!, m.fragmentShader!);
    }
    const i = o as InstancedMesh;
    const lit = !!m.isMeshStandardMaterial;
    const defs =
      (m.map ? "#define MAP\n" : "") +
      (i.isInstancedMesh ? "#define INSTANCED\n" : "") +
      (i.instanceColor ? "#define TINTED\n" : "") +
      (lit && mirrored ? "#define MIRROR\n" : "");
    return this.make(defs + (lit ? "lit" : "flat"), defs + (lit ? litVert : flatVert), defs + (lit ? litFrag : flatFrag));
  }

  private make(key: string, vert: string, frag: string): Program {
    const old = this.programs.get(key);
    if (old) return old;
    const gl = this.gl;
    const id = gl.createProgram()!;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, VERT + vert],
      [gl.FRAGMENT_SHADER, FRAG + frag],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(id, s);
    }
    gl.linkProgram(id);
    const p: Program = { id, ready: false, slots: new Map(), uniforms: new Map() };
    this.programs.set(key, p);
    return p;
  }

  private check(p: Program): boolean {
    if (p.ready) return true;
    const gl = this.gl;
    if (this.parallel && !gl.getProgramParameter(p.id, this.parallel.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(p.id, gl.LINK_STATUS)) {
      const logs = (gl.getAttachedShaders(p.id) ?? []).map((s) => gl.getShaderInfoLog(s)).join("\n");
      throw new Error(`Shader: ${logs || gl.getProgramInfoLog(p.id)}`);
    }
    for (let i = 0; i < gl.getProgramParameter(p.id, gl.ACTIVE_ATTRIBUTES); i++) {
      const a = gl.getActiveAttrib(p.id, i)!;
      p.slots.set(a.name, gl.getAttribLocation(p.id, a.name));
    }
    let unit = 0;
    for (let i = 0; i < gl.getProgramParameter(p.id, gl.ACTIVE_UNIFORMS); i++) {
      const u = gl.getActiveUniform(p.id, i)!;
      const sampler = u.type === gl.SAMPLER_2D || u.type === gl.SAMPLER_2D_SHADOW;
      p.uniforms.set(u.name.replace("[0]", ""), { at: gl.getUniformLocation(p.id, u.name)!, type: u.type, size: u.size, unit: sampler ? unit++ : 0 });
    }
    // A shadow sampler must never share a unit with a plain one, even when it is not used.
    gl.useProgram(p.id);
    p.uniforms.forEach((u) => (u.type === gl.SAMPLER_2D || u.type === gl.SAMPLER_2D_SHADOW) && gl.uniform1i(u.at, u.unit));
    return (p.ready = true);
  }

  private set(p: Program, name: string, value: unknown) {
    const u = p.uniforms.get(name);
    if (!u || value === null || value === undefined) return;
    const gl = this.gl;
    if (u.type === gl.SAMPLER_2D) {
      gl.activeTexture(gl.TEXTURE0 + u.unit);
      gl.bindTexture(gl.TEXTURE_2D, (value as Target).fbo ? (value as Target).tex : this.texture(value as Texture, u.unit));
      return;
    }
    if (typeof value === "number") {
      if (u.type === gl.INT) gl.uniform1i(u.at, value);
      else gl.uniform1f(u.at, value);
      return;
    }
    const list = (typeof (value as Vector3).toArray === "function" ? (value as Vector3).toArray() : value) as number[];
    if (u.type === gl.FLOAT) gl.uniform1fv(u.at, list);
    else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.at, list);
    else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.at, list);
    else if (u.type === gl.FLOAT_VEC4) gl.uniform4fv(u.at, list);
    else if (u.type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(u.at, false, list);
    else if (u.type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(u.at, false, list);
  }

  private texture(t: Texture, unit: number): WebGLTexture {
    const gl = this.gl;
    let x = this.textures.get(t);
    if (x && x.version === t.version) return x.id;
    if (!x) {
      x = { id: gl.createTexture()!, version: -1 };
      this.textures.set(t, x);
      const id = x.id;
      const gone = () => {
        gl.deleteTexture(id);
        this.textures.delete(t);
        t.removeEventListener("dispose", gone);
      };
      t.addEventListener("dispose", gone);
    }
    x.version = t.version;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, x.id);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    const wrap = t.wrapS === RepeatWrapping ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texImage2D(gl.TEXTURE_2D, 0, t.colorSpace === SRGBColorSpace ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, t.image as HTMLCanvasElement);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
    if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, t.anisotropy);
    return x.id;
  }

  private lights(p: Program, spot: SpotLight | null, points: PointLight[], env: number) {
    const gl = this.gl;
    const rgb = (l: SpotLight | PointLight) => [l.color.r, l.color.g, l.color.b].map((c) => c * l.intensity);
    const at = (o: Object3D) => new Vector3().setFromMatrixPosition(o.matrixWorld).toArray();
    this.set(p, "uEnv", env);
    if (spot) {
      this.set(p, "uSpotAt", at(spot));
      this.set(p, "uSpotTo", at(spot.target));
      this.set(p, "uSpotColor", rgb(spot));
      this.set(p, "uSpotK", [Math.cos(spot.angle), Math.cos(spot.angle * (1 - spot.penumbra)), spot.distance]);
    } else this.set(p, "uSpotK", [2, 3, 1]);
    const two = [points[0], points[1]];
    this.set(p, "uPointAt", two.flatMap((l) => (l ? at(l) : [0, 0, 0])));
    this.set(p, "uPointColor", two.flatMap((l) => (l ? rgb(l) : [0, 0, 0])));
    this.set(p, "uPointFar", two.map((l) => (l ? l.distance : 0)));
    const u = p.uniforms.get("uShadow");
    if (u) {
      gl.activeTexture(gl.TEXTURE0 + u.unit);
      gl.bindTexture(gl.TEXTURE_2D, this.shadow?.tex ?? null);
    }
    this.set(p, "uShadowOn", this.shadow ? 1 : 0);
    this.set(p, "uShadowM", this.shadowM.elements);
  }

  private drawShadow(spot: SpotLight, items: Item[]) {
    const gl = this.gl;
    if (!this.shadow) {
      const tex = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fbo = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
      gl.drawBuffers([gl.NONE]);
      this.shadow = { fbo, tex };
    }
    const cam = new PerspectiveCamera((spot.angle * 360) / Math.PI, 1, 0.8, spot.distance);
    cam.position.setFromMatrixPosition(spot.matrixWorld);
    cam.lookAt(new Vector3().setFromMatrixPosition(spot.target.matrixWorld));
    cam.updateMatrixWorld();
    this.shadowM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    // The map cannot be read while it is being drawn.
    this.programs.forEach((p) => {
      const u = p.uniforms.get("uShadow");
      if (!u) return;
      gl.activeTexture(gl.TEXTURE0 + u.unit);
      gl.bindTexture(gl.TEXTURE_2D, null);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadow.fbo);
    gl.viewport(0, 0, SHADOW, SHADOW);
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.frontFace(gl.CCW);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const p = this.make("depth", depthVert, depthFrag);
    gl.useProgram(p.id);
    this.set(p, "viewMatrix", cam.matrixWorldInverse.elements);
    this.set(p, "projectionMatrix", cam.projectionMatrix.elements);
    items.forEach((i) => {
      if (!i.o.castShadow || i.start > 0) return;
      this.set(p, "modelMatrix", i.o.matrixWorld.elements);
      this.draw({ ...i, count: (i.o.geometry.index ?? i.o.geometry.getAttribute("position")).count }, p);
    });
  }

  private state(m: Look) {
    const gl = this.gl;
    const on = (what: number, yes: boolean) => (yes ? gl.enable(what) : gl.disable(what));
    on(gl.CULL_FACE, m.side !== DoubleSide);
    gl.cullFace(m.side === BackSide ? gl.FRONT : gl.BACK);
    on(gl.DEPTH_TEST, m.depthTest);
    gl.depthMask(m.depthWrite);
    on(gl.BLEND, m.transparent);
    if (m.blending === CustomBlending) {
      const eq = { [MinEquation]: gl.MIN, [MaxEquation]: gl.MAX } as Record<number, number>;
      gl.blendEquationSeparate(eq[m.blendEquation] ?? gl.FUNC_ADD, eq[m.blendEquationAlpha!] ?? gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE);
    } else {
      gl.blendEquation(gl.FUNC_ADD);
      const add = m.blending === AdditiveBlending;
      gl.blendFuncSeparate(gl.SRC_ALPHA, add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA, gl.ONE, add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
    }
  }

  private buffer(a: BufferAttribute, kind: number) {
    const gl = this.gl;
    let b = this.buffers.get(a);
    if (!b) {
      b = { id: gl.createBuffer()!, version: a.version };
      this.buffers.set(a, b);
      gl.bindBuffer(kind, b.id);
      gl.bufferData(kind, a.array as Float32Array, a.version > 1 ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    } else {
      gl.bindBuffer(kind, b.id);
      if (b.version !== a.version) {
        b.version = a.version;
        gl.bufferData(kind, a.array as Float32Array, gl.DYNAMIC_DRAW);
      }
    }
  }

  private draw({ o, start, count }: Item, p: Program) {
    const gl = this.gl;
    const inst = (o as InstancedMesh).isInstancedMesh ? (o as InstancedMesh) : null;
    const owner = inst ?? o.geometry;
    let map = this.arrays.get(owner);
    if (!map) this.arrays.set(owner, (map = new Map()));
    let vao = map.get(p);
    const fresh = !vao;
    if (!vao) map.set(p, (vao = gl.createVertexArray()!));
    gl.bindVertexArray(vao);
    const find = (name: string) =>
      (name === "instanceMatrix" ? inst?.instanceMatrix : name === "instanceColor" ? inst?.instanceColor : o.geometry.getAttribute(name)) as
        | BufferAttribute
        | undefined;
    p.slots.forEach((slot, name) => {
      const a = find(name);
      if (!a) return;
      const old = this.buffers.get(a);
      if (!fresh && old && old.version === a.version) return;
      this.buffer(a, gl.ARRAY_BUFFER);
      if (!fresh) return;
      const per = name.startsWith("instance");
      const rows = name === "instanceMatrix" ? 4 : 1;
      for (let r = 0; r < rows; r++) {
        gl.enableVertexAttribArray(slot + r);
        const size = a.itemSize / rows;
        gl.vertexAttribPointer(slot + r, size, gl.FLOAT, false, a.itemSize * 4, r * size * 4);
        if (per) gl.vertexAttribDivisor(slot + r, 1);
      }
    });
    const index = o.geometry.index;
    if (index && fresh) this.buffer(index, gl.ELEMENT_ARRAY_BUFFER);
    const mode = (o as Points).isPoints ? gl.POINTS : (o as LineSegments).isLineSegments ? gl.LINES : gl.TRIANGLES;
    if (index) {
      const wide = index.array instanceof Uint32Array;
      const type = wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
      const from = start * (wide ? 4 : 2);
      if (inst) gl.drawElementsInstanced(mode, count, type, from, inst.count);
      else gl.drawElements(mode, count, type, from);
    } else if (inst) gl.drawArraysInstanced(mode, start, count, inst.count);
    else gl.drawArrays(mode, start, count);
    gl.bindVertexArray(null);
  }
}
