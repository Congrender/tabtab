"use client";
import { useState } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { count, icoball, outermost, stroke, type Brush, type Clay } from "@/lib/sandbox/clay";
import type { V3 } from "@/lib/sandbox/mesh";
import { Button, Check, Controls, Frame, Row, useParams } from "./kit";
import SculptView from "./SculptView";

/** Masked areas are locked; Face Sets fence a stroke in. */
const START = { type: "mask" as "mask" | "draw", size: 0.4, sets: false };
const COLORS: V3[] = [[0.47, 0.24, 0.14], [0.14, 0.27, 0.5], [0.24, 0.4, 0.14]];
const fresh = () => icoball(5, ([x, y]) => (y > 0.35 ? 1 : x > 0.1 ? 2 : 0));

export default function MaskDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const [clay, setClay] = useState(fresh);
  const [log, setLog] = useState({ n: 0, inverted: false, note: "" as "" | "mask" | "draw" | "invert" | "clear" | "set", around: false, inside: false, fenced: false });
  const brush: Brush = { type: p.type, size: p.type === "mask" ? p.size : Math.min(p.size, 0.3), strength: p.type === "mask" ? 0.8 : 0.7, falloff: "smooth", invert: false, onlySet: p.sets && p.type === "draw" };
  const share = clay.mask.filter((m) => m > 0.5).length / count(clay);
  const done = (b: Brush) => setLog((o) => ({ ...o, n: o.n + 1, note: b.type === "mask" ? "mask" : b.onlySet ? "set" : "draw", around: o.around || (b.type === "draw" && share > 0.015 && share < 0.5), inside: o.inside || (b.type === "draw" && o.inverted && share > 0.5), fenced: o.fenced || (b.type === "draw" && !!b.onlySet) }));
  const change = (fn: (m: number) => number, x: Partial<typeof log>) => { clay.mask = clay.mask.map(fn); setLog((o) => ({ ...o, n: o.n + 1, ...x })); };
  const sample = () => {
    const path = p.type === "mask" ? [[-0.18, 0, 1], [0.16, 0.16, 1], [0.2, -0.16, 1], [-0.18, -0.16, 1], [-0.18, 0.1, 1], [0, 0, 1]] : Array.from({ length: 26 }, (_, i) => { const a = -0.8 + (i / 25) * 1.6; return [Math.sin(a), 0.12 + 0.55 * Math.sin(a * 1.4), Math.cos(a)]; });
    const s = stroke(clay, brush, outermost(clay, path[0] as V3));
    path.forEach((v) => s.to(outermost(clay, v as V3)));
    done(brush);
  };
  const color = (c: Clay, i: number): V3 => { const k = 1 - 0.8 * c.mask[i]; return COLORS[p.sets ? c.set[i] : 0].map((x) => x * k) as V3; };
  const note = { "": tr("Tô mask lên một vùng (vùng tối), rồi đổi sang cọ Draw và kéo ngang qua nó.", "Paint a mask on some area (it turns dark), then switch to Draw and drag across it."), mask: tr(`Vùng tối đang bị khóa: ${Math.round(share * 100)}% số đỉnh. Mask không đổi hình dạng, chỉ bảo vệ.`, `The dark area is locked: ${Math.round(share * 100)}% of the vertices. A mask does not change the shape, it only protects.`), draw: share > 0.015 ? tr("Nét đi ngang qua nhưng vùng tối vẫn nguyên. Mép mask mờ nên chỗ chuyển cũng mềm.", "The stroke passes over it, but the dark area stays as it was. The mask has a soft edge, so the transition is soft too.") : tr("Chưa có mask nên nét nặn được khắp nơi.", "There is no mask, so the stroke works everywhere."), invert: tr("Đã đảo: giờ chỉ vùng nhỏ lúc nãy nặn được, mọi chỗ khác bị khóa.", "Inverted: only the small area can be sculpted now, everything else is locked."), clear: tr("Đã xóa mask. Hình đã nặn vẫn giữ nguyên.", "The mask is cleared. What you sculpted stays."), set: tr("Auto-Masking Face Sets: nét chỉ tác động lên màu nơi nó bắt đầu, dừng lại đúng ở biên.", "Auto-Masking by Face Sets: the stroke only affects the color it started on and stops right at the border.") }[log.note];
  return (
    <Frame
      title={tr("Khóa vùng không muốn đụng tới", "Lock the parts you want to keep")}
      note={note}
      params={params}
      onReset={() => { setClay(fresh()); setLog({ n: 0, inverted: false, note: "", around: false, inside: false, fenced: false }); }}
      about={tr("Kéo trên quả cầu để tô hoặc nặn, kéo bên ngoài để xoay. Mô phỏng rút gọn, không phải Blender.", "Drag on the ball to paint or sculpt, beside it to turn. A simplified simulation, not Blender.")}
      tasks={[
        { id: "around", label: tr("Bảo vệ một vùng bằng mask rồi nặn quanh nó", "Protect an area with a mask, then sculpt around it"), now: log.around },
        { id: "inside", label: tr("Chỉ nặn được đúng vùng nhỏ đã tô, mọi chỗ khác bị khóa", "Sculpt only the small area you painted, with everything else locked"), now: log.inside },
        { id: "fence", label: tr("Nặn một nét dừng đúng ở biên của Face Set, không dùng mask", "Make a stroke that stops at the border of a Face Set, without a mask"), now: log.fenced && share < 0.01 },
      ]}
    >
      <SculptView clay={clay} version={log.n + (p.sets ? 0.5 : 0)} brush={brush} onStroke={done} color={color} camera={[0.7, 0.9, 4.1]} label={tr("Quả cầu có mask và Face Set", "A ball with a mask and Face Sets")} />
      <Facts items={[[tr("Đỉnh bị khóa", "Vertices locked"), `${Math.round(share * 100)}%`], ["Face Sets", p.sets ? "3" : "1"], [tr("Số nét", "Strokes"), String(log.n)]]} />
      <Controls>
        <div className="space-y-3">
          <Seg label="Brush" value={p.type} onChange={(v) => set({ type: v as "mask" })} options={[["mask", "Mask (M)"], ["draw", "Draw (V)"]]} />
          <Range label="Size" value={p.size} min={0.15} max={0.7} step={0.05} unit=" m" onChange={(size) => set({ size })} />
          <Button onClick={sample}>{tr("Chạy nét mẫu", "Run a sample stroke")}</Button>
        </div>
        <div className="space-y-3">
          <Row label="Mask"><Button onClick={() => change((m) => 1 - m, { inverted: !log.inverted, note: "invert" })}>Invert (Ctrl I)</Button><Button onClick={() => change(() => 0, { inverted: false, note: "clear" })}>Clear (Alt M)</Button></Row>
          <Check label="Auto-Masking ‣ Face Sets" hint={tr("chia quả cầu thành ba màu", "divides the ball into three colors")} value={p.sets} onChange={(sets) => set({ sets })} />
        </div>
      </Controls>
    </Frame>
  );
}
