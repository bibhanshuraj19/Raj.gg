/*
 * Point clouds for the scroll story. Every shape is `n` points of (x, y, z, w).
 * w from 0 to 1 is the color, white to green. Higher values mark points that the
 * shader moves or lights by itself, described at each shape.
 */
export type Cloud = Float32Array;

const TAU = Math.PI * 2;

function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Fills a cloud from weighted parts, in random order so that morphs mix well. */
function fill(n: number, seed: number, parts: [weight: number, make: (r: () => number) => number[]][]): Cloud {
  const r = seeded(seed);
  const total = parts.reduce((a, [w]) => a + w, 0);
  const points: number[][] = [];
  parts.forEach(([w, make], i) => {
    const count = i === parts.length - 1 ? n - points.length : Math.round((n * w) / total);
    for (let j = 0; j < count; j++) points.push(make(r));
  });
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [points[i], points[j]] = [points[j], points[i]];
  }
  return new Float32Array(points.flat());
}

/** A studio microphone. w 2 to 3: rings of sound travelling in (x = angle, y = place in line). */
export function microphone(n: number): Cloud {
  const lean = 0.32;
  const tilt = ([x, y, z, w]: number[]) => [
    x * Math.cos(lean) - y * Math.sin(lean) + 0.35,
    x * Math.sin(lean) + y * Math.cos(lean) - 0.1,
    z,
    w,
  ];
  const head = (lat: number, lon: number) => {
    const R = 0.68;
    return [Math.cos(lat) * Math.cos(lon) * R, 0.95 + Math.sin(lat) * R * 1.12, Math.cos(lat) * Math.sin(lon) * R, 0];
  };
  const barrel = (y: number, a: number, w = 0) => {
    const k = (0.32 - y) / 2;
    const R = 0.52 - 0.2 * k;
    return [Math.cos(a) * R, y, Math.sin(a) * R, w];
  };
  return fill(n, 11, [
    // Mesh grille: two sets of slanted wires.
    [
      30,
      (r) => {
        const wire = Math.floor(r() * 26);
        const lat = (r() - 0.42) * 2.55;
        const way = r() < 0.5 ? 1 : -1;
        return tilt(head(Math.max(-1.1, Math.min(1.5, lat)), (wire / 26) * TAU + lat * 0.7 * way));
      },
    ],
    [
      9,
      (r) => {
        const a = r() * TAU;
        const y = 0.34 + Math.floor(r() * 4) * 0.055;
        return tilt([Math.cos(a) * 0.7, y, Math.sin(a) * 0.7, 1]);
      },
    ],
    [24, (r) => tilt(barrel(0.3 - r() * 2, r() * TAU))],
    [7, (r) => tilt(barrel([0.28, -0.1, -1.55, -1.7][Math.floor(r() * 4)], r() * TAU, 0.1))],
    // Switch on the front.
    [
      3,
      (r) => {
        const y = -0.45 - r() * 0.36;
        const a = 1.35 + r() * 0.36;
        const [x, , z] = barrel(y, a);
        return tilt([x * 1.09, y, z * 1.09, 1]);
      },
    ],
    [27, (r) => [r() * TAU, Math.floor(r() * 6) / 6, (r() - 0.5) * 0.03, 2]],
  ]);
}

/**
 * A neural network. w 2 to 3 is a point on a connection, 4 to 5 on a node.
 * The part after the whole number is how far through the network it is.
 */
