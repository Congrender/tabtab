"use client";
import { useHub } from "@/hub/context";
import { Range, Seg } from "@/hub/sandbox";
import { Controls, Frame, Timeline, useParams, usePlayhead } from "./kit";

/** A few keys, and what fills the frames after them: Extrapolation, Cycles, Noise. */
type Subject = "fan" | "ball" | "camera";
type After = "constant" | "linear" | "repeat" | "offset" | "mirror";
const START = { subject: "fan" as Subject, after: "constant" as After, strength: 0, scale: 6 };
const LAST = 120;
const BASE = { fan: { span: 12, value: (t: number) => t * 90, slope: 90, end: 90 }, ball: { span: 20, value: (t: number) => 4 * t * (1 - t) * 2 + t * 0.8, slope: -7.2, end: 0.8 }, camera: { span: 20, value: () => 0, slope: 0, end: 0 } };
const rand = (i: number) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5; return (s - Math.floor(s)) * 2 - 1; };
const noise = (x: number) => { const i = Math.floor(x); const t = x - i; const u = t * t * (3 - 2 * t); return rand(i) * (1 - u) + rand(i + 1) * u; };

export default function CyclesDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const head = usePlayhead(LAST);
  const { span, value, slope, end } = BASE[p.subject];
  const at = (f: number) => {
    const n = Math.floor(f / span);
    const t = f / span - n;
    const clean = f <= span ? value(f / span) : p.after === "constant" ? end : p.after === "linear" ? end + slope * (f / span - 1) : p.after === "mirror" ? value(n % 2 ? 1 - t : t) : value(t) + (p.after === "offset" ? n * end : 0);
    return clean + p.strength * (p.subject === "fan" ? 40 : 1) * noise(f / p.scale);
  };
  const f = head.frame;
  const now = at(f);
  const unit = p.subject === "fan" ? 720 : 6;
  const X = (k: number) => 40 + (k / LAST) * 530;
  const Y = (v: number) => (p.subject === "camera" ? 120 - v * 50 : 205 - (v / unit) * 170);
  const line = (a: number, b: number) => `M${Array.from({ length: (b - a) * 2 + 1 }, (_, i) => a + i / 2).map((k) => `${X(k).toFixed(1)} ${Y(at(k)).toFixed(1)}`).join("L")}`;
  const names = { constant: "Constant", linear: "Linear", repeat: "Repeat Motion", offset: "Repeat with Offset", mirror: "Repeat Mirrored" };
  const spins = p.subject === "fan" && (p.after === "linear" || p.after === "offset");
  const hops = p.subject === "ball" && p.after === "offset";
  const note = p.subject === "camera" ? p.strength ? tr("Noise cộng số ngẫu nhiên lên đường cong phẳng. Scale nhỏ thì rung nhanh, Strength lớn thì rung mạnh. Key vẫn còn nguyên.", "Noise adds random values on top of the flat curve. A small Scale shakes fast, a large Strength shakes hard. The keys are untouched.") : tr("Camera đứng yên tuyệt đối trông rất máy móc. Thêm Noise để nó rung như cầm tay.", "A perfectly still camera looks mechanical. Add Noise so it shakes as if held by hand.")
    : p.after === "constant" ? tr("Constant: sau key cuối, giá trị đứng yên mãi. Đây là mặc định.", "Constant: after the last key the value never changes again. This is the default.")
      : p.after === "linear" ? p.subject === "fan" ? tr("Linear: đi tiếp mãi theo độ dốc ở key cuối, nên cánh quạt quay đều cả cảnh chỉ với 2 key.", "Linear: carry on along the slope at the last key, so the fan turns steadily all scene long with only 2 keys.") : tr("Linear đi tiếp theo độ dốc lúc chạm đất nên bóng chìm thẳng xuống sàn.", "Linear carries on along the slope at landing, so the ball sinks straight through the floor.")
        : p.after === "repeat" ? tr("Repeat Motion phát lại từ giá trị đầu, nên có cú giật về chỗ cũ sau mỗi vòng.", "Repeat Motion starts over from the first value, so it snaps back after every round.")
          : p.after === "mirror" ? tr("Repeat Mirrored: vòng chẵn phát ngược, nên đi rồi lại về, không giật.", "Repeat Mirrored: every second round plays backward, so it goes and returns without a snap.")
            : tr("Repeat with Offset: mỗi vòng bắt đầu từ chỗ vòng trước kết thúc, nên giá trị cộng dồn.", "Repeat with Offset: each round starts where the last one ended, so the value adds up.");
  return (
    <Frame
      title={tr("Vài key, chuyển động mãi mãi", "A few keys, endless motion")}
      note={note}
      params={params}
      onReset={head.reset}
      about={tr("Nét liền là đoạn có key, nét đứt là phần tự sinh ra. Mô phỏng khái niệm, không phải Blender.", "The solid part has keys, the dashed part is generated. A concept simulation, not Blender.")}
      tasks={[
        { id: "fan", label: tr("Cho cánh quạt quay mãi không giật", "Keep the fan turning forever without a snap"), now: spins && p.strength === 0 },
        { id: "ball", label: tr("Cho bóng nhảy từng bậc lên cầu thang", "Make the ball hop up the stairs step by step"), now: hops },
        { id: "camera", label: tr("Làm camera rung nhẹ như cầm tay mà không thêm key nào", "Make the camera shake gently, as if held by hand, without adding a key"), now: p.subject === "camera" && p.strength > 0 && p.strength <= 0.5 },
      ]}
    >
      <svg viewBox="0 0 600 420" className="block h-auto w-full bg-[#12151c]" role="img" aria-label={tr("Vật chuyển động và đường cong của nó", "The moving object and its curve")}>
        <defs><clipPath id="cyc-g"><rect x={40} y={20} width={530} height={200} /></clipPath><clipPath id="cyc-s"><rect y={230} width={600} height={190} /></clipPath></defs>
        <rect x={X(0)} y={20} width={X(span) - X(0)} height={200} fill="#ffa040" opacity={0.1} />
        {[0, 20, 40, 60, 80, 100, 120].map((k) => <line key={k} x1={X(k)} x2={X(k)} y1={20} y2={220} stroke="#262c39" />)}
        <g clipPath="url(#cyc-g)" fill="none" strokeWidth={2.5}><path d={line(span, LAST)} stroke="#ffa040" strokeDasharray="6 5" /><path d={line(0, span)} stroke="#ffa040" /></g>
        {p.subject !== "camera" && [0, span].map((k) => <circle key={k} cx={X(k)} cy={Y(at(k))} r={5} fill="#fff" />)}
        <line x1={X(f)} x2={X(f)} y1={20} y2={220} stroke="#4b9dff" strokeWidth={1.5} />
        <text x={46} y={36} fill="#c5cbd8" fontSize={12}>{{ fan: "Rotation", ball: "Location Z", camera: "Rotation Z" }[p.subject]}</text>
        <g clipPath="url(#cyc-s)">
          <rect y={230} width={600} height={190} fill="#0e1117" />
          {p.subject === "fan" && <g transform={`translate(300 322) rotate(${now})`}>{[0, 90, 180, 270].map((a) => <path key={a} transform={`rotate(${a})`} d="M0 0C10 -30 40 -50 26 -80C0 -84 -16 -40 0 0Z" fill={a ? "#8794ab" : "#ffa040"} />)}<circle r={11} fill="#d9dee8" /></g>}
          {p.subject === "ball" && <><path d={`M0 ${410}${Array.from({ length: 7 }, (_, i) => `H${70 + i * 80} V${410 - (i + 1) * 21}`).join("")}H600V420H0Z`} fill="#3a4252" /><circle cx={30 + (f / span) * 80} cy={396 - now * 26.5} r={14} fill="#ffa040" /></>}
          {p.subject === "camera" && <g transform={`rotate(${now * 5} 300 325)`}><rect x={-60} y={330} width={720} height={200} fill="#3b5547" /><rect x={-60} y={150} width={720} height={180} fill="#54729c" /><path d="M250 330V285L300 255L350 285V330Z" fill="#e3d7c1" /><path d="M240 290L300 248L360 290Z" fill="#b5553f" /><rect x={290} y={302} width={20} height={28} fill="#5b4433" /><path d="M440 330l26-66 26 66z M90 330l30-80 30 80z" fill="#2f4a3b" /></g>}
        </g>
      </svg>
      <Timeline head={head} keys={p.subject === "camera" ? [0] : [0, span]} />
      <Controls>
        <div className="space-y-3">
          <Seg label={tr("Vật", "Object")} value={p.subject} onChange={(v) => { set({ subject: v as Subject, after: "constant", strength: 0 }); head.reset(); }} options={[["fan", tr("Cánh quạt", "Fan")], ["ball", tr("Bóng", "Ball")], ["camera", "Camera"]]} />
          {p.subject !== "camera" && <Seg label="Extrapolation Mode" value={["constant", "linear"].includes(p.after) ? p.after : "cycles"} onChange={(v) => set({ after: v === "cycles" ? "repeat" : v as After })} options={[["constant", "Constant"], ["linear", "Linear"], ["cycles", "Make Cyclic"]]} />}
          {["repeat", "offset", "mirror"].includes(p.after) && <Seg label={tr("Modifier Cycles ‣ After", "Cycles modifier ‣ After")} value={p.after} onChange={(v) => set({ after: v as After })} options={(["repeat", "offset", "mirror"] as const).map((k) => [k, names[k]] as const)} />}
        </div>
        <div>
          <Range label="Strength" hint="Noise" value={p.strength} min={0} max={2} step={0.1} onChange={(strength) => set({ strength })} />
          <Range label="Scale" hint="Noise" value={p.scale} min={1} max={20} onChange={(scale) => set({ scale })} />
        </div>
      </Controls>
    </Frame>
  );
}
