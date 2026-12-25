import type { PolyMesh } from "./subdiv";

/** Small mesh-editing toolbox for the modeling lessons. Coordinates are Blender's: Z is up. Nothing is changed in place. */
export type V3 = [number, number, number];
export type Edge = [number, number];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(...a);
export const unit = (a: V3): V3 => mul(a, 1 / (len(a) || 1));
export const mix = (a: V3, b: V3, t: number): V3 => add(mul(a, 1 - t), mul(b, t));
export const mean = (p: V3[]): V3 => mul(p.reduce(add, [0, 0, 0] as V3), 1 / (p.length || 1));

export const edgeKey = (a: number, b: number) => (a < b ? `${a}_${b}` : `${b}_${a}`);
export const sides = (f: number[]): Edge[] => f.map((v, i) => [v, f[(i + 1) % f.length]]);
export const corners = (m: PolyMesh, f: number) => m.faces[f].map((v) => m.verts[v]);
export function normal(p: V3[]): V3 {
  let n: V3 = [0, 0, 0];
  p.forEach((a, i) => { n = add(n, cross(a, p[(i + 1) % p.length])); });
  return unit(n);
}
/** Which faces touch each edge. */
export function edgeFaces(m: PolyMesh) {
  const map = new Map<string, number[]>();
  m.faces.forEach((f, i) => sides(f).forEach(([a, b]) => map.set(edgeKey(a, b), [...(map.get(edgeKey(a, b)) ?? []), i])));
  return map;
}
export const place = (m: PolyMesh, fn: (v: V3, i: number) => V3): PolyMesh => ({ verts: m.verts.map(fn), faces: m.faces });
export const join = (...list: PolyMesh[]): PolyMesh => list.reduce((a, b) => ({ verts: [...a.verts, ...b.verts], faces: [...a.faces, ...b.faces.map((f) => f.map((v) => v + a.verts.length))] }), { verts: [], faces: [] });

/** Drops vertices that no face uses. */
export function tidy(m: PolyMesh): PolyMesh {
  const used = [...new Set(m.faces.flat())].sort((a, b) => a - b);
  const at = new Map(used.map((v, i) => [v, i]));
  return { verts: used.map((v) => m.verts[v]), faces: m.faces.map((f) => f.map((v) => at.get(v)!)) };
}

/** A flat grid on XY, facing up, centered on the origin. */
export function plane(nx: number, ny: number, w: number, d: number): PolyMesh {
  const verts: V3[] = [];
  const faces: number[][] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) verts.push([(i / nx - 0.5) * w, (j / ny - 0.5) * d, 0]);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; faces.push([a, a + 1, a + nx + 2, a + nx + 1]); }
  return { verts, faces };
}

/** A box with its faces cut at the given X, Y and Z coordinates. */
export function cutBox(xs: number[], ys: number[], zs: number[]): PolyMesh {
  const cuts = [xs, ys, zs];
  const verts: V3[] = [];
  const at = new Map<string, number>();
  const id = (p: V3) => { const k = p.map((x) => x.toFixed(5)).join(); if (!at.has(k)) at.set(k, verts.push(p) - 1); return at.get(k)!; };
  const faces: number[][] = [];
  for (let axis = 0; axis < 3; axis++) for (const end of [0, 1]) {
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
    for (let i = 0; i + 1 < cuts[u].length; i++) for (let j = 0; j + 1 < cuts[v].length; j++) {
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => {
        const p: V3 = [0, 0, 0];
        p[axis] = end ? cuts[axis][cuts[axis].length - 1] : cuts[axis][0];
        p[u] = cuts[u][a];
        p[v] = cuts[v][b];
        return id(p);
      });
      faces.push(end ? q : q.reverse());
    }
  }
  return { verts, faces };
}
export const box = (lo: V3, hi: V3) => cutBox([lo[0], hi[0]], [lo[1], hi[1]], [lo[2], hi[2]]);

/** A flat outline (counter-clockwise seen from above) pulled up from z0 to z1. */
export function prism(outline: [number, number][], z0: number, z1: number): PolyMesh {
  const n = outline.length;
  const ring = outline.map((_, i) => i);
  return {
    verts: [...outline.map(([x, y]): V3 => [x, y, z0]), ...outline.map(([x, y]): V3 => [x, y, z1])],
    faces: [[...ring].reverse(), ring.map((i) => i + n), ...ring.map((i) => [i, (i + 1) % n, ((i + 1) % n) + n, i + n])],
  };
}
export const circle = (n: number, r: number, from = 0): [number, number][] => Array.from({ length: n }, (_, i) => [r * Math.cos(from + (i / n) * Math.PI * 2), r * Math.sin(from + (i / n) * Math.PI * 2)]);
/** Closed lathe-like tube: rings of n points, capped with n-gons. */
export function tube(n: number, rings: [number, number][]): PolyMesh {
  const verts = rings.flatMap(([r, z]) => circle(n, r).map(([x, y]): V3 => [x, y, z]));
  const faces: number[][] = [Array.from({ length: n }, (_, i) => n - 1 - i), Array.from({ length: n }, (_, i) => (rings.length - 1) * n + i)];
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) { const [a, b] = [k * n + i, k * n + ((i + 1) % n)]; faces.push([a, b, b + n, a + n]); }
  return { verts, faces };
}

