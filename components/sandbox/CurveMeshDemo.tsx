"use client";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { add, cross, dot, len, mul, sub, unit, type V3 } from "@/lib/sandbox/mesh";
import type { PolyMesh } from "@/lib/sandbox/subdiv";
import { Check, Controls, Frame, Nodes, ORANGE, View3D, useParams } from "./kit";

/** Fillet Curve, Resample Curve and Curve to Mesh on a bent line. */
type Profile = "none" | "circle" | "square";
const START = { fillet: 0, count: 0, profile: "none" as Profile, size: 0.14, caps: false };
const LINE: V3[] = [[-1.9, -0.9, 0.2], [-0.4, -0.9, 0.2], [-0.4, 0.9, 0.2], [1.2, 0.9, 0.2], [1.2, 0.9, 1.7], [1.2, -0.7, 1.7]];

function fillet(line: V3[], r: number): V3[] {
  if (!r) return line;
  return line.flatMap((p, i) => {
    if (!i || i === line.length - 1) return [p];
    const [a, b] = [unit(sub(line[i - 1], p)), unit(sub(line[i + 1], p))];
    const c = add(p, mul(add(a, b), r));
    return Array.from({ length: 9 }, (_, k): V3 => { const t = (k / 8) * (Math.PI / 2); return add(c, add(mul(b, -r * Math.cos(t)), mul(a, -r * Math.sin(t)))); });
  });
}
function resample(line: V3[], n: number): V3[] {
  if (!n) return line;
  const at = line.reduce<number[]>((s, p, i) => [...s, i ? s[i - 1] + len(sub(p, line[i - 1])) : 0], []);
  return Array.from({ length: n }, (_, k) => { const w = (k / (n - 1)) * at[at.length - 1]; const i = Math.max(1, at.findIndex((d) => d >= w - 1e-9)); return add(line[i - 1], mul(sub(line[i], line[i - 1]), (w - at[i - 1]) / (at[i] - at[i - 1] || 1))); });
}
function sweep(line: V3[], sides: number, r: number, caps: boolean): PolyMesh {
  const verts: V3[] = [];
  let x: V3 = [0, 1, 0];
  line.forEach((p, i) => {
    const [a, b] = [i ? unit(sub(p, line[i - 1])) : null, i < line.length - 1 ? unit(sub(line[i + 1], p)) : null];
    const t = unit(add(a ?? b!, b ?? a!));
    x = unit(sub(x, mul(t, dot(x, t))));
    const y = cross(t, x);
    // Wider across a corner, so the tube keeps its thickness.
    const grow = a && b ? 1 / Math.max(0.5, dot(t, a)) : 1;
    const out = a && b && len(sub(b, a)) > 1e-3 ? unit(sub(b, a)) : null;
    for (let s = 0; s < sides; s++) {
      const u = ((s + 0.5) / sides) * Math.PI * 2;
      let v = add(mul(x, r * Math.cos(u)), mul(y, r * Math.sin(u)));
      if (out) v = add(v, mul(out, dot(v, out) * (grow - 1)));
      verts.push(add(p, v));
    }
  });
  const faces = line.slice(1).flatMap((_, i) => Array.from({ length: sides }, (_, s) => { const n = (s + 1) % sides; return [i * sides + s, i * sides + n, (i + 1) * sides + n, (i + 1) * sides + s]; }));
  if (caps) faces.push(Array.from({ length: sides }, (_, s) => sides - 1 - s), Array.from({ length: sides }, (_, s) => (line.length - 1) * sides + s));
  return { verts, faces };
}

export default function CurveMeshDemo() {
  const { tr, num } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const line = resample(fillet(LINE, p.fillet), p.count);
  const sides = p.profile === "circle" ? 14 : 4;
  const mesh = p.profile === "none" ? null : sweep(line, sides, p.profile === "square" ? p.size * Math.SQRT2 : p.size, p.caps);
  const cut = p.count > 0 && p.count < 24;
  const note = !mesh ? tr("Chưa có Profile Curve nên kết quả chỉ là một chuỗi cạnh, render không thấy gì.", "There is no Profile Curve yet, so the result is only a chain of edges and renders as nothing.")
    : cut ? tr(`Resample Curve chỉ còn ${p.count} điểm cách đều. Điểm không rơi đúng vào góc nên đường bị cắt tắt.`, `Resample Curve leaves ${p.count} evenly spaced points. They miss the corners, so the path takes shortcuts.`)
      : p.fillet ? tr(`Fillet Curve thay mỗi góc bằng một cung tròn bán kính ${p.fillet} m, nên ống lượn mềm.`, `Fillet Curve replaces each corner with an arc of ${p.fillet} m, so the pipe turns softly.`)
        : tr("Curve to Mesh kéo mặt cắt dọc theo đường. Góc của đường gấp ra sao thì ống gấp như vậy.", "Curve to Mesh drags the profile along the path. Wherever the path has a corner, so does the pipe.");
  return (
    <Frame
      title={tr("Từ một đường thành ống nước", "From a line to a pipe")}
      note={note}
      params={params}
      tasks={[
        { id: "pipe", label: tr("Làm ống nước tròn, lượn mềm ở mọi góc", "Make a round pipe with soft bends at every corner"), now: p.profile === "circle" && p.fillet >= 0.2 && !cut },
        { id: "beam", label: tr("Làm thanh thép hộp vuông, bịt kín hai đầu", "Make a square steel beam with closed ends"), now: p.profile === "square" && p.caps },
        { id: "cut", label: tr("Dùng quá ít điểm để thấy đường bị cắt tắt ở góc", "Use too few points and see the path cut its corners"), now: p.count > 0 && p.count <= 10 },
      ]}
    >
      <View3D label={tr("Đường cong và mesh", "The curve and the mesh")} camera={[2.2, -4.7, 3.1]} target={[-0.2, 0, 0.7]} parts={[...(mesh ? [{ mesh, color: 0x7fa6dc, smooth: 40, opacity: 1 }] : []), { lines: line.slice(1).map((v, i): [V3, V3] => [line[i], v]), color: ORANGE, front: true }, ...(p.count > 80 ? [] : [{ dots: line, color: ORANGE, size: 6, front: true }])]} />
      <Nodes items={[["Curve"], ["Fillet Curve", p.fillet > 0], ["Resample Curve", p.count > 0], ["Curve to Mesh", !!mesh]]} />
      <Facts items={[[tr("Điểm trên đường", "Points on the path"), String(line.length)], ["Vertices", num(mesh?.verts.length ?? line.length)], ["Faces", num(mesh?.faces.length ?? 0)]]} />
      <Controls>
        <div className="space-y-3">
          <Seg label="Profile Curve" value={p.profile} onChange={(v) => set({ profile: v as Profile })} options={[["none", tr("Để trống", "Empty")], ["circle", "Curve Circle"], ["square", "Quadrilateral"]]} />
          {mesh && <Range label={tr("Cỡ mặt cắt", "Profile size")} value={p.size} min={0.04} max={0.3} step={0.02} unit=" m" onChange={(size) => set({ size })} />}
          <Check label="Fill Caps" value={p.caps} onChange={(caps) => set({ caps })} />
        </div>
        <div>
          <Range label="Radius" hint="Fillet Curve" value={p.fillet} min={0} max={0.7} step={0.1} unit=" m" onChange={(v) => set({ fillet: v })} />
          <Range label="Count" hint={p.count ? "Resample Curve" : tr("Resample Curve, đang tắt", "Resample Curve, off")} value={p.count} min={0} max={60} step={2} onChange={(count) => set({ count })} />
        </div>
      </Controls>
    </Frame>
  );
}
