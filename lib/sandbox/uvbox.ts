/** Unfolds a box along its seams. Every face lists its corners counterclockwise as seen from outside. Y is up. */
export type Point = [number, number];
const SIZE = [1.4, 1, 0.8];
export const CORNERS = Array.from({ length: 8 }, (_, i) => SIZE.map((s, axis) => ((i >> axis) & 1 ? s / 2 : -s / 2)) as [number, number, number]);
export const FACES = [[4, 5, 7, 6], [5, 1, 3, 7], [1, 0, 2, 3], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4]];
export const EDGES = CORNERS.flatMap((_, a) => [1, 2, 4].filter((bit) => !(a & bit)).map((bit): Point => [a, a | bit]));
/** The two faces on each side of an edge. */
export const EDGE_FACES = EDGES.map(([a, b]) => FACES.flatMap((f, i) => (f.includes(a) && f.includes(b) ? [i] : [])));

export interface Island {
  faces: number[];
  uv: Record<number, Point[]>;
  /** cuts still missing before this part can lie flat */
  missing: number;
  w: number;
  h: number;
}

const length = (a: number, b: number) => Math.hypot(...CORNERS[a].map((x, k) => x - CORNERS[b][k]));
function flat(face: number): Point[] {
  const [a, b, , d] = FACES[face];
  const w = length(a, b);
  const h = length(a, d);
  return [[0, 0], [w, 0], [w, h], [0, h]];
}

/** Lays `face` flat so that its edge a-b lands on `to`. */
function attach(face: number, a: number, b: number, to: [Point, Point]): Point[] {
  const own = flat(face);
  const p = own[FACES[face].indexOf(a)];
  const q = own[FACES[face].indexOf(b)];
  const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
  const [ex, ey] = [to[1][0] - to[0][0], to[1][1] - to[0][1]];
  const n = dx * dx + dy * dy;
  const cos = (ex * dx + ey * dy) / n;
  const sin = (ey * dx - ex * dy) / n;
  return own.map(([x, y]) => [to[0][0] + cos * (x - p[0]) - sin * (y - p[1]), to[0][1] + sin * (x - p[0]) + cos * (y - p[1])]);
}

export function islands(seams: boolean[]): Island[] {
  const seen = new Set<number>();
  const out: Island[] = [];
  for (let start = 0; start < FACES.length; start++) {
    if (seen.has(start)) continue;
    seen.add(start);
    const uv: Record<number, Point[]> = { [start]: flat(start) };
    const queue = [start];
    while (queue.length) {
      const f = queue.shift()!;
      EDGE_FACES.forEach((pair, e) => {
        const next = pair[0] === f ? pair[1] : pair[0];
        if (seams[e] || !pair.includes(f) || seen.has(next)) return;
        seen.add(next);
        const [a, b] = EDGES[e];
        uv[next] = attach(next, a, b, [uv[f][FACES[f].indexOf(a)], uv[f][FACES[f].indexOf(b)]]);
        queue.push(next);
      });
    }
    const faces = Object.keys(uv).map(Number);
    const joined = EDGE_FACES.filter((pair, e) => !seams[e] && pair.every((f) => faces.includes(f))).length;
    const points = Object.values(uv).flat();
    const x0 = Math.min(...points.map((p) => p[0]));
    const y0 = Math.min(...points.map((p) => p[1]));
    for (const f of faces) uv[f] = uv[f].map(([x, y]) => [x - x0, y - y0]);
    // Faces lie flat only when they hang together like a tree: one uncut edge per extra face.
    out.push({ faces, uv, missing: joined - (faces.length - 1), w: Math.max(...points.map((p) => p[0])) - x0, h: Math.max(...points.map((p) => p[1])) - y0 });
  }
  return out;
}

/** Packs the islands into the 0-1 square in rows, all at one scale. */
export function pack(parts: Island[]): Record<number, Point[]> {
  const gap = 0.08;
  const sorted = [...parts].sort((a, b) => b.h - a.h);
  let best = { size: Infinity, at: [] as Point[] };
  for (let width = Math.max(...sorted.map((i) => i.w)); width < 9; width += 0.1) {
    let [x, y, row] = [0, 0, 0];
    const at = sorted.map((i): Point => {
      if (x && x + i.w > width + 1e-6) [x, y, row] = [0, y + row + gap, 0];
      const here: Point = [x, y];
      x += i.w + gap;
      row = Math.max(row, i.h);
      return here;
    });
    const size = Math.max(width, y + row);
    if (size < best.size - 1e-9) best = { size, at };
  }
  const k = 0.94 / best.size;
  return Object.assign({}, ...sorted.map((i, n) => Object.fromEntries(i.faces.map((f) => [f, i.uv[f].map(([x, y]) => [0.03 + (x + best.at[n][0]) * k, 0.03 + (y + best.at[n][1]) * k])]))));
}
