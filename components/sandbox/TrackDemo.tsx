"use client";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { add, box, cross, dot, join, len, mul, place, sub, tube, unit, type V3 } from "@/lib/sandbox/mesh";
import { BLUE, Check, Controls, Frame, GREEN, ORANGE, RED, View3D, axes, useParams } from "./kit";

/** Track To and Copy Location between a camera and a moving ball. */
const START = { type: "track" as "track" | "copy", axis: "X", up: "Z", x: 1.4, y: 0.6, z: 0.4, cx: true, cy: true, cz: true, offset: false };
const HOME: V3 = [-1.6, -1.4, 1.9];
/** Looks along its own -Z, with +Y as its top. */
const CAMERA = join(box([-0.24, -0.17, -0.2], [0.24, 0.17, 0.4]), place(tube(4, [[0.3, 0], [0.17, 0.28]]), ([x, y, z]) => [(x - y) * 0.8, (x + y) * 0.6, z - 0.48]), box([-0.1, 0.17, -0.05], [0.1, 0.27, 0.25]));

export default function TrackDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const ball: V3 = [p.x, p.y, p.z];
  const track = p.type === "track";
  const at: V3 = track ? HOME : ([p.cx, p.cy, p.cz].map((on, i) => (on ? ball[i] + (p.offset ? HOME[i] : 0) : HOME[i])) as V3);
  const [t, u] = ["XYZ".indexOf(p.axis.slice(-1)), "XYZ".indexOf(p.up)];
  const broken = track && t === u;
  let frame: V3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const dir = unit(sub(ball, at));
  if (track && !broken) {
    const e: V3[] = [];
    e[t] = mul(dir, p.axis.length > 1 ? -1 : 1);
    e[u] = unit(sub([0, 0, 1], mul(dir, dir[2])));
    const w = 3 - t - u;
    e[w] = (t + 1) % 3 === u ? cross(e[t], e[u]) : cross(e[u], e[t]);
    frame = e;
  }
  if (!track) {
    const back = unit(mul(sub([0.4, 0.4, 0], HOME), -1));
    const right = unit(cross([0, 0, 1], back));
    frame = [right, cross(back, right), back];
  }
  const turn = (v: V3): V3 => add(at, add(add(mul(frame[0], v[0]), mul(frame[1], v[1])), mul(frame[2], v[2])));
  const looks = dot(mul(frame[2], -1), dir) > 0.999;
  const upright = frame[1][2] > 0.3;
  const good = track && !broken && looks && upright;
  const gap = Math.abs(dot(sub(ball, at), frame[0])) + Math.abs(dot(sub(ball, at), frame[1]));
  const only = p.cx && p.cy && !p.cz && !p.offset;
  const kept = p.cx && p.cy && p.cz && p.offset;
  const note = track
    ? broken ? tr("Track Axis và Up trùng nhau nên Blender không biết xoay thế nào: constraint báo đỏ và ngừng chạy.", "Track Axis and Up are the same, so Blender cannot work out the rotation: the constraint turns red and stops.")
      : good ? tr("Đúng cặp cho camera: −Z là hướng ống kính nhìn, Y là phía trên. Dời bóng đi đâu camera cũng ngoái theo.", "The right pair for a camera: −Z is where the lens looks, Y is its top. Wherever the ball goes, the camera follows with its gaze.")
        : looks ? tr("Ống kính đã nhìn vào bóng nhưng máy nằm nghiêng: trục hướng lên phải là Y của camera.", "The lens looks at the ball, but the camera lies on its side: the axis pointing up should be the camera's Y.")
          : tr(`Constraint vẫn chạy đúng: trục ${p.axis} đang chỉ vào bóng. Nhưng camera không nhìn theo trục đó.`, `The constraint works: axis ${p.axis} points at the ball. But that is not the axis a camera looks along.`)
    : kept ? tr("Offset cộng vị trí bóng vào vị trí gốc, nên camera bay theo mà vẫn giữ khoảng cách.", "Offset adds the ball's position to the camera's own, so it flies along at a constant distance.")
      : only ? tr("Chỉ chép X và Y: camera bay ngay trên đầu bóng, giữ độ cao riêng của nó.", "Only X and Y are copied: the camera flies right above the ball and keeps its own height.")
        : p.cx && p.cy && p.cz ? tr("Chép cả ba trục: camera chui vào đúng chỗ quả bóng.", "All three axes are copied: the camera sits right inside the ball.")
          : tr("Trục nào không tích thì camera giữ nguyên vị trí gốc trên trục đó.", "On every axis that is not ticked, the camera keeps its original position.");
  const beam = [[-0.55, 0.36], [0.55, 0.36], [0.55, -0.36], [-0.55, -0.36]].map(([x, y]) => turn([x, y, -1.7]));
  const lens = turn([0, 0, -0.4]);
  return (
    <Frame
      title={tr("Nhìn theo và bám theo", "Look at it, follow it")}
      note={note}
      params={params}
      about={tr("Khung cam là vùng camera nhìn thấy; ba mũi tên là trục riêng của camera. Mô phỏng khái niệm, không phải Blender.", "The orange frame is what the camera sees; the three arrows are its own axes. A concept simulation, not Blender.")}
      tasks={[
        { id: "look", label: tr("Track To: cho camera nhìn thẳng vào bóng và không nằm nghiêng", "Track To: make the camera look at the ball without lying on its side"), now: good },
        { id: "above", label: tr("Copy Location: cho camera bay ngay trên đầu bóng, giữ nguyên độ cao", "Copy Location: make the camera fly right above the ball at its own height"), now: !track && only },
        { id: "keep", label: tr("Copy Location: cho camera bay theo mà giữ khoảng cách ban đầu", "Copy Location: make the camera fly along at its original distance"), now: !track && kept },
      ]}
    >
      <View3D
        label={tr("Camera và quả bóng", "The camera and the ball")}
        camera={[5.1, -5.8, 4.1]}
        target={[0, 0, 1.25]}
        parts={[
          { mesh: place(CAMERA, turn), color: broken ? 0x9c4a52 : 0x8794ab },
          { mesh: place(tube(20, Array.from({ length: 9 }, (_, i): [number, number] => { const a = ((i + 1) / 10) * Math.PI; return [0.28 * Math.sin(a), -0.28 * Math.cos(a)]; })), (v) => add(v, ball)), color: ORANGE, smooth: 60, wire: null },
          { lines: beam.flatMap((v, i): [V3, V3][] => [[lens, v], [v, beam[(i + 1) % 4]]]), color: ORANGE },
          { lines: [[at, ball]], color: 0x5f6b82 },
          ...axes(at, 0.95, frame as [V3, V3, V3]),
          ...["X", "Y", "Z"].map((text, i) => ({ text, at: add(at, mul(frame[i], 1.12)), color: [RED, GREEN, BLUE][i], size: 0.26 })),
        ]}
      />
      <Facts items={[["Constraint", broken ? tr("Lỗi, bỏ qua", "Error, ignored") : tr("Đang chạy", "Working")], [tr("Bóng lệch tâm ảnh", "Ball off center"), dot(mul(frame[2], -1), dir) < 0 ? tr("Sau lưng", "Behind") : `${gap.toFixed(1)} m`], [tr("Khoảng cách", "Distance"), `${len(sub(ball, at)).toFixed(1)} m`]]} />
      <Controls>
        <div className="space-y-3">
          <Seg label="Constraint" value={p.type} onChange={(v) => set({ type: v as "track" | "copy" })} options={[["track", "Track To"], ["copy", "Copy Location"]]} />
          {track ? <><Seg label="Track Axis" value={p.axis} onChange={(axis) => set({ axis })} options={["X", "Y", "Z", "-X", "-Y", "-Z"].map((v) => [v, v] as const)} /><Seg label="Up" value={p.up} onChange={(v) => set({ up: v })} options={["X", "Y", "Z"].map((v) => [v, v] as const)} /></>
            : <div className="grid grid-cols-2"><Check label="Axis X" value={p.cx} onChange={(cx) => set({ cx })} /><Check label="Axis Y" value={p.cy} onChange={(cy) => set({ cy })} /><Check label="Axis Z" value={p.cz} onChange={(cz) => set({ cz })} /><Check label="Offset" value={p.offset} onChange={(offset) => set({ offset })} /></div>}
        </div>
        <div>
          <Range label={tr("Bóng: X", "Ball: X")} value={p.x} min={-1} max={2} step={0.1} unit=" m" onChange={(x) => set({ x })} />
          <Range label={tr("Bóng: Y", "Ball: Y")} value={p.y} min={-1} max={2} step={0.1} unit=" m" onChange={(y) => set({ y })} />
          <Range label={tr("Bóng: Z", "Ball: Z")} value={p.z} min={0.3} max={2} step={0.1} unit=" m" onChange={(z) => set({ z })} />
        </div>
      </Controls>
    </Frame>
  );
}
