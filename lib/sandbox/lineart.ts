/** Finds the lines a drawing of 3D objects needs, as the Line Art modifier does. Z is up. */
import { add, cross, dot, len, mul, sub, unit, type V3 } from "./mesh";

export type LineType = "contour" | "silhouette" | "crease" | "intersection" | "material";
export interface Solid { verts: V3[]; tris: [number, number, number][]; material: number[] }
export interface Line { type: LineType; angle: number; points: [number, number][] }

/** A box with cuts at the given coordinates; `material` picks one per face. */
export function gridBox(cuts: [number[], number[], number[]], material: (center: V3, axis: number) => number = () => 0): Solid {
  const s: Solid = { verts: [], tris: [], material: [] };
  const known = new Map<string, number>();
  const vert = (v: V3) => { const k = v.join(); if (!known.has(k)) { known.set(k, s.verts.length); s.verts.push(v); } return known.get(k)!; };
  for (let axis = 0; axis < 3; axis++) {
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
    for (const side of [0, 1]) for (let i = 0; i + 1 < cuts[u].length; i++) for (let j = 0; j + 1 < cuts[v].length; j++) {
      const at = (a: number, b: number) => { const p: V3 = [0, 0, 0]; p[axis] = cuts[axis][side ? cuts[axis].length - 1 : 0]; p[u] = cuts[u][i + a]; p[v] = cuts[v][j + b]; return p; };
      const q = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)];
      const m = material(mul(add(q[0], q[2]), 0.5), side ? axis : -axis - 1);
      const [a, b, c, d] = (side ? q : q.reverse()).map(vert);
      s.tris.push([a, b, c], [a, c, d]);
      s.material.push(m, m);
    }
  }
  return s;
}
export function triangulated(verts: V3[], faces: number[][]): Solid {
  const tris = faces.flatMap((f) => f.slice(2).map((v, i): [number, number, number] => [f[0], f[i + 1], v]));
  return { verts, tris, material: tris.map(() => 0) };
}

type Tri = [V3, V3, V3];
function hit(o: V3, d: V3, [a, b, c]: Tri) {
  const [e, f] = [sub(b, a), sub(c, a)];
  const h = cross(d, f);
  const k = dot(e, h);
  if (Math.abs(k) < 1e-9) return Infinity;
  const s = sub(o, a);
  const u = dot(s, h) / k;
  if (u < 0 || u > 1) return Infinity;
  const q = cross(s, e);
  const v = dot(d, q) / k;
  return v < 0 || u + v > 1 ? Infinity : dot(f, q) / k;
}
/** The segment where two triangles cut each other, or null. */
function meet(s: Tri, t: Tri): [V3, V3] | null {
  const pts: V3[] = [];
  for (const [a, b] of [[s, t], [t, s]] as const) for (let i = 0; i < 3; i++) {
    const d = sub(a[(i + 1) % 3], a[i]);
    const k = hit(a[i], d, b);
    if (k >= 0 && k <= 1) pts.push(add(a[i], mul(d, k)));
  }
  if (pts.length < 2) return null;
  const far = pts.reduce((p, q) => (len(sub(q, pts[0])) > len(sub(p, pts[0])) ? q : p));
  return len(sub(far, pts[0])) > 1e-4 ? [pts[0], far] : null;
}

/** All visible lines, projected with a camera at `eye` that looks at `target`. */
export function lineArt(solids: Solid[], eye: V3, target: V3, zoom: number): Line[] {
  const front = unit(sub(target, eye));
  const right = unit(cross(front, [0, 0, 1]));
  const up = cross(right, front);
  const project = (p: V3): [number, number] => { const d = sub(p, eye); const z = dot(d, front); return [(dot(d, right) / z) * zoom, (-dot(d, up) / z) * zoom]; };
  const world = solids.map((s) => s.tris.map((t) => t.map((v) => s.verts[v]) as Tri));
  // A bounding ball per object skips most of the ray tests.
  const balls = solids.map((s) => { const c = mul(s.verts.reduce(add), 1 / s.verts.length); return { c, r: Math.max(...s.verts.map((v) => len(sub(v, c)))) }; });
  const nearest = (to: V3) => {
    const d = unit(sub(to, eye));
    let best = Infinity;
    world.forEach((tris, i) => {
      const m = sub(balls[i].c, eye);
      const along = dot(m, d);
      if (dot(m, m) - along * along > balls[i].r ** 2) return;
      for (const t of tris) { const k = hit(eye, d, t); if (k > 0 && k < best) best = k; }
    });
    return best;
  };
  const out: Line[] = [];
  const draw = (type: LineType, a: V3, b: V3, angle = 0) => {
    const n = Math.max(2, Math.ceil(len(sub(b, a)) / 0.03));
    let run: [number, number][] = [];
    let kind: LineType | null = null;
    const flush = () => { if (kind && run.length > 1) out.push({ type: kind, angle, points: run }); run = []; };
    for (let i = 0; i < n; i++) {
      const [p, q] = [add(a, mul(sub(b, a), i / n)), add(a, mul(sub(b, a), (i + 1) / n))];
      const mid = mul(add(p, q), 0.5);
      let now: LineType | null = nearest(mid) < len(sub(mid, eye)) - 0.015 ? null : type;
      if (now === "contour") {
        const side = unit(cross(sub(q, p), sub(mid, eye)));
        if (nearest(add(mid, mul(side, 0.03))) === Infinity || nearest(add(mid, mul(side, -0.03))) === Infinity) now = "silhouette";
      }
      if (now !== kind) { flush(); kind = now; run = [project(p)]; }
      run.push(project(q));
    }
    flush();
  };
  solids.forEach((s, k) => {
    const normals = world[k].map(([a, b, c]) => unit(cross(sub(b, a), sub(c, a))));
    const faces = world[k].map(([a], i) => dot(normals[i], sub(eye, a)) > 0);
    const edges = new Map<string, number[]>();
    s.tris.forEach((t, i) => t.forEach((v, j) => { const w = t[(j + 1) % 3]; const key = Math.min(v, w) + " " + Math.max(v, w); edges.set(key, [...(edges.get(key) ?? []), i]); }));
    for (const [key, [i, j]] of edges) {
      if (j === undefined || (!faces[i] && !faces[j])) continue;
      const [a, b] = key.split(" ").map((v) => s.verts[+v]);
      const angle = 180 - (Math.acos(Math.max(-1, Math.min(1, dot(normals[i], normals[j])))) * 180) / Math.PI;
      if (faces[i] !== faces[j]) draw("contour", a, b, angle);
      else if (s.material[i] !== s.material[j]) draw("material", a, b, angle);
      else if (angle < 179) draw("crease", a, b, angle);
    }
    for (let m = k + 1; m < solids.length; m++) {
      if (len(sub(balls[k].c, balls[m].c)) > balls[k].r + balls[m].r) continue;
      for (const s1 of world[k]) for (const t1 of world[m]) { const cut = meet(s1, t1); if (cut) draw("intersection", ...cut); }
    }
  });
  return out;
}
