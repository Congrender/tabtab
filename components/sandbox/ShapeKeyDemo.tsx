"use client";
import { useHub } from "@/hub/context";
import { Facts, Range } from "@/hub/sandbox";
import { Check, Controls, Frame, useParams } from "./kit";

/** A face whose vertices are moved by three relative shape keys. */
type P2 = [number, number];
type Name = "smile" | "wow" | "angry";
const START = { smile: 0, wow: 0, angry: 0, wide: false, shown: true };
const mouth = (up: boolean): P2[] => Array.from({ length: 9 }, (_, i): P2 => { const t = i / 8; return [230 + t * 140, 262 + (up ? -5 : 5) * Math.sin(Math.PI * t)]; });
/** Vertices in order: upper lip 0-8, lower lip 9-17, left brow 18-20, right brow 21-23, left eyelids 24-25, right eyelids 26-27. */
const BASIS: P2[] = [...mouth(true), ...mouth(false), [212, 128], [238, 120], [266, 126], [334, 126], [362, 120], [388, 128], [240, 146], [240, 178], [360, 146], [360, 178]];
const arc = (i: number) => (i % 9) / 4 - 1;
const KEYS: Record<Name, (p: P2, i: number) => P2> = {
  smile: (_, i) => (i < 18 ? [arc(i) * 22, -34 * arc(i) ** 2 + (i < 9 ? 10 : 20)] : i === 25 || i === 27 ? [0, -7] : [0, 0]),
  wow: (_, i) => (i < 18 ? [-arc(i) * 34, (i < 9 ? -16 : 34) * (1 - arc(i) ** 2)] : i < 24 ? [0, -20] : [0, i % 2 ? 6 : -9]),
  angry: (_, i) => (i < 18 ? [0, 24 * arc(i) ** 2 - 10] : i < 24 ? [[4, 14, 16, -16, -14, -4][i - 18], [-4, 10, 22, 22, 10, -4][i - 18]] : [0, i % 2 ? -5 : 8]),
};

