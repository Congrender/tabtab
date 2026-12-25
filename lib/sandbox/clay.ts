/** Triangles that can be sculpted with brushes. Coordinates are the stage's: Y is up. */
import { add, dot, len, mul, sub, unit, type V3 } from "./mesh";

export interface Clay {
  p: number[];
  tri: number[];
  /** 0 is free, 1 is fully masked */
  mask: number[];
  /** Face Set of a vertex */
  set: number[];
  normal: number[];
  /** changes when vertices or triangles are added */
  topology: number;
  near?: number[][];
}
export type Falloff = "smooth" | "sharp" | "constant";
export type BrushType = "draw" | "clay" | "inflate" | "crease" | "pinch" | "smooth" | "grab" | "snake" | "mask";
export interface Brush {
  type: BrushType;
  size: number;
  strength: number;
  falloff: Falloff;
  invert: boolean;
  /** only touch the Face Set the stroke started on */
  onlySet?: boolean;
  /** split edges longer than this under the brush */
  detail?: number;
}

export const get = (c: Clay, i: number): V3 => [c.p[i * 3], c.p[i * 3 + 1], c.p[i * 3 + 2]];
const nor = (c: Clay, i: number): V3 => [c.normal[i * 3], c.normal[i * 3 + 1], c.normal[i * 3 + 2]];
const put = (c: Clay, i: number, v: V3) => { c.p[i * 3] = v[0]; c.p[i * 3 + 1] = v[1]; c.p[i * 3 + 2] = v[2]; };
export const count = (c: Clay) => c.p.length / 3;

export function clay(verts: V3[], tri: number[], set: (v: V3) => number = () => 0): Clay {
  const c: Clay = { p: verts.flat(), tri, mask: verts.map(() => 0), set: verts.map(set), normal: [], topology: 0 };
  renormal(c);
  return c;
}
export function renormal(c: Clay) {
  const { p, tri } = c;
  const n = new Array<number>(p.length).fill(0);
  for (let t = 0; t < tri.length; t += 3) {
    const [a, b, d] = [tri[t] * 3, tri[t + 1] * 3, tri[t + 2] * 3];
    const [ux, uy, uz, vx, vy, vz] = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2], p[d] - p[a], p[d + 1] - p[a + 1], p[d + 2] - p[a + 2]];
    const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (const i of [a, b, d]) { n[i] += x; n[i + 1] += y; n[i + 2] += z; }
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  c.normal = n;
}

/** A ball of evenly spread triangles. */
export function icoball(level: number, set?: (v: V3) => number): Clay {
  const t = (1 + Math.sqrt(5)) / 2;
  const verts = ([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]] as V3[]).map(unit);
  let tri = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  for (let l = 0; l < level; l++) {
    const known = new Map<number, number>();
    const half = (a: number, b: number) => { const k = Math.min(a, b) * 1e6 + Math.max(a, b); if (!known.has(k)) { known.set(k, verts.length); verts.push(unit(add(verts[a], verts[b]))); } return known.get(k)!; };
    const next: number[] = [];
    for (let i = 0; i < tri.length; i += 3) { const [a, b, c] = [tri[i], tri[i + 1], tri[i + 2]]; const [x, y, z] = [half(a, b), half(b, c), half(c, a)]; next.push(a, x, z, b, y, x, c, z, y, x, y, z); }
    tri = next;
  }
  return clay(verts, tri, set);
}
/** A flat sheet lying on the floor. */
export function sheet(nx: number, nz: number, w: number, d: number): Clay {
  const verts = Array.from({ length: (nx + 1) * (nz + 1) }, (_, i): V3 => [((i % (nx + 1)) / nx - 0.5) * w, 0, (Math.floor(i / (nx + 1)) / nz - 0.5) * d]);
  const tri = Array.from({ length: nx * nz }, (_, f) => { const a = f + Math.floor(f / nx); const b = a + nx + 1; return [a, b, a + 1, a + 1, b, b + 1]; }).flat();
  return clay(verts, tri);
}

