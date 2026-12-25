"use client";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { Button, Controls, Frame, Row, useParams } from "./kit";

/** Two drawings of a face, and the breakdown that is blended from them stroke by stroke. */
type P2 = [number, number];
type Flip = "none" | "flip" | "auto";
const START = { factor: 50, matched: false, flip: "none" as Flip };
const N = 32;
const line = (f: (t: number) => P2): P2[] => Array.from({ length: N }, (_, i) => f(i / (N - 1)));
const loop = (x: number, y: number, rx: number, ry: number) => line((t) => [x + rx * Math.sin(t * Math.PI * 2), y - ry * Math.cos(t * Math.PI * 2)]);
const COLORS = ["#1b1d26", "#2467c9", "#2467c9", "#c43d2e", "#2f8f2f"];
/** head, two eyes, mouth (left to right), tuft of hair */
const A = [loop(100, 120, 72, 80), loop(74, 100, 9, 12), loop(122, 100, 9, 12), line((t) => [66 + 68 * t, 148 + 20 * Math.sin(t * Math.PI)]), line((t) => [92 + 22 * Math.sin(t * 5), 42 - 34 * t])];
const B = [loop(112, 128, 66, 86), loop(104, 104, 12, 18), loop(152, 104, 9, 18), line((t) => [104 + 48 * t, 178 - 14 * Math.sin(t * Math.PI)]), line((t) => [104 + 40 * t, 43 - 26 * Math.sin(t * 2.6)])];
const DRAWN = B.map((s, i) => (i === 3 ? [...s].reverse() : s));
const d = (s: P2[]) => "M" + s.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");
const far = (a: P2[], b: P2[]) => Math.hypot(a[0][0] - b[0][0], a[0][1] - b[0][1]) + Math.hypot(a[N - 1][0] - b[N - 1][0], a[N - 1][1] - b[N - 1][1]);

export default function InterpolateDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const order = p.matched ? [0, 1, 2, 3, 4] : [0, 1, 2, 4, 3];
  const k = p.factor / 100;
  const mix = A.map((a, i) => {
    let b = DRAWN[order[i]];
    const back = [...b].reverse();
    if (p.flip === "flip" || (p.flip === "auto" && far(a, back) < far(a, b))) b = back;
    return a.map(([x, y], n): P2 => [x + (b[n][0] - x) * k, y + (b[n][1] - y) * k]);
  });
  const clean = p.matched && p.flip === "auto";
  const note = !p.matched ? tr("Key sau được vẽ tóc trước miệng. Blender ghép nét theo thứ tự vẽ, nên miệng biến thành tóc và ngược lại.", "On the second key the hair was drawn before the mouth. Blender pairs strokes by drawing order, so the mouth turns into hair and the other way round.")
    : p.flip === "none" ? tr("Thứ tự đã khớp, nhưng miệng ở key sau được vẽ từ phải sang trái. Hai đầu nét tráo nhau nên miệng co rúm ở giữa.", "The order matches, but the second mouth was drawn from right to left. Its ends swap sides, so the mouth shrinks in the middle.")
      : p.flip === "flip" ? tr("Flip đảo mọi nét: miệng đúng rồi, nhưng đầu, mắt và tóc vốn đang đúng lại hỏng.", "Flip reverses every stroke: the mouth is right, but the head, eyes and hair, which were fine, now break.")
        : k > 0.65 ? tr(`Breakdown ở ${p.factor}%: gần key sau hơn, nên mặt đổi nét nhanh rồi dừng êm.`, `A breakdown at ${p.factor}%: closer to the second key, so the face changes quickly and settles.`)
          : tr("Automatic đoán đúng hướng từng nét, khung giữa sạch sẽ mà không phải vẽ tay.", "Automatic finds the right direction for each stroke, so the in-between is clean with no hand drawing.");
  const face = (s: P2[][], x: number, o = 1) => <g transform={`translate(${x} 34)`} opacity={o} fill="none" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">{s.map((v, i) => <path key={i} d={d(v)} stroke={COLORS[i]} />)}</g>;
  const label = (s: P2[][], x: number, ids: number[]) => s.map((v, i) => { const [a, b] = v[[4, 16, 16, 16, N - 1][i]]; const [dx, dy] = [[20, -8], [0, 18], [0, 18], [0, -17], [20, 0]][i]; return <text key={i} x={x + a + dx} y={34 + b + dy + 6} fontSize={17} fontWeight={700} textAnchor="middle" fill={COLORS[i]}>{ids.indexOf(i) + 1}</text>; });
  return (
    <Frame
      title={tr("Để Blender vẽ khung ở giữa", "Let Blender draw the in-between")}
      note={note}
      params={params}
      about={tr("Số trên hình là thứ tự nét. Mô phỏng khái niệm, không phải Blender.", "The numbers show the order of the strokes. A concept simulation, not Blender.")}
      tasks={[
        { id: "order", label: tr("Cho miệng ghép với miệng, tóc ghép với tóc", "Pair the mouth with the mouth and the hair with the hair"), now: p.matched },
        { id: "flip", label: tr("Sửa cái miệng bị co rúm mà không làm hỏng nét khác", "Fix the shrunken mouth without breaking the rest"), now: clean },
        { id: "late", label: tr("Tạo một breakdown sạch, nghiêng về key sau", "Make a clean breakdown that favors the second key"), now: clean && p.factor >= 65 && p.factor <= 90 },
      ]}
    >
      <svg viewBox="0 0 680 290" className="block h-auto w-full bg-[#f4efe4]" role="img" aria-label={tr("Key trước, khung breakdown và key sau", "First key, breakdown and second key")}>
        <rect x={232} width={216} height={290} fill="#fffdf7" />
        {face(A, 12, 0.75)}{face(mix, 238)}{face(B, 454, 0.75)}
        {label(A, 12, [0, 1, 2, 3, 4])}{label(B, 454, order)}
        <g fontSize={15} fill="#4d5160" textAnchor="middle" fontWeight={600}><text x={112} y={279}>{tr("Khung 1", "Frame 1")}</text><text x={340} y={279}>Breakdown</text><text x={566} y={279}>{tr("Khung 9", "Frame 9")}</text></g>
      </svg>
      <Facts items={[[tr("Thứ tự ở khung 1", "Order on frame 1"), tr("miệng 4, tóc 5", "mouth 4, hair 5")], [tr("Thứ tự ở khung 9", "Order on frame 9"), p.matched ? tr("miệng 4, tóc 5", "mouth 4, hair 5") : tr("tóc 4, miệng 5", "hair 4, mouth 5")], [tr("Hướng vẽ miệng", "Mouth drawn"), tr("ngược nhau", "opposite ways")]]} />
      <Controls>
        <Range label={tr("Hệ số nội suy", "Interpolation factor")} hint="Ctrl E" value={p.factor} min={0} max={100} step={5} unit="%" onChange={(factor) => set({ factor })} />
        <div className="space-y-3">
          <Seg label="Flip Mode" value={p.flip} onChange={(v) => set({ flip: v as Flip })} options={[["none", "No Flip"], ["flip", "Flip"], ["auto", "Automatic"]]} />
          <Row label={tr("Nét ở khung 9", "Strokes on frame 9")}><Button on={p.matched} onClick={() => set((o) => ({ matched: !o.matched }))}>{p.matched ? tr("Trả lại thứ tự cũ", "Restore the old order") : tr("Xếp lại thứ tự cho khớp", "Reorder to match")}</Button></Row>
        </div>
      </Controls>
    </Frame>
  );
}
