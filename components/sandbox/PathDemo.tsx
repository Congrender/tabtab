"use client";
import { useHub } from "@/hub/context";
import { Range, Seg } from "@/hub/sandbox";
import { add, box, circle, cross, join, len, mul, place, prism, sub, unit, type V3 } from "@/lib/sandbox/mesh";
import { Button, Check, Controls, Frame, ORANGE, View3D, useParams, type Part } from "./kit";

/** Follow Path for a car on a road, and Child Of for a cup picked up by a hand. */
const START = { type: "path" as "path" | "child", factor: 0.08, follow: false, forward: "X", own: 0.7, influence: 0, hand: 0, inverse: null as number | null };
const road = (t: number): V3 => { const a = t * Math.PI * 1.7 - 0.5; return [2 * Math.cos(a) * (1 + 0.18 * Math.sin(a * 2)), 1.6 * Math.sin(a), 0]; };
const SAMPLES = Array.from({ length: 201 }, (_, i) => road(i / 200));
const LENGTHS = SAMPLES.reduce<number[]>((s, p, i) => [...s, i ? s[i - 1] + len(sub(p, SAMPLES[i - 1])) : 0], []);
/** Point and direction at a share of the length. */
function along(f: number) {
  const want = f * LENGTHS[200];
  const i = Math.max(1, Math.min(200, LENGTHS.findIndex((l) => l >= want)));
  const t = (want - LENGTHS[i - 1]) / (LENGTHS[i] - LENGTHS[i - 1]);
  const d = sub(SAMPLES[i], SAMPLES[i - 1]);
  return { at: add(SAMPLES[i - 1], mul(d, t)), dir: unit(d) };
}
/** The nose points along +Y, as cars are usually modeled. */
const CAR = { body: join(box([-0.24, -0.5, 0.1], [0.24, 0.5, 0.3]), box([-0.2, -0.36, 0.3], [0.2, 0.14, 0.5])), lights: join(box([-0.2, 0.49, 0.16], [-0.08, 0.53, 0.24]), box([0.08, 0.49, 0.16], [0.2, 0.53, 0.24])) };
const CUP: V3 = [-1.3, 0, 0.8];
const cup = prism(circle(20, 0.17), 0, 0.34);
/** The hand starts at the cup, rises, and ends above the shelf. */
const hand = (t: number): V3 => [-1.3 + 2.6 * t, 0, 0.97 + 1.1 * Math.sin(Math.PI * t) + 0.5 * t];

