"use client";
import { useEffect, useRef, useState } from "react";
import { useHub } from "@/hub/context";
import { Range, Seg } from "@/hub/sandbox";
import { random } from "@/lib/sandbox/noise";
import { Button, Check, Controls, Frame, Row, useParams } from "./kit";

/** One hand movement, laid down as dabs by different stroke methods. */
type Method = "space" | "dots" | "air" | "line";
type Move = [x: number, y: number, seconds: number];
const START = { method: "space" as Method, spacing: 10, rate: 0.03, dash: 1, length: 40, jitter: 0, steady: false };
const [W, H, R] = [640, 260, 11];
/** A shaky wave that is drawn slowly in the middle. */
const SAMPLE: Move[] = Array.from({ length: 90 }, (_, i) => {
  const s = i / 89;
  const u = s + 0.13 * Math.sin(s * Math.PI * 2);
  return [40 + u * 560, 130 - 70 * Math.sin(u * 7) + (random(i, 3) - 0.5) * 9, s * 2.4];
});

function dabs(moves: Move[], p: typeof START): [number, number][] {
  let path = moves;
  if (p.steady) { let [x, y] = path[0]; path = path.map(([a, b, t]) => { x += (a - x) * 0.22; y += (b - y) * 0.22; return [x, y, t]; }); }
  if (p.method === "line") path = [path[0], path[path.length - 1]];
  let out: [number, number][] = [];
  if (p.method === "dots") out = path.map(([x, y]) => [x, y]);
  else if (p.method === "air") {
    const end = path[path.length - 1][2];
    for (let t = path[0][2], k = 0; t <= end; t += p.rate) { while (k < path.length - 2 && path[k + 1][2] < t) k++; const [a, b] = [path[k], path[k + 1] ?? path[k]]; const f = Math.min(1, (t - a[2]) / (b[2] - a[2] || 1)); out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
  } else {
    const step = (p.spacing / 100) * R * 2;
    let left = 0;
    for (let k = 1; k < path.length; k++) {
      const [a, b] = [path[k - 1], path[k]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (; left <= l; left += step) out.push([a[0] + ((b[0] - a[0]) * left) / (l || 1), a[1] + ((b[1] - a[1]) * left) / (l || 1)]);
      left -= l;
    }
    out = out.filter((_, i) => i % p.length < p.dash * p.length);
  }
  return out.map(([x, y], i) => [x + (random(i, 7) - 0.5) * p.jitter * R * 4, y + (random(i, 8) - 0.5) * p.jitter * R * 4]);
}

export default function StrokeDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const [moves, setMoves] = useState(SAMPLE);
  const canvas = useRef<HTMLCanvasElement>(null);
  const held = useRef<number | null>(null);
  const spaced = p.method === "space" || p.method === "line";
  const list = dabs(moves, p);
  useEffect(() => {
    const g = canvas.current!.getContext("2d")!;
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.fillStyle = "#e8e1d3";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "rgba(30,66,140,.2)";
    for (const [x, y] of list) { g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }
  });
  const point = (e: React.PointerEvent): Move => { const r = canvas.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H, performance.now() / 1000]; };
  const gaps = spaced && p.dash < 1 && p.length * (p.spacing / 100) * (1 - p.dash) > 1.2;
  const note = p.method === "line" ? tr("Line: chỉ điểm bấm xuống và điểm thả ra được dùng, nên tay run cỡ nào nét vẫn thẳng.", "Line: only the points where you press and release count, so the stroke is straight however shaky your hand is.")
    : p.method === "dots" ? tr("Dots: mỗi lần chuột di chuyển là một chấm. Đi chậm thì chấm chồng lên nhau và đậm hơn.", "Dots: one dab for every mouse move. Going slowly piles them up, so the paint gets darker.")
      : p.method === "air" ? tr("Airbrush: phun theo thời gian. Nét mẫu đi chậm ở giữa nên chỗ đó đậm hơn. Rate nhỏ thì phun dày hơn.", "Airbrush: it sprays by time. The sample stroke slows down in the middle, so it is darker there. A lower Rate sprays more often.")
        : gaps ? tr("Dash Ratio dưới 1: vẽ vài chấm rồi nghỉ vài chấm, thành đường chỉ may.", "Dash Ratio below 1: some dabs are painted, some skipped, which makes stitches.")
          : p.spacing > 90 ? tr("Spacing từ 100% trở lên: các chấm rời hẳn nhau.", "Spacing of 100% or more: the dabs no longer touch.")
            : p.steady ? tr("Stabilize Stroke: nét đi sau chuột một đoạn và mượt hơn, nhưng các khúc cua cũng bị kéo thoải ra.", "Stabilize Stroke: the stroke trails behind the mouse and gets smoother, but turns are flattened too.")
              : tr("Space: các chấm cách đều theo quãng đường, nên đi nhanh hay chậm nét vẫn đậm như nhau.", "Space: dabs are spread evenly along the way, so the stroke is equally dark whether you go fast or slow.");
  return (
    <Frame
      title={tr("Cùng một nét tay, bốn kiểu nét", "One hand movement, four stroke methods")}
      note={note}
      params={params}
      onReset={() => setMoves(SAMPLE)}
      about={tr("Vẽ lên khung vải để thay nét mẫu. Đổi tùy chọn thì nét cũ được vẽ lại; trong Blender chỉ nét mới dùng tùy chọn mới.", "Paint on the canvas to replace the sample stroke. Changing an option repaints it; in Blender only new strokes use new options.")}
      tasks={[
        { id: "stitch", label: tr("Biến nét thành đường chỉ may đứt quãng", "Turn the stroke into dashed stitches"), now: gaps },
        { id: "line", label: tr("Kẻ một đường thẳng dù tay run", "Draw a straight line with a shaky hand"), now: p.method === "line" },
        { id: "slow", label: tr("Làm nét đậm hơn ở chỗ tay đi chậm", "Make the stroke darker where the hand slows down"), now: p.method === "dots" || p.method === "air" },
      ]}
    >
      <canvas
        ref={canvas} width={W * 2} height={H * 2} role="img" aria-label={tr("Khung vải để vẽ", "A canvas to paint on")} className="block h-auto w-full cursor-crosshair touch-none"
        onPointerDown={(e) => { held.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); const a = point(e); setMoves([a, a]); }}
        onPointerMove={(e) => { if (held.current === e.pointerId) { const a = point(e); setMoves((m) => [...m, a]); } }}
        onPointerUp={() => { held.current = null; }} onPointerCancel={() => { held.current = null; }}
      />
      <Controls>
        <div className="space-y-3">
          <Seg label="Stroke Method" value={p.method} onChange={(v) => set({ method: v as Method })} options={[["space", "Space"], ["dots", "Dots"], ["air", "Airbrush"], ["line", "Line"]]} />
          <Check label="Stabilize Stroke (Shift S)" value={p.steady} onChange={(steady) => set({ steady })} />
          <Row label={tr("Nét", "Stroke")}><Button onClick={() => setMoves(SAMPLE)}>{tr("Nét mẫu", "Sample stroke")}</Button></Row>
        </div>
        <div className="space-y-2">
          {spaced && <><Range label="Spacing" value={p.spacing} min={5} max={150} step={5} unit="%" onChange={(spacing) => set({ spacing })} />
            <Range label="Dash Ratio" value={p.dash} min={0.1} max={1} step={0.05} onChange={(dash) => set({ dash })} />
            <Range label="Dash Length" value={p.length} min={10} max={80} step={5} onChange={(length) => set({ length })} /></>}
          {p.method === "air" && <Range label="Rate" value={p.rate} min={0.01} max={0.15} step={0.01} unit=" s" onChange={(rate) => set({ rate })} />}
          <Range label="Jitter" value={p.jitter} min={0} max={1} step={0.05} onChange={(jitter) => set({ jitter })} />
        </div>
      </Controls>
    </Frame>
  );
}
