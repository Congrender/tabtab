"use client";
import { useMemo, useState } from "react";
import { useHub } from "@/hub/context";
import { CannotDraw, Facts, Interactive, Range, Seg, useTasks } from "@/hub/sandbox";
import { useStage } from "@/hub/stage";

/** Three connected bones follow a target. X is right, Y is depth, Z is up, as in Blender. */
type V3 = [number, number, number];
const LENGTH = [1.1, 1, 0.5];
const REACH = LENGTH[0] + LENGTH[1] + LENGTH[2];
const ROOT: V3 = [-1.1, 0, 0.9];
const BALL: V3 = [0.6, 0.2, 0.5];
const START = { x: 1, y: 0, z: 1.3, chain: 1, pole: false, side: 0 };
const REST = [18, -14, -6];

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3) => mul(a, 1 / (Math.hypot(...a) || 1));
const far = (a: V3, b: V3) => Math.hypot(...sub(a, b));
/** `a` without its part along the unit vector `n`. */
const flat = (a: V3, n: V3) => sub(a, mul(n, dot(a, n)));

function restPose(): V3[] {
  let angle = 0;
  const joints = [ROOT];
  LENGTH.forEach((l, i) => {
    angle += (REST[i] * Math.PI) / 180;
    joints.push(add(joints[i], [Math.cos(angle) * l, 0, Math.sin(angle) * l]));
  });
  return joints;
}

/** Where the pole stands: around the line from the shoulder to the ball. */
const polePoint = (side: number): V3 => {
  const n = unit(sub(BALL, ROOT));
  const up = unit(flat([0, 0, 1], n));
  const a = (side * Math.PI) / 180;
  return add(add(ROOT, mul(n, 0.9)), add(mul(up, 1.15 * Math.cos(a)), mul(cross(n, up), 1.15 * Math.sin(a))));
};

/** FABRIK on the last `chain` bones, then the pole turns the whole bend around the line to the target. */
function solve(target: V3, chain: number, pole: V3 | null) {
  const joints = restPose();
  const first = 3 - (chain || 3);
  const base = joints[first];
  const length = LENGTH.slice(first).reduce((a, b) => a + b);
  if (far(base, target) >= length - 1e-3) {
    const dir = unit(sub(target, base));
    for (let i = first; i < 3; i++) joints[i + 1] = add(joints[i], mul(dir, LENGTH[i]));
    return joints;
  }
  for (let turn = 0; turn < 60; turn++) {
    joints[3] = target;
    for (let i = 2; i >= first; i--) joints[i] = add(joints[i + 1], mul(unit(sub(joints[i], joints[i + 1])), LENGTH[i]));
    joints[first] = base;
    for (let i = first; i < 3; i++) joints[i + 1] = add(joints[i], mul(unit(sub(joints[i + 1], joints[i])), LENGTH[i]));
  }
  if (pole && first < 2) {
    const axis = unit(sub(joints[3], base));
    const from = unit(flat(sub(joints[first + 1], base), axis));
    const to = unit(flat(sub(pole, base), axis));
    const [c, s] = [dot(from, to), dot(cross(from, to), axis)];
    for (let i = first + 1; i < 3; i++) {
      const v = sub(joints[i], base);
      joints[i] = add(base, add(add(mul(v, c), mul(cross(axis, v), s)), mul(axis, dot(axis, v) * (1 - c))));
    }
  }
  return joints;
}

