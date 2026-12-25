"use client";
import { useState } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { icoball, longestEdge, outermost, reach, stroke, type Brush } from "@/lib/sandbox/clay";
import { add, type V3 } from "@/lib/sandbox/mesh";
import { Button, Check, Controls, Frame, useParams } from "./kit";
import SculptView from "./SculptView";

/** A coarse ball whose triangles are split under the brush. */
const START = { on: false, detail: 0.12, type: "snake" as "snake" | "draw", size: 0.4 };
const fresh = () => icoball(3);

export default function DyntopoDemo() {
  const { tr, num } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const [clay, setClay] = useState(fresh);
  const [log, setLog] = useState({ n: 0, last: null as Brush | null, fine: false });
  const brush: Brush = { type: p.type, size: p.size, strength: 0.8, falloff: "smooth", invert: false, detail: p.on ? p.detail : undefined };
  const faces = clay.tri.length / 3;
  const long = longestEdge(clay);
  const [, high] = reach(clay);
  const horn = high > 1.5;
  const done = (b: Brush) => setLog((o) => ({ n: o.n + 1, last: b, fine: o.fine || (!!b.detail && b.detail <= 0.05) }));
  const sample = () => {
    if (p.type === "snake") {
      const from = outermost(clay, [log.n % 2 ? 0.75 : -0.35, 0.9, 0.35]);
      const s = stroke(clay, brush, from);
      for (let i = 1; i <= 20; i++) { const t = i / 20; s.to(add(from, [(log.n % 2 ? 0.45 : -0.3) * t * t, 0.95 * t, 0.1 * t])); }
    } else {
      const path = Array.from({ length: 24 }, (_, i) => { const a = -0.6 + (i / 23) * 1.2; return [Math.sin(a), -0.15 + 0.2 * Math.cos(a * 3), Math.cos(a)] as V3; });
      const s = stroke(clay, brush, outermost(clay, path[0]));
      path.forEach((v) => s.to(outermost(clay, v)));
    }
    done(brush);
  };
  const note = !log.last ? tr("Quả cầu chỉ có 1.280 tam giác. Kéo một cái sừng ra và nhìn các tam giác bị kéo giãn.", "The ball has only 1,280 triangles. Pull out a horn and watch the triangles stretch.")
    : !log.last.detail ? tr(`Dyntopo tắt: số tam giác không đổi nên chúng bị kéo dài tới ${long.toFixed(2)} m. Sừng góc cạnh và không khắc thêm chi tiết được.`, `Dyntopo is off: the number of triangles stays the same, so they stretch to ${long.toFixed(2)} m. The horn is angular and has no room for detail.`)
      : log.last.detail <= 0.05 ? tr("Detail Size nhỏ: chỉ vùng dưới cọ dày đặc lên, phần còn lại vẫn thưa. Đừng dùng mức này cho cả khối.", "A small Detail Size: only the area under the brush gets dense, the rest stays coarse. Do not use this level everywhere.")
        : tr("Dyntopo chia cạnh dài ngay trong lúc kéo, nên sừng mới mọc ra có đủ tam giác.", "Dyntopo splits long edges while you pull, so the new horn has enough triangles.");
  return (
    <Frame
      title={tr("Lưới tự dày lên dưới cọ", "A mesh that grows under the brush")}
      note={note}
      params={params}
      onReset={() => { setClay(fresh()); setLog({ n: 0, last: null, fine: false }); }}
      about={tr("Kéo trên khối để nặn, kéo bên ngoài để xoay. Chỉ mô phỏng Subdivide Edges, không phải Blender.", "Drag on the clay to sculpt, beside it to turn. Only Subdivide Edges is simulated, not Blender itself.")}
      tasks={[
        { id: "stretch", label: tr("Kéo sừng khi Dyntopo tắt để thấy tam giác bị giãn", "Pull a horn with Dyntopo off and see the triangles stretch"), now: horn && !!log.last && !log.last.detail && long > 0.25 },
        { id: "horn", label: tr("Kéo sừng dài mà mọi cạnh vẫn ngắn hơn 0.2 m", "Pull a long horn with every edge shorter than 0.2 m"), now: horn && long < 0.2 },
        { id: "local", label: tr("Thêm chi tiết mịn ở một chỗ mà cả khối vẫn dưới 15.000 tam giác", "Add fine detail in one spot while the whole stays under 15,000 triangles"), now: log.fine && faces < 15000 },
      ]}
    >
      <SculptView clay={clay} version={log.n} brush={brush} onStroke={done} wire camera={[1, 1.5, 5.3]} target={[0, 0.42, 0]} label={tr("Quả cầu lưới tam giác", "A ball of triangles")} />
      <Facts items={[["Triangles", num(faces)], [tr("Cạnh dài nhất", "Longest edge"), `${long.toFixed(2)} m`], [tr("Sừng cao", "Horn"), `${Math.max(0, high - 1).toFixed(1)} m`]]} />
      <Controls>
        <div className="space-y-3">
          <Check label="Dyntopo" value={p.on} onChange={(on) => set({ on })} />
          {p.on && <Range label="Detail Size" hint="Constant Detail" value={p.detail} min={0.03} max={0.2} step={0.01} unit=" m" onChange={(detail) => set({ detail })} />}
        </div>
        <div className="space-y-2">
          <Seg label="Brush" value={p.type} onChange={(v) => set({ type: v as "snake", size: v === "snake" ? 0.4 : 0.15 })} options={[["snake", "Snake Hook"], ["draw", "Draw"]]} />
          <Range label="Size" value={p.size} min={0.1} max={0.6} step={0.05} unit=" m" onChange={(size) => set({ size })} />
          <div className="flex flex-wrap gap-2"><Button onClick={sample}>{tr("Chạy nét mẫu", "Run a sample stroke")}</Button><Button onClick={() => { setClay(fresh()); setLog((o) => ({ ...o, n: o.n + 1, last: null })); }}>{tr("Khối mới", "Fresh ball")}</Button></div>
        </div>
      </Controls>
    </Frame>
  );
}
