"use client";
import { useMemo } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { box, join, place, type V3 } from "@/lib/sandbox/mesh";
import { Check, Controls, Frame, View3D, useParams, type Part } from "./kit";

/** Three shapes of the Array modifier in 5.3: Line, Circle and Transform. */
type Shape = "line" | "circle" | "transform";
type Method = "relative" | "offset";
const START = { shape: "line" as Shape, count: 4, method: "relative" as Method, factor: 1, distance: 0.5, radius: 1.4, align: false, sweep: 360, up: 0, turn: 0, scale: 1 };
/** A chair looking along +Y, 0.6 m wide. */
const CHAIR = join(box([-0.3, -0.3, 0.42], [0.3, 0.3, 0.5]), box([-0.3, -0.3, 0.5], [0.3, -0.22, 1.05]), ...[[-0.3, -0.3], [0.22, -0.3], [-0.3, 0.22], [0.22, 0.22]].map(([x, y]) => box([x, y, 0], [x + 0.08, y + 0.08, 0.42])));
const STEP = box([0.25, -0.22, 0], [1.4, 0.22, 0.1]);
const rad = (d: number) => (d * Math.PI) / 180;
const spin = ([x, y, z]: V3, a: number): V3 => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];

export default function ArrayDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const step = p.method === "relative" ? 0.6 * p.factor : p.distance;
  const copies = useMemo(() => Array.from({ length: p.count }, (_, i) => {
    if (p.shape === "line") return place(CHAIR, (v) => [v[0] + (i - (p.count - 1) / 2) * step, v[1], v[2]]);
    if (p.shape === "circle") {
      const full = p.sweep >= 360;
      const a = rad(-90) + (full ? (i / p.count) * Math.PI * 2 : (i / Math.max(1, p.count - 1)) * rad(p.sweep));
      return place(CHAIR, (v) => { const q = p.align ? spin(v, a + Math.PI / 2) : v; return [q[0] + p.radius * Math.cos(a), q[1] + p.radius * Math.sin(a), q[2]]; });
    }
    // Each copy repeats the move from the copy before it.
    const s = p.scale ** i;
    const rise = p.scale === 1 ? p.up * i : (p.up * (1 - s)) / (1 - p.scale);
    return place(STEP, (v) => { const q = spin(v, rad(p.turn * i)); return [q[0] * s, q[1] * s, q[2] * s + rise]; });
  }), [p, step]);
  const overlap = p.shape === "line" && step < 0.6;
  const gap = Math.round((step - 0.6) * 100) / 100;
  const total = Math.abs(p.turn * (p.count - 1));
  const parts: Part[] = copies.map((mesh, i) => ({ mesh, color: i ? 0x8fb0dc : 0xe6a75a }));
  if (p.shape === "circle") parts.push({ mesh: { verts: [...Array(32)].map((_, i): V3 => [0.55 * Math.cos((i / 32) * 6.2832), 0.55 * Math.sin((i / 32) * 6.2832), 0.75]), faces: [[...Array(32).keys()]] }, color: 0xb98a5e, wire: null });
  const note = p.shape === "line"
    ? overlap ? tr("Khoảng cách nhỏ hơn bề rộng của ghế nên các bản lấn vào nhau.", "The distance is smaller than the chair is wide, so the copies overlap.")
      : p.method === "relative" ? tr(`Relative ${p.factor}: bước bằng ${p.factor} lần bề rộng ghế (0.6 m). ${p.factor === 1 ? "Đúng 1 thì bản sau chạm bản trước." : `Hở ${gap} m giữa hai ghế.`}`, `Relative ${p.factor}: each step is ${p.factor} times the chair's width (0.6 m). ${p.factor === 1 ? "At exactly 1 the copies touch." : `That leaves ${gap} m between chairs.`}`)
        : tr(`Offset ${p.distance} m: bước cố định theo mét, vật to hay nhỏ cũng vậy.`, `Offset ${p.distance} m: a fixed step in meters, whatever the size of the object.`)
    : p.shape === "circle"
      ? p.align ? tr("Align Rotation xoay từng ghế theo vòng, nên ghế nào cũng quay mặt vào bàn.", "Align Rotation turns each chair with the circle, so every chair faces the table.")
        : tr("Ghế đứng quanh bàn nhưng cùng nhìn về một hướng. Bật Align Rotation để chúng quay vào giữa.", "The chairs stand around the table but all look the same way. Turn on Align Rotation to face them inward.")
      : !p.up && !p.turn && p.scale === 1 ? tr("Mọi bản nằm chồng lên nhau vì chưa có bước dời nào. Thêm Translation Z, Rotation hoặc Scale.", "All copies lie on top of each other because there is no step yet. Add Translation Z, Rotation or Scale.")
        : tr(`Mỗi bậc lặp lại đúng bước của bậc trước: lên ${p.up} m, xoay ${p.turn}°${p.scale === 1 ? "" : `, nhân cỡ ${p.scale}`}. Sau ${p.count} bậc thì xoay ${total}°.`, `Each step repeats the move of the one before: up ${p.up} m, turned ${p.turn}°${p.scale === 1 ? "" : `, scaled by ${p.scale}`}. After ${p.count} steps that makes ${total}°.`);
  return (
    <Frame
      title={tr("Hàng ghế, bàn tròn, cầu thang", "A row, a round table, a staircase")}
      note={note}
      params={params}
      tasks={[
        { id: "row", label: tr("Xếp hàng từ 6 ghế, cách đều nhau và không ghế nào chạm nhau", "Line up 6 or more chairs, evenly spaced with none touching"), now: p.shape === "line" && p.count >= 6 && gap > 0.02 },
        { id: "table", label: tr("Đặt từ 5 ghế quanh bàn, ghế nào cũng quay mặt vào bàn", "Put 5 or more chairs around the table, all facing it"), now: p.shape === "circle" && p.align && p.sweep === 360 && p.count >= 5 },
        { id: "stairs", label: tr("Làm cầu thang xoắn đi hết ít nhất nửa vòng", "Build a spiral staircase that goes at least half way around"), now: p.shape === "transform" && p.up >= 0.1 && total >= 180 && p.count >= 8 },
      ]}
    >
      <View3D label={tr(`${p.count} bản sao`, `${p.count} copies`)} parts={parts} tall camera={[3.2, -7, 5]} target={[0, 0, p.shape === "transform" ? 1 : 0.3]} />
      <Facts items={[[tr("Bản sao", "Copies"), String(p.count)], [tr("Đối tượng", "Objects"), "1"], [tr("Bước", "Step"), p.shape === "line" ? `${step.toFixed(2)} m` : p.shape === "circle" ? `${Math.round((p.sweep >= 360 ? 360 / p.count : p.sweep / Math.max(1, p.count - 1)) * 10) / 10}°` : `${p.turn}°`]]} />
      <Controls>
        <div className="space-y-3">
          <Seg label="Shape" value={p.shape} onChange={(v) => set({ shape: v as Shape })} options={[["line", "Line"], ["circle", "Circle"], ["transform", "Transform"]]} />
          <Range label="Count" value={p.count} min={1} max={20} onChange={(count) => set({ count })} />
        </div>
        <div className="space-y-2">
          {p.shape === "line" && <Seg label="Offset Method" value={p.method} onChange={(v) => set({ method: v as Method })} options={[["relative", "Relative"], ["offset", "Offset"]]} />}
          {p.shape === "line" && (p.method === "relative" ? <Range label="Factor X" value={p.factor} min={0.5} max={2.5} step={0.1} onChange={(factor) => set({ factor })} /> : <Range label="Offset X" value={p.distance} min={0.1} max={1.5} step={0.1} unit=" m" onChange={(distance) => set({ distance })} />)}
          {p.shape === "circle" && <><Range label="Radius" value={p.radius} min={0.8} max={2.6} step={0.1} unit=" m" onChange={(radius) => set({ radius })} /><Range label="Sweep Angle" hint={p.sweep >= 360 ? "Full" : "Arc"} value={p.sweep} min={90} max={360} step={30} unit="°" onChange={(sweep) => set({ sweep })} /><Check label="Align Rotation" value={p.align} onChange={(align) => set({ align })} /></>}
          {p.shape === "transform" && <><Range label="Translation Z" value={p.up} min={0} max={0.4} step={0.05} unit=" m" onChange={(up) => set({ up })} /><Range label="Rotation Z" value={p.turn} min={-45} max={45} step={5} unit="°" onChange={(turn) => set({ turn })} /><Range label="Scale" value={p.scale} min={0.8} max={1.1} step={0.05} onChange={(scale) => set({ scale })} /></>}
        </div>
      </Controls>
    </Frame>
  );
}