export default function ShapeKeyDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const names = Object.keys(KEYS) as Name[];
  const shown = BASIS.map((v, i) => names.reduce<P2>(([x, y], k) => { const d = KEYS[k](v, i); return [x + d[0] * p[k], y + d[1] * p[k]]; }, v));
  const used = names.filter((k) => Math.abs(p[k]) > 0.04);
  const line = (a: number, b: number) => shown.slice(a, b).map((v) => v.map((x) => x.toFixed(1)).join(" "));
  const label = { smile: tr("Cười", "Smile"), wow: tr("Ngạc nhiên", "Surprised"), angry: tr("Giận", "Angry") };
  const [lo, hi] = p.wide ? [-1, 2] : [0, 1];
  const over = names.some((k) => p[k] > 1.2);
  const under = names.some((k) => p[k] < -0.2);
  const note = !used.length ? tr("Mọi Value bằng 0 nên bạn thấy Basis, hình gốc.", "Every Value is 0, so you see the Basis, the original shape.")
    : under ? tr("Value âm đẩy đỉnh theo chiều ngược lại. Cười âm thành mếu.", "A negative Value moves the vertices the opposite way. A negative Smile becomes a frown.")
      : over ? tr("Value trên 1 đi quá hình đã nặn, nên biểu cảm bị cường điệu. Quá tay thì đỉnh chồng lên nhau.", "A Value above 1 goes past the shape you sculpted, so the expression is exaggerated. Too much and vertices overlap.")
        : used.length > 1 ? tr(`${used.length} key cộng dồn: mỗi đỉnh dời một đoạn bằng tổng các độ lệch nhân với Value.`, `${used.length} keys add up: every vertex moves by the sum of the offsets, each multiplied by its Value.`)
          : tr(`Các đỉnh trượt thẳng từ Basis tới hình "${label[used[0]]}", đi được ${Math.round(p[used[0]] * 100)}% quãng đường.`, `The vertices slide in straight lines from the Basis to "${label[used[0]]}", ${Math.round(p[used[0]] * 100)}% of the way.`);
  return (
    <Frame
      title={tr("Trộn nét mặt bằng Shape Key", "Mix expressions with shape keys")}
      note={note}
      params={params}
      about={tr("Chấm cam là đỉnh, vạch mờ là đường đỉnh đã dời từ Basis. Mô phỏng khái niệm, không phải Blender.", "Orange dots are vertices, faint lines show how far they moved from the Basis. A concept simulation, not Blender.")}
      tasks={[
        { id: "mix", label: tr("Trộn hai key để ra nét vừa cười vừa ngạc nhiên", "Mix two keys into a happily surprised face"), now: p.smile >= 0.4 && p.wow >= 0.4 && Math.abs(p.angry) < 0.05 },
        { id: "over", label: tr("Cường điệu một nét mặt vượt quá hình đã nặn", "Exaggerate an expression beyond the shape that was sculpted"), now: over },
        { id: "sad", label: tr("Làm mặt mếu mà chỉ dùng key Cười", "Make a sad face using only the Smile key"), now: p.smile <= -0.5 && Math.abs(p.wow) < 0.05 && Math.abs(p.angry) < 0.05 },
      ]}
    >
      <svg viewBox="100 40 400 310" className="mx-auto block h-[270px] w-full bg-[#12151c] sm:h-[370px]" role="img" aria-label={tr("Khuôn mặt sau khi trộn", "The face after mixing")}>
        <path d="M300 60C390 60 426 122 422 196C418 280 364 336 300 336C236 336 182 280 178 196C174 122 210 60 300 60Z" fill="#d9a578" />
        {[24, 26].map((i) => { const [[x, a], [, b]] = [shown[i], shown[i + 1]]; const h = Math.max(1, (b - a) / 2); return <g key={i}><clipPath id={`sk-${i}`}><ellipse cx={x} cy={(a + b) / 2} rx={25} ry={h} /></clipPath><ellipse cx={x} cy={(a + b) / 2} rx={25} ry={h} fill="#fff" /><g clipPath={`url(#sk-${i})`}><circle cx={x} cy={162} r={11} fill="#33507c" /><circle cx={x} cy={162} r={5} fill="#0e1117" /></g></g>; })}
        <path d={`M${line(18, 21).join("L")}M${line(21, 24).join("L")}`} stroke="#4b3323" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M300 172C292 200 286 212 292 218C298 223 306 222 311 218" stroke="#b57f55" strokeWidth={5} fill="none" strokeLinecap="round" />
        <path d={`M${line(0, 9).join("L")}L${line(9, 18).reverse().join("L")}Z`} fill="#5a1f24" stroke="#b34c4c" strokeWidth={7} strokeLinejoin="round" />
        {p.shown && shown.map(([x, y], i) => <g key={i}><line x1={BASIS[i][0]} y1={BASIS[i][1]} x2={x} y2={y} stroke="#fff" strokeOpacity={0.6} /><circle cx={x} cy={y} r={3} fill="#ffa040" stroke="#12151c" /></g>)}
      </svg>
      <Facts items={[[tr("Số đỉnh", "Vertices"), String(BASIS.length)], [tr("Key đang tác động", "Keys in use"), `${used.length} / 3`], ["Range", `${lo} – ${hi}`]]} />
      <Controls>
        <div>{names.map((k) => <Range key={k} label={label[k]} hint="Value" value={p[k]} min={lo} max={hi} step={0.05} onChange={(v) => set({ [k]: v })} />)}</div>
        <div>
          <Check label="Range Min −1, Max 2" hint={tr("thay vì 0 và 1", "instead of 0 and 1")} value={p.wide} onChange={(wide) => set((o) => ({ wide, ...(wide ? {} : Object.fromEntries(names.map((k) => [k, Math.max(0, Math.min(1, o[k]))]))) }))} />
          <Check label={tr("Hiện đỉnh", "Show the vertices")} value={p.shown} onChange={(v) => set({ shown: v })} />
        </div>
      </Controls>
    </Frame>
  );
}
