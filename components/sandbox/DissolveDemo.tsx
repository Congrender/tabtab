"use client";
import { useHub } from "@/hub/context";
import { Facts, Seg } from "@/hub/sandbox";
import { edgeKey, mix, plane, sides, tidy, type Edge, type V3 } from "@/lib/sandbox/mesh";
import type { PolyMesh } from "@/lib/sandbox/subdiv";
import { CLAY, Controls, Frame, ORANGE, View3D, segments, useParams } from "./kit";

/** The same selected edge, removed in different ways. */
type Way = "none" | "delete" | "faces" | "dissolve" | "center" | "last";
const N = 5;
const SHEET: PolyMesh = (() => {
  const m = plane(N, N, 4, 4);
  return { verts: m.verts.map(([x, y]): V3 => [x, y, 0.75 * Math.cos((x * Math.PI) / 6) * Math.cos((y * Math.PI) / 6)]), faces: m.faces };
})();
const EDGE: Edge = [2 * (N + 1) + 2, 2 * (N + 1) + 3];
const START = { way: "none" as Way };

function remove(way: Way): PolyMesh {
  const key = edgeKey(...EDGE);
  const beside = SHEET.faces.map((_, i) => i).filter((i) => sides(SHEET.faces[i]).some(([a, b]) => edgeKey(a, b) === key));
  const rest = SHEET.faces.filter((_, i) => !beside.includes(i));
  if (way === "none") return SHEET;
  if (way === "delete" || way === "faces") return { verts: SHEET.verts, faces: rest };
  if (way === "dissolve") {
    // Walk both faces around the shared edge.
    const [f, g] = beside.map((i) => SHEET.faces[i]);
    const from = (l: number[], a: number, b: number) => { const i = l.indexOf(a); const r = [...l.slice(i), ...l.slice(0, i)]; return r[1] === b ? [...r.slice(1), r[0]] : r; };
    const [a, b] = EDGE;
    const F = from(f, a, b), G = from(g, b, a);
    return { verts: SHEET.verts, faces: [...rest, [...F.slice(0, -1), ...G.slice(0, -1)]] };
  }
  const verts = [...SHEET.verts];
  verts[EDGE[0]] = way === "center" ? mix(verts[EDGE[0]], verts[EDGE[1]], 0.5) : verts[EDGE[1]];
  return { verts, faces: SHEET.faces.map((f) => f.map((v) => (v === EDGE[1] ? EDGE[0] : v)).filter((v, i, l) => v !== l[(i + 1) % l.length])) };
}

export default function DissolveDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const mesh = remove(p.way);
  const has = (n: number) => mesh.faces.filter((f) => f.length === n).length;
  const merged = p.way === "center" || p.way === "last";
  const note = {
    none: tr("Cạnh cam đang được chọn. Thử từng lệnh và xem bề mặt còn kín không.", "The orange edge is selected. Try each command and check whether the surface stays closed."),
    delete: tr("Delete Edges xóa cạnh cùng hai mặt dùng nó, nên để lại một lỗ. Hai đỉnh vẫn còn vì cạnh khác đang dùng.", "Delete Edges removes the edge and the two faces that use it, leaving a hole. Its two vertices stay because other edges use them."),
    faces: tr("Only Faces xóa hai mặt nhưng giữ lại cạnh, nên có một sợi dây vắt ngang lỗ.", "Only Faces removes the two faces but keeps the edge, so a wire is left across the hole."),
    dissolve: tr("Dissolve Edges chỉ bỏ đường ngăn: hai tứ giác nhập thành một mặt 6 cạnh, bề mặt vẫn kín.", "Dissolve Edges only drops the divider: two quads become one 6-sided face and the surface stays closed."),
    center: tr("Merge At Center gom hai đỉnh về trung điểm. Hai tứ giác bên cạnh mất một cạnh nên thành tam giác.", "Merge At Center brings the two vertices together halfway. The two quads beside them lose a side and become triangles."),
    last: tr("Merge At Last: đỉnh chọn trước chạy về chỗ đỉnh chọn sau cùng, nên các mặt bên trái bị kéo dài.", "Merge At Last: the first vertex moves to the one selected last, so the faces on the left get stretched."),
  }[p.way];
  return (
    <Frame
      title={tr("Một cạnh, nhiều cách xóa", "One edge, many ways to remove it")}
      note={note}
      params={params}
      tasks={[
        { id: "hole", label: tr("Bỏ cạnh cam sao cho để lại một lỗ trống hoàn toàn", "Remove the orange edge so that a completely empty hole is left"), now: p.way === "delete" },
        { id: "ngon", label: tr("Bỏ cạnh cam mà bề mặt vẫn kín và không đỉnh nào nhúc nhích", "Remove the orange edge with the surface still closed and no vertex moved"), now: p.way === "dissolve" },
        { id: "tri", label: tr("Làm lưới bớt đúng một đỉnh mà vẫn kín", "Make the mesh lose exactly one vertex and stay closed"), now: merged },
      ]}
    >
      <View3D
        label={tr("Tấm lưới sau khi xóa", "The sheet after the command")}
        camera={[2.4, -5.8, 4.8]}
        target={[0, 0, 0.3]}
        floor={-0.5}
        parts={[
          { mesh, color: (f) => (mesh.faces[f].length > 4 ? 0x6fc2b4 : mesh.faces[f].length < 4 ? 0xb99be8 : CLAY) },
          ...(p.way === "none" || p.way === "faces" ? [{ lines: segments(SHEET, [EDGE]), thick: 0.03, color: ORANGE }] : []),
          { dots: merged ? [mesh.verts[EDGE[0]]] : EDGE.map((v) => SHEET.verts[v]), color: ORANGE, size: 10, front: true },
        ]}
      />
      <Facts items={[["Vertices", String(merged ? tidy(mesh).verts.length : SHEET.verts.length)], ["Faces", String(mesh.faces.length)], ["Tri, quad, n-gon", `${has(3)}, ${has(4)}, ${mesh.faces.filter((f) => f.length > 4).length}`]]} />
      <Controls>
        <div className="sm:col-span-2">
          <Seg label={tr("Lệnh", "Command")} value={p.way} onChange={(v) => set({ way: v as Way })} options={[["none", tr("Chưa làm gì", "Nothing yet")], ["delete", "X: Delete Edges"], ["faces", "X: Only Faces"], ["dissolve", "X: Dissolve Edges"], ["center", "M: Merge At Center"], ["last", "M: Merge At Last"]]} />
        </div>
      </Controls>
    </Frame>
  );
}
