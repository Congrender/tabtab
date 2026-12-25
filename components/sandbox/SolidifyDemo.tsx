"use client";
import { useHub } from "@/hub/context";
import { Facts, Range } from "@/hub/sandbox";
import type { V3 } from "@/lib/sandbox/mesh";
import { Check, Controls, Frame, ORANGE, View3D, useParams } from "./kit";

/** A folded sheet with no thickness, and the shell Solidify builds from it. */
const START = { thickness: 0.2, offset: -1, even: false, rim: true, fold: 110 };
type P2 = [number, number];
const DEPTH = 0.9;

export default function SolidifyDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const h = ((p.fold / 2) * Math.PI) / 180;
  // The sheet seen from the front: down one side and up the other. Its normals point outward (down and away).
  const [w, up] = [1.6 * Math.sin(h), 1.6 * Math.cos(h)];
  const line: P2[] = [[-w, up], [0, 0], [w, up]];
  const segment = (a: P2, b: P2): P2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  const n = [segment(line[0], line[1]), segment(line[1], line[2])];
  const sum: P2 = [n[0][0] + n[1][0], n[0][1] + n[1][1]];
  const s = Math.hypot(...sum);
  const cos = s / 2;
  const normals: P2[] = [n[0], [(sum[0] / s) / (p.even ? cos : 1), (sum[1] / s) / (p.even ? cos : 1)], n[1]];
  // Offset -1 puts the new layer behind the surface, 1 in front of it.
  const [back, front] = [((p.offset - 1) / 2) * p.thickness, ((p.offset + 1) / 2) * p.thickness];
  const layer = (d: number) => line.map(([x, z], i): P2 => [x + normals[i][0] * d, z + normals[i][1] * d]);
  const [inner, outer] = [layer(back), layer(front)];
  const lift = 0.35;
  const at = ([x, z]: P2, y: number): V3 => [x, y, z + lift];
  const verts = [outer, inner].flatMap((l) => [-DEPTH, DEPTH].flatMap((y) => l.map((q) => at(q, y))));
  const [A, B, C, D] = [0, 3, 6, 9];
  const faces = [[A, A + 1, B + 1, B], [A + 1, A + 2, B + 2, B + 1], [C + 1, C, D, D + 1], [C + 2, C + 1, D + 1, D + 2]];
  const rims = [[A, C, C + 1, A + 1], [A + 1, C + 1, C + 2, A + 2], [B, B + 1, D + 1, D], [B + 1, B + 2, D + 2, D + 1], [A, B, D, C], [A + 2, C + 2, D + 2, B + 2]];
  // Real thickness: distance between the two layers, measured across the flat part near the fold.
  const across = (k: 0 | 1) => { const [a, b] = [outer[k], outer[k + 1]]; const m = segment(a, b); const q = inner[1]; return Math.abs((q[0] - outer[1][0]) * m[0] + (q[1] - outer[1][1]) * m[1]); };
  const real = across(0);
  const thin = real < p.thickness * 0.85;
  const inside = Math.abs(p.offset - 1) < 0.01;
  const note = thin ? tr(`Chỗ gấp chỉ dày ${real.toFixed(2)} m thay vì ${p.thickness} m, vì đỉnh ở đó bị đẩy đúng ${p.thickness} m theo hướng chéo. Bật Even Thickness để bù.`, `The fold is only ${real.toFixed(2)} m thick instead of ${p.thickness} m, because its vertices move exactly ${p.thickness} m along a slanted direction. Turn on Even Thickness to make up for it.`)
    : p.even && p.fold < 60 ? tr("Góc càng nhọn, Even Thickness càng phải đẩy mũi ra xa để hai bên đủ dày. Góc quá nhọn sẽ thành cái gai dài.", "The sharper the fold, the farther Even Thickness must push the tip to keep both sides thick. Very sharp folds turn into long spikes.")
      : p.offset === 0 ? tr("Offset 0: độ dày chia đều hai phía của tấm gốc (đường cam).", "Offset 0: the thickness is split evenly on both sides of the original sheet (orange line).")
        : inside ? tr("Offset 1: lớp mới nằm phía ngoài, theo chiều normal. Mặt trong vẫn đúng chỗ tấm gốc.", "Offset 1: the new layer lies outside, along the normals. The inside stays where the original sheet was.")
          : p.offset <= -0.99 ? tr("Offset -1: lớp mới nằm phía trong, ngược chiều normal. Mặt ngoài vẫn đúng chỗ tấm gốc.", "Offset -1: the new layer lies inside, against the normals. The outside stays where the original sheet was.")
            : tr("Đường cam là tấm gốc không có độ dày. Offset quyết định vỏ mọc về phía nào.", "The orange line is the original sheet with no thickness. Offset decides which way the shell grows.");
  return (
    <Frame
      title={tr("Cho tấm mỏng một độ dày", "Give a thin sheet some thickness")}
      note={note}
      params={params}
      tasks={[
        { id: "out", label: tr("Làm vỏ dày từ 0.2 m mà lòng trong không hẹp lại", "Make a shell at least 0.2 m thick without narrowing the inside"), now: inside && p.thickness >= 0.2 },
        { id: "even", label: tr("Gập góc nhọn từ 70 độ trở xuống mà chỗ gấp vẫn đủ dày", "Fold it to 70 degrees or sharper and keep the full thickness at the fold"), now: p.fold <= 70 && !thin && p.thickness >= 0.1 },
        { id: "open", label: tr("Giữ hai lớp nhưng để hở mép, nhìn được khe giữa chúng", "Keep both layers but leave the border open, so you see between them"), now: !p.rim && p.thickness >= 0.1 },
      ]}
    >
      <View3D label={tr("Tấm gấp có độ dày", "A folded sheet with thickness")} camera={[0.7, -5.2, 3.6]} target={[0.2, 0, 1]} parts={[{ mesh: { verts, faces: p.rim ? [...faces, ...rims] : faces }, color: (f) => (f > 3 ? 0xe9b877 : f < 2 ? 0xa9b4c8 : 0x8291ad) }, { lines: [0, 1].flatMap((k): [V3, V3][] => [[at(line[k], -DEPTH), at(line[k + 1], -DEPTH)]]), thick: 0.018, color: ORANGE, front: true }]} />
      <Facts items={[["Thickness", `${p.thickness} m`], [tr("Dày thật ở chỗ gấp", "Real thickness at the fold"), `${real.toFixed(2)} m`], [tr("Góc gấp", "Fold angle"), `${p.fold}°`]]} />
      <Controls>
        <div>
          <Range label="Thickness" value={p.thickness} min={0} max={0.5} step={0.05} unit=" m" onChange={(thickness) => set({ thickness })} />
          <Range label="Offset" value={p.offset} min={-1} max={1} step={0.25} onChange={(offset) => set({ offset })} />
          <Range label={tr("Góc gấp của tấm", "Fold of the sheet")} value={p.fold} min={40} max={180} step={10} unit="°" onChange={(fold) => set({ fold })} />
        </div>
        <div>
          <Check label="Even Thickness" value={p.even} onChange={(even) => set({ even })} />
          <Check label="Fill Rim" value={p.rim} onChange={(rim) => set({ rim })} />
        </div>
      </Controls>
    </Frame>
  );
}
