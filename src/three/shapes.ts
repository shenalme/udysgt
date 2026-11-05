// Particle "shapes" — every swarm particle has one target position per shape.
// The vertex shader blends between the shape of the current section and the next.
import { MASK_B64, MASK_H, MASK_W } from './landmask';
import { GLOBE_R, ecoPositions, solutionNodes, turbineTransform, type V3 } from './layout';
import { solutions } from '../content';

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let maskBits: Uint8Array | null = null;
export function isLand(lat: number, lon: number) {
  if (!maskBits) maskBits = Uint8Array.from(atob(MASK_B64), (c) => c.charCodeAt(0));
  const x = Math.min(MASK_W - 1, Math.max(0, Math.floor(((lon + 180) / 360) * MASK_W)));
  const y = Math.min(MASK_H - 1, Math.max(0, Math.floor(((90 - lat) / 180) * MASK_H)));
  const i = y * MASK_W + x;
  return (maskBits[i >> 3] & (1 << (i & 7))) !== 0;
}

export function latLonToVec(lat: number, lon: number, r = GLOBE_R): V3 {
  const phi = (lat * Math.PI) / 180;
  const th = (lon * Math.PI) / 180;
  return [r * Math.cos(phi) * Math.sin(th), r * Math.sin(phi), r * Math.cos(phi) * Math.cos(th)];
}

function gauss(r: () => number) {
  return Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());
}
function shuffleInPlace(a: Float32Array, r: () => number, stride = 3) {
  const n = a.length / stride;
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    for (let k = 0; k < stride; k++) {
      const t = a[i * stride + k];
      a[i * stride + k] = a[j * stride + k];
      a[j * stride + k] = t;
    }
  }
}

/* ── 0 · Globe: land as a dot matrix, oceans as sparse dust ─────────── */
function globe(n: number, r: () => number) {
  const out = new Float32Array(n * 3);
  const land = new Float32Array(n);
  const nLand = Math.floor(n * 0.78);
  const lattice = Math.floor(nLand / 0.29);
  const pts: number[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < lattice; i++) {
    const y = 1 - (i / (lattice - 1)) * 2;
    const rad = Math.sqrt(1 - y * y);
    const th = golden * i;
    const lat = (Math.asin(y) * 180) / Math.PI;
    const lon = ((((th * 180) / Math.PI) % 360) + 360) % 360 - 180;
    const lr = (lon * Math.PI) / 180; // same convention as latLonToVec
    if (isLand(lat, lon)) pts.push(Math.sin(lr) * rad, y, Math.cos(lr) * rad);
  }
  const have = pts.length / 3;
  for (let i = 0; i < nLand; i++) {
    const j = Math.floor((i / nLand) * have);
    out[i * 3] = pts[j * 3] * GLOBE_R;
    out[i * 3 + 1] = pts[j * 3 + 1] * GLOBE_R;
    out[i * 3 + 2] = pts[j * 3 + 2] * GLOBE_R;
    land[i] = 1;
  }
  for (let i = nLand; i < n; i++) {
    const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const rr = GLOBE_R * (1.0 + (r() < 0.1 ? 0.04 + r() * 0.2 : 0));
    out[i * 3] = Math.cos(th) * s * rr;
    out[i * 3 + 1] = u * rr;
    out[i * 3 + 2] = Math.sin(th) * s * rr;
  }
  return { pos: out, land };
}

/* ── 1 · Challenge: a deep field of infrastructure hubs and flows ───── */
export function networkHubs(portrait: boolean) {
  const r = rng(7);
  const hubs: V3[] = [];
  const W = portrait ? 3.4 : 7.5, H = portrait ? 4.8 : 2.8;
  for (let i = 0; i < 52; i++) hubs.push([(r() * 2 - 1) * W, (r() * 2 - 1) * H, -16 + r() * 16.5]);
  const edges: [number, number][] = [];
  const seen = new Set<string>();
  hubs.forEach((a, i) => {
    const near = hubs
      .map((b, j) => ({ j, d: (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 }))
      .filter((o) => o.j !== i)
      .sort((x, y) => x.d - y.d)
      .slice(0, 3);
    near.forEach(({ j }) => {
      const k = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (!seen.has(k)) { seen.add(k); edges.push([i, j]); }
    });
  });
  return { hubs, edges };
}
function network(n: number, r: () => number, portrait: boolean) {
  const { hubs, edges } = networkHubs(portrait);
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const t = r();
    let p: V3;
    if (t < 0.42) {
      const h = hubs[Math.floor(r() * hubs.length)];
      const s = 0.18 + r() * 0.12;
      p = [h[0] + gauss(r) * s, h[1] + gauss(r) * s, h[2] + gauss(r) * s];
    } else if (t < 0.85) {
      const [a, b] = edges[Math.floor(r() * edges.length)].map((k) => hubs[k]);
      const u = r();
      p = [a[0] + (b[0] - a[0]) * u + gauss(r) * 0.03, a[1] + (b[1] - a[1]) * u + gauss(r) * 0.03, a[2] + (b[2] - a[2]) * u + gauss(r) * 0.03];
    } else {
      p = [(r() * 2 - 1) * 12, (r() * 2 - 1) * 7, -20 + r() * 22];
    }
    out.set(p, i * 3);
  }
  return out;
}

