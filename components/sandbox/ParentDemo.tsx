"use client";
import { useHub } from "@/hub/context";
import { Range } from "@/hub/sandbox";
import { box, join, place, tube, type V3 } from "@/lib/sandbox/mesh";
import { Button, Check, Controls, Frame, ORANGE, Row, View3D, useParams, type Part } from "./kit";

/** A table with a cup and a lamp. A collection only groups them; a parent carries them along. */
interface Pose { x: number; y: number; r: number }
const START = { table: { x: 0, y: 0, r: 0 } as Pose, cup: { x: -0.6, y: 0.1, r: 0 } as Pose, lamp: { x: 0.65, y: 0, r: 0 } as Pose, parent: false, visible: true, last: "" };
const TABLE = join(box([-1.2, -0.7, 0.9], [1.2, 0.7, 1]), ...[[-1.1, -0.6], [1, -0.6], [-1.1, 0.5], [1, 0.5]].map(([x, y]) => box([x, y, 0], [x + 0.1, y + 0.1, 0.9])));
const CUP = tube(18, [[0.16, 1], [0.2, 1.38]]);
const LAMP = tube(18, [[0.24, 1], [0.24, 1.05], [0.04, 1.06], [0.04, 1.6], [0.36, 1.61], [0.2, 2]]);
const rad = (r: number) => (r * Math.PI) / 180;
/** `child` given relative to `p`, in world terms, and the other way round. */
const outOf = (p: Pose, c: Pose): Pose => ({ x: p.x + c.x * Math.cos(rad(p.r)) - c.y * Math.sin(rad(p.r)), y: p.y + c.x * Math.sin(rad(p.r)) + c.y * Math.cos(rad(p.r)), r: p.r + c.r });
const into = (p: Pose, w: Pose): Pose => { const [x, y] = [w.x - p.x, w.y - p.y]; return { x: x * Math.cos(rad(p.r)) + y * Math.sin(rad(p.r)), y: -x * Math.sin(rad(p.r)) + y * Math.cos(rad(p.r)), r: w.r - p.r }; };
const set3 = (p: Pose) => ([x, y, z]: V3): V3 => { const q = outOf(p, { x, y, r: 0 }); return [q.x, q.y, z]; };

