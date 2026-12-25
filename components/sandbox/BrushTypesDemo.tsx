"use client";
import { useState } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { icoball, outermost, reach, stroke, type Brush, type BrushType } from "@/lib/sandbox/clay";
import { add, mul, type V3 } from "@/lib/sandbox/mesh";
import { Button, Controls, Frame, useParams } from "./kit";
import SculptView from "./SculptView";

/** The same stroke with eight brushes on a ball. */
const START = { type: "draw" as BrushType, size: 0.35, strength: 0.6 };
const NAMES: [BrushType, string][] = [["draw", "Draw"], ["clay", "Clay Strips"], ["inflate", "Inflate"], ["crease", "Crease Polish"], ["pinch", "Pinch"], ["grab", "Grab"], ["snake", "Snake Hook"], ["smooth", "Smooth"]];
const fresh = () => icoball(5);

export default function BrushTypesDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const [clay, setClay] = useState(fresh);
  const [log, setLog] = useState({ n: 0, last: null as BrushType | null, used: [] as BrushType[] });
  const brush: Brush = { type: p.type, size: p.size, strength: p.strength, falloff: "smooth", invert: false };
  const [low, high] = reach(clay);
  const done = (b: Brush) => setLog((o) => ({ n: o.n + 1, last: b.type, used: [...new Set([...o.used, b.type])] }));
  const sample = () => {
    if (p.type === "grab" || p.type === "snake") {
      const from = outermost(clay, [0.1, 1, 0.35]);
      const s = stroke(clay, brush, from);
      for (let i = 1; i <= 16; i++) { const t = i / 16; s.to(add(from, mul([0.35 * t * t, 0.95 * t, 0.1 * t], 1) as V3)); }
    } else {
      const path = Array.from({ length: 30 }, (_, i) => { const a = -0.75 + (i / 29) * 1.6; return outermost(clay, [Math.sin(a), 0.15 + 0.25 * Math.sin(a * 2.4), Math.cos(a)]); });
      const s = stroke(clay, brush, path[0]);
      path.forEach((v) => s.to(v));
    }
    done(brush);
  };
  const says: Record<BrushType, string> = {
    draw: tr("Draw đẩy bề mặt ra theo một hướng chung của vùng dưới cọ: gờ tròn, đều.", "Draw pushes the area under the brush in one common direction: a round, even ridge."),
    clay: tr("Clay Strips đắp tới một mặt phẳng nằm trên bề mặt, nên dải đất có nóc phẳng.", "Clay Strips fills up to a plane above the surface, so the strip has a flat top."),
    inflate: tr("Inflate đẩy từng đỉnh theo normal của riêng nó, nên vùng đó phồng tròn ra mọi phía.", "Inflate moves each vertex along its own normal, so the area swells in every direction."),
    crease: tr("Crease Polish vừa ấn xuống vừa kéo hai mép lại gần: rãnh hẹp và sắc.", "Crease Polish pushes in and pulls the sides together: a narrow, sharp groove."),
    pinch: tr("Pinch chỉ kéo đỉnh dồn về đường cọ đi. Trên mặt trơn gần như không thấy; hãy dùng nó trên một gờ có sẵn.", "Pinch only gathers vertices toward the stroke. On a plain surface you see almost nothing; use it on an existing ridge."),
    grab: tr("Grab nắm vùng đất ở chỗ bắt đầu rồi kéo cả vùng theo chuột. Hợp để chỉnh dáng lớn.", "Grab takes hold of the area where you start and drags all of it along. Best for large shapes."),
    snake: tr("Snake Hook vừa kéo vừa buông lại phía sau, nên ra một cái sừng dài và thon.", "Snake Hook keeps letting go behind it as it pulls, which leaves a long, slender horn."),
    smooth: tr("Smooth san phẳng những gì đã nặn. Khối mới tinh thì không có gì để san.", "Smooth evens out what you sculpted. A fresh ball has nothing to even out."),
    mask: "",
  };
  const bumpy = high > 1.07 || low < 0.95;
  return (
    <Frame
      title={tr("Tám cọ, cùng một nét", "Eight brushes, the same stroke")}
      note={log.last ? says[log.last] : tr("Chọn cọ rồi kéo trên quả cầu, hoặc bấm nút chạy nét mẫu để so các cọ trên cùng một đường.", "Pick a brush and drag on the ball, or press the sample stroke button to compare brushes along the same path.")}
      params={params}
      onReset={() => { setClay(fresh()); setLog({ n: 0, last: null, used: [] }); }}
      about={tr("Kéo bên ngoài quả cầu để xoay; giữ Ctrl để đảo chiều, Shift để làm mượt. Nặn thật nhưng đã rút gọn, không phải Blender.", "Drag beside the ball to turn it; hold Ctrl to invert, Shift to smooth. Real but simplified sculpting, not Blender.")}
      tasks={[
        { id: "horn", label: tr("Kéo ra một cái sừng dài ít nhất nửa mét", "Pull out a horn at least half a meter long"), now: log.n > 0 && high >= 1.5 },
        { id: "crease", label: tr("Rạch một nếp nhăn hẹp và sâu", "Carve a narrow, deep wrinkle"), now: log.used.includes("crease") && low < 0.95 },
        { id: "smooth", label: tr("San bớt chỗ vừa nặn bằng Smooth", "Even out what you sculpted with Smooth"), now: log.last === "smooth" && log.used.length > 1 && bumpy },
      ]}
    >
      <SculptView clay={clay} version={log.n} brush={brush} onStroke={done} camera={[1.3, 1.7, 5.4]} target={[0, 0.42, 0]} label={tr("Quả cầu đất sét", "A ball of clay")} />
      <Facts items={[[tr("Xa tâm nhất", "Farthest from the center"), `${high.toFixed(2)} m`], [tr("Gần tâm nhất", "Closest to the center"), `${low.toFixed(2)} m`], [tr("Số nét", "Strokes"), String(log.n)]]} />
      <Controls>
        <Seg label="Brush" value={p.type} onChange={(v) => set({ type: v as BrushType })} options={NAMES} />
        <div className="space-y-2">
          <Range label="Size" value={p.size} min={0.1} max={0.8} step={0.05} unit=" m" onChange={(size) => set({ size })} />
          <Range label="Strength" value={p.strength} min={0.1} max={1} step={0.05} onChange={(strength) => set({ strength })} />
          <div className="flex flex-wrap gap-2"><Button onClick={sample}>{tr("Chạy nét mẫu", "Run the sample stroke")}</Button><Button onClick={() => { setClay(fresh()); setLog((o) => ({ ...o, n: o.n + 1, last: null, used: [] })); }}>{tr("Khối mới", "Fresh ball")}</Button></div>
        </div>
      </Controls>
    </Frame>
  );
}