/** Rounds the chosen corners of an outline. `shape` works like Blender's Profile Shape: 0.5 is an arc, 0.25 a straight cut. */
export function bevelOutline(outline: [number, number][], width: (i: number) => number, segments: number, shape = 0.5): [number, number][] {
  const n = outline.length;
  const power = -Math.log(2) / Math.log(Math.sqrt(Math.min(0.98, Math.max(0.03, shape))));
  return outline.flatMap((p, i) => {
    const w = width(i);
    if (!w) return [p];
    const toward = (q: [number, number]): [number, number] => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [((q[0] - p[0]) / l) * w, ((q[1] - p[1]) / l) * w]; };
    const [a, b] = [toward(outline[(i + n - 1) % n]), toward(outline[(i + 1) % n])];
    return Array.from({ length: segments + 1 }, (_, k): [number, number] => {
      const t = (k / segments) * (Math.PI / 2);
      const [s, r] = [1 - Math.sin(t) ** (2 / power), 1 - Math.cos(t) ** (2 / power)];
      return [p[0] + a[0] * s + b[0] * r, p[1] + a[1] * s + b[1] * r];
    });
  });
}

/** Groups of selected faces that share edges. */
export function islands(m: PolyMesh, faces: number[]): number[][] {
  const map = edgeFaces(m);
  const left = new Set(faces);
  const out: number[][] = [];
  while (left.size) {
    const group = [[...left][0]];
    left.delete(group[0]);
    for (const f of group) for (const [a, b] of sides(m.faces[f])) for (const g of map.get(edgeKey(a, b))!) if (left.delete(g)) group.push(g);
    out.push(group);
  }
  return out;
}

/** Extrude Region (one block per island) or Extrude Individual Faces, along the average normal. Face numbers stay the same. */
export function extrude(m: PolyMesh, faces: number[], distance: number, individual = false): PolyMesh {
  const out: PolyMesh = { verts: [...m.verts], faces: [...m.faces] };
  for (const group of individual ? faces.map((f) => [f]) : islands(m, faces)) {
    const n = unit(mean(group.map((f) => normal(corners(m, f)))));
    const twin = new Map<number, number>();
    for (const v of new Set(group.flatMap((f) => m.faces[f]))) twin.set(v, out.verts.push(add(m.verts[v], mul(n, distance))) - 1);
    const all = group.flatMap((f) => sides(m.faces[f]));
    const inner = new Set(all.map(([a, b]) => `${a}>${b}`));
    for (const [a, b] of all) if (!inner.has(`${b}>${a}`)) out.faces.push([a, b, twin.get(b)!, twin.get(a)!]);
    for (const f of group) out.faces[f] = m.faces[f].map((v) => twin.get(v)!);
  }
  return out;
}

/** Inset Faces with an even border. Negative thickness insets outward (Outset). */
export function inset(m: PolyMesh, faces: number[], thickness: number, depth: number, individual = false): PolyMesh {
  const out: PolyMesh = { verts: [...m.verts], faces: [...m.faces] };
  for (const group of individual ? faces.map((f) => [f]) : islands(m, faces)) {
    const n = unit(mean(group.map((f) => normal(corners(m, f)))));
    const all = group.flatMap((f) => sides(m.faces[f]));
    const inner = new Set(all.map(([a, b]) => `${a}>${b}`));
    const rim = all.filter(([a, b]) => !inner.has(`${b}>${a}`));
    const twin = new Map<number, number>();
    for (const v of new Set(group.flatMap((f) => m.faces[f]))) {
      let p = add(m.verts[v], mul(n, depth));
      const into = rim.filter((e) => e.includes(v)).map(([a, b]) => cross(n, unit(sub(m.verts[b], m.verts[a]))));
      if (into.length === 2) p = add(p, mul(add(into[0], into[1]), thickness / (1 + dot(into[0], into[1]))));
      twin.set(v, out.verts.push(p) - 1);
    }
    for (const [a, b] of rim) out.faces.push([a, b, twin.get(b)!, twin.get(a)!]);
    for (const f of group) out.faces[f] = m.faces[f].map((v) => twin.get(v)!);
  }
  return out;
}

/** Merge By Distance: welds vertices, then drops collapsed and doubled faces. */
export function weld(m: PolyMesh, distance = 1e-4): PolyMesh {
  const verts: V3[] = [];
  const to = m.verts.map((p) => { const i = verts.findIndex((q) => len(sub(p, q)) <= distance); return i < 0 ? verts.push(p) - 1 : i; });
  const seen = new Set<string>();
  const faces = m.faces.map((f) => f.map((v) => to[v]).filter((v, i, l) => v !== l[(i + 1) % l.length])).filter((f) => {
    const key = [...f].sort((a, b) => a - b).join();
    return new Set(f).size > 2 && !seen.has(key) && !!seen.add(key);
  });
  return { verts, faces };
}