export default function PathDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const path = p.type === "path";
  const { at, dir } = along(p.factor);
  const sign = p.forward.length > 1 ? -1 : 1;
  const f = mul(dir, sign);
  // The chosen local axis lies along the road; Z stays up.
  const x: V3 = !p.follow ? [1, 0, 0] : p.forward.endsWith("X") ? f : cross(f, [0, 0, 1]);
  const y = cross([0, 0, 1], x);
  const drive = (v: V3): V3 => add(at, add(add(mul(x, v[0] + p.own), mul(y, v[1])), [0, 0, v[2]]));
  const nose = p.follow && p.forward === "Y";
  const h = hand(p.hand);
  const child = p.inverse === null ? add(h, CUP) : add(CUP, sub(h, hand(p.inverse)));
  const place3 = add(CUP, mul(sub(child, CUP), p.influence));
  const offset = len(sub(add(place3, [0, 0, 0.17]), h));
  const held = p.influence === 1 && offset < 0.1;
  const note = path
    ? p.own > 0.05 ? tr(`Xe lệch khỏi đường ${p.own} m vì Location riêng của nó được cộng thêm. Alt G để đưa Location về 0.`, `The car sits ${p.own} m off the road because its own Location is added on top. Press Alt G to clear it.`)
      : !p.follow ? tr("Xe nằm trên đường nhưng không quay đầu: vị trí theo curve, còn hướng thì không. Bật Follow Curve.", "The car is on the road but never turns: its position follows the curve, its rotation does not. Turn on Follow Curve.")
        : nose ? tr("Mũi xe là trục Y nên Forward Axis phải là Y. Giờ xe ôm theo mọi khúc cua.", "The nose of this car is its Y axis, so Forward Axis must be Y. Now it takes every bend.")
          : tr(`Forward Axis ${p.forward}: trục ${p.forward} của xe nằm dọc đường, nhưng mũi xe lại là trục Y.`, `Forward Axis ${p.forward}: the car's ${p.forward} axis lies along the road, but its nose is the Y axis.`)
    : p.influence === 0 ? tr("Influence 0: cốc đứng yên trên bàn, tay đi đâu mặc kệ.", "Influence 0: the cup stays on the table no matter where the hand goes.")
      : p.inverse === null ? tr("Cốc nhảy đi chỗ khác, vì vị trí của nó giờ được tính từ bàn tay. Bấm Set Inverse để bù lại.", "The cup jumped, because its position is now measured from the hand. Press Set Inverse to make up for it.")
        : held ? p.hand > 0.98 ? tr("Cốc đã tới kệ. Giờ hạ Influence về 0 ở một key mới là tay buông cốc ra.", "The cup has reached the shelf. Key Influence back to 0 and the hand lets go.") : tr("Set Inverse ghi nhớ khoảng cách lúc bấm, nên cốc ở yên trong tay và đi theo từ đây.", "Set Inverse remembers the distance at that moment, so the cup stays in the hand and travels with it.")
          : tr("Cốc đi theo nhưng cách tay một đoạn, vì lúc bấm Set Inverse tay chưa ở chỗ cốc.", "The cup follows at a distance, because the hand was not at the cup when you pressed Set Inverse.");
  const parts: Part[] = path
    ? [
        { lines: SAMPLES.slice(1).map((v, i): [V3, V3] => [SAMPLES[i], v]), color: ORANGE, thick: 0.02 },
        { mesh: place(CAR.body, drive), color: 0x5f8fd6 },
        { mesh: place(CAR.lights, drive), color: 0xffe9a8, wire: null },
        { dots: [at], color: 0xffffff, size: 9, front: true },
      ]
    : [
        { mesh: join(box([-1.9, -0.5, 0.68], [-0.7, 0.5, 0.8]), box([-1.8, -0.4, 0], [-1.7, 0.4, 0.68]), box([-0.9, -0.4, 0], [-0.8, 0.4, 0.68])), color: 0x7a5a42 },
        { mesh: join(box([0.8, -0.5, 1.18], [1.9, 0.5, 1.3]), box([1.8, -0.5, 0], [1.9, 0.5, 1.18])), color: 0x54617a },
        { mesh: place(cup, (v) => add(v, place3)), color: ORANGE, smooth: 40 },
        { mesh: place(join(box([-0.1, 0.18, -0.13], [0.1, 0.3, 0.13]), box([-0.1, -0.3, -0.13], [0.1, -0.18, 0.13]), box([-0.1, -0.3, 0.13], [0.1, 0.3, 0.25]), box([-0.07, -0.07, 0.25], [0.07, 0.07, 0.8])), (v) => add(v, h)), color: 0x4b9dff, opacity: 0.75 },
      ];
  return (
    <Frame
      title={tr("Chạy theo đường, đi theo tay", "Along a road, in a hand")}
      note={note}
      params={params}
      tasks={[
        { id: "road", label: tr("Follow Path: đặt xe đúng trên đường, mũi hướng theo đường", "Follow Path: put the car right on the road with its nose along it"), now: path && nose && p.own < 0.05 },
        { id: "grab", label: tr("Child Of: gắn cốc vào tay mà cốc không nhảy chỗ", "Child Of: attach the cup to the hand without a jump"), now: !path && held },
        { id: "carry", label: tr("Child Of: mang cốc từ bàn sang kệ", "Child Of: carry the cup from the table to the shelf"), now: !path && held && p.hand > 0.98 },
      ]}
    >
      <View3D label={path ? tr("Xe trên đường cong", "A car on a curve") : tr("Tay, cốc, bàn và kệ", "Hand, cup, table and shelf")} camera={path ? [2.4, -5.6, 4.4] : [1.6, -7, 3]} target={path ? [0, 0, 0] : [0, 0, 1.4]} parts={parts} key={p.type} />
      <Controls>
        <div className="space-y-3">
          <Seg label="Constraint" value={p.type} onChange={(v) => set({ type: v as "path" | "child" })} options={[["path", "Follow Path"], ["child", "Child Of"]]} />
          {path ? <><Check label="Follow Curve" value={p.follow} onChange={(follow) => set({ follow })} />{p.follow && <Seg label="Forward Axis" value={p.forward} onChange={(forward) => set({ forward })} options={["X", "Y", "-X", "-Y"].map((v) => [v, v] as const)} />}</>
            : <div className="flex flex-wrap gap-2"><Button on={p.inverse !== null} onClick={() => set({ inverse: p.hand })}>Set Inverse</Button><Button disabled={p.inverse === null} onClick={() => set({ inverse: null })}>Clear Inverse</Button></div>}
        </div>
        {path ? <div><Range label="Offset Factor" hint="Fixed Position" value={p.factor} min={0} max={1} step={0.02} onChange={(factor) => set({ factor })} /><Range label={tr("Location X riêng của xe", "The car's own Location X")} value={p.own} min={0} max={1.4} step={0.1} unit=" m" onChange={(own) => set({ own })} /></div>
          : <div><Range label="Influence" value={p.influence} min={0} max={1} step={0.1} onChange={(influence) => set({ influence })} /><Range label={tr("Dời tay từ bàn sang kệ", "Move the hand from table to shelf")} value={Math.round(p.hand * 100)} min={0} max={100} step={5} unit="%" onChange={(v) => set({ hand: v / 100 })} /></div>}
      </Controls>
    </Frame>
  );
}
