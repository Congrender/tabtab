"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Pause, Play } from "lucide-react";
import { useHub } from "./context";
import { Interactive, Range, Seg, useOnScreen, useTasks } from "./sandbox";

/** Two keys and the curve between them. Time runs left to right; the dot below moves by the curve. */
export interface CurveNames {
  /** interpolation names exactly as the software shows them */
  linear: string;
  smooth: string;
  hold: string;
  /** frames per second used for playback */
  fps: number;
  software: string;
}

type Handle = [time: number, value: number];
type Curve = { a: Handle; b: Handle; hold?: boolean };
const PRESETS = {
  linear: { a: [0.33, 0.33], b: [0.67, 0.67] },
  smooth: { a: [0.42, 0], b: [0.58, 1] },
  over: { a: [0.3, 0], b: [0.55, 1.45] },
  hold: { a: [0.33, 0], b: [0.67, 1], hold: true },
} satisfies Record<string, Curve>;
type Preset = keyof typeof PRESETS;

const TRAVEL = 10;
const START = { length: 48, t: 0.35 };
const bezier = (p1: number, p2: number, s: number) => 3 * (1 - s) ** 2 * s * p1 + 3 * (1 - s) * s * s * p2 + s ** 3;
/** Value of the curve at time t, both 0..1: find the Bezier parameter whose time is t. */
function valueAt(c: Curve, t: number) {
  if (c.hold) return t >= 1 ? 1 : 0;
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (bezier(c.a[0], c.b[0], mid) < t) lo = mid;
    else hi = mid;
  }
  return bezier(c.a[1], c.b[1], (lo + hi) / 2);
}
const X = (t: number) => 40 + t * 400;
const Y = (v: number) => 210 - v * 140;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export default function MotionCurve({ names }: { names: CurveNames }) {
  const { lang, tr } = useHub();
  const box = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(box);
  const [curve, setCurve] = useState<Curve>(PRESETS.linear);
  const [length, setLength] = useState(START.length);
  const [t, setT] = useState(START.t);
  const [play, setPlay] = useState(false);
  const held = useRef<"a" | "b" | null>(null);
  const now = useRef(t);
  now.current = t;

  useEffect(() => {
    if (!play || !visible) return;
    const seconds = length / names.fps;
    const began = performance.now() - (now.current >= 1 ? 0 : now.current * seconds) * 1000;
    let id = requestAnimationFrame(function step(ms) {
      // Rest half a second at the end before starting again.
      setT(Math.min(1, (((ms - began) / 1000) % (seconds + 0.5)) / seconds));
      id = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(id);
  }, [play, visible, length, names.fps]);

  const preset = (Object.keys(PRESETS) as Preset[]).find((k) => PRESETS[k] === curve);
  const { a, b } = curve;
  const move = (k: "a" | "b", time: number, value: number) => setCurve((o) => ({ a: o.a, b: o.b, [k]: [clamp(time, 0, 1), clamp(value, -0.35, 1.5)] }));
  const samples = Array.from({ length: 101 }, (_, i) => valueAt(curve, i / 100));
  const flat = (v: number, key: number) => Math.abs(v - key) < 0.05;
  const early = valueAt(curve, 0.2);
  const late = 1 - valueAt(curve, 0.8);
  const overshoots = Math.max(...samples) > 1.05;
  const backs = Math.min(...samples) < -0.03;

  // Only a curve the learner shaped by hand counts, not a preset.
  const { items, reset } = useTasks([
    { id: "launch", label: tr("Kéo tay nắm để vật rời khóa đầu thật chậm, rồi tới khóa cuối khi đang chạy nhanh", "Drag the handles so the object leaves the first key slowly and is still fast at the last one"), now: !preset && early < 0.1 && early > -0.01 && late > 0.24 && !overshoots },
    { id: "wind", label: tr("Cho vật lùi lấy đà trước khi đi", "Make the object back up before it goes"), now: !preset && backs },
    { id: "over", label: tr("Cho vật vọt qua đích rồi lùi về đúng khóa cuối", "Make the object pass the target, then settle back on the last key"), now: !preset && overshoots },
  ]);

  const presetNotes: Record<Preset, string> = {
    linear: tr("Các vạch cách đều nhau, tức là tốc độ không đổi. Hợp với máy móc, băng chuyền; với vật có trọng lượng thì trông cứng.", "Even marks mean constant speed. Good for machines and conveyor belts; stiff for anything with weight."),
    smooth: tr("Hai tay nắm nằm ngang: vạch dày ở hai đầu và thưa ở giữa, tức là khởi hành êm rồi dừng êm.", "Both handles are level: marks are dense at the ends and sparse in the middle, so it starts and stops gently."),
    over: tr("Tay nắm kéo cao hơn khóa cuối, nên vật vượt qua đích rồi mới lùi về. Tạo cảm giác nảy, nhưng cũng là lỗi hay gặp khi không cố ý.", "The handle sits above the last key, so the object passes the target and comes back. Springy, but also a common accident."),
    hold: tr("Giá trị đứng yên rồi nhảy thẳng tới khóa sau. Dùng cho bật tắt đèn, đổi máy quay.", "The value waits, then jumps to the next key. Used for switching lights or cameras."),
  };
  const note = preset ? presetNotes[preset]
    : overshoots ? tr("Đường cong vượt lên trên khóa cuối, nên vật vọt qua đích rồi lùi về.", "The curve rises above the last key, so the object overshoots and comes back.")
      : backs ? tr("Đường cong chúc xuống dưới khóa đầu, nên vật lùi lấy đà trước khi đi.", "The curve dips below the first key, so the object backs up before going.")
        : flat(a[1], 0) && flat(b[1], 1) ? tr("Hai tay nắm nằm ngang: khởi hành êm, dừng êm. Tay nắm càng dài, đoạn chậm càng lâu.", "Both handles are level: gentle start and stop. Longer handles make the slow part last longer.")
          : tr("Chỗ đường cong dốc là lúc vật đi nhanh. Chỗ gần nằm ngang là lúc vật gần như đứng yên.", "Where the curve is steep, the object moves fast. Where it is nearly level, the object barely moves.");

  const toPoint = (e: PointerEvent<SVGSVGElement>) => new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM()!.inverse());
  const grab = (k: "a" | "b") => (e: PointerEvent<SVGElement>) => {
    held.current = k;
    setPlay(false);
    e.currentTarget.ownerSVGElement!.setPointerCapture(e.pointerId);
  };
  const line = curve.hold ? `M${X(0)},${Y(0)}H${X(1)}V${Y(1)}` : `M${X(0)},${Y(0)}C${X(a[0])},${Y(a[1])} ${X(b[0])},${Y(b[1])} ${X(1)},${Y(1)}`;
  const marks = Math.round(length / 2);
  const frame = 1 + Math.round(t * length);
  const position = (valueAt(curve, t) * TRAVEL).toFixed(1).replace(".", lang === "vi" ? "," : ".");
  const track = (y: number, f: (t: number) => number, color: string, name: string) => (
    <g>
      <text x="40" y={y - 17} fontSize="12" fill="#aab3c5">{name}</text>
      <line x1="40" x2="440" y1={y} y2={y} stroke="#2b3140" strokeWidth="2" />
      {Array.from({ length: marks + 1 }, (_, i) => {
        const x = X(f(i / marks));
        return <line key={i} x1={x} x2={x} y1={y - 8} y2={y + 8} stroke={color} strokeWidth="1.6" opacity=".55" />;
      })}
      <circle cx={X(f(t))} cy={y} r="11" fill={color} />
    </g>
  );

  return (
    <Interactive
      title={tr("Đường cong chuyển động", "Motion curve")}
      note={note}
      tasks={items}
      state={`${preset ?? tr("tự kéo", "hand-shaped")}, ${tr("tay nắm", "handles")} [${a.map((v) => v.toFixed(2))}] [${b.map((v) => v.toFixed(2))}], ${length} ${tr("khung", "frames")}`}
      about={tr(`Mỗi vạch cách nhau 2 khung hình, phát ở ${names.fps} khung/giây. Mô phỏng khái niệm, không phải ${names.software}.`, `Marks are 2 frames apart, played at ${names.fps} frames per second. A concept simulation, not ${names.software}.`)}
      onReset={() => { setPlay(false); setCurve(PRESETS.linear); setLength(START.length); setT(START.t); reset(); }}
    >
      <div ref={box} className="bg-[#12151c]">
        <svg
          viewBox="0 0 480 372"
          className="mx-auto block w-full max-w-[640px] touch-pan-y select-none"
          role="group"
          aria-label={tr("Đường cong và chuyển động", "Curve and motion")}
          onPointerMove={(e) => { if (!held.current) return; const p = toPoint(e); move(held.current, (p.x - 40) / 400, (210 - p.y) / 140); }}
          onPointerUp={() => (held.current = null)}
          onPointerCancel={() => (held.current = null)}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((k) => (
            <g key={k}>
              <line x1={X(k)} x2={X(k)} y1="6" y2="252" stroke="#232936" />
              <text x={X(k)} y="266" fontSize="11" textAnchor="middle" fill="#8992a6">{1 + Math.round(k * length)}</text>
            </g>
          ))}
          {[0, 1].map((k) => (
            <g key={k}>
              <line x1="40" x2="440" y1={Y(k)} y2={Y(k)} stroke="#2f3747" />
              <text x="30" y={Y(k) + 4} fontSize="11" textAnchor="end" fill="#8992a6">{k * TRAVEL}</text>
            </g>
          ))}
          <line x1={X(t)} x2={X(t)} y1="6" y2="252" stroke="#6ea0ff" strokeWidth="1.5" />
          <path d={line} fill="none" stroke="#ffc861" strokeWidth="3" />
          <circle cx={X(t)} cy={Y(valueAt(curve, t))} r="5" fill="#6ea0ff" />
          {!curve.hold && (["a", "b"] as const).map((k) => {
            const [time, value] = curve[k];
            const key = k === "a" ? 0 : 1;
            return (
              <g key={k}>
                <line x1={X(key)} y1={Y(key)} x2={X(time)} y2={Y(value)} stroke="#fff" strokeWidth="1.5" />
                <circle cx={X(time)} cy={Y(value)} r="22" fill="transparent" className="cursor-grab touch-none" onPointerDown={grab(k)} />
                <circle
                  data-handle={k}
                  cx={X(time)}
                  cy={Y(value)}
                  r="7"
                  fill="#12151c"
                  stroke="#fff"
                  strokeWidth="2.2"
                  className="cursor-grab touch-none outline-none focus-visible:stroke-[#6ea0ff]"
                  tabIndex={0}
                  role="slider"
                  aria-label={k === "a" ? tr("Tay nắm khóa đầu, dùng phím mũi tên", "First key handle, use the arrow keys") : tr("Tay nắm khóa cuối, dùng phím mũi tên", "Last key handle, use the arrow keys")}
                  aria-valuenow={Math.round(value * 100)}
                  aria-valuemin={-35}
                  aria-valuemax={150}
                  onPointerDown={grab(k)}
                  onKeyDown={(e) => {
                    const d = { ArrowLeft: [-0.04, 0], ArrowRight: [0.04, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] }[e.key];
                    if (!d) return;
                    e.preventDefault();
                    move(k, time + d[0], value + d[1]);
                  }}
                />
              </g>
            );
          })}
          {[0, 1].map((k) => <rect key={k} x={X(k) - 6} y={Y(k) - 6} width="12" height="12" fill="#ff8a5c" transform={`rotate(45 ${X(k)} ${Y(k)})`} />)}
          {track(302, (x) => valueAt(curve, x), "#ffc861", tr("Theo đường cong trên", "Following the curve"))}
          {track(350, (x) => x, "#7f8aa3", tr("Đi đều, để so sánh", "Constant speed, for comparison"))}
        </svg>
      </div>
      <div className="space-y-4 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => { if (!play && t >= 1) setT(0); setPlay(!play); }} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-hub bg-hub-accent px-4 text-sm font-semibold text-hub-on-accent">
            {play ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
            {play ? tr("Dừng", "Stop") : tr("Phát", "Play")}
          </button>
          <input type="range" min={0} max={1} step={0.005} value={t} aria-label={tr("Khung hiện tại", "Current frame")} onChange={(e) => { setPlay(false); setT(+e.target.value); }} className="h-8 grow basis-40 accent-hub-accent" />
          <span className="font-mono text-[13px]">{tr("khung", "frame")} {frame} · {tr("vị trí", "position")} {position}</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <Seg label={tr("Kiểu nội suy", "Interpolation")} options={[["linear", names.linear], ["smooth", names.smooth], ["over", tr("Vọt lố", "Overshoot")], ["hold", names.hold]]} value={preset ?? ""} onChange={(k) => setCurve(PRESETS[k as Preset])} />
          <Range label={tr("Khoảng cách khóa", "Key spacing")} hint={tr("khung hình", "frames")} value={length} min={12} max={96} step={4} onChange={setLength} />
        </div>
      </div>
    </Interactive>
  );
}