/** The faces an edge ring runs through, starting on both sides of the edge, and its edges. Stops at faces that are not quads. */
export function ring(m: PolyMesh, start: Edge) {
  const map = edgeFaces(m);
  const edges: Edge[] = [start];
  const faces: number[] = [];
  let closed = false;
  for (const first of map.get(edgeKey(...start)) ?? []) {
    let [e, f]: [Edge, number | undefined] = [start, first];
    while (f !== undefined && !faces.includes(f)) {
      if (m.faces[f].length !== 4) break;
      faces.push(f);
      const s = sides(m.faces[f]);
      e = s[(s.findIndex(([a, b]) => edgeKey(a, b) === edgeKey(...e)) + 2) % 4];
      if (edgeKey(...e) === edgeKey(...start)) { closed = true; break; }
      edges.push(e);
      const next: number[] = map.get(edgeKey(...e))!;
      f = next.find((g) => g !== f);
    }
    if (closed) break;
  }
  return { edges, faces, closed };
}

/** An edge loop: goes straight through vertices where four edges meet, and stops anywhere else. */
export function loop(m: PolyMesh, start: Edge) {
  const map = edgeFaces(m);
  const near = new Map<number, number[]>();
  for (const k of map.keys()) { const [a, b] = k.split("_").map(Number); near.set(a, [...(near.get(a) ?? []), b]); near.set(b, [...(near.get(b) ?? []), a]); }
  const edges: Edge[] = [start];
  for (const [from, to] of [start, [start[1], start[0]]]) {
    let [a, b] = [from, to];
    for (;;) {
      const around = near.get(b)!;
      const beside = map.get(edgeKey(a, b))!;
      if (around.length !== 4) break;
      const next = around.find((c) => c !== a && !map.get(edgeKey(b, c))!.some((f) => beside.includes(f)));
      if (next === undefined) break;
      if (edgeKey(b, next) === edgeKey(...start)) return { edges, closed: true };
      edges.push([b, next]);
      [a, b] = [b, next];
    }
  }
  return { edges, closed: false };
}

/** Triangles with a normal per corner. Faces meeting at less than `angle` degrees share a smooth normal. */
export function triangles(m: PolyMesh, angle = 0) {
  const normals = m.faces.map((_, f) => normal(corners(m, f)));
  const around = new Map<number, number[]>();
  if (angle > 0) m.faces.forEach((f, i) => f.forEach((v) => around.set(v, [...(around.get(v) ?? []), i])));
  const limit = Math.cos((angle * Math.PI) / 180) - 1e-6;
  const position: number[] = [];
  const normalOut: number[] = [];
  const faceOf: number[] = [];
  const cornerOf: number[] = [];
  m.faces.forEach((f, i) => {
    const c = f.map((v) => {
      if (angle <= 0) return normals[i];
      return unit(around.get(v)!.filter((g) => dot(normals[g], normals[i]) >= limit).reduce((s, g) => add(s, normals[g]), [0, 0, 0] as V3));
    });
    // N-gons fan out from the corner that keeps every triangle facing the same way as the face.
    const n = f.length;
    let s = 0;
    if (n > 3) {
      const good = (k: number) => Math.min(...Array.from({ length: n - 2 }, (_, j) => { const [a, b, d] = [k, k + j + 1, k + j + 2].map((x) => m.verts[f[x % n]]); return dot(cross(sub(b, a), sub(d, a)), normals[i]); }));
      let best = good(0);
      for (let k = 1; k < n && best < -1e-9; k++) { const g = good(k); if (g > best) [s, best] = [k, g]; }
    }
    for (let j = 1; j < n - 1; j++) for (const k of [s, s + j, s + j + 1]) { position.push(...m.verts[f[k % n]]); normalOut.push(...c[k % n]); faceOf.push(i); cornerOf.push(k % n); }
  });
  return { position, normal: normalOut, faceOf, cornerOf };
}
/** Blender's octahedral bone from head to tail. */
export function bone(head: V3, tail: V3, width = 0.1): PolyMesh {
  const d = sub(tail, head);
  const n = unit(d);
  const x = unit(Math.abs(n[1]) < 0.9 ? cross([0, 1, 0], n) : cross([1, 0, 0], n));
  const y = cross(n, x);
  const at = add(head, mul(d, 0.12));
  const side = ([a, b]: number[]) => add(at, add(mul(x, a * width), mul(y, b * width)));
  return { verts: [head, ...[[1, 1], [-1, 1], [-1, -1], [1, -1]].map(side), tail], faces: [0, 1, 2, 3].flatMap((i) => [[0, 1 + ((i + 1) % 4), 1 + i], [5, 1 + i, 1 + ((i + 1) % 4)]]) };
}