export default function IKDemo() {
  const { tr } = useHub();
  const [p, setP] = useState(START);
  const set = (x: Partial<typeof START>) => setP((o) => ({ ...o, ...x }));
  const target = useMemo<V3>(() => [p.x, p.y, p.z], [p.x, p.y, p.z]);
  const shown = useMemo(() => {
    const pole = p.pole ? polePoint(p.side) : null;
    return { target, pole, moving: 3 - (p.chain || 3), joints: solve(target, p.chain, pole) };
  }, [p, target]);

  const { box, failed } = useStage<typeof shown>({ camera: [1.6, 2.3, 5.6], target: [0, 0.9, 0], fov: 36 }, ({ T, scene }) => {
    const at = ([x, y, z]: V3) => new T.Vector3(x, z, -y);
    const yellow = 0xe8c14a;
    const bones = LENGTH.map((l) => {
      const shape = new T.BufferGeometry();
      const w = 0.09;
      const v = [[0, 0, 0], [w, 0.12 * l, w], [w, 0.12 * l, -w], [-w, 0.12 * l, -w], [-w, 0.12 * l, w], [0, l, 0]];
      shape.setAttribute("position", new T.Float32BufferAttribute([[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4], [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]].flatMap((f) => f.flatMap((i) => v[i])), 3));
      shape.computeVertexNormals();
      const mesh = new T.Mesh(shape, new T.MeshStandardMaterial({ roughness: 0.6, side: T.DoubleSide }));
      mesh.add(new T.LineSegments(new T.EdgesGeometry(shape), new T.LineBasicMaterial({ color: 0x11141b })));
      scene.add(mesh);
      return mesh;
    });
    const dots = [0, 1, 2, 3].map(() => {
      const m = new T.Mesh(new T.SphereGeometry(0.05, 16, 12), new T.MeshStandardMaterial({ color: 0xd9dee8 }));
      scene.add(m);
      return m;
    });
    const cross3 = (color: number) => {
      const s = 0.2;
      const m = new T.LineSegments(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute([-s, 0, 0, s, 0, 0, 0, -s, 0, 0, s, 0, 0, 0, -s, 0, 0, s], 3)), new T.LineBasicMaterial({ color, depthTest: false }));
      m.add(new T.Mesh(new T.SphereGeometry(0.055, 12, 8), new T.MeshBasicMaterial({ color, depthTest: false })));
      m.renderOrder = 2;
      scene.add(m);
      return m;
    };
    const goal = cross3(0xff8a3d);
    const pole = cross3(0x5fd07f);
    const table = new T.Mesh(new T.BoxGeometry(0.9, 0.34, 0.8), new T.MeshStandardMaterial({ color: 0x3f4a5e, roughness: 0.9 }));
    table.position.copy(at([BALL[0] + 0.1, BALL[1], 0.17]));
    const ball = new T.Mesh(new T.SphereGeometry(0.15, 24, 16), new T.MeshStandardMaterial({ color: 0xe0554d, roughness: 0.4, transparent: true, opacity: 0.85 }));
    ball.position.copy(at(BALL));
    const post = new T.Mesh(new T.CylinderGeometry(0.05, 0.09, ROOT[2], 16), new T.MeshStandardMaterial({ color: 0x4a5670 }));
    post.position.copy(at([ROOT[0], ROOT[1], ROOT[2] / 2]));
    scene.add(table, ball, post);
    const link = new T.Line(new T.BufferGeometry(), new T.LineDashedMaterial({ color: 0x5fd07f, dashSize: 0.08, gapSize: 0.06 }));
    scene.add(link);
    const up = new T.Vector3(0, 1, 0);
    return ({ joints, target, pole: p, moving }) => {
      bones.forEach((m, i) => {
        m.position.copy(at(joints[i]));
        m.quaternion.setFromUnitVectors(up, at(joints[i + 1]).sub(at(joints[i])).normalize());
        (m.material as import("three").MeshStandardMaterial).color.setHex(i >= moving ? yellow : 0x8794ab);
      });
      dots.forEach((m, i) => m.position.copy(at(joints[i])));
      goal.position.copy(at(target));
      pole.visible = link.visible = !!p;
      if (p) {
        pole.position.copy(at(p));
        link.geometry.setFromPoints([at(joints[Math.min(moving + 1, 2)]), at(p)]);
        link.computeLineDistances();
      }
    };
  }, shown);

  const { joints } = shown;
  const gap = far(joints[3], target);
  const onBall = far(joints[3], BALL) < 0.13;
  const elbow = joints[1];
  const { items, reset } = useTasks([
    { id: "ball", label: tr("Đưa đầu bàn tay chạm quả bóng đỏ", "Bring the tip of the hand to the red ball"), now: onBall },
    { id: "elbow", label: tr("Giữ tay ở quả bóng nhưng cho khuỷu chĩa sang bên thay vì lên trên", "Keep the hand on the ball but make the elbow point sideways instead of up"), now: onBall && p.pole && p.chain !== 1 && p.chain !== 2 && Math.abs(elbow[1]) > 0.35 },
    { id: "far", label: tr("Đặt Target quá tầm với của cả ba xương và xem tay phản ứng", "Place the Target beyond the reach of all three bones and see what the arm does"), now: p.chain !== 1 && p.chain !== 2 && far(ROOT, target) > REACH + 0.05 },
  ]);
  const count = p.chain || 3;
  const note =
    count === 1 ? tr("Chain Length 1: chỉ xương bàn xoay về phía Target. Cẳng và vai không giúp nên bàn tay không với tới.", "Chain Length 1: only the hand turns toward the Target. The forearm and shoulder do not help, so it cannot reach.")
      : gap > 0.05 ? tr(`Target nằm xa hơn tổng chiều dài các xương được dùng, nên chuỗi duỗi thẳng về phía nó và còn hụt ${gap.toFixed(2)} m.`, `The Target is farther than the bones in use can reach, so the chain straightens toward it and falls ${gap.toFixed(2)} m short.`)
        : count === 2 ? tr("Chain Length 2: bàn và cẳng xoay, xương vai (xám) đứng yên. Pole Target lúc này quyết định hướng gập ở cổ tay.", "Chain Length 2: hand and forearm turn while the shoulder bone (grey) stays. The Pole Target now steers the bend at the wrist.")
          : p.pole ? tr("Cùng một vị trí bàn tay có vô số cách gập khuỷu. Pole Target chọn một: khuỷu luôn quay về phía nó.", "One hand position allows countless elbow bends. The Pole Target picks one: the elbow always turns toward it.")
            : tr(`Bạn chỉ dời Target, ba xương tự xoay để đầu bàn tay tới đó. ${p.chain === 0 ? "Chain Length 0 nghĩa là lên tới xương gốc." : ""}`, `You only move the Target; the three bones turn by themselves to get there. ${p.chain === 0 ? "Chain Length 0 means all the way up to the root." : ""}`);
  return (
    <Interactive
      title={tr("Kéo một điểm, cả tay đi theo", "Move one point and the arm follows")}
      note={note}
      tasks={items}
      state={`Target ${target.join(" ")}, Chain Length ${p.chain}, Pole ${p.pole ? p.side : "off"}`}
      about={tr("Xương vàng là xương IK đang điều khiển. Kéo hình để xoay. Mô phỏng khái niệm, không phải Blender.", "Yellow bones are driven by IK. Drag the picture to turn it. A concept simulation, not Blender.")}
      onReset={() => { setP(START); reset(); }}
    >
      <div className="relative h-[300px] bg-[#12151c] sm:h-[400px]">
        <div ref={box} role="img" aria-label={tr("Cánh tay ba xương với tới Target", "Three-bone arm reaching for the Target")} className="absolute inset-0 cursor-grab overflow-hidden" />
        <CannotDraw show={failed} />
      </div>
      <Facts items={[[tr("Xương tự xoay", "Bones that turn"), `${count} / 3`], [tr("Đầu tay cách Target", "Hand to Target"), `${gap.toFixed(2)} m`], [tr("Đầu tay cách bóng", "Hand to ball"), `${far(joints[3], BALL).toFixed(2)} m`]]} />
      <div className="grid gap-x-8 gap-y-3 p-4 sm:grid-cols-2">
        <Seg label="Chain Length" options={[["1", "1"], ["2", "2"], ["3", "3"], ["0", "0"]]} value={String(p.chain)} onChange={(v) => set({ chain: +v })} />
        <Seg label="Pole Target" options={[["0", tr("Để trống", "Empty")], ["1", tr("Empty màu xanh", "Green Empty")]]} value={p.pole ? "1" : "0"} onChange={(v) => set({ pole: v === "1" })} />
        <Range label="Target X" hint={tr("cam, trái phải", "orange, left and right")} value={p.x} min={-0.8} max={2} step={0.1} unit=" m" onChange={(x) => set({ x })} />
        <Range label="Target Z" hint={tr("lên xuống", "up and down")} value={p.z} min={0.1} max={2.4} step={0.1} unit=" m" onChange={(z) => set({ z })} />
        <Range label="Target Y" hint={tr("gần xa", "near and far")} value={p.y} min={-1} max={1} step={0.1} unit=" m" onChange={(y) => set({ y })} />
        {p.pole && <Range label={tr("Vị trí Pole Target", "Pole Target position")} hint={tr("vòng quanh cánh tay", "around the arm")} value={p.side} min={-180} max={180} step={15} unit="°" onChange={(side) => set({ side })} />}
      </div>
    </Interactive>
  );
}
