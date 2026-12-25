"use client";
import { useHub } from "@/hub/context";
import { Range, Seg } from "@/hub/sandbox";
import { add, corners, cross, mean, mul, normal, unit, type V3 } from "@/lib/sandbox/mesh";
import { BLUE, CLAY, Controls, Frame, GREEN, ORANGE, RED, View3D, axes, useParams } from "./kit";

/** A leaning box with a sloped lid. The lid face is selected in Edit Mode and moves along the chosen axis. */
type Orientation = "Global" | "Local" | "Normal";
type Axis = "X" | "Y" | "Z";
const START = { orientation: "Global" as Orientation, axis: "X" as Axis, move: 0 };
const LEAN = (24 * Math.PI) / 180;
const lean = ([x, y, z]: V3): V3 => [x * Math.cos(LEAN) + z * Math.sin(LEAN), y, -x * Math.sin(LEAN) + z * Math.cos(LEAN) + 0.45];
const BODY = { verts: ([[-0.9, -0.7, 0], [0.9, -0.7, 0], [0.9, 0.7, 0], [-0.9, 0.7, 0], [-0.9, -0.7, 2], [0.9, -0.7, 1.1], [0.9, 0.7, 1.1], [-0.9, 0.7, 2]] as V3[]).map(lean), faces: [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] };
const LID = corners(BODY, 1);
const NORMAL = normal(LID);
const FRAMES: Record<Orientation, [V3, V3, V3]> = {
  Global: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  Local: [[Math.cos(LEAN), 0, -Math.sin(LEAN)], [0, 1, 0], [Math.sin(LEAN), 0, Math.cos(LEAN)]],
  Normal: [unit(cross([0, 1, 0], NORMAL)), [0, 1, 0], NORMAL],
};

export default function OrientationDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const frame = FRAMES[p.orientation];
  const by = mul(frame["XYZ".indexOf(p.axis)], p.move);
  const verts = BODY.verts.map((v, i) => (i > 3 ? add(v, by) : v));
  const from = mean(LID);
  const to = add(from, by);
  const far = Math.abs(p.move) >= 0.6;
  const note = {
    Global: tr("Global: ba trục theo thế giới, giống lưới sàn. Vật nghiêng thế nào cũng không ảnh hưởng.", "Global: the axes follow the world, like the floor grid. It does not matter how the object leans."),
    Local: tr("Local: ba trục nghiêng theo vật, nên Z chạy dọc thân hộp dù thân đang ngả.", "Local: the axes lean with the object, so Z runs along the body even though the body is tilted."),
    Normal: tr("Normal: Z vuông góc với mặt đang chọn. X và Y nằm trên mặt đó.", "Normal: Z is perpendicular to the selected face. X and Y lie on that face."),
  }[p.orientation] + (p.move ? tr(` Mặt nắp đã đi ${p.move} m theo ${p.axis}.`, ` The lid moved ${p.move} m along ${p.axis}.`) : "");
  return (
    <Frame
      title={tr("Cùng gõ G Z, ba hướng khác nhau", "Same G Z, three different directions")}
      note={note}
      params={params}
      tasks={[
        { id: "up", label: tr("Nhấc mặt cam lên thẳng đứng so với sàn", "Lift the orange face straight up from the floor"), now: p.orientation === "Global" && p.axis === "Z" && p.move >= 0.6 },
        { id: "long", label: tr("Kéo mặt cam dọc theo thân hộp, để thân dài ra mà không gãy khúc", "Pull the orange face along the body so it gets longer without a bend"), now: p.orientation === "Local" && p.axis === "Z" && p.move >= 0.6 },
        { id: "out", label: tr("Đẩy mặt cam ra vuông góc với chính nó", "Push the orange face out at a right angle to itself"), now: p.orientation === "Normal" && p.axis === "Z" && far },
      ]}
    >
      <View3D
        label={tr("Hộp nghiêng với mặt nắp đang chọn", "A leaning box with its lid selected")}
        camera={[1.8, -8.6, 3.4]}
        target={[0.5, 0, 1.9]}
        parts={[
          { mesh: { verts, faces: BODY.faces }, color: (f) => (f === 1 ? ORANGE : CLAY) },
          { lines: [[from, to]], color: 0xffffff, front: true },
          ...axes(to, 1.1, frame),
          ...(["X", "Y", "Z"] as const).map((text, i) => ({ text, at: add(to, mul(frame[i], 1.35)), color: [RED, GREEN, BLUE][i], size: p.axis === text ? 0.42 : 0.28 })),
        ]}
      />
      <Controls>
        <Seg label="Transform Orientation" value={p.orientation} onChange={(v) => set({ orientation: v as Orientation })} options={(["Global", "Local", "Normal"] as const).map((o) => [o, o] as const)} />
        <div>
          <Seg label={tr("Khóa trục khi bấm G", "Axis lock after G")} value={p.axis} onChange={(v) => set({ axis: v as Axis })} options={(["X", "Y", "Z"] as const).map((o) => [o, o] as const)} />
          <Range label="Move" value={p.move} min={-0.8} max={1.4} step={0.1} unit=" m" onChange={(move) => set({ move })} />
        </div>
      </Controls>
    </Frame>
  );
}
