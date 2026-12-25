"use client";
import { useMemo } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { join, place, plane, tube, type V3 } from "@/lib/sandbox/mesh";
import { random } from "@/lib/sandbox/noise";
import { Check, Controls, Frame, Nodes, View3D, useParams } from "./kit";

/** Random against Poisson Disk on a 4 by 4 meter meadow, with a path that can mask the density. */
const START = { poisson: false, density: 9, distance: 0.1, seed: 0, mask: false };
const SIZE = 4, WIDTH = 0.42;
const path = (x: number) => 0.7 * Math.sin(x * 1.4);
const CROWN = tube(7, [[0.17, 0.12], [0.09, 0.32], [0.012, 0.52]]);
const GROUND = plane(40, 40, SIZE, SIZE);

export default function ScatterDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const points = useMemo(() => {
    const all: [number, number, number][] = [];
    const wanted = p.density * SIZE * SIZE;
    for (let i = 0; i < (p.poisson ? wanted * 8 : wanted) && all.length < wanted; i++) {
      const [x, y] = [(random(i, p.seed * 7 + 1) - 0.5) * (SIZE - 0.2), (random(i, p.seed * 7 + 2) - 0.5) * (SIZE - 0.2)];
      if (p.poisson && all.some((q) => Math.hypot(q[0] - x, q[1] - y) < p.distance)) continue;
      all.push([x, y, i]);
    }
    return all.filter(([x, y]) => !p.mask || Math.abs(y - path(x)) > WIDTH);
  }, [p]);
  const closest = useMemo(() => Math.min(9, ...points.flatMap((a, i) => points.slice(i + 1).map((b) => Math.hypot(a[0] - b[0], a[1] - b[1])))), [points]);
  const clash = points.filter((a, i) => points.some((b, k) => k !== i && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.3)).length;
  const forest = useMemo(() => join(...points.map(([x, y, i]) => place(CROWN, ([a, b, c]) => [x + a * (0.85 + 0.3 * random(i, 9)), y + b * (0.85 + 0.3 * random(i, 9)), c * (0.8 + 0.5 * random(i, 5))] as V3))), [points]);
  const onPath = points.some(([x, y]) => Math.abs(y - path(x)) < WIDTH);
  const note = !p.poisson ? tr(`Random không biết các điểm khác ở đâu, nên có chỗ dính chùm, có chỗ trống. ${clash} cây đang đè tán lên nhau.`, `Random does not know where the other points are, so some clump together and other spots stay empty. ${clash} trees overlap.`)
    : p.distance < 0.3 ? tr("Poisson Disk giữ khoảng cách tối thiểu, nhưng Distance Min đang nhỏ hơn tán cây.", "Poisson Disk keeps a minimum distance, but Distance Min is smaller than a tree.")
      : p.distance >= 0.6 ? tr("Distance Min lớn: hết chỗ trước khi đạt Density Max, nên số cây ít đi.", "A large Distance Min: the meadow is full before Density Max is reached, so there are fewer trees.")
        : p.mask ? tr("Density nhân với một field: 0 trên lối đi, 1 ở chỗ khác. Cây tự tránh lối đi.", "Density is multiplied by a field: 0 on the path, 1 elsewhere. The trees keep off the path.")
          : tr("Không cây nào gần nhau hơn Distance Min, nên trông tự nhiên mà không chồng tán.", "No two trees are closer than Distance Min, so it looks natural without overlaps.");
  return (
    <Frame
      title={tr("Trồng cây trên bãi cỏ", "Plant trees on a meadow")}
      note={note}
      params={params}
      tasks={[
        { id: "space", label: tr("Trồng ít nhất 50 cây mà không cây nào đè lên nhau", "Plant at least 50 trees with no overlaps"), now: points.length >= 50 && closest >= 0.3 },
        { id: "path", label: tr("Chừa lối đi trống mà không xóa cây bằng tay", "Keep the path clear without deleting trees by hand"), now: p.mask && !onPath },
        { id: "seed", label: tr("Đổi hẳn cách sắp xếp mà giữ nguyên mọi thông số khác", "Get a different layout with all other settings unchanged"), now: p.seed > 0 },
      ]}
    >
      <View3D label={tr("Bãi cỏ nhìn từ trên xuống", "The meadow from above")} camera={[1.6, -4.6, 5.2]} target={[0, -0.1, 0]} floor={null} parts={[{ mesh: GROUND, color: (f) => { const [x, y] = GROUND.verts[GROUND.faces[f][0]]; return Math.abs(y + 0.05 - path(x + 0.05)) < WIDTH ? 0xb39a6d : 0x4d6b41; }, wire: null }, { mesh: forest, color: 0x7fc06a, wire: null, smooth: 60 }]} />
      <Nodes items={[["Grid"], ["Distribute Points on Faces", true], ["Instance on Points"]]} />
      <Facts items={[[tr("Số cây", "Trees"), String(points.length)], [tr("Hai cây gần nhất", "Closest pair"), `${closest.toFixed(2)} m`], [tr("Cây đè nhau", "Overlapping"), String(clash)]]} />
      <Controls>
        <div className="space-y-3">
          <Seg label="Distribution Method" value={p.poisson ? "p" : "r"} onChange={(v) => set({ poisson: v === "p" })} options={[["r", "Random"], ["p", "Poisson Disk"]]} />
          <Check label={tr("Nhân Density với mặt nạ lối đi", "Multiply Density by the path mask")} value={p.mask} onChange={(mask) => set({ mask })} />
        </div>
        <div>
          <Range label={p.poisson ? "Density Max" : "Density"} hint={tr("điểm trên mét vuông", "points per square meter")} value={p.density} min={1} max={14} onChange={(density) => set({ density })} />
          {p.poisson && <Range label="Distance Min" value={p.distance} min={0} max={0.8} step={0.05} unit=" m" onChange={(distance) => set({ distance })} />}
          <Range label="Seed" value={p.seed} min={0} max={20} onChange={(seed) => set({ seed })} />
        </div>
      </Controls>
    </Frame>
  );
}
