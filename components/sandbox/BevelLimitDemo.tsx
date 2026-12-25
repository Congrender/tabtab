"use client";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { bevelOutline, prism, type V3 } from "@/lib/sandbox/mesh";
import { Button, CLAY, Controls, Frame, ORANGE, Row, View3D, useParams } from "./kit";

/** A Bevel modifier that decides by itself which upright edges to cut. */
type Limit = "none" | "angle" | "weight";
const START = { limit: "none" as Limit, angle: 30, width: 0.15, segments: 3, weights: [] as number[] };
/** Two square corners, two 45 degree corners and a rounded end made of small 15 degree steps. */
const ARC = Array.from({ length: 13 }, (_, i): [number, number] => { const a = ((-90 + i * 15) * Math.PI) / 180; return [0.8 + 0.8 * Math.cos(a), 0.8 * Math.sin(a)]; });
const OUTLINE: [number, number][] = [[-1.6, -0.8], ...ARC, [-1.1, 0.8], [-1.6, 0.3]];
const TURN = OUTLINE.map((q, i) => {
  const [a, b] = [OUTLINE[(i + OUTLINE.length - 1) % OUTLINE.length], OUTLINE[(i + 1) % OUTLINE.length]];
  let t = Math.atan2(b[1] - q[1], b[0] - q[0]) - Math.atan2(q[1] - a[1], q[0] - a[0]);
  t = ((t * 180) / Math.PI + 540) % 360 - 180;
  return Math.round(t);
});
const NAMED = OUTLINE.map((_, i) => i).filter((i) => TURN[i] > 20);
const side = (i: number) => Math.hypot(OUTLINE[(i + 1) % OUTLINE.length][0] - OUTLINE[i][0], OUTLINE[(i + 1) % OUTLINE.length][1] - OUTLINE[i][1]);

