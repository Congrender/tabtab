"use client";
import { useHub } from "@/hub/context";
import { Seg } from "@/hub/sandbox";
import { Button, Controls, Frame, Knob, Row, useParams } from "./kit";

/** A Bézier curve with four control points and Blender's four handle types. */
type Kind = "auto" | "vector" | "aligned" | "free";
type P2 = [number, number];
interface Point { at: P2; left: P2; right: P2; kind: Kind }
const START = {
  points: [
    { at: [60, 210], left: [20, 210], right: [110, 170], kind: "auto" },
    { at: [200, 80], left: [150, 80], right: [250, 80], kind: "auto" },
    { at: [340, 210], left: [290, 210], right: [390, 210], kind: "auto" },
    { at: [500, 90], left: [450, 110], right: [540, 80], kind: "auto" },
  ] as Point[],
  active: 1,
  moved: "",
};
const add = (a: P2, b: P2, k = 1): P2 => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
const len = (a: P2) => Math.hypot(a[0], a[1]) || 1;

/** Automatic and Vector handles are worked out from the neighboring points. */
function solve(points: Point[]): Point[] {
  return points.map((p, i) => {
    const [a, b] = [points[i - 1]?.at, points[i + 1]?.at];
    if (p.kind === "vector") return { ...p, left: a ? add(p.at, sub(a, p.at), 1 / 3) : add(p.at, sub(b!, p.at), -1 / 3), right: b ? add(p.at, sub(b, p.at), 1 / 3) : add(p.at, sub(a!, p.at), -1 / 3) };
    if (p.kind !== "auto") return p;
    const [u, v] = [a ? sub(p.at, a) : sub(b!, p.at), b ? sub(b, p.at) : sub(p.at, a!)];
    const dir: P2 = [u[0] / len(u) + v[0] / len(v), u[1] / len(u) + v[1] / len(v)];
    const l = len(dir);
    return { ...p, left: add(p.at, dir, -len(u) / (l * 2.5614)), right: add(p.at, dir, len(v) / (l * 2.5614)) };
  });
}
/** Angle between both handles; 180 means a smooth pass. */
const bend = (p: Point) => { const [a, b] = [sub(p.left, p.at), sub(p.right, p.at)]; return (Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / (len(a) * len(b))))) * 180) / Math.PI; };

