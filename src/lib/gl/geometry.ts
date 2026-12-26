import { BoxGeometry, BufferAttribute, BufferGeometry, Vector3 } from "./three";

const fill = (g: BufferGeometry, name: string, list: ArrayLike<number>, size: number) =>
  g.setAttribute(name, new BufferAttribute(list instanceof Float32Array ? list : new Float32Array(list), size));

/** A box whose edges are rounded by `r`. */
export function roundedBox(w: number, h: number, d: number, steps: number, r: number): BufferGeometry {
  const n = steps * 2 + 1;
  const g = new BoxGeometry(1, 1, 1, n, n, n).toNonIndexed();
  const at = g.getAttribute("position");
  const normal = g.getAttribute("normal");
  const core = new Vector3(w, h, d).divideScalar(2).subScalar(r);
  const p = new Vector3();
  const v = new Vector3();
  const half = 0.5 / n;
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at as BufferAttribute, i);
    v.set(p.x - Math.sign(p.x) * half, p.y - Math.sign(p.y) * half, p.z - Math.sign(p.z) * half).normalize();
    at.setXYZ(i, core.x * Math.sign(p.x) + v.x * r, core.y * Math.sign(p.y) + v.y * r, core.z * Math.sign(p.z) + v.z * r);
    normal.setXYZ(i, v.x, v.y, v.z);
  }
  g.clearGroups();
  return g;
}

/** Many shapes as one, so they are drawn in one go. */
export function merge(list: BufferGeometry[]): BufferGeometry {
  const out = new BufferGeometry();
  const flat = list.map((g) => (g.index ? g.toNonIndexed() : g));
  for (const name of ["position", "normal", "uv"]) {
    const parts = flat.map((g) => g.getAttribute(name).array as Float32Array);
    const all = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
    let from = 0;
    parts.forEach((p) => {
      all.set(p, from);
      from += p.length;
    });
    fill(out, name, all, name === "uv" ? 2 : 3);
  }
  return out;
}

/** A flat rectangular frame lying on the ground. */
export function frame(w: number, d: number, line: number): BufferGeometry {
  const a = w / 2;
  const b = d / 2;
  const bars = [
    [-a, -b, a, -b + line],
    [-a, b - line, a, b],
    [-a, -b, -a + line, b],
    [a - line, -b, a, b],
  ];
  const points = bars.flatMap(([x0, z0, x1, z1]) => [x0, 0, z0, x0, 0, z1, x1, 0, z1, x0, 0, z0, x1, 0, z1, x1, 0, z0]);
  const g = new BufferGeometry();
  fill(g, "position", points, 3);
  return g;
}
