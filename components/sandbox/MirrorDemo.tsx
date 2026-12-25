"use client";
import { useMemo } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range } from "@/hub/sandbox";
import { join, prism, weld, type V3 } from "@/lib/sandbox/mesh";
import type { PolyMesh } from "@/lib/sandbox/subdiv";
import { Check, Controls, Frame, ORANGE, Row, View3D, useParams } from "./kit";

/** Half a mask and a Mirror modifier. The mirror goes through the Origin, which starts in the wrong place. */
const START = { origin: -0.4, x: true, z: false, pull: 0, clipping: false, merge: true };
/** Outline of the right half in X and Z; the first and last point lie on the middle line. */
const HALF: [number, number][] = [[0, 0.1], [0.35, 0.2], [0.55, 0.6], [1, 0.9], [1.15, 1.5], [0.8, 1.7], [0.35, 1.45], [0, 1.6]];
const flip = (m: PolyMesh, axis: 0 | 2, at: number): PolyMesh => ({ verts: m.verts.map((v) => v.map((x, i) => (i === axis ? 2 * at - x : x)) as V3), faces: m.faces.map((f) => [...f].reverse()) });

export default function MirrorDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  // Clipping holds the middle vertices on the mirror once they are there.
  const pull = p.clipping ? 0 : p.pull;
  const half = useMemo(() => { const m = prism(HALF.map(([x, z], i): [number, number] => [i === 0 || i === HALF.length - 1 ? pull : x, z]), 0, 0.45); return { verts: m.verts.map(([x, z, y]): V3 => [x, y - 0.2, z]), faces: m.faces.map((f) => [...f].reverse()) }; }, [pull]);
  const { mesh, own } = useMemo(() => {
    let m: PolyMesh = half;
    if (p.x) m = join(m, flip(m, 0, p.origin));
    if (p.z) m = join(m, flip(m, 2, 0));
    // Merge also removes the two middle walls when they meet.
    return { mesh: p.merge ? weld(m, 0.02) : m, own: half.faces.length };
  }, [half, p]);
  const gap = p.x ? Math.max(0, pull - p.origin) * 2 : 0;
  const overlap = p.x && pull < p.origin - 0.001;
  const joined = p.x && Math.abs(pull - p.origin) < 0.01;
  const copies = (p.x ? 2 : 1) * (p.z ? 2 : 1);
  const note = !p.x && !p.z ? tr("Chưa chọn trục nào nên Mirror không làm gì. Chỉ còn nửa bạn thật sự dựng.", "No axis is chosen, so Mirror does nothing. Only the half you modeled is left.")
    : overlap ? tr("Hai nửa lấn vào nhau: đường giữa đã vượt sang bên kia gương.", "The halves run into each other: the middle line has crossed to the other side of the mirror.")
      : gap > 0.01 && p.origin !== 0 ? tr(`Gương đi qua Origin, mà Origin lệch khỏi đường giữa ${Math.abs(p.origin)} m, nên hở ${gap.toFixed(1)} m. Dời Origin về đường giữa.`, `The mirror goes through the Origin, which is ${Math.abs(p.origin)} m off the middle line, so there is a ${gap.toFixed(1)} m gap. Move the Origin to the middle line.`)
        : gap > 0.01 ? tr("Bạn vừa kéo đường giữa rời khỏi gương nên hở ra một khe. Bật Clipping thì nó dính lại.", "You pulled the middle line off the mirror and opened a gap. Turn on Clipping and it sticks.")
          : p.clipping && p.pull ? tr("Clipping giữ đường giữa dính vào gương: bạn kéo mà không hở khe.", "Clipping keeps the middle line on the mirror: you pull, and no gap opens.")
            : p.merge ? tr("Hai nửa gặp nhau ngay trên gương và Merge hàn các đỉnh trùng, nên đây là một lưới liền.", "The halves meet on the mirror and Merge welds the matching vertices, so this is one mesh.")
              : tr("Trông liền nhưng Merge đang tắt: ở giữa có hai hàng đỉnh nằm chồng lên nhau.", "It looks joined, but Merge is off: two rows of vertices lie on top of each other in the middle.");
  return (
    <Frame
      title={tr("Gương nằm ở đâu?", "Where is the mirror?")}
      note={note}
      params={params}
      tasks={[
        { id: "join", label: tr("Đưa gương về đúng chỗ để hai nửa ghép thành một mặt nạ liền", "Put the mirror in the right place so the halves become one mask"), now: joined && p.merge },
        { id: "clip", label: tr("Kéo đường giữa mà không làm hở khe", "Pull the middle line without opening a gap"), now: joined && p.clipping && Math.abs(p.pull) >= 0.2 },
        { id: "four", label: tr("Từ nửa mặt nạ này tạo ra 4 bản đối xứng", "Turn this half mask into 4 symmetrical copies"), now: copies === 4 },
      ]}
    >
      <View3D
        label={tr("Mặt nạ và mặt phẳng gương", "The mask and the mirror plane")}
        camera={p.z ? [1.8, -7, 2.4] : [1.3, -5.2, 2.1]}
        target={[0, 0, p.z ? 0.2 : 0.9]}
        floor={p.z ? null : -0.05}
        parts={[
          { mesh, color: (f) => (f < own ? 0xd7a15f : 0x7f9cc6) },
          ...(p.x ? [{ mesh: { verts: [[p.origin, -0.9, p.z ? -1.9 : 0], [p.origin, 0.9, p.z ? -1.9 : 0], [p.origin, 0.9, 2], [p.origin, -0.9, 2]] as V3[], faces: [[0, 1, 2, 3]] }, color: 0x9fd0ff, opacity: 0.16, wire: 0x9fd0ff }] : []),
          { dots: [[p.origin, 0, 0]], color: ORANGE, size: 12, front: true },
          { text: "Origin", at: [p.origin, -0.2, -0.2], color: ORANGE, size: 0.2 },
        ]}
      />
      <Facts items={[[tr("Bạn dựng", "You model"), `${half.verts.length} ${tr("đỉnh", "vertices")}`], [tr("Sau Mirror", "After Mirror"), `${mesh.verts.length} ${tr("đỉnh", "vertices")}`], [tr("Khe hở", "Gap"), overlap ? tr("Lấn nhau", "Overlap") : `${gap.toFixed(1)} m`]]} />
      <Controls>
        <div>
          <Range label="Origin X" value={p.origin} min={-0.8} max={0.8} step={0.1} unit=" m" onChange={(origin) => set({ origin })} />
          <Range label={tr("Kéo đường giữa", "Move the middle line")} hint="Edit Mode, G X" value={p.pull} min={-0.3} max={0.3} step={0.1} unit=" m" onChange={(pull) => set({ pull })} />
        </div>
        <Row label="Mirror">
          <div className="grid w-full grid-cols-2">
            <Check label="Axis X" value={p.x} onChange={(x) => set({ x })} />
            <Check label="Axis Z" value={p.z} onChange={(z) => set({ z })} />
            <Check label="Clipping" value={p.clipping} onChange={(clipping) => set({ clipping })} />
            <Check label="Merge" value={p.merge} onChange={(merge) => set({ merge })} />
          </div>
        </Row>
      </Controls>
    </Frame>
  );
}
