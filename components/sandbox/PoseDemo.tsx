"use client";
import { useHub } from "@/hub/context";
import { Facts, Range } from "@/hub/sandbox";
import { add, bone, box, len, place, sub, tube, type V3 } from "@/lib/sandbox/mesh";
import { Button, Controls, Frame, ORANGE, View3D, useParams } from "./kit";

/** Forward kinematics: each bone turns around its head and takes its children along. */
const START = { upper: 0, fore: 0, hand: 0 };
const LENGTHS = [1.2, 1, 0.5];
const ROOT: V3 = [-1.3, 0, 1.5];
const BALL: V3 = [0.35, 0, 0.55];
const joints = (angles: number[]) => {
  let a = 0;
  return angles.reduce<V3[]>((s, d, i) => { a += (d * Math.PI) / 180; return [...s, add(s[i], [LENGTHS[i] * Math.cos(a), 0, LENGTHS[i] * Math.sin(a)])]; }, [ROOT]);
};
const REST = joints([0, 0, 0]);
const ROUND = tube(18, Array.from({ length: 8 }, (_, i): [number, number] => { const a = ((i + 1) / 9) * Math.PI; return [0.16 * Math.sin(a), -0.16 * Math.cos(a)]; }));

export default function PoseDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const at = joints([p.upper, p.fore, p.hand]);
  const total = p.upper + p.fore + p.hand;
  const gap = len(sub(at[3], BALL));
  const touch = gap < 0.17;
  const level = Math.abs(total) <= 6;
  const turned = [p.upper, p.fore, p.hand].filter(Boolean).length;
  const straightUp = p.upper === 90 && !p.fore && !p.hand;
  const note = touch ? level ? tr("Chạm bóng với bàn tay nằm ngang. Để ý bạn phải chỉnh qua chỉnh lại: đó là lý do người ta dùng IK ở bài L9.10.", "The hand is level and touches the ball. Notice how much back and forth it took: that is why lesson L9.10 uses IK.") : tr("Chạm bóng rồi, nhưng bàn tay đang chúc. Xoay bàn tay thì đầu ngón lại lệch khỏi bóng.", "It touches the ball, but the hand is tilted. Turn the hand and the fingertip leaves the ball again.")
    : straightUp ? tr("Chỉ xoay một xương gốc mà cả cánh tay dựng đứng: xương con thừa hưởng góc xoay của xương cha.", "Turning just the root bone raises the whole arm: children inherit the rotation of their parent.")
      : !turned ? tr("Đây là Rest Pose. Xoay từng xương và xem những xương nào đi theo.", "This is the Rest Pose. Turn one bone at a time and see which others come along.")
        : p.upper ? tr(`Bắp tay xoay ${p.upper}° kéo theo cả cẳng tay và bàn tay. Đầu ngón còn cách bóng ${gap.toFixed(2)} m.`, `The upper arm turned ${p.upper}° and took the forearm and hand along. The fingertip is ${gap.toFixed(2)} m from the ball.`)
          : tr(`Xương cha đứng yên, chỉ phần từ khớp này trở ra là đi theo. Đầu ngón còn cách bóng ${gap.toFixed(2)} m.`, `The parent stays, only the part beyond this joint moves. The fingertip is ${gap.toFixed(2)} m from the ball.`);
  return (
    <Frame
      title={tr("Tạo dáng bằng cách xoay từng xương", "Pose by turning one bone at a time")}
      note={note}
      params={params}
      about={tr("Hình mờ là Rest Pose. Kéo hình để xoay. Mô phỏng khái niệm, không phải Blender.", "The faint arm is the Rest Pose. Drag the picture to turn it. A concept simulation, not Blender.")}
      tasks={[
        { id: "up", label: tr("Dựng cả cánh tay thẳng đứng mà chỉ xoay một xương", "Raise the whole arm upright by turning only one bone"), now: straightUp },
        { id: "touch", label: tr("Cho đầu bàn tay chạm quả bóng", "Touch the ball with the tip of the hand"), now: touch },
        { id: "level", label: tr("Vẫn chạm bóng nhưng bàn tay nằm ngang", "Still touch the ball, but with the hand level"), now: touch && level },
      ]}
    >
      <View3D
        label={tr("Cánh tay ba xương", "An arm with three bones")}
        tall
        camera={[0.5, -7.4, 2.6]}
        target={[-0.1, 0, 2]}
        parts={[
          ...LENGTHS.map((_, i) => ({ mesh: bone(REST[i], REST[i + 1], 0.09), color: 0x8794ab, opacity: 0.16 })),
          ...LENGTHS.map((_, i) => ({ mesh: bone(at[i], at[i + 1], [0.14, 0.12, 0.09][i]), color: [0x4b9dff, 0x7fb8ff, 0xb9d6ff][i] })),
          { dots: at, color: 0xffffff, size: 9, front: true },
          { mesh: place(ROUND, (v) => add(v, BALL)), color: ORANGE, smooth: 60, wire: null, opacity: 0.85 },
          { mesh: box([BALL[0] - 0.4, -0.35, 0], [BALL[0] + 0.4, 0.35, BALL[2] - 0.16]), color: 0x3a4252 },
          { mesh: box([ROOT[0] - 0.12, -0.12, 0], [ROOT[0] + 0.02, 0.12, ROOT[2] + 0.12]), color: 0x3a4252 },
        ]}
      />
      <Facts items={[[tr("Xương đã xoay", "Bones turned"), `${turned} / 3`], [tr("Đầu tay cách bóng", "Tip to ball"), `${gap.toFixed(2)} m`], [tr("Bàn tay nghiêng", "Hand tilt"), `${total}°`]]} />
      <Controls>
        <div>
          <Range label={tr("Bắp tay: R", "Upper arm: R")} value={p.upper} min={-90} max={120} step={5} unit="°" onChange={(upper) => set({ upper })} />
          <Range label={tr("Cẳng tay: R", "Forearm: R")} value={p.fore} min={-150} max={150} step={5} unit="°" onChange={(fore) => set({ fore })} />
        </div>
        <div className="space-y-3">
          <Range label={tr("Bàn tay: R", "Hand: R")} value={p.hand} min={-90} max={90} step={5} unit="°" onChange={(hand) => set({ hand })} />
          <Button onClick={() => set(START)}>{tr("Alt R: xóa mọi góc xoay", "Alt R: clear all rotation")}</Button>
        </div>
      </Controls>
    </Frame>
  );
}
