"use client";
import { useHub } from "@/hub/context";
import { Range, Seg } from "@/hub/sandbox";
import { bone, type V3 } from "@/lib/sandbox/mesh";
import { Button, Controls, Frame, View3D, useParams } from "./kit";

/** The forearm's weight, painted ring by ring on a bending sleeve. */
const RINGS = 21, SIDES = 16, HALF = 1.5, R = 0.36, ELBOW: V3 = [0, 0, 1.1];
const X = (i: number) => -HALF + (i / (RINGS - 1)) * HALF * 2;
const FIRST = Array.from({ length: RINGS }, (_, i): number => (i === 4 ? 0.7 : i === 16 ? 0.2 : i > 10 ? 1 : 0));
const START = { weights: FIRST, tool: "set" as "set" | "blur", value: 0, bend: 60, ring: 4 };
/** Weight Paint colors: blue 0, green 0.5, red 1. */
const ramp = (w: number) => {
  const stops = [[0, 0, 1], [0, 0.9, 0.9], [0, 0.85, 0.1], [1, 0.85, 0], [1, 0.08, 0]];
  const i = Math.min(3, Math.floor(w * 4));
  const [a, b, t] = [stops[i], stops[i + 1], w * 4 - i];
  return a.reduce((s, x, k) => (s << 8) | Math.round((x + (b[k] - x) * t) * 235), 0);
};

