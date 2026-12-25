"use client";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { bevelOutline, prism, type V3 } from "@/lib/sandbox/mesh";
import { CLAY, Check, Controls, Frame, ORANGE, View3D, useParams } from "./kit";

/** Bevel on the upright edges of a block: Width, Segments, Profile Shape and Clamp Overlap. */
const START = { which: "one" as "one" | "all", width: 0.3, segments: 1, shape: 0.5, clamp: true };
const SQUARE: [number, number][] = [[-1.1, -0.9], [1.1, -0.9], [1.1, 0.9], [-1.1, 0.9]];

export default function BevelDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const limit = p.which === "all" ? 0.9 : 1.8;
  const over = p.width > limit;
  const width = p.clamp ? Math.min(p.width, limit) : p.width;
  const chosen = (i: number) => p.which === "all" || i === 1;
  const outline = bevelOutline(SQUARE, (i) => (chosen(i) ? width : 0), p.segments, p.shape);
  const mesh = prism(outline, 0, 1.4);
  const n = outline.length;
  // Side faces that belong to a bevel: those between two points of the same corner.
  const owner = SQUARE.flatMap((_, i) => (chosen(i) ? Array(p.segments + 1).fill(i) : [i]));
  const isBevel = (f: number) => f > 1 && owner[f - 2] === owner[(f - 1) % n];
  const extra = p.segments * (p.which === "all" ? 4 : 1);
  const tight = p.segments === 1;
  const note = over && !p.clamp ? tr("Clamp Overlap tắt nên các vết vát lấn qua nhau và mặt bị lộn. Bật lại để Width tự dừng đúng lúc.", "Clamp Overlap is off, so the bevels run into each other and the faces turn inside out. Turn it on and Width stops in time.")
    : over ? tr("Clamp Overlap giữ hai vết vát chạm nhau là dừng, dù bạn kéo Width lớn hơn.", "Clamp Overlap stops the bevels where they touch, even if you drag Width further.")
      : tight ? tr("Segments 1: cạnh thành một mặt phẳng vát chéo. Shape chưa có tác dụng vì chưa có đỉnh nào ở giữa.", "Segments 1: the edge becomes one slanted face. Shape does nothing yet, because there are no points in between.")
        : p.shape < 0.24 ? tr("Shape dưới 0.25: đường cong lõm vào trong, như gờ chỉ trang trí.", "Shape below 0.25: the curve bends inward, like a decorative molding.")
          : p.shape < 0.27 ? tr("Shape 0.25: các điểm nằm thẳng hàng, nên nhiều Segments cũng chỉ là mặt phẳng.", "Shape 0.25: the points line up, so even many segments look flat.")
            : p.shape > 0.75 ? tr("Shape gần 1: đường cong phồng ra, gần trở lại góc vuông ban đầu. Đây là cách thêm cạnh đỡ cho Subdivision.", "Shape near 1: the curve bulges out, almost back to the original corner. This is a way to add support edges for Subdivision.")
              : tr(`${p.segments} đoạn nối thành cung. Càng nhiều đoạn càng tròn, và càng nặng.`, `${p.segments} segments form an arc. More segments look rounder and cost more faces.`);
  return (
    <Frame
      title={tr("Vát cạnh: rộng, tròn, lồi, lõm", "Bevel: wide, round, bulging, hollow")}
      note={note}
      params={params}
      tasks={[
        { id: "round", label: tr("Bo tròn cả bốn cạnh đứng, đủ mịn (từ 5 đoạn)", "Round all four upright edges smoothly (5 segments or more)"), now: p.which === "all" && p.segments >= 5 && Math.abs(p.shape - 0.5) <= 0.1 && width >= 0.2 },
        { id: "hollow", label: tr("Tạo một rãnh lõm ở cạnh đang chọn", "Carve a hollow into the selected edge"), now: p.shape <= 0.15 && p.segments >= 4 && width >= 0.2 },
        { id: "clamp", label: tr("Kéo Width quá lớn mà mặt trên không bị lộn", "Drag Width too far without the top face turning inside out"), now: over && p.clamp },
      ]}
    >
      <View3D label={tr("Khối hộp có cạnh được vát", "A block with beveled edges")} camera={[3, -5.4, 4.4]} target={[0, 0, 0.7]} parts={[{ mesh, color: (f) => (isBevel(f) ? 0xf0b56c : CLAY) }, { lines: owner.flatMap((o, i): [V3, V3][] => (chosen(o) && (!isBevel(((i - 1 + n) % n) + 2) || !isBevel(i + 2)) ? [[mesh.verts[i], mesh.verts[i + n]]] : [])), thick: 0.018, color: ORANGE }]} />
      <Facts items={[["Width", `${Math.round(width * 100) / 100} m`], [tr("Mặt vát mới", "New bevel faces"), String(extra)], ["Faces", String(mesh.faces.length)]]} />
      <Controls>
        <div className="space-y-3">
          <Seg label={tr("Cạnh được chọn", "Selected edges")} value={p.which} onChange={(v) => set({ which: v as "one" | "all" })} options={[["one", tr("Một cạnh trước", "One front edge")], ["all", tr("Bốn cạnh đứng", "Four upright edges")]]} />
          <Check label="Clamp Overlap" hint="C" value={p.clamp} onChange={(clamp) => set({ clamp })} />
        </div>
        <div>
          <Range label="Width" hint="A" value={p.width} min={0.05} max={1.2} step={0.05} unit=" m" onChange={(width) => set({ width })} />
          <Range label="Segments" hint="S" value={p.segments} min={1} max={12} onChange={(segments) => set({ segments })} />
          <Range label="Profile Shape" hint="P" value={p.shape} min={0.05} max={1} step={0.05} onChange={(shape) => set({ shape })} />
        </div>
      </Controls>
    </Frame>
  );
}
