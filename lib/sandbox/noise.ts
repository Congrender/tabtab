/** Repeatable random numbers from 0 to 1, and smooth 2D noise built from them. */
export const random = (i: number, salt = 0) => { const x = Math.sin(i * 127.1 + salt * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };
export function noise2(x: number, y: number, seed = 0) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [x - i, y - j].map((t) => t * t * (3 - 2 * t));
  const at = (p: number, q: number) => random(p * 57.3 + q * 131.9, seed);
  return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
}
