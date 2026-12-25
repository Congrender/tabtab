"use client";
import { useHub } from "@/hub/context";
import { Facts, Range } from "@/hub/sandbox";
import { formula } from "@/lib/sandbox/formula";
import { Button, Controls, Frame, Row, Timeline, useParams, usePlayhead } from "./kit";

/** A wheel whose rotation is a Scripted Expression of its own X and the current frame. */
const START = { x: 0, text: "var", radius: 0.5 };
const S = 80;

export default function DriverDemo() {
  const { tr, num } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const head = usePlayhead(96);
  const frame = Math.floor(head.frame) + 1;
  const run = (x: number, f: number) => formula(p.text, { var: x, frame: f, pi: Math.PI });
  const value = run(p.x, frame);
  const probes = [0.3, 1.1, 2.7, 4.9];
  const like = (k: number) => probes.every((x) => [1, 37].every((f) => { const [a, b] = [run(x, f), run(0, f)]; return a !== null && b !== null && Math.abs(a - b - k * x) < 0.02 * x; }));
  const rolls = like(1 / p.radius);
  const spins = run(1, 10) !== null && Math.abs((run(1, 10) ?? 0) - (run(1, 40) ?? 0)) > 0.05;
  const uses = run(1, 1) !== run(2, 1);
  const note = value === null ? tr("Blender không đọc được công thức này: ô chuyển đỏ và driver dừng. Dùng được var, frame, số, + - * / ( ), sin, cos.", "Blender cannot read this expression: the field turns red and the driver stops. You can use var, frame, numbers, + - * / ( ), sin and cos.")
    : spins && uses ? tr("Góc xoay phụ thuộc cả vị trí lẫn khung hình.", "The rotation depends on both the position and the frame.")
      : spins ? tr("Công thức có frame nên bánh xe tự quay khi phát, không cần keyframe nào.", "The expression contains frame, so the wheel turns by itself during playback, without a single keyframe.")
        : rolls ? tr(`Góc (radian) bằng quãng đường chia bán kính. Bán kính ${p.radius} m nên là var / ${p.radius}: bánh lăn khớp với mặt đường.`, `The angle in radians is distance divided by radius. With a radius of ${p.radius} m that is var / ${p.radius}: the wheel rolls without slipping.`)
          : !uses ? tr("Công thức không dùng var nên dời bánh xe không làm nó quay.", "The expression does not use var, so moving the wheel does not turn it.")
            : tr("Bánh quay theo vị trí, nhưng chưa khớp: vết sơn đỏ trên lốp không chạm đúng các vạch trên đường.", "The wheel turns with its position, but not by the right amount: the red mark on the tire misses the marks on the road.");
  const cx = 60 + p.x * S;
  const r = p.radius * S;
  const turn = ((value ?? 0) * 180) / Math.PI;
  const lap = 2 * Math.PI * p.radius;
  return (
    <Frame
      title={tr("Một công thức thay cho keyframe", "One expression instead of keyframes")}
      note={note}
      params={params}
      onReset={head.reset}
      about={tr("Vạch đỏ dưới đường là chỗ vết sơn phải chạm đất nếu bánh lăn không trượt. Mô phỏng khái niệm, không phải Blender.", "The red marks on the road are where the painted spot must touch down if the wheel does not slip. A concept simulation, not Blender.")}
      tasks={[
        { id: "roll", label: tr("Viết công thức để bánh lăn khớp mặt đường, không trượt", "Write an expression that makes the wheel roll without slipping"), now: rolls && !spins && p.radius === START.radius },
        { id: "big", label: tr("Đổi bán kính thành 0.8 m rồi sửa công thức cho khớp lại", "Change the radius to 0.8 m, then fix the expression to match"), now: rolls && !spins && p.radius === 0.8 },
        { id: "frame", label: tr("Cho bánh tự quay khi phát mà không cần dời nó", "Make the wheel turn during playback without moving it"), now: spins },
      ]}
    >
      <svg viewBox="0 0 600 250" className="block h-auto w-full bg-[#12151c]" role="img" aria-label={tr("Bánh xe trên đường", "A wheel on a road")}>
        <rect y={200} width={600} height={50} fill="#262c39" /><line x1={0} x2={600} y1={200} y2={200} stroke="#8794ab" strokeWidth={2} />
        {Array.from({ length: 7 }, (_, i) => 60 + i * lap * S).filter((x) => x < 600).map((x) => <rect key={x} x={x - 5} y={202} width={10} height={12} fill="#ff5566" />)}
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <text key={i} x={60 + i * S} y={236} fill="#8d96a8" fontSize={12} textAnchor="middle">{i} m</text>)}
        <g transform={`translate(${cx} ${200 - r}) rotate(${turn})`}>
          <circle r={r - 5} fill="#3a4252" stroke="#d9dee8" strokeWidth={10} />
          {[0, 60, 120].map((a) => <line key={a} transform={`rotate(${a})`} x1={-r + 10} x2={r - 10} stroke="#d9dee8" strokeWidth={5} />)}
          <circle cy={r - 5} r={6} fill="#ff5566" /><circle r={8} fill="#ffa040" />
        </g>
        <text x={20} y={30} fill="#d9b8ff" fontSize={14} fontFamily="monospace">Rotation Y = {value === null ? "?" : `${num(Math.round(value * 100) / 100)} rad = ${num(Math.round(turn))}°`}</text>
      </svg>
      <Timeline head={head} />
      <Facts items={[["var", `X = ${num(p.x)} m`], ["frame", String(frame)], [tr("Một vòng lăn được", "One turn covers"), `${num(Math.round(lap * 100) / 100)} m`]]} />
      <Controls>
        <div className="space-y-3">
          <label className="block text-sm"><b className="font-semibold">Scripted Expression</b><input type="text" value={p.text} maxLength={60} spellCheck={false} autoCapitalize="off" autoComplete="off" onChange={(e) => set({ text: e.target.value })} aria-invalid={value === null} className={`mt-1 block min-h-11 w-full rounded-hub border px-3 font-mono text-base text-white ${value === null ? "border-[#ff5566] bg-[#7d2733]" : "border-hub-line bg-[#5a3a86]"}`} /></label>
          <Row label={tr("Chèn nhanh", "Quick examples")}>{["var", "var * 3", "var / 0.5", "sin(frame / 8)", "frame / 10"].map((t) => <Button key={t} on={p.text === t} onClick={() => set({ text: t })}><span className="font-mono">{t}</span></Button>)}</Row>
        </div>
        <div>
          <Range label={tr("Dời bánh xe: Location X", "Move the wheel: Location X")} value={p.x} min={0} max={6} step={0.1} unit=" m" onChange={(x) => set({ x })} />
          <Range label={tr("Bán kính bánh", "Wheel radius")} value={p.radius} min={0.3} max={1} step={0.1} unit=" m" onChange={(radius) => set({ radius: Math.round(radius * 10) / 10 })} />
        </div>
      </Controls>
    </Frame>
  );
}