export function network(n: number): Cloud {
  const layers = [4, 7, 8, 7, 3];
  const nodes = layers.map((count, l) =>
    Array.from({ length: count }, (_, i) => {
      const a = (i / count) * TAU + l * 0.5;
      const R = 0.35 + count * 0.125;
      return [(l / (layers.length - 1) - 0.5) * 3.9, Math.sin(a) * R, Math.cos(a) * R * 0.75];
    })
  );
  return fill(n, 23, [
    [
      62,
      (r) => {
        const l = Math.floor(r() * (layers.length - 1));
        const a = nodes[l][Math.floor(r() * layers[l])];
        const b = nodes[l + 1][Math.floor(r() * layers[l + 1])];
        const k = r();
        return [0, 1, 2].map((d) => a[d] + (b[d] - a[d]) * k).concat(2 + ((l + k) / (layers.length - 1)) * 0.99);
      },
    ],
    [
      38,
      (r) => {
        const l = Math.floor(r() * layers.length);
        const c = nodes[l][Math.floor(r() * layers[l])];
        const y = r() * 2 - 1;
        const a = r() * TAU;
        const R = 0.115;
        const s = Math.sqrt(1 - y * y);
        return [c[0] + Math.cos(a) * s * R, c[1] + y * R, c[2] + Math.sin(a) * s * R, 4 + (l / (layers.length - 1)) * 0.99];
      },
    ],
  ]);
}

/** A desk calendar with one day booked. w 2: the booked day, which floats. */
export function calendar(n: number): Cloud {
  const W = 3;
  const H = 2.7;
  const cell = (col: number, row: number) => [-W / 2 + 0.24 + col * 0.42, 0.42 - row * 0.4];
  const box = (r: () => number, w: number, h: number) => {
    // A point on the outline of a w by h rectangle.
    const t = r() * (w + h) * 2;
    if (t < w) return [t, 0];
    if (t < w + h) return [w, t - w];
    if (t < w * 2 + h) return [t - w - h, h];
    return [0, t - w * 2 - h];
  };
  const BOOKED = 4 + 2 * 7;
  return fill(n, 37, [
    [
      17,
      (r) => {
        const [x, y] = box(r, W, H);
        return [x - W / 2, y - H / 2, (r() < 0.5 ? 0 : -1) * 0.22 + (r() < 0.25 ? -r() * 0.22 : 0), 0];
      },
    ],
    // Header band.
    [20, (r) => [(r() - 0.5) * W, H / 2 - r() * 0.55, 0.02, 0.05]],
    // Binder rings.
    [
      7,
      (r) => {
        const a = r() * TAU;
        const x = [-0.95, -0.32, 0.32, 0.95][Math.floor(r() * 4)];
        return [x + (r() - 0.5) * 0.05, H / 2 + 0.02 + Math.sin(a) * 0.2, -0.1 + Math.cos(a) * 0.2, 0];
      },
    ],
    [
      38,
      (r) => {
        let i = Math.floor(r() * 35);
        if (i === BOOKED) i++;
        const [cx, cy] = cell(i % 7, Math.floor(i / 7));
        const [x, y] = box(r, 0.3, 0.28);
        return [cx + x - 0.03, cy - y + 0.02, 0.02, 0];
      },
    ],
    [
      11,
      (r) => {
        const [cx, cy] = cell(BOOKED % 7, Math.floor(BOOKED / 7));
        return [cx + r() * 0.34 - 0.05, cy - r() * 0.32 + 0.04, 0.05 + (r() < 0.5 ? 0 : 0.1), 2];
      },
    ],
    // The tick above it.
    [
      7,
      (r) => {
        const [cx, cy] = cell(BOOKED % 7, Math.floor(BOOKED / 7));
        const k = r();
        const [x, y] = k < 0.34 ? [-0.24 + k * 0.7, 0.1 - k * 0.7] : [(k - 0.34) * 0.78, -0.138 + (k - 0.34) * 0.98];
        return [cx + 0.12 + x * 1.35 + (r() - 0.5) * 0.045, cy + 0.02 + y * 1.35 + (r() - 0.5) * 0.045, 0.42 + r() * 0.05, 3];
      },
    ],
  ]);
}

/** Speech as a landscape: time across, pitch going back. The shader raises the hills. */
export function speech(n: number): Cloud {
  const rows = 34;
  return fill(n, 53, [
    [
      1,
      (r) => {
        const row = Math.floor(r() * rows);
        return [(r() - 0.5) * 4.7, 0, (row / (rows - 1) - 0.5) * 3.1, 0];
      },
    ],
  ]);
}