export default function WeightDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const w = p.weights;
  const a = (p.bend * Math.PI) / 180;
  const turn = ([x, y, z]: V3): V3 => [x * Math.cos(a) - z * Math.sin(a), y, x * Math.sin(a) + z * Math.cos(a)];
  const up = ([x, y, z]: V3): V3 => [x + ELBOW[0], y, z + ELBOW[2]];
  const verts = w.flatMap((k, i) => Array.from({ length: SIDES }, (_, s): V3 => {
    const c = (s / SIDES) * Math.PI * 2;
    const v: V3 = [X(i), R * Math.cos(c), R * Math.sin(c)];
    const q = turn(v);
    return up([v[0] + (q[0] - v[0]) * k, v[1], v[2] + (q[2] - v[2]) * k]);
  }));
  const faces = Array.from({ length: (RINGS - 1) * SIDES }, (_, f) => { const [i, s] = [Math.floor(f / SIDES), f % SIDES]; const n = (s + 1) % SIDES; return [i * SIDES + s, i * SIDES + n, (i + 1) * SIDES + n, (i + 1) * SIDES + s]; });
  const paint = (i: number) => set((o) => ({ ring: i, weights: o.weights.map((v, k) => (k !== i ? v : o.tool === "set" ? o.value : (o.weights[Math.max(0, i - 1)] + v * 2 + o.weights[Math.min(RINGS - 1, i + 1)]) / 4)) }));
  const steps = w.slice(1).map((v, i) => v - w[i]);
  const strays = w.some((v, i) => (X(i) < -0.7 && v > 0.05) || (X(i) > 0.7 && v < 0.95));
  const soft = Math.max(...steps.map(Math.abs)) <= 0.4 && steps.every((d) => d > -0.05);
  const note = p.bend < 10 ? tr("Tay đang duỗi nên weight sai cũng không lộ. Hãy gập khuỷu để kiểm tra.", "The arm is straight, so wrong weights stay hidden. Bend the elbow to test them.")
    : strays ? tr("Có vòng đỉnh chạy lệch khỏi ống tay: màu của nó khác hẳn hai bên. Vòng ở bắp tay phải xanh dương (0), ở cẳng tay phải đỏ (1).", "A ring of vertices leaves the sleeve: its color differs from its neighbors. Upper arm rings should be blue (0), forearm rings red (1).")
      : !soft ? tr("Hết đỉnh lạc. Nhưng ở khuỷu, weight nhảy thẳng từ 0 lên 1 nên tay gập như ống giấy. Dùng Blur quanh khuỷu.", "No more stray rings. But at the elbow the weight jumps from 0 to 1, so the arm folds like a paper tube. Use Blur around the elbow.")
        : tr("Weight chuyển dần từ xanh sang đỏ qua khuỷu, nên khớp gập thành đường cong mềm.", "The weight changes gradually from blue to red across the elbow, so the joint bends in a soft curve.");
  return (
    <Frame
      title={tr("Tô weight cho khuỷu tay", "Paint the weights of an elbow")}
      note={note}
      params={params}
      about={tr("Bấm lên ống tay để tô; mỗi lần tô là cả một vòng đỉnh, còn Blender tô từng đỉnh. Mô phỏng khái niệm, không phải Blender.", "Click the sleeve to paint; each click paints a whole ring, while Blender paints single vertices. A concept simulation, not Blender.")}
      tasks={[
        { id: "stray", label: tr("Tìm và sửa hai vòng đỉnh tô nhầm", "Find and fix the two rings with the wrong weight"), now: !strays },
        { id: "soft", label: tr("Làm khuỷu chuyển màu dần, không còn nhảy từ xanh sang đỏ", "Make the elbow change color gradually instead of jumping from blue to red"), now: !strays && soft },
        { id: "test", label: tr("Gập tay ít nhất 100° mà ống tay vẫn không gãy", "Bend the arm to at least 100° without breaking the sleeve"), now: !strays && soft && p.bend >= 100 },
      ]}
    >
      <View3D
        label={tr("Ống tay tô màu theo weight", "A sleeve colored by weight")}
        camera={[0.7, -5.4, 2.7]}
        target={[0, 0, 1.35]}
        onPick={(_, f, at) => { const i = Math.floor(f / SIDES); const near = (k: number) => { const c = verts.slice(k * SIDES, (k + 1) * SIDES); return Math.min(...c.map((v) => Math.hypot(v[0] - at[0], v[1] - at[1], v[2] - at[2]))); }; paint(near(i) <= near(i + 1) ? i : i + 1); }}
        parts={[
          { mesh: { verts, faces }, color: (f) => { const i = Math.floor(f / SIDES); return ramp((w[i] + w[i + 1]) / 2); }, pick: "sleeve", smooth: 50, wire: 0x10131a },
          { mesh: bone(up([-HALF, 0, 0]), up([0, 0, 0]), 0.1), color: 0xd9dee8, front: true, opacity: 0.5 },
          { mesh: bone(up([0, 0, 0]), up(turn([HALF, 0, 0])), 0.1), color: 0xffa040, front: true, opacity: 0.6 },
          { lines: Array.from({ length: SIDES }, (_, s): [V3, V3] => [verts[p.ring * SIDES + s], verts[p.ring * SIDES + ((s + 1) % SIDES)]]), color: 0xffffff, front: true },
        ]}
      />
      <Controls>
        <div className="space-y-3">
          <Seg label="Brush" value={p.tool} onChange={(v) => set({ tool: v as "set" | "blur" })} options={[["set", "Set Weight"], ["blur", "Blur"]]} />
          {p.tool === "set" && <Range label="Weight" value={p.value} min={0} max={1} step={0.1} onChange={(value) => set({ value })} />}
          <div aria-hidden className="flex h-4 overflow-hidden rounded-hub">{w.map((v, i) => <span key={i} className="flex-1" style={{ background: `#${ramp(v).toString(16).padStart(6, "0")}`, outline: i === p.ring ? "2px solid white" : undefined, outlineOffset: -2 }} />)}</div>
        </div>
        <div>
          <Range label={tr("Gập khuỷu", "Bend the elbow")} value={p.bend} min={0} max={120} step={5} unit="°" onChange={(bend) => set({ bend })} />
          <Range label={tr("Vòng đỉnh", "Ring")} hint={tr(`weight ${w[p.ring].toFixed(2)}`, `weight ${w[p.ring].toFixed(2)}`)} value={p.ring + 1} min={1} max={RINGS} onChange={(v) => set({ ring: v - 1 })} />
          <Button onClick={() => paint(p.ring)}>{tr("Tô vòng đang chọn", "Paint the selected ring")}</Button>
        </div>
      </Controls>
    </Frame>
  );
}
