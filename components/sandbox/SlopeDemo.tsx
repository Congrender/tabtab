"use client";
import { useState } from "react";
import { useHub } from "@/hub/context";
import { Facts } from "@/hub/sandbox";
import { Frame, Knob, Timeline, usePlayhead } from "./kit";

/** Four keys on Location X with Auto Clamped handles. The slope at the playhead is the speed of the car. */
type Key = [number, number];
const START: Key[] = [[0, 0], [20, 3], [40, 6], [60, 9]];
const LAST = 60;
const slopes = (k: Key[]) => k.map(([f, v], i) => {
  if (!i || i === k.length - 1) return 0;
  const [a, b] = [(v - k[i - 1][1]) / (f - k[i - 1][0]), (k[i + 1][1] - v) / (k[i + 1][0] - f)];
  return a * b <= 0 ? 0 : Math.sign(a) * Math.min(Math.abs(a + b) / 2, 3 * Math.abs(a), 3 * Math.abs(b));
});
function at(k: Key[], f: number): [number, number] {
  const i = Math.max(0, Math.min(k.length - 2, k.findIndex((q) => q[0] > f) - 1 + (f >= k[k.length - 1][0] ? k.length : 0)));
  const m = slopes(k);
  const h = k[i + 1][0] - k[i][0];
  const t = Math.min(1, Math.max(0, (f - k[i][0]) / h));
  const [a, b] = [k[i][1], k[i + 1][1]];
  const [p, q] = [m[i] * h, m[i + 1] * h];
  return [a + p * t + (3 * (b - a) - 2 * p - q) * t * t + (2 * (a - b) + p + q) * t ** 3, (p + 2 * (3 * (b - a) - 2 * p - q) * t + 3 * (2 * (a - b) + p + q) * t * t) / h];
}
const X = (f: number) => 40 + (f / LAST) * 530;
const Y = (v: number) => 210 - v * 18;

