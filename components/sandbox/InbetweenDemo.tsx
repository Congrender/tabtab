"use client";
import { useHub } from "@/hub/context";
import { Range, Seg } from "@/hub/sandbox";
import { Controls, Frame, Timeline, useParams, usePlayhead } from "./kit";

/** Three poses of a jump. The tools change the middle one. */
type P2 = [number, number];
type Tool = "breakdown" | "push" | "relax";
const START = { tool: "push" as Tool, factor: 0 };
/** hip, chest, head, knees, feet, elbows, hands; X to the right, Y up. */
type Pose = P2[];
const TAKE: Pose = [[120, 52], [140, 88], [156, 112], [146, 44], [128, 4], [116, 74], [96, 58]];
const AIR: Pose = [[300, 128], [312, 168], [320, 194], [330, 118], [312, 86], [334, 190], [350, 216]];
const LAND: Pose = [[480, 56], [500, 92], [514, 117], [508, 46], [490, 4], [522, 84], [546, 88]];
const blend = (a: Pose, b: Pose, t: number): Pose => a.map(([x, y], i) => [x + (b[i][0] - x) * t, y + (b[i][1] - y) * t]);
const HALF = 12;

function Figure({ pose, color, width = 9, opacity = 1 }: { pose: Pose; color: string; width?: number; opacity?: number }) {
  const [hip, chest, face, knee, foot, elbow, hand] = pose.map(([x, y]) => `${x.toFixed(1)} ${(270 - y).toFixed(1)}`);
  const [cx, cy] = face.split(" ");
  return <g opacity={opacity} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none"><path d={`M${chest}L${hip}L${knee}L${foot}M${chest}L${elbow}L${hand}`} /><circle cx={cx} cy={cy} r={12} fill={color} strokeWidth={0} /></g>;
}

export default function InbetweenDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const head = usePlayhead(HALF * 2);
  const k = p.factor / 100;
  const average = blend(TAKE, LAND, 0.5);
  const middle = p.tool === "breakdown" ? blend(TAKE, LAND, k) : blend(AIR, average, p.tool === "relax" ? k : -k);
  const f = head.frame;
  const ease = (t: number) => t * t * (3 - 2 * t);
  const shown = f < HALF ? blend(TAKE, middle, ease(f / HALF)) : blend(middle, LAND, ease(f / HALF - 1));
  const note = p.tool === "push" ? k < 0.05 ? tr("Dáng trắng là key ở giữa do bạn vẽ. Push sẽ đẩy nó ra xa đường trung bình của hai key hai bên.", "The white pose is your middle key. Push moves it away from the average of its two neighbors.") : tr("Push: dáng đi xa mức trung bình nên cú nhảy cao và co chân mạnh hơn.", "Push: the pose moves away from the average, so the jump is higher and the tuck stronger.")
    : p.tool === "relax" ? k > 0.8 ? tr("Relax gần hết cỡ: key giữa trùng mức trung bình, nên cú nhảy chỉ còn là trượt ngang.", "Relax almost all the way: the middle key matches the average, so the jump is just a slide.") : tr("Relax: kéo dáng về mức trung bình nên cú nhảy dịu xuống.", "Relax: the pose moves toward the average, so the jump is calmer.")
      : k > 0.6 ? tr(`Breakdowner ${p.factor}%: dáng giữa nghiêng về key sau, nên nhân vật lao đi sớm rồi đáp chậm.`, `Breakdowner ${p.factor}%: the middle pose favors the next key, so the character rushes off and settles slowly.`)
        : k < 0.4 ? tr(`Breakdowner ${p.factor}%: dáng giữa còn gần key trước, nên khởi đầu chậm rồi vọt ở cuối.`, `Breakdowner ${p.factor}%: the middle pose stays near the previous key, so it starts slowly and shoots off at the end.`)
          : tr("Breakdowner 50%: đúng ở giữa, nhịp đều và hơi nhạt.", "Breakdowner 50%: exactly in between, even timing and a little bland.");
  return (
    <Frame
      title={tr("Một dáng ở giữa đổi cả cú nhảy", "One pose in the middle changes the whole jump")}
      note={note}
      params={params}
      onReset={head.reset}
      about={tr("Xanh dương là key trước, xanh lá là key sau, trắng là dáng đang sửa. Mô phỏng khái niệm, không phải Blender.", "Blue is the previous key, green the next, white the pose you edit. A concept simulation, not Blender.")}
      tasks={[
        { id: "push", label: tr("Cường điệu cú nhảy lên ít nhất 50% bằng Push", "Exaggerate the jump by at least 50% with Push"), now: p.tool === "push" && p.factor >= 50 },
        { id: "relax", label: tr("Dùng Relax để biến cú nhảy thành trượt ngang", "Use Relax to turn the jump into a slide"), now: p.tool === "relax" && p.factor >= 90 },
        { id: "break", label: tr("Tạo dáng chuyển tiếp nghiêng hẳn về key sau, để nhân vật lao đi sớm", "Make an in-between that clearly favors the next key, so the character rushes off"), now: p.tool === "breakdown" && p.factor >= 70 && p.factor < 100 },
      ]}
    >
      <svg viewBox="0 -96 620 396" className="block h-auto w-full bg-[#12151c]" role="img" aria-label={tr("Người que nhảy từ trái sang phải", "A stick figure jumping from left to right")}>
        <line x1={0} x2={620} y1={272} y2={272} stroke="#4a5468" strokeWidth={2} />
        <Figure pose={average} color="#8794ab" width={3} opacity={0.5} />
        <Figure pose={TAKE} color="#4b9dff" width={5} opacity={0.75} />
        <Figure pose={LAND} color="#8bdc3a" width={5} opacity={0.75} />
        <Figure pose={middle} color="#ffffff" width={5} opacity={head.playing ? 0.35 : 0.95} />
        {(head.playing || f > 0) && <Figure pose={shown} color="#ffa040" />}
      </svg>
      <Timeline head={head} keys={[0, HALF, HALF * 2]} />
      <Controls>
        <Seg label={tr("Công cụ In-Betweens", "In-Betweens tool")} value={p.tool} onChange={(v) => set({ tool: v as Tool, factor: v === "breakdown" ? 50 : 0 })} options={[["breakdown", "Breakdowner"], ["push", "Push"], ["relax", "Relax"]]} />
        <Range label={tr("Hệ số", "Factor")} hint={tr("rê chuột trái phải", "move the mouse sideways")} value={p.factor} min={0} max={100} step={5} unit="%" onChange={(factor) => set({ factor })} />
      </Controls>
    </Frame>
  );
}
