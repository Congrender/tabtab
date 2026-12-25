"use client";
import { useHub } from "@/hub/context";
import { Range, Seg } from "@/hub/sandbox";
import { noise2 } from "@/lib/sandbox/noise";
import { Controls, Frame, Timeline, useParams, usePlayhead } from "./kit";

/** Build, Noise and Time Offset on the same small drawing of a sprout. */
type P2 = [number, number];
const START = { mod: "build" as "build" | "noise" | "time", mode: "seq" as "seq" | "con", way: "grow" as "grow" | "shrink" | "vanish", frames: 40, noise: 0, scale: 0.15, time: "regular" as "regular" | "reverse" | "ping", offset: 0 };
const LENGTH = 48;
const HOLD = 4;
const DRAWINGS = 5;
const N = 40;
/** The sprout at growth g, as ordered strokes: ground, stem, two leaves, flower. */
function sprout(g: number): { d: P2[]; color: string }[] {
  const top = 262 - 170 * g;
  const stem = (t: number): P2 => [320 + 16 * Math.sin(t * 3.2) * g, 262 + (top - 262) * t];
  const leaf = (side: number, t0: number, s: number): P2[] => { const [x, y] = stem(t0); return Array.from({ length: N }, (_, i) => { const a = (i / (N - 1)) * Math.PI * 2; return [x + side * s * (1 - Math.cos(a)) * 0.95, y - s * 0.42 * Math.sin(a) - s * 0.42 * (1 - Math.cos(a))]; }); };
  const [fx, fy] = stem(1);
  const r = 34 * Math.max(0.12, g * 1.5 - 0.5);
  return [
    { d: Array.from({ length: N }, (_, i): P2 => [170 + (i / (N - 1)) * 300, 264 + 5 * Math.sin(i * 0.5)]), color: "#8a5a34" },
    { d: Array.from({ length: N }, (_, i) => stem(i / (N - 1))), color: "#2f8f2f" },
    { d: leaf(-1, 0.42, 46 * g), color: "#2f8f2f" },
    { d: leaf(1, 0.62, 38 * g), color: "#2f8f2f" },
    { d: Array.from({ length: N * 3 }, (_, i): P2 => { const a = (i / (N * 3 - 1)) * Math.PI * 2; const q = r * (0.75 + 0.3 * Math.cos(a * 6)); return [fx + q * Math.sin(a), fy - q * Math.cos(a)]; }), color: "#c43d2e" },
  ];
}