export default function ParentDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const world = (c: Pose) => (p.parent ? outOf(p.table, c) : c);
  const [cup, lamp] = [world(p.cup), world(p.lamp)];
  const onTable = (c: Pose) => { const q = into(p.table, c); return Math.abs(q.x) < 1.2 && Math.abs(q.y) < 0.7; };
  const falling = [cup, lamp].filter((c) => !onTable(c)).length;
  const moved = Math.abs(p.table.x) >= 1 || Math.abs(p.table.r) >= 30;
  const move = (x: Partial<Pose>) => set({ table: { ...p.table, ...x }, last: "move" });
  const clearing = (keep: boolean) => set({ parent: false, cup: keep ? outOf(p.table, p.cup) : p.cup, lamp: keep ? outOf(p.table, p.lamp) : p.lamp, last: keep ? "keep" : "clear" });
  const note = !p.visible ? tr("Tắt con mắt của collection là ẩn cả nhóm một lần. Không vật nào đổi chỗ.", "Turning off the collection's eye hides the whole group at once. Nothing changes place.")
    : p.last === "clear" ? tr("Clear Parent: cốc và đèn dùng lại tọa độ riêng cũ của chúng, nên nhảy khỏi bàn nếu bàn đã dời.", "Clear Parent: the cup and lamp go back to their own old coordinates, so they jump off if the table has moved.")
      : p.last === "keep" ? tr("Clear and Keep Transformation: hết cha nhưng đứng yên tại chỗ. Từ giờ bàn đi một mình.", "Clear and Keep Transformation: no parent, yet they stay where they are. From now on the table moves alone.")
        : falling ? tr("Cả ba vẫn chung collection Desk, nhưng collection chỉ là thư mục: dời bàn thì cốc và đèn bị bỏ lại giữa không trung.", "All three are still in the Desk collection, but a collection is only a folder: move the table and the cup and lamp are left hanging in the air.")
          : p.parent ? tr("Bàn là cha: mọi Move, Rotate của bàn kéo cốc và đèn theo. Cốc vẫn tự dời riêng được trên mặt bàn.", "The table is the parent: every Move or Rotate carries the cup and lamp along. The cup can still move on its own.")
            : tr("Bàn, cốc và đèn nằm chung collection Desk. Dời thử cái bàn xem sao.", "The table, cup and lamp are in one collection, Desk. Try moving the table.");
  const tint = (c: Pose, base: number) => (onTable(c) ? base : 0xff6b6b);
  const parts: Part[] = p.visible ? [
    { mesh: place(TABLE, set3(p.table)), color: 0xa9784b, wire: ORANGE },
    { mesh: place(CUP, set3(cup)), color: tint(cup, 0x7fb2e5), smooth: 60, wire: null },
    { mesh: place(LAMP, set3(lamp)), color: tint(lamp, 0xe3cf8a), smooth: 50, wire: null },
    ...(p.parent ? [{ lines: [cup, lamp].map((c): [V3, V3] => [[p.table.x, p.table.y, 1.02], [c.x, c.y, 1.02]]), color: 0xffffff, front: true }] : []),
  ] : [];
  return (
    <Frame
      title={tr("Chung thư mục hay cùng di chuyển?", "Same folder or moving together?")}
      note={note}
      params={params}
      tasks={[
        { id: "left", label: tr("Dời bàn mà để cốc và đèn bị bỏ lại, dù cả ba chung collection", "Move the table and leave the cup and lamp behind, though all share a collection"), now: !p.parent && moved && falling === 2 && p.last === "move" },
        { id: "carry", label: tr("Dời bàn ít nhất 1 m và cả cốc lẫn đèn vẫn ở trên mặt bàn", "Move the table at least 1 m with both the cup and lamp still on it"), now: p.parent && Math.abs(p.table.x) >= 1 && !falling },
        { id: "keep", label: tr("Bỏ cha khi bàn đã dời, mà không vật nào nhảy đi", "Remove the parent after the table has moved, without anything jumping"), now: p.last === "keep" && moved && !falling },
      ]}
    >
      <View3D label={tr("Bàn, cốc và đèn", "Table, cup and lamp")} parts={parts} camera={[1.8, -8, 4.6]} target={[0, 0, 0.8]} />
      <Controls>
        <div>
          <Range label="Location X" hint={tr("bàn", "table")} value={p.table.x} min={-2.4} max={2.4} step={0.2} unit=" m" onChange={(x) => move({ x })} />
          <Range label="Rotation Z" hint={tr("bàn", "table")} value={p.table.r} min={-90} max={90} step={10} unit="°" onChange={(r) => move({ r })} />
          <Range label="Location X" hint={tr("cốc", "cup")} value={Math.round(p.cup.x * 10) / 10} min={-2.4} max={2.4} step={0.1} unit=" m" onChange={(x) => set({ cup: { ...p.cup, x }, last: "" })} />
        </div>
        <div className="space-y-3">
          <Row label={tr("Quan hệ cha con", "Parenting")}>
            <Button on={p.parent} disabled={p.parent} onClick={() => set({ parent: true, cup: into(p.table, p.cup), lamp: into(p.table, p.lamp), last: "" })}>Ctrl P: Object</Button>
            <Button disabled={!p.parent} onClick={() => clearing(false)}>Alt P: Clear Parent</Button>
            <Button disabled={!p.parent} onClick={() => clearing(true)}>Alt P: Clear and Keep Transformation</Button>
          </Row>
          <Check label={tr("Hiện collection Desk", "Show the Desk collection")} value={p.visible} onChange={(visible) => set({ visible })} />
        </div>
      </Controls>
    </Frame>
  );
}
