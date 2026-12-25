"use client";
import { useHub } from "@/hub/context";
import { Range, Seg } from "@/hub/sandbox";
import { add, box, mean, mul, place, sub, type V3 } from "@/lib/sandbox/mesh";
import { CLAY, Controls, Frame, ORANGE, View3D, WHITE, useParams, type Part } from "./kit";

/** Four selected objects turned and scaled around the chosen Pivot Point, seen from above. The last one is active. */
type Pivot = "median" | "box" | "individual" | "active" | "cursor";
const ORIGINS: V3[] = [[-2.4, -0.6, 0], [-1.7, 1, 0], [-0.6, -1, 0], [2, 0.6, 0]];
const ACTIVE = 3;
const START = { pivot: "median" as Pivot, angle: 0, scale: 1, cx: 0, cy: -1.8 };
const SHAPE = box([-0.35, -0.55, 0], [0.35, 0.55, 0.3]);
const NOSE = box([-0.1, 0.55, 0], [0.1, 0.8, 0.3]);

export default function PivotDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const cursor: V3 = [p.cx, p.cy, 0];
  const range = (i: number) => { const v = ORIGINS.map((o) => o[i]); return (Math.min(...v) + Math.max(...v)) / 2; };
  const center: V3 = { median: mean(ORIGINS), box: [range(0), range(1), 0] as V3, individual: [0, 0, 0] as V3, active: ORIGINS[ACTIVE], cursor }[p.pivot];
  const a = (p.angle * Math.PI) / 180;
  const turn = ([x, y, z]: V3): V3 => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];
  const origins = ORIGINS.map((o) => (p.pivot === "individual" ? o : add(center, mul(turn(sub(o, center)), p.scale))));
  const parts: Part[] = ORIGINS.flatMap((o, i): Part[] => {
    const to = (from: V3) => (v: V3): V3 => add(add(from, [0, 0, 0]), v);
    const now = (v: V3) => add(origins[i], mul(turn(v), p.scale));
    return [
      { mesh: place(SHAPE, to(o)), color: 0x5d6b7d, opacity: 0.18, wire: 0x5d6b7d },
      { mesh: place(SHAPE, now), color: i === ACTIVE ? 0xffc98a : CLAY, wire: ORANGE },
      { mesh: place(NOSE, now), color: 0x7f8796, wire: null },
      { dots: [add(origins[i], [0, 0, 0.32])], color: i === ACTIVE ? 0xffd166 : ORANGE, size: 8, front: true },
    ];
  });
  const cross: Part = { lines: [[[p.cx - 0.3, p.cy, 0.05], [p.cx + 0.3, p.cy, 0.05]], [[p.cx, p.cy - 0.3, 0.05], [p.cx, p.cy + 0.3, 0.05]]], thick: 0.025, color: 0xff5566, front: true };
  const changed = Math.abs(p.angle) >= 45 || p.scale <= 0.6;
  const names: Record<Pivot, string> = { median: "Median Point", box: "Bounding Box Center", individual: "Individual Origins", active: "Active Element", cursor: "3D Cursor" };
  const note = {
    median: tr("Tâm là trung bình các Origin. Ba vật dồn bên trái nên tâm bị kéo lệch về phía đó.", "The center is the average of the Origins. Three objects sit on the left, so it leans that way."),
    box: tr("Tâm là giữa hộp bao quanh các Origin, chỉ phụ thuộc vật ngoài cùng, không quan tâm bên nào đông hơn.", "The center is the middle of the box around the Origins. Only the outermost objects count, not which side is crowded."),
    individual: tr("Không có tâm chung: mỗi vật quay và co quanh Origin của chính nó, nên không vật nào rời chỗ.", "There is no shared center: each object turns and scales around its own Origin, so none of them leaves its place."),
    active: tr("Tâm là Origin của vật active (màu sáng hơn, chọn sau cùng). Origin của nó đứng yên, ba vật kia chạy quanh.", "The center is the Origin of the active object (the lighter one, selected last). Its Origin stays put and the others move around it."),
    cursor: tr("Tâm là 3D Cursor (dấu đỏ), đặt ở đâu cũng được, kể cả chỗ không có vật nào.", "The center is the 3D Cursor (red mark). It can be anywhere, even where there is no object."),
  }[p.pivot] + (p.angle || p.scale !== 1 ? "" : tr(" Kéo Rotate để thấy.", " Drag Rotate to see it."));
  return (
    <Frame
      title={tr("Xoay quanh điểm nào?", "Turn around which point?")}
      note={note}
      params={params}
      tasks={[
        { id: "own", label: tr("Xoay cả bốn vật ít nhất 45° mà không vật nào rời chỗ", "Turn all four objects at least 45° without any of them leaving its place"), now: p.pivot === "individual" && Math.abs(p.angle) >= 45 },
        { id: "active", label: tr("Kéo ba vật lại gần vật sáng màu, còn nó đứng yên", "Pull three objects toward the light one while it stays put"), now: p.pivot === "active" && p.scale <= 0.6 },
        { id: "cursor", label: tr("Cho cả nhóm quay quanh vật ở ngoài cùng bên trái, dùng 3D Cursor", "Turn the whole group around the leftmost object, using the 3D Cursor"), now: p.pivot === "cursor" && Math.hypot(p.cx + 2.4, p.cy + 0.6) < 0.25 && changed && p.angle !== 0 },
      ]}
    >
      <View3D
        label={tr("Bốn vật và tâm biến đổi", "Four objects and the transform center")}
        camera={[0.01, -4.6, 8.6]}
        target={[0, 0, 0]}
        parts={[...parts, cross, ...(p.pivot === "individual" ? [] : [{ dots: [add(center, [0, 0, 0.1])], color: WHITE, size: 13, front: true } as Part, { lines: origins.map((o): [V3, V3] => [add(center, [0, 0, 0.1]), add(o, [0, 0, 0.32])]), color: WHITE, opacity: 0.35, front: true } as Part])]}
      />
      <Controls>
        <div className="space-y-3">
          <Seg label="Pivot Point" value={p.pivot} onChange={(v) => set({ pivot: v as Pivot })} options={Object.entries(names)} />
        </div>
        <div>
          <Range label="Rotate" hint="R, Z" value={p.angle} min={-180} max={180} step={15} unit="°" onChange={(angle) => set({ angle })} />
          <Range label="Scale" hint="S" value={p.scale} min={0.3} max={1.6} step={0.1} onChange={(scale) => set({ scale })} />
          <Range label="3D Cursor X" value={p.cx} min={-3} max={3} step={0.2} unit=" m" onChange={(cx) => set({ cx })} />
          <Range label="3D Cursor Y" value={p.cy} min={-2} max={2} step={0.2} unit=" m" onChange={(cy) => set({ cy })} />
        </div>
      </Controls>
    </Frame>
  );
}