export default function GpModifiersDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const head = usePlayhead(LENGTH, 12);
  const f = Math.min(LENGTH - 1, Math.floor(head.frame));
  const drawing = () => {
    const span = DRAWINGS * HOLD;
    const x = f + p.offset;
    if (p.time === "ping") { const t = Math.floor(x / HOLD) % (DRAWINGS * 2 - 2); return t < DRAWINGS ? t : DRAWINGS * 2 - 2 - t; }
    const t = Math.floor((x % span) / HOLD);
    return p.time === "reverse" ? DRAWINGS - 1 - t : t;
  };
  const shown = p.mod === "time" ? drawing() : DRAWINGS - 1;
  let strokes = sprout(0.2 + (0.8 * shown) / (DRAWINGS - 1));
  if (p.mod === "build") {
    const done = Math.min(1, f / p.frames);
    const visible = p.way === "grow" ? done : 1 - done;
    const total = strokes.reduce((s, q) => s + q.d.length, 0);
    let before = 0;
    strokes = strokes.map((s) => {
      const n = s.d.length;
      // Vanish removes from the beginning, the other two keep the beginning.
      const from = p.way === "vanish" ? total - visible * total : 0;
      const keep = p.mode === "con" ? visible * n : p.way === "vanish" ? before + n - from : visible * total - before;
      before += n;
      const k = Math.max(0, Math.min(n, Math.round(keep)));
      return { ...s, d: p.way === "vanish" ? s.d.slice(n - k) : s.d.slice(0, k) };
    });
  }
  if (p.mod === "noise") strokes = strokes.map((s, k) => ({ ...s, d: s.d.map(([x, y], i): P2 => { const step = Math.floor(f / 3) * 7.3 + k * 31; const z = i * (0.05 + p.scale * 0.9); return [x + (noise2(z, step, 1) * 2 - 1) * p.noise * 34, y + (noise2(z, step, 2) * 2 - 1) * p.noise * 34]; }) }));
  const together = p.mode === "con";
  const note = p.mod === "build" ? p.way !== "grow" ? p.way === "shrink" ? tr("Shrink: nét bị xóa dần từ cuối về đầu, như tua ngược lúc vẽ.", "Shrink: strokes are erased from the end backward, like rewinding the drawing.") : tr("Vanish: nét biến mất từ đầu nét, theo đúng chiều đã vẽ.", "Vanish: strokes disappear from their beginning, in the direction they were drawn.")
    : together ? tr("Concurrent: mọi nét mọc cùng lúc và xong cùng lúc.", "Concurrent: all strokes grow at the same time and finish together.") : tr("Sequential: từng nét một theo thứ tự đã vẽ, như đang xem ai đó vẽ. Bấm phát để xem.", "Sequential: one stroke after another in drawing order, like watching someone draw. Press play.")
    : p.mod === "noise" ? p.noise === 0 ? tr("Noise đang bằng 0. Tăng Position rồi bấm phát.", "Noise is at 0. Raise Position and press play.") : p.noise > 0.4 ? tr("Rung quá mạnh: hình vỡ và khó nhận ra.", "Too much: the drawing falls apart and is hard to read.") : tr("Nét nhún nhẹ qua từng khung dù chỉ có một bản vẽ. Đó là kiểu boiling line.", "The lines wobble from frame to frame although there is only one drawing. That is the boiling line look.")
      : p.time === "regular" ? tr("Regular: năm bản vẽ lặp lại. Hết bản cuối là giật về bản đầu.", "Regular: the five drawings repeat. After the last one it jumps back to the first.") : p.time === "reverse" ? tr("Reverse: chạy ngược, hoa thụt vào đất rồi giật lại từ đầu.", "Reverse: it plays backward; the flower sinks into the ground, then jumps back.") : tr("Ping Pong: tiến rồi lùi, nên vòng lặp không còn cú giật nào.", "Ping Pong: forward, then backward, so the loop has no jump at all.");
  return (
    <Frame
      title={tr("Ba modifier, không vẽ thêm nét nào", "Three modifiers, not a single new stroke")}
      note={note}
      params={params}
      onReset={() => head.seek(0)}
      about={tr("Mỗi lần xem riêng một modifier. Mô phỏng khái niệm, không phải Blender.", "You look at one modifier at a time. A concept simulation, not Blender.")}
      tasks={[
        { id: "build", label: tr("Cho mọi nét mọc ra cùng lúc và xong trước khung 20", "Let all strokes grow at once and finish before frame 20"), now: p.mod === "build" && together && p.way === "grow" && p.frames < 20 },
        { id: "boil", label: tr("Làm nét rung nhẹ mà bông hoa vẫn rõ", "Make the lines wobble gently with the flower still readable"), now: p.mod === "noise" && p.noise >= 0.05 && p.noise <= 0.3 },
        { id: "loop", label: tr("Lặp đoạn hoa mọc mà không có cú giật", "Loop the growing flower without a jump"), now: p.mod === "time" && p.time === "ping" },
      ]}
    >
      <svg viewBox="60 20 520 270" className="block h-auto w-full bg-[#f4efe4]" role="img" aria-label={tr("Bông hoa vẽ tay", "A hand-drawn flower")}>
        {strokes.map((s, i) => s.d.length > 1 && <polyline key={i} points={s.d.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")} fill="none" stroke={s.color} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />)}
      </svg>
      <Timeline head={head} keys={p.mod === "time" ? [0, 1, 2, 3, 4].map((i) => i * HOLD) : [0]} />
      <Controls>
        <Seg label={tr("Modifier đang bật", "Active modifier")} value={p.mod} onChange={(v) => set({ mod: v as "build" })} options={[["build", "Build"], ["noise", "Noise"], ["time", "Time Offset"]]} />
        <div className="space-y-3">
          {p.mod === "build" && <><Seg label="Mode" value={p.mode} onChange={(v) => set({ mode: v as "seq" })} options={[["seq", "Sequential"], ["con", "Concurrent"]]} /><Seg label="Transition" value={p.way} onChange={(v) => set({ way: v as "grow" })} options={[["grow", "Grow"], ["shrink", "Shrink"], ["vanish", "Vanish"]]} /><Range label="Frames" value={p.frames} min={6} max={46} step={2} onChange={(frames) => set({ frames })} /></>}
          {p.mod === "noise" && <><Range label="Position" value={p.noise} min={0} max={1} step={0.05} onChange={(noise) => set({ noise })} /><Range label="Noise Scale" value={p.scale} min={0} max={1} step={0.05} onChange={(scale) => set({ scale })} /></>}
          {p.mod === "time" && <><Seg label="Mode" value={p.time} onChange={(v) => set({ time: v as "regular" })} options={[["regular", "Regular"], ["reverse", "Reverse"], ["ping", "Ping Pong"]]} /><Range label="Frame Offset" value={p.offset} min={0} max={20} step={1} onChange={(offset) => set({ offset })} /></>}
        </div>
      </Controls>
    </Frame>
  );
}