export default function SlopeDemo() {
  const { tr, num } = useHub();
  const [keys, setKeys] = useState(START);
  const head = usePlayhead(LAST);
  const f = Math.floor(head.frame);
  const [value, slope] = at(keys, f);
  const all = Array.from({ length: LAST + 1 }, (_, i) => at(keys, i));
  const top = Math.max(...all.map((q) => Math.abs(q[1])));
  const rest = keys.slice(1).some(([k, v], i) => k - keys[i][0] >= 10 && Math.abs(v - keys[i][1]) < 0.05);
  const back = all.some((q) => q[1] < -0.05);
  const move = (i: number) => ([x, y]: [number, number]) => setKeys((o) => o.map((q, k) => (k !== i ? q : [i === 0 ? 0 : i === 3 ? LAST : Math.round(Math.max(o[i - 1][0] + 2, Math.min(o[i + 1][0] - 2, ((x - 40) / 530) * LAST))), Math.round(Math.max(0, Math.min(10, (210 - y) / 18)) * 2) / 2]) as Key));
  const two = (v: number) => num(Math.round(v * 100) / 100);
  const w = 60;
  const lean = (slope * 18) / (530 / LAST);
  const cx = X(f), cy = Y(value);
  const note = Math.abs(slope) < 0.015 ? tr("Ở khung này đường cong nằm ngang nên xe đứng yên.", "The curve is level on this frame, so the car stands still.")
    : slope < 0 ? tr("Đường cong đi xuống: giá trị X giảm nên xe chạy lùi.", "The curve goes down: X shrinks, so the car drives backward.")
      : Math.abs(slope) > 0.97 * top ? tr("Đây là chỗ dốc nhất của đường cong, cũng là lúc xe chạy nhanh nhất.", "This is the steepest part of the curve, and the moment the car is fastest.")
        : tr(`Vạch trắng là độ dốc tại khung ${f + 1}: xe đang đi ${two(slope)} m mỗi khung.`, `The white line is the slope on frame ${f + 1}: the car moves ${two(slope)} m per frame.`);
  return (
    <Frame
      title={tr("Độ dốc chính là tốc độ", "Slope is speed")}
      note={note}
      params={{ p: { keys }, start: () => setKeys(START) }}
      onReset={head.reset}
      about={tr("Kéo các key trên đường cong, hoặc chọn bằng Tab rồi dùng phím mũi tên. Mô phỏng khái niệm, không phải Blender.", "Drag the keys on the curve, or select one with Tab and use the arrow keys. A concept simulation, not Blender.")}
      tasks={[
        { id: "stop", label: tr("Cho xe đứng yên ít nhất 10 khung ở giữa đường", "Make the car stand still for at least 10 frames on the way"), now: rest },
        { id: "back", label: tr("Cho xe chạy lùi một đoạn", "Make the car drive backward for a while"), now: back },
        { id: "fast", label: tr("Kéo khung hiện tại tới lúc xe chạy nhanh nhất", "Move the current frame to the moment the car is fastest"), now: !head.playing && f > 2 && Math.abs(slope) > 0.97 * top },
      ]}
    >
      <svg viewBox="0 0 600 330" className="block h-auto w-full select-none bg-[#12151c]" role="group" aria-label="Graph Editor">
        {[0, 2, 4, 6, 8, 10].map((v) => <g key={v}><line x1={40} x2={570} y1={Y(v)} y2={Y(v)} stroke="#262c39" /><text x={32} y={Y(v) + 4} fill="#8d96a8" fontSize={11} textAnchor="end">{v}</text></g>)}
        {[0, 10, 20, 30, 40, 50, 60].map((v) => <line key={v} x1={X(v)} x2={X(v)} y1={Y(10)} y2={Y(0)} stroke="#262c39" />)}
        <text x={40} y={18} fill="#ff7b88" fontSize={12} fontWeight={600}>X Location (m)</text>
        <line x1={cx} x2={cx} y1={Y(10)} y2={Y(0)} stroke="#4b9dff" strokeWidth={1.5} />
        <path d={`M${all.map((q, i) => `${X(i).toFixed(1)} ${Y(q[0]).toFixed(1)}`).join("L")}`} fill="none" stroke="#ff5566" strokeWidth={2.5} />
        <line x1={cx - w / Math.hypot(1, lean)} x2={cx + w / Math.hypot(1, lean)} y1={cy + (w * lean) / Math.hypot(1, lean)} y2={cy - (w * lean) / Math.hypot(1, lean)} stroke="#fff" strokeWidth={2.5} />
        {keys.map((q, i) => <Knob key={i} at={[X(q[0]), Y(q[1])]} onMove={move(i)} step={9} size={6} label={tr(`Key ${i + 1}, khung ${q[0] + 1}, X ${q[1]}`, `Key ${i + 1}, frame ${q[0] + 1}, X ${q[1]}`)} />)}
        <line x1={40} x2={570} y1={302} y2={302} stroke="#4a5468" strokeWidth={2} />
        {all.filter((_, i) => i % 3 === 0).map((q, i) => <circle key={i} cx={40 + q[0] * 50} cy={310} r={2.2} fill="#8794ab" />)}
        <g transform={`translate(${40 + value * 50} 302)`}><path d="M-22 -6h44v-9l-9 -2-7-9h-17l-6 9h-5z" fill="#ffa040" /><circle cx={-11} cy={-5} r={5} fill="#d9dee8" /><circle cx={12} cy={-5} r={5} fill="#d9dee8" />{Math.abs(slope) > 0.015 && <path d={`M0 -36h${slope * 130}m${-Math.sign(slope) * 6} -5l${Math.sign(slope) * 6} 5l${-Math.sign(slope) * 6} 5`} stroke="#fff" strokeWidth={2.5} fill="none" />}</g>
      </svg>
      <Timeline head={head} keys={keys.map((q) => q[0])} />
      <Facts items={[["X", `${two(value)} m`], [tr("Tốc độ lúc này", "Speed now"), `${two(slope * 24)} m/s`], [tr("Nhanh nhất", "Top speed"), `${two(top * 24)} m/s`]]} />
    </Frame>
  );
}
