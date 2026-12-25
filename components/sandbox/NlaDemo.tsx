"use client";
import { useHub } from "@/hub/context";
import { Range, Seg } from "@/hub/sandbox";
import { Controls, Frame, Timeline, useParams, usePlayhead } from "./kit";

/** Two Actions for one arm, stacked as strips on NLA tracks. Values are the angle of the arm in degrees. */
const START = { start: 30, blendIn: 0, blendOut: 0, influence: 1, add: false, top: true };
const LAST = 96, LENGTH = 40;
const walk = (f: number) => 28 * Math.sin((f / 24) * Math.PI * 2);
const wave = (f: number) => 140 + 22 * Math.sin((f / 10) * Math.PI * 2);

export default function NlaDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const head = usePlayhead(LAST);
  const weight = (f: number) => {
    const t = f - p.start;
    if (t < 0 || t > LENGTH) return 0;
    return p.influence * Math.min(1, p.blendIn ? t / p.blendIn : 1, p.blendOut ? (LENGTH - t) / p.blendOut : 1);
  };
  const at = (f: number) => (!p.top ? walk(f) : p.add ? walk(f) + weight(f) * wave(f - p.start) : walk(f) * (1 - weight(f)) + weight(f) * wave(f - p.start));
  const f = head.frame;
  const now = at(f);
  const X = (k: number) => 90 + (k / LAST) * 480;
  const Y = (v: number) => 385 - v * 0.42;
  const samples = Array.from({ length: LAST * 2 + 1 }, (_, i) => at(i / 2));
  const jump = Math.max(...samples.slice(1).map((v, i) => Math.abs(v - samples[i])));
  const smooth = jump < 14;
  const note = !p.top ? tr("Track trên cùng thắng. Strip Đi bộ dài hết cảnh và đang ở trên nên che mất Vẫy tay.", "The top track wins. The Walk strip covers the whole scene and now sits on top, so it hides Wave.")
    : p.influence === 0 ? tr("Influence 0: strip vẫn ở đó nhưng không có tác dụng gì.", "Influence 0: the strip is still there but does nothing.")
      : !smooth ? tr("Đầu hoặc cuối strip Vẫy tay bị giật: cánh tay nhảy ngay sang góc khác. Tăng Blend In và Blend Out.", "The arm snaps where the Wave strip starts or ends. Raise Blend In and Blend Out.")
        : p.add ? tr("Add: góc của Vẫy tay được cộng vào Đi bộ, nên nhịp đánh tay vẫn còn trong lúc vẫy.", "Add: the wave is added to the walk, so the swing of the arm stays visible while waving.")
          : p.influence <= 0.6 ? tr(`Influence ${p.influence}: hai động tác trộn nhau nên tay chỉ giơ lưng chừng.`, `Influence ${p.influence}: the two actions mix, so the arm is only half raised.`)
            : tr("Blend In và Blend Out trộn dần từ Đi bộ sang Vẫy tay rồi trở lại, nên không còn chỗ giật.", "Blend In and Blend Out fade from Walk to Wave and back, so nothing snaps.");
  const rad = ((now - 90) * Math.PI) / 180;
  const hand = [300 + 66 * Math.cos(rad), 92 - 66 * Math.sin(rad)];
  const body = 4 * Math.abs(Math.sin((f / 24) * Math.PI * 2));
  const leg = 26 * Math.sin((f / 24) * Math.PI * 2);
  const s = X(p.start), e = X(Math.min(LAST, p.start + LENGTH));
  const rows = p.top ? [236, 270] : [270, 236];
  return (
    <Frame
      title={tr("Ghép hai động tác bằng NLA", "Combine two actions in the NLA")}
      note={note}
      params={params}
      onReset={head.reset}
      about={tr("Đường dưới cùng là góc cánh tay sau khi trộn. Mô phỏng khái niệm, không phải Blender.", "The lowest line is the angle of the arm after mixing. A concept simulation, not Blender.")}
      tasks={[
        { id: "blend", label: tr("Cho nhân vật giơ tay vẫy rồi hạ xuống mà không giật", "Make the character raise the arm, wave and lower it without a snap"), now: p.top && smooth && p.influence >= 0.9 && !p.add },
        { id: "half", label: tr("Trộn để tay chỉ giơ khoảng nửa chừng", "Mix the two so that the arm is only about half raised"), now: p.top && p.influence >= 0.4 && p.influence <= 0.6 },
        { id: "hide", label: tr("Làm Vẫy tay biến mất chỉ bằng cách đổi thứ tự track", "Make Wave disappear only by changing the track order"), now: !p.top },
      ]}
    >
      <svg viewBox="0 0 600 420" className="block h-auto w-full bg-[#12151c]" role="img" aria-label={tr("Nhân vật, các strip và góc cánh tay", "The character, the strips and the arm angle")}>
        <g transform={`translate(0 ${-body})`} stroke="#8794ab" strokeWidth={13} strokeLinecap="round" fill="none">
          <path d={`M300 145L${300 + leg} ${206 + body}M300 145L${300 - leg} ${206 + body}`} strokeWidth={11} />
          <path d="M300 92V145" strokeWidth={24} /><circle cx={300} cy={56} r={17} fill="#8794ab" strokeWidth={0} />
          <path d={`M300 92L${hand[0]} ${hand[1]}`} stroke="#ffa040" /><circle cx={hand[0]} cy={hand[1]} r={9} fill="#ffa040" strokeWidth={0} />
        </g>
        <rect x={0} y={222} width={600} height={198} fill="#171b24" />
        {rows.map((_, i) => <text key={i} x={12} y={236 + i * 34 + 18} fill="#8d96a8" fontSize={12}>{tr("Track", "Track")} {2 - i}</text>)}
        <rect x={X(0)} y={rows[1]} width={480} height={28} rx={4} fill="#33507c" /><text x={X(0) + 10} y={rows[1] + 18} fill="#fff" fontSize={12}>{tr("Đi bộ", "Walk")}</text>
        <path d={`M${s} ${rows[0] + 28}L${s + p.blendIn * 5} ${rows[0]}H${e - p.blendOut * 5}L${e} ${rows[0] + 28}Z`} fill="#ffa040" fillOpacity={0.35 + 0.6 * p.influence} /><rect x={s} y={rows[0]} width={e - s} height={28} rx={3} fill="none" stroke="#ffa040" />
        <text x={(s + e) / 2} y={rows[0] + 18} fill="#fff" fontSize={12} textAnchor="middle" fontWeight={600}>{tr("Vẫy tay", "Wave")}</text>
        <path d={`M${samples.map((v, i) => `${X(i / 2).toFixed(1)} ${Y(v).toFixed(1)}`).join("L")}`} fill="none" stroke="#ffd166" strokeWidth={2.5} />
        <text x={12} y={370} fill="#8d96a8" fontSize={12}>{tr("Góc tay", "Arm angle")}</text>
        <line x1={X(f)} x2={X(f)} y1={226} y2={416} stroke="#4b9dff" strokeWidth={2} />
      </svg>
      <Timeline head={head} />
      <Controls>
        <div className="space-y-3">
          <Range label="Start" hint={tr("strip Vẫy tay", "Wave strip")} value={p.start} min={4} max={52} step={2} onChange={(start) => set({ start })} />
          <Seg label="Blending" value={p.add ? "add" : "replace"} onChange={(v) => set({ add: v === "add" })} options={[["replace", "Replace"], ["add", "Add"]]} />
          <Seg label={tr("Track trên cùng", "Top track")} value={p.top ? "wave" : "walk"} onChange={(v) => set({ top: v === "wave" })} options={[["wave", tr("Vẫy tay", "Wave")], ["walk", tr("Đi bộ", "Walk")]]} />
        </div>
        <div>
          <Range label="Blend In" value={p.blendIn} min={0} max={20} onChange={(blendIn) => set({ blendIn })} />
          <Range label="Blend Out" value={p.blendOut} min={0} max={20} onChange={(blendOut) => set({ blendOut })} />
          <Range label="Influence" value={p.influence} min={0} max={1} step={0.1} onChange={(influence) => set({ influence })} />
        </div>
      </Controls>
    </Frame>
  );
}
