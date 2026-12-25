/** A small 2D rigid body solver for convex shapes: enough for a ball, a plank and a stack of bricks. */
export type P2 = [number, number];
export interface Body { shape: P2[]; at: P2; angle: number; mass: number; active: boolean; friction: number; bounce: number }
interface Moving extends Body { v: P2; w: number; im: number; ii: number }
interface Contact { a: Moving; b: Moving; n: P2; p: P2; depth: number; push: number; slide: number; bounce: number; friction: number }

const world = (b: Body): P2[] => { const [c, s] = [Math.cos(b.angle), Math.sin(b.angle)]; return b.shape.map(([x, y]) => [b.at[0] + x * c - y * s, b.at[1] + x * s + y * c]); };
export const box2 = (w: number, h: number): P2[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
export const round2 = (r: number, n = 20): P2[] => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * Math.PI * 2), r * Math.sin((i / n) * Math.PI * 2)]);

/** The side of `a` that is farthest outside `b`: [distance, index, normal]. */
function apart(a: P2[], b: P2[]): [number, number, P2] {
  let best: [number, number, P2] = [-Infinity, 0, [0, 0]];
  a.forEach((p, i) => {
    const q = a[(i + 1) % a.length];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const n: P2 = [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
    const d = Math.min(...b.map((v) => (v[0] - p[0]) * n[0] + (v[1] - p[1]) * n[1]));
    if (d > best[0]) best = [d, i, n];
  });
  return best;
}
function touch(a: Moving, b: Moving): Contact[] {
  const [A, B] = [world(a), world(b)];
  const ab = apart(A, B);
  if (ab[0] > 0) return [];
  const ba = apart(B, A);
  if (ba[0] > 0) return [];
  const flip = ba[0] > ab[0] + 1e-4;
  const [R, I, [, i, n]] = flip ? [B, A, ba] : [A, B, ab];
  // Clip the opposing side of the other shape to the width of the reference side.
  let k = 0;
  let low = Infinity;
  I.forEach((p, j) => { const q = I[(j + 1) % I.length]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); const d = ((q[1] - p[1]) * n[0] + (p[0] - q[0]) * n[1]) / l; if (d < low) { low = d; k = j; } });
  let seg: P2[] = [I[k], I[(k + 1) % I.length]];
  const [p, q] = [R[i], R[(i + 1) % R.length]];
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const t: P2 = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  for (const [o, s] of [[p, 1], [q, -1]] as [P2, number][]) {
    const d = seg.map((v) => ((v[0] - o[0]) * t[0] + (v[1] - o[1]) * t[1]) * s);
    if (d[0] < 0 && d[1] < 0) return [];
    seg = seg.map((v, j): P2 => { if (d[j] >= 0) return v; const u = d[j] / (d[j] - d[1 - j]); return [v[0] + (seg[1 - j][0] - v[0]) * u, v[1] + (seg[1 - j][1] - v[1]) * u]; });
  }
  const dir: P2 = flip ? [-n[0], -n[1]] : n;
  return seg.flatMap((v) => { const depth = -((v[0] - p[0]) * n[0] + (v[1] - p[1]) * n[1]); return depth < 0 ? [] : [{ a, b, n: dir, p: v, depth, push: 0, slide: 0, bounce: 0, friction: a.friction * b.friction }]; });
}

/** Positions and angles of every body on frames 0 to `frames`, at 24 frames a second. */
export function simulate(list: Body[], frames: number, substeps = 10, iterations = 12) {
  const bodies = list.map((b): Moving => {
    const r2 = Math.max(...b.shape.map((p) => p[0] ** 2 + p[1] ** 2));
    return { ...b, at: [...b.at], v: [0, 0], w: 0, im: b.active ? 1 / b.mass : 0, ii: b.active ? 1 / (b.mass * r2 * (b.shape.length > 8 ? 0.5 : 0.36)) : 0 };
  });
  const track = [bodies.map((b) => [b.at[0], b.at[1], b.angle])];
  const h = 1 / 24 / substeps;
  const relative = (c: Contact, d: P2) => { const [ra, rb] = [c.a, c.b].map((o) => [c.p[0] - o.at[0], c.p[1] - o.at[1]]); return (c.b.v[0] - c.b.w * rb[1] - c.a.v[0] + c.a.w * ra[1]) * d[0] + (c.b.v[1] + c.b.w * rb[0] - c.a.v[1] - c.a.w * ra[0]) * d[1]; };
  const apply = (c: Contact, d: P2, j: number) => { for (const [o, s] of [[c.a, -1], [c.b, 1]] as const) { const r = [c.p[0] - o.at[0], c.p[1] - o.at[1]]; o.v[0] += s * j * d[0] * o.im; o.v[1] += s * j * d[1] * o.im; o.w += s * j * (r[0] * d[1] - r[1] * d[0]) * o.ii; } };
  const heavy = (c: Contact, d: P2) => [c.a, c.b].reduce((s, o) => { const k = (c.p[0] - o.at[0]) * d[1] - (c.p[1] - o.at[1]) * d[0]; return s + o.im + k * k * o.ii; }, 0);
  for (let f = 0; f < frames; f++) {
    for (let s = 0; s < substeps; s++) {
      for (const b of bodies) if (b.active) b.v[1] -= 9.81 * h;
      const contacts = bodies.flatMap((a, i) => bodies.slice(i + 1).flatMap((b) => (a.active || b.active ? touch(a, b) : [])));
      for (const c of contacts) { const speed = relative(c, c.n); c.bounce = speed < -0.4 ? -speed * c.a.bounce * c.b.bounce : 0; }
      for (let q = 0; q < iterations; q++) for (const c of contacts) {
        const want = c.bounce + Math.min(1.5, (Math.max(0, c.depth - 0.004) * 0.15) / h);
        const j = Math.max(0, c.push + (want - relative(c, c.n)) / heavy(c, c.n));
        apply(c, c.n, j - c.push);
        c.push = j;
        const t: P2 = [-c.n[1], c.n[0]];
        const k = Math.max(-c.friction * c.push, Math.min(c.friction * c.push, c.slide - relative(c, t) / heavy(c, t)));
        apply(c, t, k - c.slide);
        c.slide = k;
      }
      for (const b of bodies) if (b.active) { b.at[0] += b.v[0] * h; b.at[1] += b.v[1] * h; b.angle += b.w * h; b.w *= 0.9995; }
    }
    track.push(bodies.map((b) => [b.at[0], b.at[1], b.angle]));
  }
  return track;
}