export default function BevelLimitDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const cut = OUTLINE.map((_, i) => (p.limit === "none" ? TURN[i] > 0 : p.limit === "angle" ? TURN[i] > p.angle : p.weights.includes(i)));
  // Clamp Overlap: every bevel shrinks to the narrowest place.
  const n = OUTLINE.length;
  const room = Math.min(...OUTLINE.map((_, i) => { const both = +cut[i] + +cut[(i + 1) % n]; return both ? side(i) / both : 9; }));
  const width = Math.min(p.width, room * 0.98);
  const outline = bevelOutline(OUTLINE, (i) => (cut[i] ? width : 0), p.segments);
  const owner = OUTLINE.flatMap((_, i) => (cut[i] ? Array(p.segments + 1).fill(i) : [i]));
  const m = outline.length;
  const mesh = prism(outline, 0, 0.9);
  const isBevel = (f: number) => f > 1 && owner[f - 2] === owner[(f - 1) % m];
  const list = OUTLINE.map((_, i) => i).filter((i) => cut[i]);
  const curve = list.some((i) => TURN[i] === 15);
  const clamped = width < p.width - 0.001;
  const note = p.limit === "weight" && !list.length ? tr("Chưa cạnh nào có Bevel Weight nên không cạnh nào được vát. Bấm số để cho cạnh đó Weight bằng 1.", "No edge has a Bevel Weight yet, so nothing is cut. Press a number to give that edge a weight of 1.")
    : clamped && curve ? tr(`Vát cả những cạnh nhỏ trên đoạn cong. Chúng nằm sát nhau nên Clamp Overlap ép mọi vết vát xuống còn ${width.toFixed(2)} m, và số mặt tăng vọt.`, `The small edges of the curved end are cut too. They sit close together, so Clamp Overlap squeezes every bevel down to ${width.toFixed(2)} m, and the face count jumps.`)
      : p.limit === "angle" && !list.length ? tr("Không cạnh nào gãy gắt hơn góc này, nên không cạnh nào được vát.", "No edge is sharper than this angle, so nothing is cut.")
        : p.limit === "angle" ? tr(`Chỉ cạnh nào gãy hơn ${p.angle}° mới được vát. Đoạn cong gãy 15° mỗi bước nên ${p.angle >= 15 ? "được bỏ qua" : "cũng bị vát"}.`, `Only edges sharper than ${p.angle}° are cut. The curved end turns 15° per step, so it is ${p.angle >= 15 ? "left alone" : "cut as well"}.`)
          : p.limit === "weight" ? tr("Bạn tự chỉ định cạnh nào được vát, không phụ thuộc góc.", "You choose the edges yourself, whatever their angle.")
            : tr("None: mọi cạnh đều bị vát.", "None: every edge is cut.");
  return (
    <Frame
      title={tr("Bevel tự chọn cạnh nào?", "Which edges does Bevel pick?")}
      note={note}
      params={params}
      about={tr("Chỉ xét các cạnh đứng cho dễ nhìn; Blender xét cả cạnh ngang. Mô phỏng khái niệm, không phải Blender.", "Only the upright edges are considered, to keep it readable; Blender checks the level ones too. A concept simulation, not Blender.")}
      tasks={[
        { id: "hard", label: tr("Vát mọi góc gắt nhưng để nguyên đoạn cong", "Bevel every hard corner but leave the curved end alone"), now: p.limit === "angle" && list.length === NAMED.length && !curve },
        { id: "square", label: tr("Chỉ vát góc vuông, bỏ qua hai góc 45°", "Bevel only the square corner and skip the two 45° ones"), now: p.limit === "angle" && list.length > 0 && list.every((i) => TURN[i] >= 80) },
        { id: "own", label: tr("Vát đúng một góc 45° và không vát gì khác", "Bevel exactly one 45° corner and nothing else"), now: p.limit === "weight" && list.length === 1 && TURN[list[0]] === 45 },
      ]}
    >
      <View3D label={tr("Khối có góc vuông, góc 45 độ và một đầu tròn", "A block with a square corner, 45 degree corners and a round end")} camera={[-3, -5, 4.2]} target={[0, 0, 0.4]} parts={[{ mesh, color: (f) => (isBevel(f) ? 0xf0b56c : CLAY) }, ...NAMED.map((i, k) => ({ text: `${k + 1}`, at: [OUTLINE[i][0] * 1.12, OUTLINE[i][1] * 1.2, 1.05] as V3, size: 0.26, color: cut[i] ? ORANGE : 0xffffff }))]} />
      <Facts items={[[tr("Cạnh được vát", "Edges cut"), `${list.length}/${n}`], [tr("Width thật", "Actual width"), `${width.toFixed(2)} m`], ["Faces", String(mesh.faces.length)]]} />
      <Controls>
        <div className="space-y-3">
          <Seg label="Limit Method" value={p.limit} onChange={(v) => set({ limit: v as Limit })} options={[["none", "None"], ["angle", "Angle"], ["weight", "Weight"]]} />
          {p.limit === "angle" && <Range label="Angle" value={p.angle} min={0} max={95} step={5} unit="°" onChange={(angle) => set({ angle })} />}
          {p.limit === "weight" && <Row label={tr("Edge Bevel Weight = 1 cho cạnh", "Edge Bevel Weight = 1 on edge")}>{NAMED.map((i, k) => <Button key={i} on={p.weights.includes(i)} onClick={() => set({ weights: p.weights.includes(i) ? p.weights.filter((x) => x !== i) : [...p.weights, i] })}>{`${k + 1} (${TURN[i]}°)`}</Button>)}</Row>}
        </div>
        <div>
          <Range label="Width" value={p.width} min={0.02} max={0.4} step={0.01} unit=" m" onChange={(width) => set({ width })} />
          <Range label="Segments" value={p.segments} min={1} max={6} onChange={(segments) => set({ segments })} />
        </div>
      </Controls>
    </Frame>
  );
}
