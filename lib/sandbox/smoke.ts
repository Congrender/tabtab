/** A very small 2D smoke simulation (stable fluids), shared with Buddini. */
export interface SmokeSettings { dissipation: number; cooling: number; lifespan: number; turbulence: number; fire: boolean }
export const DOMAIN = { width: 2, height: 3 }; // meters

export function createSmoke(voxel: number) {
  const nx = Math.round(DOMAIN.width / voxel), ny = Math.round(DOMAIN.height / voxel), size = nx * ny;
  const field = () => new Float32Array(size);
  let u = field(), v = field(), density = field(), heat = field(), flame = field();
  const pressure = field();
  const divergence = field();
  const at = (x: number, y: number) => x + y * nx;
  const sample = (f: Float32Array, x: number, y: number) => {
    x = Math.max(0, Math.min(nx - 1.001, x)); y = Math.max(0, Math.min(ny - 1.001, y));
    const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, k = at(i, j);
    return (f[k] * (1 - a) + f[k + 1] * a) * (1 - b) + (f[k + nx] * (1 - a) + f[k + nx + 1] * a) * b;
  };
  /** Every cell takes the value from where the gas just was. */
  const carry = (f: Float32Array, dt: number) => { const out = field(), k = dt / voxel; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const i = at(x, y); out[i] = sample(f, x - u[i] * k, y - v[i] * k); } return out; };
  let time = 0;

  function step(dt: number, { dissipation, cooling, lifespan, turbulence, fire }: SmokeSettings) {
    time += dt;
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const i = at(x, y), px = (x + 0.5) * voxel - DOMAIN.width / 2, py = (y + 0.5) * voxel;
      if (Math.hypot(px, (py - 0.15) * 1.5) < 0.24) {
        const flicker = 0.75 + 0.35 * Math.sin(time * 9 + px * 17) + 0.2 * Math.sin(time * 23 + px * 31);
        heat[i] = Math.max(heat[i], flicker); if (fire) flame[i] = Math.max(flame[i], flicker); density[i] = Math.max(density[i], 0.8 * flicker);
      }
      const swirl = turbulence * 5 * Math.min(1, density[i] * 2);
      u[i] += dt * swirl * (Math.sin(py * 5.1 + time * 2.3) * Math.cos(px * 6.7 - time * 1.7) + 0.6 * Math.sin(py * 13 - time * 4.1 + px * 9));
      v[i] += dt * (heat[i] * 6.5 + swirl * 0.7 * Math.cos(px * 8.3 + time * 2.9 + py * 4));
    }
    // Gas cannot be squeezed: correct the velocity until as much flows into a cell as out of it.
    for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const i = at(x, y); divergence[i] = (u[i + 1] - u[i - 1] + v[i + nx] - v[i - nx]) / 2; }
    for (let k = 0; k < 24; k++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const i = at(x, y); pressure[i] = (pressure[i - 1] + pressure[i + 1] + pressure[i - nx] + pressure[i + nx] - divergence[i]) / 4; }
    for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const i = at(x, y); u[i] -= (pressure[i + 1] - pressure[i - 1]) / 2; v[i] -= (pressure[i + nx] - pressure[i - nx]) / 2; }
    for (let x = 0; x < nx; x++) { v[x] = 0; }
    [density, heat, flame] = [carry(density, dt), carry(heat, dt), carry(flame, dt)];
    [u, v] = [carry(u, dt), carry(v, dt)];
    const [d, h, f] = [Math.exp(-dissipation * 4 * dt), Math.exp(-cooling * 3 * dt), dt / lifespan];
    for (let i = 0; i < size; i++) { density[i] *= d; heat[i] *= h; flame[i] = Math.max(0, flame[i] - f); u[i] *= 0.997; v[i] *= 0.997; }
  }

  function paint(image: ImageData) {
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const i = at(x, ny - 1 - y), k = (x + y * nx) * 4;
      const smoke = 1 - Math.exp(-density[i] * 2.6), f = Math.min(1, flame[i]);
      // Brighter on the left, where the light is, to give the smoke volume.
      const shade = 0.42 + 0.3 * Math.max(-1, Math.min(1, (density[i] - sample(density, (x - 0.12 / voxel), ny - 1 - y)) * 1.6));
      const glow = [f * 2.4, f ** 1.7 * 1.5, f ** 3.2 * 0.9], back = [0.071, 0.082, 0.11];
      for (let c = 0; c < 3; c++) image.data[k + c] = 255 * Math.min(1, back[c] * (1 - smoke) + shade * [0.92, 0.95, 1][c] * smoke * (1 - f * 0.8) + glow[c]);
      image.data[k + 3] = 255;
    }
  }
  return { nx, ny, step, paint };
}
