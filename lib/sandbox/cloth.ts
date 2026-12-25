/** A sheet of distance constraints (XPBD), shared with Buddini. Y is up. */
export type Pin = "corners" | "edge" | "none";
export interface ClothSettings { stretch: number; bend: number; substeps: number; iterations: number; wind: number; damping: number }
export const GRID = 21, SPAN = 1.8, BALL = { center: [0, 0.75, 0], radius: 0.5 };

export function createCloth(pin: Pin) {
  const n = GRID, gap = SPAN / (n - 1), flat = pin === "none";
  const p = new Float32Array(n * n * 3), v = new Float32Array(n * n * 3), old = new Float32Array(n * n * 3), w = new Float32Array(n * n).fill(1);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) p.set(flat ? [c * gap - SPAN / 2, 1.75, r * gap - SPAN / 2] : [c * gap - SPAN / 2, 2.1 - r * gap, 0.02 * Math.sin(c * 0.9 + r * 0.4)], (r * n + c) * 3);
  for (let r = 0; r < n; r++) if (pin === "edge" || (pin === "corners" && (r === 0 || r === n - 1))) w[r * n] = 0;
  const links: [number, number, number, boolean][] = [];
  const link = (r: number, c: number, a: number, b: number, bend = false) => { if (r + a < n && c + b < n && c + b >= 0) links.push([r * n + c, (r + a) * n + c + b, gap * Math.hypot(a, b), bend]); };
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { link(r, c, 0, 1); link(r, c, 1, 0); link(r, c, 1, 1); link(r, c, 1, -1); link(r, c, 0, 2, true); link(r, c, 2, 0, true); }
  let time = 0;

  function step(dt: number, { stretch, bend, substeps, iterations, wind, damping }: ClothSettings) {
    const h = dt / substeps;
    // Compliance is the inverse of stiffness: 0 does not stretch at all.
    const soft = [10 ** (-stretch) / h / h, 10 ** (-bend) / h / h];
    for (let s = 0; s < substeps; s++) {
      time += h;
      old.set(p);
      for (let i = 0; i < n * n; i++) {
        if (!w[i]) continue;
        const k = i * 3, gust = wind * (0.8 + 0.35 * Math.sin(time * 2.1 + p[k + 1] * 2) + 0.25 * Math.sin(time * 5.3 + p[k] * 4)), drag = 2.6 * h, keep = Math.exp(-(0.15 + damping) * h);
        v[k] = v[k] * keep + (gust - v[k]) * drag * (wind ? 1 : 0.1);
        v[k + 1] = v[k + 1] * keep - 9.81 * h;
        v[k + 2] = v[k + 2] * keep + (wind * 0.75 * Math.sin(time * 4.3 - p[k] * 3.6 + p[k + 1]) - v[k + 2]) * drag * (wind ? 1 : 0.1);
        for (let a = 0; a < 3; a++) p[k + a] += v[k + a] * h;
      }
      for (let q = 0; q < iterations; q++) {
        for (const [i, j, rest, isBend] of links) {
          const a = i * 3, b = j * 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], l = Math.hypot(dx, dy, dz) || 1e-6, sum = w[i] + w[j];
          if (!sum) continue;
          // Compliance is shared over the iterations, so stiffness depends less on their number.
          const f = (l - rest) / l / (sum + soft[isBend ? 1 : 0] / 40);
          p[a] += w[i] * f * dx; p[a + 1] += w[i] * f * dy; p[a + 2] += w[i] * f * dz;
          p[b] -= w[j] * f * dx; p[b + 1] -= w[j] * f * dy; p[b + 2] -= w[j] * f * dz;
        }
        for (let i = 0; i < n * n; i++) {
          const k = i * 3;
          if (flat) {
            const d = [p[k] - BALL.center[0], p[k + 1] - BALL.center[1], p[k + 2] - BALL.center[2]], l = Math.hypot(...d), R = BALL.radius + 0.02;
            if (l < R) for (let a = 0; a < 3; a++) { p[k + a] += d[a] / l * (R - l); p[k + a] -= (p[k + a] - old[k + a]) * 0.25; }
          }
          if (p[k + 1] < 0.01) { p[k + 1] = 0.01; p[k] = old[k]; p[k + 2] = old[k + 2]; }
        }
      }
      for (let k = 0; k < p.length; k++) v[k] = (p[k] - old[k]) / h;
    }
  }
  /** Average stretch of the threads, and how far the sheet flies out from its pins. */
  const measure = () => {
    let s = 0, m = 0;
    for (const [i, j, rest, isBend] of links) if (!isBend) { s += Math.max(0, Math.hypot(p[i * 3] - p[j * 3], p[i * 3 + 1] - p[j * 3 + 1], p[i * 3 + 2] - p[j * 3 + 2]) / rest - 1); m++; }
    let reach = 0, touch = 0;
    for (let r = 0; r < n; r++) reach += (p[(r * n + n - 1) * 3] - p[0]) / SPAN / n;
    for (let i = 0; i < n * n; i++) touch += Math.hypot(p[i * 3] - BALL.center[0], p[i * 3 + 1] - BALL.center[1], p[i * 3 + 2] - BALL.center[2]) < BALL.radius + 0.06 ? 1 : 0;
    return { stretch: s / m, reach, touch };
  };
  return { p, step, measure };
}
