"use client";
import { useMemo } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { corners, cutBox, inset, normal } from "@/lib/sandbox/mesh";
import { CLAY, Controls, Frame, ORANGE, View3D, useParams } from "./kit";

/** Four selected faces on the front of a panel, inset as one piece or one by one. */
const PANEL = cutBox([-1.8, -0.8, 0, 0.8, 1.8], [-0.25, 0.25], [0, 0.5, 1.3, 2.1, 2.6]);
const MIDDLE = PANEL.faces.map((_, i) => i).filter((i) => normal(corners(PANEL, i))[1] < -0.9 && corners(PANEL, i).every(([x, , z]) => Math.abs(x) <= 0.8 && z >= 0.5 && z <= 2.1));
const START = { thickness: 0.1, depth: 0, individual: false, outset: false };

export default function InsetDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const room = p.outset ? 0.45 : p.individual ? 0.4 : 0.8;
  const thickness = Math.min(p.thickness, room);
  const mesh = useMemo(() => inset(PANEL, MIDDLE, p.outset ? -thickness : thickness, p.depth, p.individual), [p, thickness]);
  const closed = !p.outset && thickness >= room - 0.001;
  const extra = mesh.faces.length - PANEL.faces.length;
  const note = p.thickness === 0 ? tr("Thickness bằng 0: viền mới có bề dày bằng không nhưng vẫn nằm đó, giống lỗi extrude rồi hủy.", "Thickness 0: the new border has no width but is still there, like an extrude you cancelled.")
    : closed ? tr("Viền dày bằng nửa mặt nên phần giữa co lại thành một điểm. Dày thêm nữa là các cạnh chồng chéo.", "The border is half as wide as the face, so the middle has shrunk to a point. Any thicker and the edges would overlap.")
      : p.outset ? tr("Outset: viền mọc ra ngoài vùng chọn, phần giữa giữ nguyên cỡ.", "Outset: the border grows outside the selection, and the middle keeps its size.")
        : p.individual ? tr("Individual: mỗi mặt có viền riêng, nên thành bốn ô tách nhau.", "Individual: each face gets its own border, so you have four separate cells.")
          : tr("Bốn mặt liền nhau được coi là một mảng, nên chỉ có một viền chung bao ngoài.", "The four joined faces count as one piece, so there is a single border around them.") + (p.depth ? tr(p.depth < 0 ? " Depth âm làm vùng giữa lõm vào." : " Depth dương đẩy vùng giữa ra.", p.depth < 0 ? " A negative Depth sinks the middle." : " A positive Depth pushes the middle out.") : "");
  return (
    <Frame
      title={tr("Tạo viền bằng Inset", "Make a border with Inset")}
      note={note}
      params={params}
      tasks={[
        { id: "tv", label: tr("Làm một màn hình lõm vào trong khung, viền rộng từ 0.1 m", "Make one screen sunk into a frame at least 0.1 m wide"), now: !p.individual && !p.outset && p.thickness >= 0.1 && !closed && p.depth <= -0.1 },
        { id: "keys", label: tr("Làm bốn phím bấm nổi riêng từng phím", "Make four separate raised buttons"), now: p.individual && p.thickness >= 0.05 && !closed && p.depth >= 0.1 },
        { id: "point", label: tr("Tăng Thickness tới mức các mặt giữa biến mất", "Raise Thickness until the middle faces vanish"), now: closed },
      ]}
    >
      <View3D label={tr("Tấm bảng có bốn mặt giữa đang chọn", "A panel with four middle faces selected")} camera={[2.4, -6.4, 2.9]} target={[0, 0, 1.3]} parts={[{ mesh, color: (f) => (MIDDLE.includes(f) ? ORANGE : f >= PANEL.faces.length ? 0xf0cfa4 : CLAY) }]} />
      <Facts items={[[tr("Mặt trước khi inset", "Faces before"), String(PANEL.faces.length)], [tr("Mặt viền mới", "New border faces"), String(extra)], ["Thickness", `${Math.round(thickness * 100) / 100} m`]]} />
      <Controls>
        <div>
          <Range label="Thickness" value={p.thickness} min={0} max={0.8} step={0.05} unit=" m" onChange={(thickness) => set({ thickness })} />
          <Range label="Depth" hint={tr("giữ Ctrl", "hold Ctrl")} value={p.depth} min={-0.4} max={0.4} step={0.05} unit=" m" onChange={(depth) => set({ depth })} />
        </div>
        <div className="space-y-3">
          <Seg label="Individual" value={p.individual ? "1" : "0"} onChange={(v) => set({ individual: v === "1", ...(v === "1" ? { outset: false } : {}) })} options={[["0", tr("Tắt", "Off")], ["1", tr("Bật (phím I)", "On (I key)")]]} />
          <Seg label="Outset" value={p.outset ? "1" : "0"} onChange={(v) => set({ outset: v === "1", ...(v === "1" ? { individual: false } : {}) })} options={[["0", tr("Tắt", "Off")], ["1", tr("Bật (phím O)", "On (O key)")]]} />
        </div>
      </Controls>
    </Frame>
  );
}