/* ── 2 · Ecosystem: energy ring, material lattice, digital grid ─────── */
function ecosystem(n: number, r: () => number, portrait: boolean) {
  const [E, M, D] = ecoPositions(portrait);
  const sc = portrait ? 0.72 : 1;
  const out = new Float32Array(n * 3);
  // icosahedron vertices for the material lattice
  const t = (1 + Math.sqrt(5)) / 2;
  const iv: V3[] = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]]
    .map((v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l] as V3; });
  const ie: [number, number][] = [];
  for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) {
    const d = Math.hypot(iv[a][0] - iv[b][0], iv[a][1] - iv[b][1], iv[a][2] - iv[b][2]);
    if (d < 1.1) ie.push([a, b]);
  }
  for (let i = 0; i < n; i++) {
    const g = i % 3;
    let p: V3;
    if (g === 0) {
      // energy: two crossed torus rings + core
      const a = r() * Math.PI * 2, ring = r() < 0.5 ? 0 : 1;
      const R = 0.95, tube = 0.06 + Math.abs(gauss(r)) * 0.05, b = r() * Math.PI * 2;
      let x = (R + tube * Math.cos(b)) * Math.cos(a), y = (R + tube * Math.cos(b)) * Math.sin(a), z = tube * Math.sin(b);
      if (ring === 1) { const yy = y; y = z; z = yy; }
      if (r() < 0.12) { const s = 0.28 * Math.cbrt(r()); x = gauss(r) * s; y = gauss(r) * s; z = gauss(r) * s; }
      p = [E[0] + x * sc, E[1] + y * sc, E[2] + z * sc];
    } else if (g === 1) {
      // materials: icosahedral lattice edges and a concentric inner shell
      const [a, b] = ie[Math.floor(r() * ie.length)];
      const u = r();
      const k = r() < 0.75 ? 0.95 : 0.5;
      const v: V3 = [iv[a][0] + (iv[b][0] - iv[a][0]) * u, iv[a][1] + (iv[b][1] - iv[a][1]) * u, iv[a][2] + (iv[b][2] - iv[a][2]) * u];
      p = [M[0] + v[0] * k * sc + gauss(r) * 0.012, M[1] + v[1] * k * sc + gauss(r) * 0.012, M[2] + v[2] * k * sc];
    } else {
      // digital: voxel lattice (edges of a 4×4×4 grid)
      const s = 0.72, cells = 4, axis = Math.floor(r() * 3);
      const a = (Math.floor(r() * (cells + 1)) / cells) * 2 - 1;
      const b = (Math.floor(r() * (cells + 1)) / cells) * 2 - 1;
      const u = r() * 2 - 1;
      const v: V3 = axis === 0 ? [u, a, b] : axis === 1 ? [a, u, b] : [a, b, u];
      p = [D[0] + v[0] * s * sc, D[1] + v[1] * s * sc, D[2] + v[2] * s * sc];
    }
    out.set(p, i * 3);
  }
  return out;
}

/* ── 3 · Capabilities: a calm wave field below the horizon ──────────── */
function waveField(n: number, r: () => number, portrait: boolean) {
  const out = new Float32Array(n * 3);
  const W = portrait ? 6 : 12;
  const cols = Math.ceil(Math.sqrt(n * (W * 2) / 20));
  const rows = Math.ceil(n / cols);
  for (let i = 0; i < n; i++) {
    const c = i % cols, rr = Math.floor(i / cols);
    out[i * 3] = (c / (cols - 1)) * W * 2 - W + (r() - 0.5) * 0.02;
    out[i * 3 + 1] = -1.9;
    out[i * 3 + 2] = 3 - (rr / (rows - 1)) * 20;
  }
  return out;
}

