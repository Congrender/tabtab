"use client";
import { useMemo } from "react";
import { useHub } from "@/hub/context";
import { Range, Seg } from "@/hub/sandbox";
import { plane, place, type V3 } from "@/lib/sandbox/mesh";
import { noise2 } from "@/lib/sandbox/noise";
import { Check, Controls, Frame, Nodes, View3D, useParams } from "./kit";

/** Noise through Map Range into the height of a grid. */
const START = { type: "linear" as "linear" | "stepped" | "smooth", steps: 4, from0: 0, from1: 1, to0: 0, to1: 0.3, clamp: true };
const N = 32;
const GRID = plane(N, N, 4, 4);
const field = ([x, y]: V3) => Math.max(0, Math.min(1, 0.5 + (0.72 * noise2(x * 0.9 + 5, y * 0.9 + 5) + 0.28 * noise2(x * 2.1 + 9, y * 2.1 + 3) - 0.5) * 1.5));

export default function MapRangeDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const map = (v: number) => {
    let t = (v - p.from0) / (p.from1 - p.from0);
    if (p.clamp || p.type === "smooth") t = Math.max(0, Math.min(1, t));
    if (p.type === "stepped") t = Math.floor(t * (p.steps + 1)) / p.steps;
    if (p.clamp) t = Math.max(0, Math.min(1, t));
    if (p.type === "smooth") t = t * t * (3 - 2 * t);
    return p.to0 + t * (p.to1 - p.to0);
  };
  const values = useMemo(() => GRID.verts.map(field), []);
  const mesh = place(GRID, ([x, y], i) => [x, y, map(values[i])]);
  const tall = Math.abs(p.to1 - p.to0);
  const flooded = p.clamp && p.from0 >= 0.4 && p.to1 > p.to0 && p.type !== "stepped";
  const upside = p.to1 < p.to0;
  const note = upside ? tr("To Min lớn hơn To Max nên noise cao thành chỗ trũng: địa hình lộn ngược.", "To Min is larger than To Max, so high noise becomes low ground: the terrain is turned inside out.")
    : p.type === "stepped" ? tr(`Stepped Linear chỉ cho ra ${p.steps + 1} mức, nên sườn núi thành ruộng bậc thang.`, `Stepped Linear only gives ${p.steps + 1} levels, so the slopes become terraces.`)
      : flooded ? tr(`Mọi giá trị dưới ${p.from0} bị Clamp giữ ở To Min, tạo mặt phẳng như mặt hồ.`, `Everything below ${p.from0} is held at To Min by Clamp, which makes a flat lake.`)
        : !p.clamp && p.from0 >= 0.3 ? tr("Không có Clamp nên giá trị ngoài khoảng vẫn đi tiếp: đáy tụt xuống dưới To Min.", "Without Clamp, values outside the range carry on, so the ground sinks below To Min.")
          : tall < 0.4 ? tr("Noise ra số từ 0 đến 1. Map Range đang đổi nó thành độ cao rất nhỏ. Tăng To Max để có núi.", "Noise gives numbers from 0 to 1. Map Range turns them into very small heights. Raise To Max to get mountains.")
            : tr(`Noise 0 đến 1 giờ thành độ cao từ ${p.to0} tới ${p.to1} m.`, `Noise from 0 to 1 is now a height from ${p.to0} to ${p.to1} m.`);
  const X = (v: number) => 30 + v * 200;
  const Y = (v: number) => 118 - ((v + 0.4) / 2) * 100;
  const count = Array.from({ length: 20 }, (_, i) => values.filter((v) => Math.min(19, Math.floor(v * 20)) === i).length);
  const color = (f: number) => { const z = GRID.faces[f].reduce((s, i) => s + map(values[i]), 0) / 4; const t = Math.max(0, Math.min(1, (z + 0.2) / 1.5)); const mix = (a: number[], b: number[], k: number) => a.reduce((s, x, i) => (s << 8) | Math.round(x + (b[i] - x) * k), 0); return t < 0.45 ? mix([48, 92, 110], [106, 142, 84], t / 0.45) : mix([106, 142, 84], [226, 222, 210], (t - 0.45) / 0.55); };
  return (
    <Frame
      title={tr("Đổi con số thành độ cao", "Turn numbers into heights")}
      note={note}
      params={params}
      tasks={[
        { id: "hill", label: tr("Tạo núi cao ít nhất 1 m", "Make mountains at least 1 m high"), now: p.to1 - p.to0 >= 1 },
        { id: "lake", label: tr("Biến những chỗ thấp thành mặt hồ phẳng", "Turn the low areas into a flat lake"), now: flooded && tall >= 0.5 },
        { id: "terrace", label: tr("Tạo ruộng bậc thang", "Make terraces"), now: p.type === "stepped" && p.steps >= 3 && tall >= 0.5 },
      ]}
    >
      <View3D label={tr("Địa hình từ Noise", "Terrain made from noise")} camera={[3.4, -5.4, 4]} target={[0, 0, 0.2]} floor={null} parts={[{ mesh, color, wire: 0x20303a, smooth: p.type === "stepped" ? 0 : 60 }]} />
      <Nodes items={[["Noise Texture"], ["Map Range", true], ["Set Position ‣ Offset Z"]]} />
      <Controls>
        <div className="space-y-3">
          <svg viewBox="0 0 250 140" className="block w-full rounded-hub bg-[#12151c]" role="img" aria-label={tr("Đồ thị vào ra của Map Range", "Input and output of Map Range")}>
            {count.map((c, i) => <rect key={i} x={X(i / 20)} width={9} y={118 - c / 3} height={c / 3} fill="#33507c" />)}
            <line x1={30} x2={230} y1={Y(0)} y2={Y(0)} stroke="#4a5468" />
            {[p.from0, p.from1].map((v, i) => <line key={i} x1={X(v)} x2={X(v)} y1={12} y2={118} stroke="#8d96a8" strokeDasharray="3 3" />)}
            <path d={`M${Array.from({ length: 201 }, (_, i) => `${X(i / 200)} ${Math.max(4, Math.min(136, Y(map(i / 200))))}`).join("L")}`} fill="none" stroke="#ffa040" strokeWidth={2.5} />
            <text x={30} y={134} fill="#8d96a8" fontSize={9}>{tr("Noise 0", "Noise 0")}</text><text x={230} y={134} fill="#8d96a8" fontSize={9} textAnchor="end">1</text>
          </svg>
          <Seg label="Interpolation Type" value={p.type} onChange={(v) => set({ type: v as "linear" })} options={[["linear", "Linear"], ["stepped", "Stepped Linear"], ["smooth", "Smooth Step"]]} />
          {p.type === "stepped" && <Range label="Steps" value={p.steps} min={1} max={10} onChange={(steps) => set({ steps })} />}
          <Check label="Clamp" value={p.clamp} onChange={(clamp) => set({ clamp })} />
        </div>
        <div>
          <Range label="From Min" value={p.from0} min={0} max={0.7} step={0.05} onChange={(from0) => set({ from0, from1: Math.max(p.from1, from0 + 0.1) })} />
          <Range label="From Max" value={p.from1} min={0.2} max={1} step={0.05} onChange={(from1) => set({ from1, from0: Math.min(p.from0, from1 - 0.1) })} />
          <Range label="To Min" value={p.to0} min={0} max={1.5} step={0.1} unit=" m" onChange={(to0) => set({ to0 })} />
          <Range label="To Max" value={p.to1} min={0} max={1.5} step={0.1} unit=" m" onChange={(to1) => set({ to1 })} />
        </div>
      </Controls>
    </Frame>
  );
}
