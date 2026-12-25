"use client";
import { useMemo } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { corners, cutBox, extrude, islands, len, mean, normal, place, sub, weld } from "@/lib/sandbox/mesh";
import type { PolyMesh } from "@/lib/sandbox/subdiv";
import { Button, CLAY, Controls, Frame, ORANGE, Row, View3D, useParams } from "./kit";

/** Click faces, press E, drag, then confirm or cancel. Cancelling keeps the new geometry on top of the old one. */
/** Its top is domed, so every top face points a slightly different way. */
const SLAB = place(cutBox([-1.5, -0.5, 0.5, 1.5], [-1, 0, 1], [0, 0.7]), ([x, y, z]) => [x, y, z ? z - 0.13 * x * x - 0.2 * y * y : 0]);
const TOPS = SLAB.faces.map((_, i) => i).filter((i) => normal(corners(SLAB, i))[2] > 0.6);
const START = { mesh: SLAB as PolyMesh, picked: [TOPS[0]] as number[], live: false, individual: false, distance: 0.8, last: "" };

/** Faces that lie exactly on another face or have no area. */
function hidden(m: PolyMesh) {
  const centers = m.faces.map((_, i) => mean(corners(m, i)));
  const flat = m.faces.map((_, i) => { const c = corners(m, i); return new Set(c.map((v) => v.map((x) => x.toFixed(3)).join())).size < 3; });
  return centers.filter((c, i) => flat[i] || centers.some((d, j) => j < i && !flat[j] && len(sub(c, d)) < 1e-4)).length;
}

export default function ExtrudeDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const shown = useMemo(() => (p.live ? extrude(p.mesh, p.picked, p.distance, p.individual) : p.mesh), [p]);
  const trash = useMemo(() => (p.live ? 0 : hidden(p.mesh)), [p.live, p.mesh]);
  const pieces = islands(p.mesh, p.picked).length;
  const toggle = (f: number) => { if (!p.live && normal(corners(p.mesh, f)).some(Number.isFinite)) set({ picked: p.picked.includes(f) ? p.picked.filter((x) => x !== f) : [...p.picked, f], last: "" }); };
  const note = p.live
    ? p.individual && p.picked.length > 1 ? tr("Extrude Individual: mỗi mặt mọc một khối riêng theo hướng của chính nó, nên các khối tách nhau ra.", "Extrude Individual: each face grows its own block in its own direction, so the blocks split apart.")
      : tr(`Đang extrude: mặt được nhân bản và nối bằng mặt bên. ${p.picked.length > 1 ? "Các mặt liền nhau mọc thành một khối chung." : "Kéo thanh Extrude rồi xác nhận."}`, `Extruding: the face is copied and joined by side faces. ${p.picked.length > 1 ? "Neighboring faces grow as one block." : "Drag Extrude, then confirm."}`)
    : trash ? tr(`Bạn đã hủy, nhưng chỉ phần di chuyển bị hủy. Còn ${trash} mặt thừa nằm chồng khít lên hình cũ, mắt không thấy được.`, `You cancelled, but only the move was cancelled. ${trash} extra faces lie exactly on the old shape, where you cannot see them.`)
      : p.last === "weld" ? tr("Merge By Distance gộp các đỉnh trùng nhau, và mặt thừa biến mất theo.", "Merge By Distance welded the doubled vertices, and the extra faces went with them.")
        : !p.picked.length ? tr("Bấm vào một mặt để chọn, rồi bấm E.", "Click a face to select it, then press E.")
          : tr(`Đang chọn ${p.picked.length} mặt. Bấm thêm mặt khác nếu muốn, rồi bấm E.`, `${p.picked.length} face(s) selected. Click more if you like, then press E.`);
  return (
    <Frame
      title={tr("Extrude, xác nhận và hủy", "Extrude, confirm and cancel")}
      note={note}
      params={params}
      about={tr("Bấm mặt để chọn, kéo để xoay. Mô phỏng khái niệm, không phải Blender.", "Click faces to select, drag to turn. A concept simulation, not Blender.")}
      tasks={[
        { id: "one", label: tr("Kéo hai mặt liền nhau lên thành một khối chung", "Pull two neighboring faces up as one block"), now: p.live && !p.individual && p.picked.length >= 2 && pieces === 1 && p.distance >= 0.4 },
        { id: "each", label: tr("Kéo hai mặt liền nhau lên thành hai khối tách rời", "Pull two neighboring faces up as two separate blocks"), now: p.live && p.individual && p.picked.length >= 2 && pieces < p.picked.length && p.distance >= 0.4 },
        { id: "clean", label: tr("Hủy một lần extrude, tìm mặt thừa rồi dọn sạch", "Cancel an extrude, find the extra faces and clean them up"), now: p.last === "weld" && !trash },
      ]}
    >
      <View3D label={tr("Khối dẹt với các mặt chọn được", "A slab with selectable faces")} tall camera={[3, -6, 4.6]} target={[0, 0, 0.7]} onPick={(_, f) => toggle(f)} parts={[{ mesh: shown, color: (f) => (p.picked.includes(f) ? ORANGE : CLAY), pick: "slab" }]} />
      <Facts items={[["Vertices", String(shown.verts.length)], ["Faces", String(shown.faces.length)], [tr("Mặt thừa bị che", "Hidden extra faces"), p.live ? "-" : String(trash)]]} />
      <Controls>
        <div className="space-y-3">
          <Row label={tr("Thao tác", "Operation")}>
            <Button disabled={p.live || !p.picked.length || p.mesh.faces.length > 150} onClick={() => set({ live: true, last: "" })}>E: Extrude</Button>
            <Button disabled={!p.live} onClick={() => set({ mesh: shown, live: false, last: "ok" })}>LMB: {tr("Xác nhận", "Confirm")}</Button>
            <Button disabled={!p.live} onClick={() => set({ mesh: extrude(p.mesh, p.picked, 0, p.individual), live: false, last: "cancel" })}>RMB: {tr("Hủy", "Cancel")}</Button>
            <Button disabled={p.live} onClick={() => { const mesh = weld(p.mesh); set({ mesh, picked: [], last: trash ? "weld" : "" }); }}>M: By Distance</Button>
          </Row>
          <Row label={tr("Hoặc chọn mặt trên ở đây", "Or pick top faces here")}>
            {TOPS.map((f, i) => <Button key={f} on={p.picked.includes(f)} disabled={p.live || f >= p.mesh.faces.length} onClick={() => toggle(f)}>{i + 1}</Button>)}
          </Row>
        </div>
        <div className="space-y-3">
          <Seg label={tr("Kiểu extrude", "Extrude type")} value={p.individual ? "i" : "r"} onChange={(v) => set({ individual: v === "i" })} options={[["r", "Extrude Region"], ["i", "Extrude Individual Faces"]]} />
          <Range label="Extrude" hint={tr("khi đang kéo", "while dragging")} value={p.distance} min={-0.4} max={1.6} step={0.1} unit=" m" onChange={(distance) => set({ distance })} />
        </div>
      </Controls>
    </Frame>
  );
}
