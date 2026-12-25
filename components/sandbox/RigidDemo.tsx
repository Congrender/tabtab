"use client";
import { useMemo } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { box2, round2, simulate, type Body } from "@/lib/sandbox/rigid";
import { Controls, Frame, Timeline, useParams, usePlayhead } from "./kit";

/** A ball rolls down a plank into a stack of bricks. */
const START = { mass: 0.3, friction: 0.5, bounce: 0, active: false };
const FRAMES = 96, BRICKS = 5;
const [PLANK, BALL, BRICK] = [box2(3.4, 0.16), round2(0.3), box2(0.55, 0.4)];

export default function RigidDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const head = usePlayhead(FRAMES);
  const track = useMemo(() => {
    const make = (shape: Body["shape"], at: [number, number], angle: number, mass: number, active: boolean): Body => ({ shape, at, angle, mass, active, friction: p.friction, bounce: p.bounce });
    return simulate([make(box2(24, 1), [0, -0.5], 0, 1, false), make(PLANK, [-2.2, 1.35], -0.5, 2, p.active), make(BALL, [-3.25, 2.35], 0, p.mass, true), ...Array.from({ length: BRICKS }, (_, i) => make(BRICK, [1.3, 0.2 + i * 0.4], 0, 1, true))], FRAMES);
  }, [p]);
  const f = Math.floor(head.frame);
  const now = track[f];
  const seen = f >= 60;
  const moved = now.slice(3).filter((b, i) => Math.hypot(b[0] - 1.3, b[1] - 0.2 - i * 0.4) > 0.25).length;
  const fell = now.slice(3).filter((b, i) => i > 0 && b[1] < 0.2 + i * 0.4 - 0.25).length;
  // Highest point after the first touch of the floor.
  const landed = track.findIndex((t) => t[2][1] < 0.34);
  const hop = landed < 0 ? 0 : Math.max(0, ...track.slice(landed, f + 1).map((t) => t[2][1] - 0.3));
  const place = ([x, y, a]: number[]) => `translate(${x} ${-y}) rotate(${(-a * 180) / Math.PI})`;
  const poly = (s: Body["shape"]) => s.map(([x, y]) => `${x},${-y}`).join(" ");
  const note = f < 8 ? tr("Bấm phát. Ván dốc và sàn là Passive nên đứng yên làm vật cản; bóng và gạch là Active.", "Press play. The plank and the floor are Passive, so they stay put as obstacles; the ball and the bricks are Active.")
    : p.active ? tr("Ván dốc giờ là Active nên nó cũng rơi. Vật cản phải là Passive.", "The plank is Active now, so it falls too. Obstacles have to be Passive.")
      : p.bounce >= 0.7 ? tr("Bounciness cao: bóng nảy lại sau mỗi lần chạm. Blender nhân Bounciness của cả hai vật, nên sàn cũng phải có.", "High Bounciness: the ball springs back after every touch. Blender multiplies the values of both objects, so the floor needs some too.")
        : seen && p.friction <= 0.1 ? tr("Gần như không ma sát: gạch trượt trên nhau và trên sàn như trên băng.", "Almost no friction: the bricks slide over each other and the floor as if on ice.")
          : seen && fell < 3 ? tr(`Bóng ${p.mass} kg quá nhẹ so với gạch 1 kg, nên chồng gạch hầu như không nhúc nhích.`, `A ball of ${p.mass} kg is too light for bricks of 1 kg, so the stack hardly moves.`)
            : seen ? tr(`Bóng ${p.mass} kg húc đổ chồng gạch. Mass không làm bóng rơi nhanh hơn, chỉ làm nó khó bị cản hơn.`, `The ${p.mass} kg ball knocks the stack over. Mass does not make it fall faster, only harder to stop.`)
              : tr("Đang mô phỏng: mỗi khung được tính từ khung trước.", "Simulating: every frame is worked out from the one before.");
  return (
    <Frame
      title={tr("Bóng, ván dốc và chồng gạch", "A ball, a plank and a stack of bricks")}
      note={note}
      params={params}
      onReset={head.reset}
      about={tr("Mô phỏng 2D rút gọn chạy trong trình duyệt, không phải Blender. Friction và Bounciness áp cho mọi vật.", "A simplified 2D simulation in your browser, not Blender. Friction and Bounciness apply to every object.")}
      tasks={[
        { id: "crash", label: tr("Húc cho ít nhất 3 viên gạch rơi xuống, vẫn dùng ván dốc", "Knock at least 3 bricks down, still using the plank"), now: seen && fell >= 3 && !p.active },
        { id: "bounce", label: tr("Làm bóng nảy lên cao hơn 0.3 m sau khi chạm sàn", "Make the ball bounce higher than 0.3 m after it hits the floor"), now: hop > 0.3 && !p.active && f > landed },
        { id: "active", label: tr("Đổi ván dốc sang Active và xem chuyện gì xảy ra", "Set the plank to Active and see what happens"), now: p.active && f >= 16 },
      ]}
    >
      <svg viewBox="-4.2 -3 8.4 3.6" className="block h-auto w-full bg-[#12151c]" role="img" aria-label={tr("Cảnh mô phỏng", "The simulated scene")}>
        <rect x={-6} y={0} width={14} height={2} fill="#262c39" /><line x1={-6} x2={8} stroke="#5f6b82" strokeWidth={0.02} />
        <polygon points={poly(PLANK)} transform={place(now[1])} fill={p.active ? "#ffa040" : "#5f6b82"} />
        {now.slice(3).map((b, i) => <polygon key={i} points={poly(BRICK)} transform={place(b)} fill={i % 2 ? "#c9694c" : "#b75a40"} stroke="#12151c" strokeWidth={0.02} />)}
        <g transform={place(now[2])}><circle r={0.3} fill="#4b9dff" /><path d="M0 0H0.3" stroke="#12151c" strokeWidth={0.04} /></g>
        <text x={-4.05} y={-2.65} fill="#c5cbd8" fontSize={0.2}>{tr("Xám: Passive", "Grey: Passive")}</text>
      </svg>
      <Timeline head={head} />
      <Facts items={[[tr("Gạch bị xê dịch", "Bricks moved"), `${moved} / ${BRICKS}`], [tr("Gạch đã rơi", "Bricks fallen"), String(fell)], [tr("Bóng nảy cao", "Ball bounced"), `${hop.toFixed(1)} m`]]} />
      <Controls>
        <div className="space-y-3">
          <Range label="Mass" hint={tr("của bóng", "of the ball")} value={p.mass} min={0.1} max={20} step={0.1} unit=" kg" onChange={(mass) => set({ mass })} />
          <Seg label={tr("Type của ván dốc", "Type of the plank")} value={p.active ? "a" : "p"} onChange={(v) => { set({ active: v === "a" }); head.reset(); }} options={[["p", "Passive"], ["a", "Active"]]} />
        </div>
        <div>
          <Range label="Friction" value={p.friction} min={0} max={1} step={0.05} onChange={(friction) => set({ friction })} />
          <Range label="Bounciness" value={p.bounce} min={0} max={1} step={0.05} onChange={(bounce) => set({ bounce })} />
        </div>
      </Controls>
    </Frame>
  );
}
