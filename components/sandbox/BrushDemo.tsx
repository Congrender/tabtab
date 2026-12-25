"use client";
import { useState } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { sheet, stroke, type Brush, type Falloff } from "@/lib/sandbox/clay";
import type { V3 } from "@/lib/sandbox/mesh";
import { Button, Controls, Frame, useParams } from "./kit";
import SculptView from "./SculptView";

/** Size, Strength, Falloff, Direction and Smooth on a slab of clay. */
const START = { size: 0.3, strength: 0.4, falloff: "smooth" as Falloff, smooth: false, down: false };
const fresh = () => sheet(110, 80, 3, 2.2);
const LANES = [-0.65, 0, 0.65];

export default function BrushDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const [clay, setClay] = useState(fresh);
  const [log, setLog] = useState({ n: 0, last: null as Brush | null, sharp: false, smoothed: false });
  const brush: Brush = { type: p.smooth ? "smooth" : "draw", size: p.size, strength: p.strength, falloff: p.falloff, invert: p.down };
  const heights = clay.p.filter((_, i) => i % 3 === 1);
  const [low, high] = [heights.reduce((a, b) => Math.min(a, b), 0), heights.reduce((a, b) => Math.max(a, b), 0)];
  const [before, setBefore] = useState(0);
  const done = (used: Brush) => {
    const spread = clay.p.reduce((s, v, i) => (i % 3 === 1 ? s + Math.abs(v) : s), 0);
    setLog((o) => ({ n: o.n + 1, last: used, sharp: o.sharp || (used.type === "draw" && !used.invert && used.falloff === "sharp" && used.strength >= 0.3), smoothed: o.smoothed || (used.type === "smooth" && before > 1) }));
    setBefore(spread);
  };
  const sample = () => {
    const z = LANES[log.n % 3];
    const path = Array.from({ length: 24 }, (_, i): V3 => { const x = -1.1 + (i / 23) * 2.2; return [x, 0, z + 0.12 * Math.sin(x * 4)]; });
    const s = stroke(clay, brush, path[0]);
    path.forEach((v) => s.to(v));
    done(brush);
  };
  const last = log.last;
  const note = !last ? tr("Kéo trên tấm đất để nặn, hoặc bấm nút chạy nét mẫu. Kéo bên ngoài tấm đất để xoay.", "Drag on the clay to sculpt, or press the sample stroke button. Drag beside it to turn the view.")
    : last.type === "smooth" ? tr("Smooth kéo mỗi đỉnh về giữa các đỉnh kề bên, nên gờ thấp dần. Khi đang dùng cọ khác, giữ Shift là có ngay.", "Smooth moves each vertex toward its neighbors, so ridges flatten. While using another brush, just hold Shift.")
      : last.invert ? tr("Subtract: cùng cọ Draw nhưng ấn xuống. Khi nặn, giữ Ctrl để đảo chiều tạm thời.", "Subtract: the same Draw brush, but pushing in. While sculpting, hold Ctrl to flip the direction for a moment.")
        : last.falloff === "sharp" ? tr("Falloff Sharp dồn lực vào tâm cọ nên nét nổi lên thành gờ nhọn.", "Sharp falloff puts the force in the middle of the brush, so the stroke rises to a narrow ridge.")
          : last.falloff === "constant" ? tr("Falloff Constant: lực như nhau tới tận mép, nên hai bên nét dựng đứng.", "Constant falloff: the same force right up to the edge, so the sides of the stroke are steep.")
            : tr("Falloff Smooth: mạnh ở tâm, giảm dần ra mép, nên nét tròn mềm.", "Smooth falloff: strong in the middle and fading outward, so the stroke is soft and round.");
  return (
    <Frame
      title={tr("Một cọ, nhiều kiểu nét", "One brush, many kinds of strokes")}
      note={note}
      params={params}
      onReset={() => { setClay(fresh()); setBefore(0); setLog({ n: 0, last: null, sharp: false, smoothed: false }); }}
      about={tr("Nặn thật trong trình duyệt nhưng đã rút gọn, không phải Blender. Size đo bằng mét như Size Unit Scene.", "Real but simplified sculpting in your browser, not Blender. Size is in meters, as with Size Unit set to Scene.")}
      tasks={[
        { id: "groove", label: tr("Rạch một rãnh lõm sâu ít nhất 5 cm", "Carve a groove at least 5 cm deep"), now: log.n > 0 && low < -0.05 },
        { id: "sharp", label: tr("Nặn một gờ nhọn thay vì gờ tròn", "Raise a sharp ridge instead of a round one"), now: log.sharp },
        { id: "smooth", label: tr("Làm mượt một nét đã nặn", "Smooth out a stroke you made"), now: log.smoothed },
      ]}
    >
      <SculptView clay={clay} version={log.n} brush={brush} onStroke={done} camera={[0.4, 3.3, 3.6]} target={[0, 0, 0.05]} label={tr("Tấm đất sét", "A slab of clay")} />
      <Facts items={[[tr("Chỗ cao nhất", "Highest point"), `${(high * 100).toFixed(0)} cm`], [tr("Chỗ sâu nhất", "Deepest point"), `${(low * 100).toFixed(0)} cm`], [tr("Số nét", "Strokes"), String(log.n)]]} />
      <Controls>
        <div className="space-y-3">
          <Seg label="Brush" value={p.smooth ? "s" : "d"} onChange={(v) => set({ smooth: v === "s" })} options={[["d", "Draw"], ["s", "Smooth (Shift)"]]} />
          <Seg label="Direction" value={p.down ? "s" : "a"} onChange={(v) => set({ down: v === "s" })} options={[["a", "Add"], ["s", "Subtract (Ctrl)"]]} />
          <Seg label="Falloff" value={p.falloff} onChange={(v) => set({ falloff: v as Falloff })} options={[["smooth", "Smooth"], ["sharp", "Sharp"], ["constant", "Constant"]]} />
        </div>
        <div className="space-y-2">
          <Range label="Size" hint="F" value={p.size} min={0.08} max={0.6} step={0.02} unit=" m" onChange={(size) => set({ size })} />
          <Range label="Strength" hint="Shift F" value={p.strength} min={0.05} max={1} step={0.05} onChange={(strength) => set({ strength })} />
          <div className="flex flex-wrap gap-2"><Button onClick={sample}>{tr("Chạy nét mẫu", "Run a sample stroke")}</Button><Button onClick={() => { setClay(fresh()); setBefore(0); setLog((o) => ({ ...o, n: o.n + 1, last: null })); }}>{tr("Đất mới", "Fresh clay")}</Button></div>
        </div>
      </Controls>
    </Frame>
  );
}
