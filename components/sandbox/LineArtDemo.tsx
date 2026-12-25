"use client";
import { useDeferredValue, useMemo } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range } from "@/hub/sandbox";
import { gridBox, lineArt, triangulated, type LineType, type Solid } from "@/lib/sandbox/lineart";
import type { V3 } from "@/lib/sandbox/mesh";
import { Check, Controls, Frame, useParams } from "./kit";

/** A small house drawn from the edges Line Art can pick out. */
const START = { contour: true, silhouette: false, crease: false, threshold: 140, intersection: false, material: false, radius: 2.5, yaw: 35 };
const ball = (): Solid => {
  const [n, m] = [24, 14];
  const at = (i: number, j: number): V3 => { const [a, b] = [(i / n) * Math.PI * 2, (j / m) * Math.PI]; return [1.55 + 0.42 * Math.cos(a) * Math.sin(b), -1.05 + 0.42 * Math.sin(a) * Math.sin(b), 0.42 - 0.42 * Math.cos(b)]; };
  const verts = [at(0, 0), ...Array.from({ length: (m - 1) * n }, (_, i) => at(i % n, Math.floor(i / n) + 1)), at(0, m)];
  const id = (i: number, j: number) => (j === 0 ? 0 : j === m ? verts.length - 1 : 1 + (j - 1) * n + (i % n));
  const faces = Array.from({ length: n * m }, (_, k) => { const [i, j] = [k % n, Math.floor(k / n)]; const q = [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)]; return j === 0 ? [q[0], q[2], q[3]] : j === m - 1 ? [q[0], q[1], q[2]] : q; });
  return triangulated(verts, faces);
};
const SCENE: Solid[] = [
  gridBox([[-1, -0.6, -0.1, 1], [-0.8, 0.8], [0, 0.85, 1.2]], ([x, , z], axis) => (axis === -2 && x > -0.6 && x < -0.1 && z < 0.85 ? 1 : 0)),
  triangulated([[-1.2, -1, 1.1], [1.2, -1, 1.1], [1.2, 1, 1.1], [-1.2, 1, 1.1], [-1.2, 0, 2], [1.2, 0, 2]], [[3, 2, 1, 0], [0, 1, 5, 4], [2, 3, 4, 5], [1, 2, 5], [3, 0, 4]]),
  gridBox([[0.35, 0.7], [-0.62, -0.27], [1.2, 2.15]]),
  ball(),
];

export default function LineArtDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const yaw = useDeferredValue(p.yaw);
  const lines = useMemo(() => { const a = ((yaw - 90) * Math.PI) / 180; return lineArt(SCENE, [7 * Math.cos(a), 7 * Math.sin(a), 3.4], [0.15, 0, 0.95], 900); }, [yaw]);
  const on = (t: LineType, angle: number) => (t === "contour" ? p.contour && !p.silhouette : t === "silhouette" ? p.contour : t === "crease" ? p.crease && angle < p.threshold : t === "material" ? p.material : p.intersection);
  const shown = lines.filter((l) => on(l.type, l.angle) || ((l.type === "contour" || l.type === "silhouette") && p.crease && l.angle < p.threshold));
  const only = p.contour && p.silhouette && !p.crease && !p.material && !p.intersection;
  const note = !shown.length ? tr("Chưa chọn loại cạnh nào nên không có nét.", "No edge type is on, so there are no strokes.")
    : p.crease && p.threshold > 165 ? tr("Crease Threshold quá cao: cả những cạnh gần như phẳng của quả bóng cũng thành nét.", "The Crease Threshold is too high: even the almost flat edges of the ball become strokes.")
      : only ? tr("Silhouette: chỉ còn viền ngoài của cả cụm, như bóng cắt giấy.", "Silhouette: only the outer outline of the whole group is left, like a paper cut-out.")
        : p.intersection ? tr("Intersections vẽ chỗ khối này cắm vào khối kia, ví dụ chân ống khói. Ở đó lưới không có cạnh thật.", "Intersections draws where one object runs into another, like the foot of the chimney. There is no real edge in the mesh there.")
          : p.material ? tr("Material Borders: cửa phẳng cùng mặt với tường, chỉ khác material, mà vẫn có nét.", "Material Borders: the door is flush with the wall and differs only in material, yet it gets a line.")
            : p.crease ? tr("Crease vẽ các cạnh gấp như góc tường và nóc nhà. Quả bóng tròn nên không có nét nào bên trong.", "Crease draws folded edges such as wall corners and the roof. The ball is round, so nothing is drawn inside it.")
              : tr("Contour chỉ vẽ ranh giới giữa mặt nhìn thấy và mặt khuất, nên thiếu góc tường, cửa và chân ống khói.", "Contour only draws the border between faces you see and faces turned away, so corners, door and chimney foot are missing.");
  return (
    <Frame
      title={tr("Chọn cạnh nào thành nét vẽ", "Choose which edges become strokes")}
      note={note}
      params={params}
      about={tr("Nét được tính lại từ mô hình 3D mỗi khi xoay camera. Mô phỏng rút gọn, không phải Blender.", "The strokes are computed again from the 3D model whenever the camera turns. A simplified simulation, not Blender.")}
      tasks={[
        { id: "outer", label: tr("Chỉ giữ viền ngoài của cả cụm", "Keep only the outer outline of the group"), now: only },
        { id: "door", label: tr("Cho cánh cửa phẳng trên tường hiện ra", "Make the door, flush with the wall, appear"), now: p.material },
        { id: "seam", label: tr("Vẽ đường nối giữa ống khói và mái", "Draw the seam between chimney and roof"), now: p.intersection },
      ]}
    >
      <svg viewBox="-345 -200 690 440" className="block h-auto w-full bg-[#f8f5ee]" role="img" aria-label={tr("Ngôi nhà vẽ bằng nét", "A house in line drawing")}>
        <g fill="none" stroke="#16181f" strokeWidth={p.radius * 1.6} strokeLinecap="round" strokeLinejoin="round">{shown.map((l, i) => <polyline key={i} points={l.points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")} />)}</g>
      </svg>
      <Facts items={[[tr("Loại cạnh đang bật", "Edge types on"), String([p.contour, p.crease, p.intersection, p.material].filter(Boolean).length)], [tr("Camera", "Camera"), `${p.yaw}°`], [tr("Đoạn nét", "Stroke pieces"), String(shown.length)]]} />
      <Controls>
        <div className="space-y-2">
          <Check label="Contour" value={p.contour} onChange={(contour) => set({ contour })} />
          {p.contour && <Check label="Silhouette" hint={tr("chỉ viền ngoài cả cụm", "only the group's outline")} value={p.silhouette} onChange={(silhouette) => set({ silhouette })} />}
          <Check label="Crease" value={p.crease} onChange={(crease) => set({ crease })} />
          <Check label="Intersections" value={p.intersection} onChange={(intersection) => set({ intersection })} />
          <Check label="Material Borders" value={p.material} onChange={(material) => set({ material })} />
        </div>
        <div className="space-y-2">
          {p.crease && <Range label="Crease Threshold" value={p.threshold} min={60} max={178} step={2} unit="°" onChange={(threshold) => set({ threshold })} />}
          <Range label="Line Radius" value={p.radius} min={1} max={6} step={0.5} onChange={(radius) => set({ radius })} />
          <Range label={tr("Xoay camera quanh nhà", "Turn the camera around the house")} value={p.yaw} min={-60} max={60} step={5} unit="°" onChange={(v) => set({ yaw: v })} />
        </div>
      </Controls>
    </Frame>
  );
}
