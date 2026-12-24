/** Minimal Catmull-Clark subdivision for closed polygon meshes (as used by Blender's Subdivision Surface). */

export interface PolyMesh {
  verts: [number, number, number][];
  faces: number[][];
}

type V3 = [number, number, number];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];

/** `smoothBoundary` also rounds open borders; otherwise their vertices stay where they are. */
export function catmullClark(m: PolyMesh, smoothBoundary = false): PolyMesh {
  const { verts, faces } = m;
  const facePts: V3[] = faces.map((f) => mul(f.reduce<V3>((s, i) => add(s, verts[i]), [0, 0, 0]), 1 / f.length));
  const edgeKey = (a: number, b: number) => (a < b ? `${a}_${b}` : `${b}_${a}`);
  const edgeFaces = new Map<string, number[]>();
  faces.forEach((f, fi) =>
    f.forEach((v, k) => {
      const key = edgeKey(v, f[(k + 1) % f.length]);
      const arr = edgeFaces.get(key);
      if (arr) arr.push(fi);
      else edgeFaces.set(key, [fi]);
    }),
  );
  const out: V3[] = [];
  // New positions of original vertices.
  const vFaces: number[][] = verts.map(() => []);
  const vEdges: string[][] = verts.map(() => []);
  faces.forEach((f, fi) => f.forEach((v) => vFaces[v].push(fi)));
  for (const key of edgeFaces.keys()) {
    const [a, b] = key.split("_").map(Number);
    vEdges[a].push(key);
    vEdges[b].push(key);
  }
  verts.forEach((p, i) => {
    const n = vFaces[i].length;
    const boundary = vEdges[i].some((k) => edgeFaces.get(k)!.length < 2);
    if (boundary || n < 3) {
      const ends = smoothBoundary ? vEdges[i].filter((k) => edgeFaces.get(k)!.length < 2).map((k) => k.split("_").map(Number).find((v) => v !== i)!) : [];
      out.push(ends.length === 2 ? add(mul(p, 0.75), mul(add(verts[ends[0]], verts[ends[1]]), 0.125)) : p);
      return;
    }
    const F = mul(vFaces[i].reduce<V3>((s, fi) => add(s, facePts[fi]), [0, 0, 0]), 1 / n);
    const R = mul(
      vEdges[i].reduce<V3>((s, k) => {
        const [a, b] = k.split("_").map(Number);
        return add(s, mul(add(verts[a], verts[b]), 0.5));
      }, [0, 0, 0]),
      1 / vEdges[i].length,
    );
    out.push(mul(add(add(F, mul(R, 2)), mul(p, n - 3)), 1 / n));
  });
  // Face points.
  const faceBase = out.length;
  facePts.forEach((p) => out.push(p));
  // Edge points.
  const edgeIndex = new Map<string, number>();
  for (const [key, fs] of edgeFaces) {
    const [a, b] = key.split("_").map(Number);
    const mid = add(verts[a], verts[b]);
    const p = fs.length === 2 ? mul(add(add(mid, facePts[fs[0]]), facePts[fs[1]]), 0.25) : mul(mid, 0.5);
    edgeIndex.set(key, out.length);
    out.push(p);
  }
  const newFaces: number[][] = [];
  faces.forEach((f, fi) => {
    f.forEach((v, k) => {
      const prev = f[(k + f.length - 1) % f.length];
      const next = f[(k + 1) % f.length];
      newFaces.push([v, edgeIndex.get(edgeKey(v, next))!, faceBase + fi, edgeIndex.get(edgeKey(prev, v))!]);
    });
  });
  return { verts: out, faces: newFaces };
}

/**
 * A box from -1..1 whose faces are cut at the given coordinates along each axis.
 * coords must start at -1 and end at 1, e.g. [-1, 1] for a plain cube or
 * [-1, -0.8, 0.8, 1] for a cube with support loops near every edge.
 */
export function gridBox(coords: number[]): PolyMesh {
  const verts: V3[] = [];
  const index = new Map<string, number>();
  const vid = (p: V3) => {
    const key = p.map((v) => v.toFixed(5)).join(",");
    let i = index.get(key);
    if (i === undefined) {
      i = verts.length;
      verts.push(p);
      index.set(key, i);
    }
    return i;
  };
  const faces: number[][] = [];
  const n = coords.length - 1;
  // For each axis and side, build a grid of quads with outward winding.
  for (let axis = 0; axis < 3; axis++) {
    for (const side of [-1, 1]) {
      const u = (axis + 1) % 3;
      const w = (axis + 2) % 3;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const corner = (a: number, b: number): V3 => {
            const p: V3 = [0, 0, 0];
            p[axis] = side;
            p[u] = coords[a];
            p[w] = coords[b];
            return p;
          };
          const q = [vid(corner(i, j)), vid(corner(i + 1, j)), vid(corner(i + 1, j + 1)), vid(corner(i, j + 1))];
          faces.push(side > 0 ? q : q.reverse());
        }
      }
    }
  }
  return { verts, faces };
}

/** Triangles for rendering (flat = unshared corners) and edge pairs for the wireframe. */
export function toBuffers(m: PolyMesh, flat: boolean) {
  const pos: number[] = [];
  const idx: number[] = [];
  if (flat) {
    for (const f of m.faces) {
      const base = pos.length / 3;
      f.forEach((v) => pos.push(...m.verts[v]));
      for (let k = 1; k < f.length - 1; k++) idx.push(base, base + k, base + k + 1);
    }
  } else {
    m.verts.forEach((v) => pos.push(...v));
    for (const f of m.faces) for (let k = 1; k < f.length - 1; k++) idx.push(f[0], f[k], f[k + 1]);
  }
  const lines: number[] = [];
  const seen = new Set<string>();
  for (const f of m.faces)
    f.forEach((a, k) => {
      const b = f[(k + 1) % f.length];
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      if (seen.has(key)) return;
      seen.add(key);
      lines.push(...m.verts[a], ...m.verts[b]);
    });
  return { pos, idx, lines };
}
