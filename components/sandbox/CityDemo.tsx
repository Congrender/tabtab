"use client";
import { useHub } from "@/hub/context";
import { Facts, Range } from "@/hub/sandbox";
import { box, join, type V3 } from "@/lib/sandbox/mesh";
import { random } from "@/lib/sandbox/noise";
import type { PolyMesh } from "@/lib/sandbox/subdiv";
import { Check, Controls, Frame, Nodes, View3D, useParams } from "./kit";

/** Grid, Scale Elements, Extrude Mesh with a random offset, Scale Elements on the top. */
const START = { cells: 5, gap: 1, individual: false, low: 0.6, high: 0.6, top: 1 };
const S = 3.6;

export default function CityDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const n = p.cells;
  const apart = p.individual || p.gap < 1;
  const height = (i: number) => p.low + (p.high - p.low) * random(i, 4);
  const cells = Array.from({ length: n * n }, (_, i): PolyMesh => {
    const [cx, cy, h] = [((i % n) + 0.5) * (S / n) - S / 2, (Math.floor(i / n) + 0.5) * (S / n) - S / 2, height(i)];
    const at = (r: number, z: number): V3[] => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([x, y]) => [cx + x, cy + y, z]);
    const r = (S / n / 2) * p.gap;
    return { verts: [...at(r, 0.001), ...at(r * p.top, h)], faces: [[4, 5, 6, 7], ...[0, 1, 2, 3].map((s) => [s, (s + 1) % 4, 4 + ((s + 1) % 4), 4 + s])] };
  });
  // Without Individual the connected faces move as one region, by their average offset.
  const average = cells.reduce((s, _, i) => s + height(i), 0) / cells.length;
  const half = S / 2;
  const slab: PolyMesh = { verts: [...[[-half, -half], [half, -half], [half, half], [-half, half]].map(([x, y]): V3 => [x, y, 0.001]), ...Array.from({ length: (n + 1) ** 2 }, (_, i): V3 => [((i % (n + 1)) / n - 0.5) * S * p.top, (Math.floor(i / (n + 1)) / n - 0.5) * S * p.top, average])], faces: [...Array.from({ length: n * n }, (_, i) => { const k = 4 + i + Math.floor(i / n); return [k, k + 1, k + n + 2, k + n + 1]; }), [0, 1, 4 + n, 4], [1, 2, 4 + (n + 1) ** 2 - 1, 4 + n], [2, 3, 4 + n * (n + 1), 4 + (n + 1) ** 2 - 1], [3, 0, 4, 4 + n * (n + 1)]] };
  const mesh = apart ? join(...cells) : slab;
  const varied = Math.abs(p.high - p.low) >= 0.6;
  const cone = p.top <= 0.05;
  const note = !apart ? tr("Các mặt dính nhau và Individual đang tắt, nên cả cụm được đùn thành một khối.", "The faces are connected and Individual is off, so the whole region is extruded as one block.")
    : cone ? tr("Scale Elements về 0 trên mặt đỉnh: bốn góc chụm vào một điểm, thành kim tự tháp.", "Scale Elements at 0 on the top face: its four corners meet in one point and make a pyramid.")
      : !varied ? tr("Mỗi mặt đùn riêng rồi, nhưng Offset Scale giống nhau nên nóc phẳng lì. Kéo Min và Max của Random Value ra xa nhau.", "Every face is extruded by itself, but the Offset Scale is the same everywhere. Move Min and Max of Random Value apart.")
        : p.gap === 1 ? tr("Nhà cao thấp khác nhau nhưng dính tường. Thu nhỏ mặt trước khi đùn để có đường phố.", "The heights vary, but the buildings share walls. Shrink the faces before extruding to get streets.")
          : tr("Cùng một lưới phẳng, bốn node, ra cả một thành phố. Đổi Vertices là có thành phố khác.", "One flat grid and four nodes make a whole city. Change the grid and you get another one.");
  return (
    <Frame
      title={tr("Từ lưới phẳng thành thành phố", "From a flat grid to a city")}
      note={note}
      params={params}
      tasks={[
        { id: "city", label: tr("Dựng thành phố nhà cao thấp khác nhau, có đường phố ở giữa", "Build a city of different heights with streets in between"), now: apart && varied && p.gap <= 0.9 && p.top > 0.5 },
        { id: "wall", label: tr("Cho nhà mọc riêng từng căn nhưng vẫn dính tường nhau", "Let every building rise on its own but keep shared walls"), now: p.individual && p.gap === 1 && varied },
        { id: "pyramid", label: tr("Biến mọi nóc nhà thành đỉnh nhọn", "Turn every roof into a point"), now: apart && cone },
      ]}
    >
      <View3D label={tr("Các khối đùn từ lưới", "Blocks extruded from a grid")} camera={[3.6, -5.6, 4.6]} target={[0, 0, 0.4]} parts={[{ mesh: box([-2, -2, -0.05], [2, 2, 0]), color: 0x2f3645, wire: null }, { mesh, color: (f) => (apart ? (f % 5 === 0 ? 0xffa040 : 0x8fa6cc) : f < n * n ? 0xffa040 : 0x8fa6cc) }]} />
      <Nodes items={[["Grid"], ["Scale Elements", p.gap < 1], ["Extrude Mesh", true], ["Scale Elements (Top)", p.top < 1]]} />
      <Facts items={[[tr("Mặt lưới", "Grid faces"), String(n * n)], ["Faces", String(mesh.faces.length)], [tr("Cao nhất", "Tallest"), `${(apart ? Math.max(...cells.map((_, i) => height(i))) : average).toFixed(1)} m`]]} />
      <Controls>
        <div>
          <Range label={tr("Số ô mỗi cạnh", "Cells per side")} hint="Grid" value={p.cells} min={2} max={10} onChange={(v) => set({ cells: v })} />
          <Range label="Scale" hint={tr("Scale Elements, trước khi đùn", "Scale Elements, before extruding")} value={p.gap} min={0.4} max={1} step={0.05} onChange={(gap) => set({ gap })} />
          <Check label="Individual" hint="Extrude Mesh" value={p.individual} onChange={(individual) => set({ individual })} />
        </div>
        <div>
          <Range label="Min" hint={tr("Random Value nối vào Offset Scale", "Random Value into Offset Scale")} value={p.low} min={0.1} max={2} step={0.1} onChange={(low) => set({ low })} />
          <Range label="Max" value={p.high} min={0.1} max={2} step={0.1} onChange={(high) => set({ high })} />
          <Range label="Scale" hint={tr("Scale Elements, trên ổ Top", "Scale Elements, on Top")} value={p.top} min={0} max={1} step={0.05} onChange={(top) => set({ top })} />
        </div>
      </Controls>
    </Frame>
  );
}