/** Dyntopo: splits long edges near `at` in half, together with the triangles on both sides. */
function refine(c: Clay, at: V3, radius: number, detail: number) {
  for (let pass = 0; pass < 7 && c.tri.length < 150000; pass++) {
    const close = (i: number) => len(sub(get(c, i), at)) < radius;
    const edges = new Map<number, number[]>();
    for (let t = 0; t < c.tri.length; t += 3) {
      if (![0, 1, 2].some((k) => close(c.tri[t + k]))) continue;
      for (let k = 0; k < 3; k++) { const [a, b] = [c.tri[t + k], c.tri[t + ((k + 1) % 3)]]; const key = Math.min(a, b) * 1e6 + Math.max(a, b); const l = edges.get(key); if (l) l.push(t); else edges.set(key, [t]); }
    }
    const long = [...edges].flatMap(([key, ts]) => { const [a, b] = [Math.floor(key / 1e6), key % 1e6]; const l = len(sub(get(c, a), get(c, b))); return l > detail && (close(a) || close(b)) ? [{ a, b, ts, l }] : []; }).sort((x, y) => y.l - x.l);
    if (!long.length) return;
    const used = new Set<number>();
    for (const { a, b, ts } of long) {
      if (ts.some((t) => used.has(t))) continue;
      const m = count(c);
      const [pa, pb] = [get(c, a), get(c, b)];
      // Bend the new vertex toward the smooth surface so splitting does not leave flat facets.
      const flat = mul(add(pa, pb), 0.5);
      const [na, nb] = [nor(c, a), nor(c, b)];
      const lift = add(mul(na, dot(sub(pa, flat), na)), mul(nb, dot(sub(pb, flat), nb)));
      c.p.push(...add(flat, mul(lift, 0.35)));
      c.normal.push(...unit(add(na, nb)));
      c.mask.push((c.mask[a] + c.mask[b]) / 2);
      c.set.push(c.set[a]);
      for (const t of ts) {
        used.add(t);
        const k = [0, 1, 2].find((i) => (c.tri[t + i] === a && c.tri[t + ((i + 1) % 3)] === b) || (c.tri[t + i] === b && c.tri[t + ((i + 1) % 3)] === a))!;
        const [u, v, w] = [c.tri[t + k], c.tri[t + ((k + 1) % 3)], c.tri[t + ((k + 2) % 3)]];
        c.tri[t] = u; c.tri[t + 1] = m; c.tri[t + 2] = w;
        c.tri.push(m, v, w);
      }
    }
    c.topology++;
    c.near = undefined;
    renormal(c);
  }
}
function neighbors(c: Clay) {
  if (c.near) return c.near;
  const s = Array.from({ length: count(c) }, () => new Set<number>());
  for (let t = 0; t < c.tri.length; t += 3) for (let k = 0; k < 3; k++) { s[c.tri[t + k]].add(c.tri[t + ((k + 1) % 3)]); s[c.tri[t + k]].add(c.tri[t + ((k + 2) % 3)]); }
  return (c.near = s.map((x) => [...x]));
}

