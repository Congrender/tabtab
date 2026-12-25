"use client";
import { useMemo } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { cutBox, type V3 } from "@/lib/sandbox/mesh";
import { catmullClark } from "@/lib/sandbox/subdiv";
import { CLAY, Check, Controls, Frame, ORANGE, View3D, useParams } from "./kit";

/** Loop Cut and Slide on a long box: which edge you hover, how many cuts, and where they slide. */
type Axis = "x" | "y" | "z";
const SIZE: Record<Axis, [number, number]> = { x: [-1.7, 1.7], y: [-0.7, 0.7], z: [0, 1.4] };
const START = { axis: "z" as Axis, cuts: 1, slide: 0, subdivision: false };

export default function LoopCutDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const [lo, hi] = SIZE[p.axis];
  // All cuts slide together until the last one touches the end of the faces.
  const at = Array.from({ length: p.cuts }, (_, i) => { const t = (i + 1) / (p.cuts + 1); return lo + (hi - lo) * (t + (p.slide / (p.cuts + 1)) * 0.96); });
  const cage = useMemo(() => cutBox(...((["x", "y", "z"] as const).map((a) => (a === p.axis ? [SIZE[a][0], ...at, SIZE[a][1]] : SIZE[a])) as [number[], number[], number[]])), [p]); // eslint-disable-line react-hooks/exhaustive-deps
  const mesh = useMemo(() => (p.subdivision ? catmullClark(catmullClark(catmullClark(cage))) : cage), [cage, p.subdivision]);
  const loops = at.flatMap((c): [V3, V3][] => {
    const [u, v] = (["x", "y", "z"] as const).filter((a) => a !== p.axis);
    const point = (a: number, b: number) => (["x", "y", "z"] as const).map((k) => (k === p.axis ? c : k === u ? SIZE[u][a] : SIZE[v][b])) as V3;
    const q = [point(0, 0), point(1, 0), point(1, 1), point(0, 1)];
    return q.map((s, i): [V3, V3] => [s, q[(i + 1) % 4]]);
  });
  const near = Math.abs(p.slide) >= 0.8;
  const note = p.subdivision
    ? near ? tr("Vòng cắt nằm sát một đầu, nên đầu đó giữ được góc gần như vuông. Đầu kia vẫn tròn vì không có vòng đỡ.", "The cut sits close to one end, so that end keeps an almost square corner. The other end stays round, with no loop to hold it.")
      : tr("Subdivision làm tròn mọi góc. Trượt vòng cắt sát một đầu và xem đầu đó sắc lại.", "Subdivision rounds every corner. Slide the cut close to one end and watch that end get sharp.")
    : p.slide ? tr("Đang trượt: vòng cạnh chạy dọc theo các mặt sẵn có nên dáng hộp không đổi. RMB lúc này sẽ đưa vòng về chính giữa.", "Sliding: the loop travels along the existing faces, so the box keeps its shape. RMB now would put it back in the middle.")
      : tr(`Vòng cắt luôn vuông góc với cạnh bạn rê chuột lên. ${p.cuts} vòng chia hàng mặt thành ${p.cuts + 1} phần đều nhau.`, `The loop always runs across the edge you hover. ${p.cuts} cut(s) divide the row of faces into ${p.cuts + 1} equal parts.`);
  return (
    <Frame
      title={tr("Cắt vòng, rồi trượt", "Cut a loop, then slide it")}
      note={note}
      params={params}
      tasks={[
        { id: "four", label: tr("Chia hộp thành 4 khúc bằng nhau theo chiều dài", "Divide the box into 4 equal parts along its length"), now: p.axis === "x" && p.cuts === 3 && p.slide === 0 },
        { id: "sharp", label: tr("Bật Subdivision rồi giữ cho đúng một đầu hộp sắc cạnh", "Turn on Subdivision and keep exactly one end of the box sharp"), now: p.subdivision && p.axis === "x" && p.cuts === 1 && near },
        { id: "floor", label: tr("Cắt một vòng nằm ngang ở gần đáy, như chân tường", "Cut one level loop close to the bottom, like a skirting board"), now: p.axis === "z" && p.cuts === 1 && p.slide <= -0.6 },
      ]}
    >
      <View3D label={tr("Hộp dài với vòng cắt màu cam", "A long box with orange loop cuts")} camera={[3.2, -6, 3.8]} target={[0, 0, 0.7]} parts={[{ mesh, color: CLAY, smooth: p.subdivision ? 180 : 0, wire: p.subdivision ? null : undefined }, ...(p.subdivision ? [{ mesh: cage, opacity: 0.12, color: 0x7f8aa3, wire: 0x9fb4d8 }] : []), { lines: loops, thick: 0.02, color: ORANGE, front: p.subdivision }]} />
      <Facts items={[["Number of Cuts", String(p.cuts)], ["Factor", p.slide.toFixed(2)], [tr("Mặt của lưới", "Faces in the mesh"), String(cage.faces.length)]]} />
      <Controls>
        <div className="space-y-3">
          <Seg label={tr("Rê chuột lên cạnh nào", "Edge under the mouse")} value={p.axis} onChange={(v) => set({ axis: v as Axis })} options={[["x", tr("Cạnh dài", "Long edge")], ["y", tr("Cạnh sâu", "Depth edge")], ["z", tr("Cạnh đứng", "Upright edge")]]} />
          <Check label="Subdivision Surface" hint="Levels 3" value={p.subdivision} onChange={(subdivision) => set({ subdivision })} />
        </div>
        <div>
          <Range label="Number of Cuts" hint={tr("lăn chuột", "scroll")} value={p.cuts} min={1} max={6} onChange={(cuts) => set({ cuts })} />
          <Range label="Factor" hint={tr("trượt", "slide")} value={p.slide} min={-1} max={1} step={0.05} onChange={(slide) => set({ slide })} />
        </div>
      </Controls>
    </Frame>
  );
}
