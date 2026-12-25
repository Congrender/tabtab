"use client";
import { useHub } from "@/hub/context";
import { Range } from "@/hub/sandbox";
import { Check, Controls, Frame, Knob, Timeline, useParams, usePlayhead } from "./kit";

/** Six drawings of a looping flight. Two are in the wrong place; onion skins show where they belong. */
type P2 = [number, number];
const HOLD = 4;
const N = 6;
const ideal = (i: number): P2 => { const a = (i / N) * Math.PI * 2 - Math.PI * 0.8; return [320 + 205 * Math.cos(a), 165 + 92 * Math.sin(a)]; };
const START = { onion: false, before: 1, after: 1, fade: true, first: false, at: Array.from({ length: N }, (_, i): P2 => (i === 2 ? [330, 215] : i === 5 ? [330, 120] : ideal(i))) };
const off = (at: P2[], i: number) => Math.hypot(at[i][0] - ideal(i)[0], at[i][1] - ideal(i)[1]);

function Bee({ at, i, color, opacity = 1 }: { at: P2; i: number; color?: string; opacity?: number }) {
  const wing = i % 2 ? -34 : -14;
  const ink = color ?? "#1b1d26";
  return (
    <g transform={`translate(${at[0]} ${at[1]}) scale(${i < 3 ? -1 : 1} 1)`} opacity={opacity} fill={color ? "none" : undefined} stroke={ink} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none">
      <path d={`M-4 -16C-26 ${wing - 14} -34 ${wing} -8 -14M6 -16C8 ${wing - 22} 30 ${wing - 8} 10 -14`} fill={color ? "none" : "#d9f0ff"} />
      <ellipse rx={27} ry={18} fill={color ? "none" : "#ffc933"} />
      <path d="M-8 -17V17M6 -17V17M27 0L36 0" />
      <circle cx={-17} cy={-4} r={2} fill={ink} />
    </g>
  );
}

export default function OnionDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const head = usePlayhead(N * HOLD, 12);
  const now = Math.min(N - 1, Math.floor(head.frame / HOLD));
  const move = (to: P2) => set((o) => ({ at: o.at.map((v, i) => (i === now ? [Math.max(40, Math.min(600, to[0])), Math.max(45, Math.min(290, to[1]))] : v)) }));
  const [good3, good6] = [off(p.at, 2) < 36, off(p.at, 5) < 36];
  const skins = p.onion && !head.playing ? Array.from({ length: N }, (_, i) => i).filter((i) => i !== now && ((i < now && now - i <= p.before) || (i > now && i - now <= p.after) || (p.first && i === 0))) : [];
  const note = head.playing ? good3 && good6 ? tr("Ong bay đều một vòng và khép kín.", "The bee flies one even loop and closes it.") : tr("Khi phát, onion skin tự ẩn. Ong giật ở các bản vẽ đặt sai chỗ.", "Onion skins hide while playing. The bee jerks at the drawings that are out of place.")
    : !p.onion ? tr("Không có onion skin thì chỉ thấy bản vẽ hiện tại. Bấm phát để thấy ong bị giật ở đâu.", "Without onion skins you only see the current drawing. Press play to see where the bee jerks.")
      : now === 5 && !p.first ? tr("Đây là bản vẽ cuối nên không có bản nào sau nó. Bật Show Start Frame để thấy bản đầu, nơi vòng lặp quay về.", "This is the last drawing, so there is none after it. Turn on Show Start Frame to see the first one, where the loop returns.")
        : off(p.at, now) > 36 ? tr("Bản vẽ này lệch khỏi đường bay. Kéo ong tới khoảng giữa bóng xanh lá (trước) và xanh dương (sau).", "This drawing is off the path. Drag the bee to about halfway between the green (before) and blue (after) ghosts.")
          : tr("Xanh lá là bản vẽ trước, xanh dương là bản vẽ sau. Bản này đã nằm đúng giữa đường bay.", "Green ghosts come before, blue ones after. This drawing sits nicely on the path.");
  return (
    <Frame
      title={tr("Tìm bản vẽ đặt sai chỗ", "Find the drawings that are out of place")}
      note={note}
      params={params}
      onReset={head.reset}
      about={tr("Mỗi keyframe giữ một bản vẽ trong bốn khung. Mô phỏng khái niệm, không phải Blender.", "Each keyframe holds one drawing for four frames. A concept simulation, not Blender.")}
      tasks={[
        { id: "onion", label: tr("Xem cùng lúc hai bản vẽ trước và hai bản vẽ sau", "See two drawings before and two after at once"), now: p.onion && p.before >= 2 && p.after >= 2 && now >= 2 && now <= 3 },
        { id: "third", label: tr("Kéo ong ở khung 9 về đúng đường bay", "Drag the bee on frame 9 back onto its path"), now: p.onion && good3 },
        { id: "loop", label: tr("Sửa bản vẽ cuối để nối khít về bản đầu", "Fix the last drawing so that it leads back to the first"), now: p.onion && p.first && good6 },
      ]}
    >
      <svg viewBox="0 0 640 330" className="block h-auto w-full bg-[#f4efe4]" role="img" aria-label={tr("Con ong bay vòng", "A bee flying in a loop")}>
        <path d="M0 306C120 292 260 316 400 302S560 296 640 306V330H0Z" fill="#c5dba4" />
        {skins.map((i) => { const far = i === 0 && now - i > p.before ? 1 : Math.abs(i - now); return <Bee key={i} at={p.at[i]} i={i} color={i < now ? "#2f8f2f" : "#2467c9"} opacity={p.fade ? 0.85 / far : 0.7} />; })}
        {!head.playing && <Knob at={p.at[now]} size={16} step={8} color="#ffc933" label={tr("Dời bản vẽ hiện tại", "Move the current drawing")} onMove={move} />}
        <Bee at={p.at[now]} i={now} />
      </svg>
      <Timeline head={head} keys={Array.from({ length: N }, (_, i) => i * HOLD)} />
      <Controls>
        <div className="space-y-3">
          <Check label="Onion Skinning" value={p.onion} onChange={(onion) => set({ onion })} />
          <Check label="Show Start Frame" value={p.first} onChange={(first) => set({ first })} />
          <Check label="Fade" hint={tr("bản xa nhạt dần", "distant ones get fainter")} value={p.fade} onChange={(fade) => set({ fade })} />
        </div>
        <div className="space-y-2">
          <Range label="Keyframes Before" value={p.before} min={0} max={5} step={1} onChange={(before) => set({ before })} />
          <Range label="Keyframes After" value={p.after} min={0} max={5} step={1} onChange={(after) => set({ after })} />
        </div>
      </Controls>
    </Frame>
  );
}