/* ── 4 · Digital twin: ambient dust around the asset ────────────────── */
function dust(n: number, r: () => number, portrait: boolean) {
  const { pos } = turbineTransform(portrait);
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const rr = 3.4 + Math.pow(r(), 0.7) * 10;
    out[i * 3] = pos[0] + Math.cos(th) * s * rr;
    out[i * 3 + 1] = pos[1] + u * rr * 0.6;
    out[i * 3 + 2] = Math.sin(th) * s * rr - 4;
  }
  return out;
}

/* ── 5 · Solutions: points flowing along the systems-map connections ── */
export function solutionEdges(portrait: boolean) {
  const { cores, apps } = solutionNodes(portrait);
  const key = { E: 0, M: 1, D: 2 } as const;
  const edges: { a: V3; b: V3; app: number }[] = [
    { a: cores[0], b: cores[1], app: -1 },
    { a: cores[1], b: cores[2], app: -1 },
    { a: cores[2], b: cores[0], app: -1 },
  ];
  solutions.items.forEach((it, i) => {
    it.links.forEach((l) => edges.push({ a: apps[i], b: cores[key[l as 'E' | 'M' | 'D']], app: i }));
  });
  return { cores, apps, edges };
}
function solutionsShape(n: number, r: () => number, portrait: boolean) {
  const { cores, apps, edges } = solutionEdges(portrait);
  const out = new Float32Array(n * 3);
  const nodes = [...cores, ...apps];
  for (let i = 0; i < n; i++) {
    const t = r();
    let p: V3;
    if (t < 0.3) {
      const k = Math.floor(r() * nodes.length), h = nodes[k];
      const s = k < 3 ? 0.13 : 0.09;
      p = [h[0] + gauss(r) * s, h[1] + gauss(r) * s, h[2] + gauss(r) * s];
    } else if (t < 0.82) {
      const e = edges[Math.floor(r() * edges.length)];
      const u = r();
      const bow = Math.sin(u * Math.PI) * 0.18;
      p = [e.a[0] + (e.b[0] - e.a[0]) * u, e.a[1] + (e.b[1] - e.a[1]) * u + bow, e.a[2] + (e.b[2] - e.a[2]) * u + gauss(r) * 0.02];
    } else {
      const a = r() * Math.PI * 2, R = (portrait ? 2.4 : 4.6) + gauss(r) * 0.25;
      p = [Math.cos(a) * R, Math.sin(a) * R * (portrait ? 1.6 : 0.55) - 0.4, -1.5 + gauss(r) * 0.4];
    }
    out.set(p, i * 3);
  }
  return out;
}

/* ── 6 · Approach: a luminous river receding into depth ─────────────── */
function pathway(n: number, r: () => number, portrait: boolean) {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = r();
    const w = 0.12 + Math.abs(gauss(r)) * 0.25 * (r() < 0.2 ? 4 : 1);
    if (portrait) {
      const y = 6 - u * 12;
      out[i * 3] = Math.sin(y * 0.55) * 1.1 + gauss(r) * w;
      out[i * 3 + 1] = y;
      out[i * 3 + 2] = -2.5 + Math.cos(y * 0.4) * 0.8 + gauss(r) * w;
    } else {
      const x = -11 + u * 22;
      out[i * 3] = x;
      out[i * 3 + 1] = -1.7 + Math.sin(x * 0.45) * 0.45 + gauss(r) * w * 0.6;
      out[i * 3 + 2] = -3 - Math.cos(x * 0.22) * 2.2 + gauss(r) * w;
    }
  }
  return out;
}

export function buildShapes(n: number, portrait: boolean) {
  const r = rng(42);
  const g = globe(n, r);
  const list = [
    g.pos,
    network(n, r, portrait),
    ecosystem(n, r, portrait),
    waveField(n, r, portrait),
    dust(n, r, portrait),
    solutionsShape(n, r, portrait),
    pathway(n, r, portrait),
  ];
  // Shuffle every shape except the globe (keeps land flag aligned) so morphs swirl organically.
  list.slice(1).forEach((a, i) => shuffleInPlace(a, rng(100 + i)));
  return { shapes: list, land: g.land };
}

/** Which shape each section uses. */
export const SECTION_SHAPE = [0, 1, 2, 3, 4, 5, 6, 0, 0];