export default function BezierDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const points = solve(p.points);
  const act = points[p.active];
  const clampTo = ([x, y]: P2): P2 => [Math.max(8, Math.min(552, x)), Math.max(8, Math.min(292, y))];
  const save = (i: number, x: Partial<Point>, moved: string) => set({ points: points.map((q, k) => (k === i ? { ...q, ...x } : q)), active: i, moved });
  const drag = (i: number, side: "left" | "right", raw: P2) => {
    const to = clampTo(raw);
    const q = points[i];
    const kind: Kind = q.kind === "auto" ? "aligned" : q.kind === "vector" ? "free" : q.kind;
    const other = side === "left" ? "right" : "left";
    const d = sub(to, q.at);
    // Aligned handles share one line; each keeps its own length.
    const rest = kind === "aligned" ? { [other]: add(q.at, d, -len(sub(q[other], q.at)) / len(d)) } : {};
    save(i, { kind, [side]: to, ...rest }, `${q.kind}>${kind}`);
  };
  const shift = (i: number, raw: P2) => { const to = clampTo(raw); const d = sub(to, points[i].at); save(i, { at: to, left: add(points[i].left, d), right: add(points[i].right, d) }, "point"); };
  const path = points.map((q, i) => (i ? `C${points[i - 1].right.join()} ${q.left.join()} ${q.at.join()}` : `M${q.at.join()}`)).join(" ");
  const smooth = bend(act) > 178;
  const names: Record<Kind, string> = { auto: "Automatic", vector: "Vector", aligned: "Aligned", free: "Free" };
  const middle = points.slice(1, 3);
  const note = p.moved === "auto>aligned" ? tr("Bạn vừa kéo một tay cầm Automatic nên Blender đổi nó thành Aligned: từ giờ bạn tự giữ hướng.", "You dragged an Automatic handle, so Blender turned it into Aligned: from now on you control the direction.")
    : p.moved === "vector>free" ? tr("Kéo một tay cầm Vector là nó thành Free: hai bên không còn dính nhau.", "Dragging a Vector handle turns it into Free: the two sides are no longer tied.")
      : {
        auto: tr("Automatic: Blender tự đặt tay cầm theo hai điểm bên cạnh. Dời điểm là tay cầm tính lại.", "Automatic: Blender places the handles from the neighboring points. Move a point and they are worked out again."),
        vector: tr("Vector: tay cầm chĩa thẳng vào điểm bên cạnh, nên thành góc nhọn và cạnh thẳng.", "Vector: each handle points straight at the next point, which gives a sharp corner and straight sides."),
        aligned: tr("Aligned: hai tay cầm luôn thẳng hàng nên đường đi qua mượt. Độ dài mỗi bên tùy bạn.", "Aligned: both handles stay on one line, so the curve passes smoothly. Each side can have its own length."),
        free: smooth ? tr("Free: hai tay cầm độc lập, nhưng lúc này đang tình cờ thẳng hàng. Kéo một bên để tạo góc.", "Free: the handles are independent, but right now they happen to line up. Drag one side to make a corner.") : tr("Free: mỗi bên một hướng, nên đường gãy ở điểm này mà hai bên vẫn cong.", "Free: each side has its own direction, so the curve breaks here while both sides stay curved."),
      }[act.kind];
  return (
    <Frame
      title={tr("Bốn kiểu tay cầm của Bézier", "The four Bézier handle types")}
      note={note}
      params={params}
      about={tr("Kéo điểm và tay cầm, hoặc chọn bằng Tab rồi dùng phím mũi tên. Mô phỏng khái niệm, không phải Blender.", "Drag points and handles, or select with Tab and use the arrow keys. A concept simulation, not Blender.")}
      tasks={[
        { id: "corner", label: tr("Biến điểm 2 thành góc nhọn, với đoạn từ điểm 1 sang điểm 2 thẳng tắp", "Turn point 2 into a sharp corner, with a straight line from point 1 to point 2"), now: points[0].kind === "vector" && points[1].kind === "vector" },
        { id: "tilt", label: tr("Nghiêng một điểm ở giữa mà đường vẫn mượt", "Tilt one of the middle points while the curve stays smooth"), now: middle.some((q) => q.kind === "aligned") },
        { id: "cusp", label: tr("Làm một chỗ gãy có hai bên đều cong, như ngọn sóng", "Make a break with both sides curved, like the tip of a wave"), now: middle.some((q) => q.kind === "free" && bend(q) < 120) },
      ]}
    >
      <svg viewBox="0 0 560 300" className="block h-auto w-full select-none bg-[#12151c]" role="group" aria-label={tr("Đường cong Bézier", "Bézier curve")}>
        {Array.from({ length: 27 }, (_, i) => <line key={i} x1={(i + 1) * 20} x2={(i + 1) * 20} y1={0} y2={300} stroke="#1c2230" />)}
        {Array.from({ length: 14 }, (_, i) => <line key={i} y1={(i + 1) * 20} y2={(i + 1) * 20} x1={0} x2={560} stroke="#1c2230" />)}
        <path d={path} fill="none" stroke="#e8edf5" strokeWidth={3} />
        {points.map((q, i) => (
          <g key={i} opacity={i === p.active ? 1 : 0.45}>
            <line x1={q.left[0]} y1={q.left[1]} x2={q.at[0]} y2={q.at[1]} stroke={{ auto: "#e8d44d", vector: "#5fc46b", aligned: "#d673c9", free: "#e5534b" }[q.kind]} strokeWidth={2} />
            <line x1={q.right[0]} y1={q.right[1]} x2={q.at[0]} y2={q.at[1]} stroke={{ auto: "#e8d44d", vector: "#5fc46b", aligned: "#d673c9", free: "#e5534b" }[q.kind]} strokeWidth={2} />
            {(["left", "right"] as const).map((s) => <Knob key={s} at={q[s]} size={6} step={6} color={{ auto: "#e8d44d", vector: "#5fc46b", aligned: "#d673c9", free: "#e5534b" }[q.kind]} label={tr(`Tay cầm ${s === "left" ? "trái" : "phải"} của điểm ${i + 1}`, `${s === "left" ? "Left" : "Right"} handle of point ${i + 1}`)} onMove={(to) => drag(i, s, to)} onPick={() => p.active !== i && set({ active: i, moved: "" })} />)}
            <Knob at={q.at} size={8} step={6} square color={i === p.active ? "#ffffff" : "#ffa040"} label={tr(`Điểm ${i + 1}`, `Point ${i + 1}`)} onMove={(to) => shift(i, to)} onPick={() => p.active !== i && set({ active: i, moved: "" })} />
            <text x={q.at[0]} y={q.at[1] + 28} textAnchor="middle" fontSize={15} fill="#fff">{i + 1}</text>
          </g>
        ))}
      </svg>
      <Controls>
        <Row label={tr("Điểm đang chọn", "Selected point")}>{points.map((q, i) => <Button key={i} on={i === p.active} onClick={() => set({ active: i, moved: "" })}>{`${i + 1} · ${names[q.kind]}`}</Button>)}</Row>
        <Seg label="V: Set Handle Type" value={act.kind} onChange={(k) => save(p.active, { kind: k as Kind, ...(k === "aligned" ? { left: add(act.at, sub(act.right, act.at), -len(sub(act.left, act.at)) / len(sub(act.right, act.at))) } : {}) }, "")} options={Object.entries(names)} />
      </Controls>
    </Frame>
  );
}
