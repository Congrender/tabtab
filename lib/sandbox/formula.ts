/** Evaluates a driver expression: numbers, names, + - * / ( ) and a few functions. Returns null when it cannot be read. */
const FUNCTIONS: Record<string, (x: number) => number> = { sin: Math.sin, cos: Math.cos, abs: Math.abs, radians: (x) => (x * Math.PI) / 180, degrees: (x) => (x * 180) / Math.PI };
export function formula(text: string, names: Record<string, number>): number | null {
  const tokens = text.match(/\d+\.?\d*|\.\d+|[a-z_]\w*|[-+*/()]|\S/gi) ?? [];
  let i = 0;
  const sum = (): number => { let v = product(); while (tokens[i] === "+" || tokens[i] === "-") v = tokens[i++] === "+" ? v + product() : v - product(); return v; };
  const product = (): number => { let v = one(); while (tokens[i] === "*" || tokens[i] === "/") v = tokens[i++] === "*" ? v * one() : v / one(); return v; };
  const one = (): number => {
    const t = tokens[i++];
    if (t === "-") return -one();
    if (t === "+") return one();
    if (t === "(") { const v = sum(); if (tokens[i++] !== ")") throw 0; return v; }
    if (t && /^[\d.]/.test(t)) return +t;
    if (t && Object.hasOwn(FUNCTIONS, t)) { if (tokens[i] !== "(") throw 0; return FUNCTIONS[t](one()); }
    if (t && Object.hasOwn(names, t)) return names[t];
    throw 0;
  };
  try {
    const v = sum();
    return i === tokens.length && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}
