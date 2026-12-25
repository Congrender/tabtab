"use client";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { edgeFaces, edgeKey, mean, sides, type V3 } from "@/lib/sandbox/mesh";
import { CLAY, Controls, Frame, ORANGE, View3D, axes, segments, useParams, WHITE } from "./kit";

/** A cube whose vertices, edges and faces can be removed, and one vertex that can be moved along X, Y and Z. */
const VERTS: V3[] = [[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0], [-1, -1, 2], [1, -1, 2], [1, 1, 2], [-1, 1, 2]];
const FACES = [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
const EDGES = [...edgeFaces({ verts: VERTS, faces: FACES }).keys()];
const PICKED = 5;
type Kind = "none" | "vertex" | "edge" | "face";
const START = { x: 1, y: -1, z: 2, removed: "none" as Kind };

export default function AnatomyDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const verts = VERTS.map((v, i): V3 => (i === PICKED ? [p.x, p.y, p.z] : v));
  const goneEdge = edgeKey(4, 5);
  const faces = FACES.filter((f, i) => (p.removed === "vertex" ? !f.includes(PICKED) : p.removed === "edge" ? !sides(f).some(([a, b]) => edgeKey(a, b) === goneEdge) : p.removed === "face" ? i !== 2 : true));
  const edges = EDGES.filter((k) => (p.removed === "vertex" ? !k.split("_").includes(String(PICKED)) : p.removed === "edge" ? k !== goneEdge : true)).map((k) => k.split("_").map(Number) as [number, number]);
  const dots = verts.filter((_, i) => p.removed !== "vertex" || i !== PICKED);
  const mesh = { verts, faces };
  const moved = VERTS[PICKED].some((v, i) => v !== [p.x, p.y, p.z][i]);
  const note = {
    none: moved
      ? tr(`Đỉnh cam đang ở (${p.x}, ${p.y}, ${p.z}). Ba cạnh và ba mặt nối vào nó bị kéo theo: chúng không có vị trí riêng, chỉ dựa vào các đỉnh.`, `The orange vertex is at (${p.x}, ${p.y}, ${p.z}). The three edges and three faces that use it follow: they have no place of their own, only vertices do.`)
      : tr("8 đỉnh, 12 cạnh, 6 mặt. Kéo X, Y, Z và xem đỉnh cam đi theo mũi tên màu nào.", "8 vertices, 12 edges, 6 faces. Drag X, Y, Z and see which colored arrow the orange vertex follows."),
    vertex: tr("Mất một đỉnh thì ba cạnh và ba mặt dùng nó cũng mất theo.", "Without this vertex, the three edges and three faces that used it are gone too."),
    edge: tr("Mất một cạnh thì hai mặt hai bên mất theo, còn đủ 8 đỉnh.", "Without this edge, the two faces beside it are gone, but all 8 vertices remain."),
    face: tr("Chỉ mất tấm phủ: đỉnh và cạnh còn nguyên. Khi render, chỗ này là một lỗ nhìn xuyên vào trong.", "Only the skin is gone: vertices and edges are still there. In a render this is a hole you can see through."),
  }[p.removed];
  return (
    <Frame
      title={tr("Đỉnh, cạnh, mặt và ba trục", "Vertices, edges, faces and the three axes")}
      note={note}
      params={params}
      tasks={[
        { id: "up", label: tr("Kéo đỉnh cam lên cao 3 m mà không đổi vị trí ngang", "Raise the orange vertex to 3 m without moving it sideways"), now: p.z >= 3 && p.x === 1 && p.y === -1 },
        { id: "back", label: tr("Đẩy đỉnh cam ra phía sau, tới chỗ Y = 0", "Push the orange vertex back until Y = 0"), now: p.y === 0 },
        { id: "hole", label: tr("Tạo một lỗ mà vẫn giữ đủ 8 đỉnh và 12 cạnh", "Make a hole while keeping all 8 vertices and 12 edges"), now: p.removed === "face" },
      ]}
    >
      <View3D
        label={tr("Khối lập phương với đỉnh, cạnh và mặt", "A cube with its vertices, edges and faces")}
        target={[0, 0, 1.6]}
        camera={[5, -8.4, 5.2]}
        parts={[
          { mesh, color: CLAY, wire: null, opacity: 0.85 },
          { lines: segments({ verts, faces: [] }, edges), thick: 0.018, color: 0x9fb4d8 },
          { dots: dots.filter((v) => v !== verts[PICKED]), color: WHITE, size: 9, front: true },
          ...(p.removed === "vertex" ? [] : [{ dots: [verts[PICKED]], color: ORANGE, size: 15, front: true }]),
          ...axes([-1.9, -1.9, 0], 1.1),
          ...["X", "Y", "Z"].map((text, i) => ({ text, color: [0xff5566, 0x8bdc3a, 0x4b9dff][i], at: [-1.9 + (i === 0 ? 1.35 : 0), -1.9 + (i === 1 ? 1.35 : 0), i === 2 ? 1.35 : 0.05] as V3 })),
          ...(p.removed === "face" ? [{ text: tr("lỗ", "hole"), at: mean(FACES[2].map((i) => verts[i])) }] : []),
        ]}
      />
      <Facts items={[["Vertices", String(dots.length)], ["Edges", String(edges.length)], ["Faces", String(faces.length)]]} />
      <Controls>
        <div>
          <Range label="X" hint={tr("trái, phải", "left, right")} value={p.x} min={-1} max={3} step={0.5} unit=" m" onChange={(x) => set({ x })} />
          <Range label="Y" hint={tr("trước, sau", "front, back")} value={p.y} min={-3} max={1} step={0.5} unit=" m" onChange={(y) => set({ y })} />
          <Range label="Z" hint={tr("dưới, trên", "down, up")} value={p.z} min={0} max={4} step={0.5} unit=" m" onChange={(z) => set({ z })} />
        </div>
        <Seg label={tr("Bỏ đi một thành phần", "Take away one element")} value={p.removed} onChange={(v) => set({ removed: v as Kind })} options={[["none", tr("Không bỏ", "Nothing")], ["vertex", "Vertex"], ["edge", "Edge"], ["face", "Face"]]} />
      </Controls>
    </Frame>
  );
}