/** One stroke. `begin` where the brush touches down, then `to` for every new point. */
export function stroke(c: Clay, b: Brush, begin: V3) {
  const { size, strength } = b;
  const fall = (d: number) => { const t = 1 - d / size; return t <= 0 ? 0 : b.falloff === "constant" ? 1 : b.falloff === "sharp" ? t * t * t : t * t * (3 - 2 * t); };
  let nearest = 0;
  for (let i = 1, best = Infinity; i < count(c); i++) { const d = len(sub(get(c, i), begin)); if (d < best) { best = d; nearest = i; } }
  const home = c.set[nearest];
  const free = (i: number) => (b.onlySet && c.set[i] !== home ? 0 : b.type === "mask" ? 1 : 1 - c.mask[i]);
  let last = begin;
  let held: { i: number; w: number; p: V3 }[] | null = null;
  const area = (at: V3) => { let n: V3 = [0, 0, 0]; for (let i = 0; i < count(c); i++) if (len(sub(get(c, i), at)) < size * 0.6) n = add(n, nor(c, i)); return unit(n); };

  const dab = (at: V3, move: V3) => {
    if (b.detail) refine(c, at, size, b.detail);
    const n = area(at);
    const sign = b.invert ? -1 : 1;
    const push = strength * size * 0.19 * sign;
    const near = b.type === "smooth" ? neighbors(c) : null;
    const next: [number, V3][] = [];
    for (let i = 0; i < count(c); i++) {
      const p = get(c, i);
      const w = fall(len(sub(p, at))) * free(i);
      if (!w) continue;
      if (b.type === "mask") { c.mask[i] = Math.max(0, Math.min(1, c.mask[i] + w * strength * sign)); continue; }
      let q = p;
      const flat = sub(sub(at, p), mul(n, dot(sub(at, p), n)));
      if (b.type === "draw") q = add(p, mul(n, push * w));
      if (b.type === "inflate") q = add(p, mul(nor(c, i), push * w));
      if (b.type === "clay") { const d = dot(sub(p, at), n) - sign * strength * size * 0.18; if (d * sign < 0) q = sub(p, mul(n, d * Math.min(1, w * 1.6) * 0.45)); }
      if (b.type === "crease") q = add(add(p, mul(n, -push * 0.7 * w * w)), mul(flat, 0.16 * strength * w));
      if (b.type === "pinch") q = add(p, mul(flat, 0.2 * strength * w * sign));
      if (b.type === "snake") q = add(p, mul(move, w));
      if (near) q = add(p, mul(sub(mul(near[i].reduce<V3>((s, k) => add(s, get(c, k)), [0, 0, 0]), 1 / near[i].length), p), Math.min(1, w * strength * 1.2)));
      next.push([i, q]);
    }
    next.forEach(([i, q]) => put(c, i, q));
    renormal(c);
  };
  if (b.type === "grab") held = Array.from({ length: count(c) }, (_, i) => ({ i, w: fall(len(sub(get(c, i), begin))) * free(i), p: get(c, i) })).filter((h) => h.w > 0);
  else if (b.type !== "snake") dab(begin, [0, 0, 0]);
  return {
    /** Grab and Snake Hook follow the mouse through space; the other brushes stay on the surface. */
    free: b.type === "grab" || b.type === "snake",
    to(at: V3) {
      if (held) { for (const h of held) put(c, h.i, add(h.p, mul(sub(at, begin), h.w))); renormal(c); return; }
      const step = size * (b.type === "snake" ? 0.12 : 0.25);
      let gap = sub(at, last);
      for (let guard = 0; len(gap) >= step && guard < 60; guard++) {
        const move = mul(unit(gap), step);
        const from = last;
        last = add(last, move);
        dab(b.type === "snake" ? from : last, move);
        gap = sub(at, last);
      }
    },
  };
}
/** The point of the surface that lies farthest in a direction. */
export function outermost(c: Clay, dir: V3): V3 {
  const d = unit(dir);
  let best = 0, score = -Infinity;
  for (let i = 0; i < count(c); i++) { const p = get(c, i); const s = dot(unit(p), d) + len(p) * 1e-3; if (s > score) { score = s; best = i; } }
  return get(c, best);
}
export function longestEdge(c: Clay) {
  let l = 0;
  for (let t = 0; t < c.tri.length; t += 3) for (let k = 0; k < 3; k++) l = Math.max(l, len(sub(get(c, c.tri[t + k]), get(c, c.tri[t + ((k + 1) % 3)]))));
  return l;
}
export const reach = (c: Clay) => { let r = 0, low = Infinity; for (let i = 0; i < count(c); i++) { const l = len(get(c, i)); r = Math.max(r, l); low = Math.min(low, l); } return [low, r]; };
