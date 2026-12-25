"use client";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { Controls, Frame, Timeline, useParams, usePlayhead } from "./kit";

/** The same two keyframes at different frame rates. Frame numbers on screen start at 1. */
const START = { fps: 24, key: 25, end: 60 };

export default function FpsDemo() {
  const { tr, num } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const head = usePlayhead(p.end - 1, p.fps);
  const at = (f: number) => Math.min(1, f / (p.key - 1));
  const frame = Math.floor(head.frame);
  const x = (f: number) => 40 + 520 * at(f);
  const move = (p.key - 1) / p.fps;
  const total = p.end / p.fps;
  const cut = p.end < p.key;
  const two = (v: number) => num(Math.round(v * 100) / 100);
  const note = cut ? tr(`Cảnh dừng ở khung ${p.end}, trước key cuối, nên bóng không bao giờ tới đích.`, `The scene stops at frame ${p.end}, before the last key, so the ball never arrives.`)
    : p.fps <= 12 ? tr(`${p.fps} FPS: key vẫn ở khung ${p.key} nhưng mỗi khung ở lại lâu hơn, nên bóng đi chậm và giật từng nấc.`, `${p.fps} FPS: the key is still on frame ${p.key}, but each frame stays longer, so the ball is slow and jerky.`)
      : p.fps >= 60 ? tr(`60 FPS: rất mượt, nhưng cùng số khung thì hết nhanh hơn. Muốn giữ ${two(1)} giây phải dời key ra xa hơn.`, `60 FPS: very smooth, but the same number of frames is over sooner. To keep a move of ${two(1)} second, place the key farther along.`)
        : tr(`Bóng đi từ khung 1 tới khung ${p.key}. ${p.key - 1} khung chia ${p.fps} FPS bằng ${two(move)} giây.`, `The ball travels from frame 1 to frame ${p.key}. ${p.key - 1} frames divided by ${p.fps} FPS is ${two(move)} seconds.`);
  return (
    <Frame
      title={tr("Khung hình, FPS và giây", "Frames, FPS and seconds")}
      note={note}
      params={params}
      onReset={head.reset}
      about={tr("Mỗi vệt mờ là vị trí bóng ở một khung. Mô phỏng khái niệm, không phải Blender.", "Each faint ball is its place on one frame. A concept simulation, not Blender.")}
      tasks={[
        { id: "slow", label: tr("Làm bóng đi chậm bằng nửa lúc đầu mà không dời key", "Make the ball half as fast without moving the key"), now: p.fps === 12 && p.key === START.key },
        { id: "smooth", label: tr("Ở 60 FPS, dời key để bóng đi hết đúng 1 giây", "At 60 FPS, move the key so that the trip takes exactly 1 second"), now: p.fps === 60 && Math.abs(move - 1) < 0.02 },
        { id: "ten", label: tr("Làm một cảnh dài đúng 10 giây ở 24 FPS", "Make a scene of exactly 10 seconds at 24 FPS"), now: p.fps === 24 && p.end === 240 },
      ]}
    >
      <svg viewBox="0 0 600 170" className="block h-auto w-full bg-[#12151c]" role="img" aria-label={tr("Bóng lăn từ trái sang phải", "A ball rolling from left to right")}>
        <line x1={20} x2={580} y1={118} y2={118} stroke="#4a5468" strokeWidth={2} />
        {Array.from({ length: p.key }, (_, f) => <circle key={f} cx={x(f)} cy={100} r={18} fill="none" stroke={f > p.end - 1 ? "#ff5566" : "#8794ab"} strokeOpacity={p.key > 60 ? 0.18 : 0.4} />)}
        {[0, 1].map((k) => <g key={k}><path d={`M${k ? 560 : 40} 130l7 7-7 7-7-7z`} fill="#ffa040" /><text x={k ? 560 : 40} y={160} fill="#c5cbd8" fontSize={12} textAnchor="middle">{tr("Khung", "Frame")} {k ? p.key : 1}</text></g>)}
        <circle cx={x(frame)} cy={100} r={18} fill="#ffa040" />
        <text x={40} y={36} fill="#fff" fontSize={18} fontWeight={600}>{two(frame / p.fps)} s</text>
      </svg>
      <Timeline head={head} keys={[0, p.key - 1].filter((k) => k <= p.end - 1)} />
      <Facts items={[[tr("Bóng đi trong", "The trip takes"), `${two(move)} s`], [tr("Cả cảnh dài", "The scene lasts"), `${two(total)} s`], [tr("Mỗi khung ở lại", "Each frame stays"), `${Math.round(1000 / p.fps)} ms`]]} />
      <Controls>
        <Seg label="Frame Rate" value={String(p.fps)} onChange={(v) => set({ fps: +v })} options={["12", "24", "30", "60"].map((v) => [v, `${v} fps`] as const)} />
        <div>
          <Range label={tr("Key cuối ở khung", "Last key on frame")} value={p.key} min={5} max={121} onChange={(key) => set({ key })} />
          <Range label="End" hint="Frame Range" value={p.end} min={10} max={250} step={10} onChange={(end) => set({ end })} />
        </div>
      </Controls>
    </Frame>
  );
}
