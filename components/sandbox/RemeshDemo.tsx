"use client";
import { useMemo } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range } from "@/hub/sandbox";
import { add, islands, join, len, place, sub, tube, type V3 } from "@/lib/sandbox/mesh";
import type { PolyMesh } from "@/lib/sandbox/subdiv";
import { Button, Controls, Frame, View3D, useParams } from "./kit";

/** Head, horn, ears and eyes as separate, stretched meshes, and the single even mesh Voxel Remesh builds from their volume. */
const START = { size: 0.2, done: false };
const ball = (r: number, at: V3, n: number): PolyMesh => place(tube(n, Array.from({ length: n / 2 }, (_, i): [number, number] => { const a = ((i + 0.5) / (n / 2)) * Math.PI; return [r * Math.sin(a), -r * Math.cos(a)]; })), (v) => add(v, at));
const EYES: V3[] = [[-0.32, -0.78, 0.28], [0.32, -0.78, 0.28]];
const HORN = (z: number): V3 => [0.25 * ((z - 0.6) / 1.4) ** 2, 0, z];
const PARTS = [ball(0.85, [0, 0, 0], 20), place(tube(10, [[0.3, 0.6], [0.05, 2]]), ([x, y, z]) => add([x, y, 0], HORN(z))), ...EYES.map((e) => ball(0.13, e, 12))];
const BEFORE = join(...PARTS);
function distance([x, y, z]: V3) {
  const head = Math.hypot(x, y, z) - 0.85;
  const t = Math.max(0, Math.min(1, (z - 0.6) / 1.4));
  const c = HORN(0.6 + 1.4 * t);
  const horn = Math.hypot(x - c[0], y, z - c[2]) - (0.3 - 0.25 * t);
  return Math.min(head, horn, ...EYES.map((e) => Math.hypot(x - e[0], y - e[1], z - e[2]) - 0.13));
}
/** Surface nets: one vertex per cell the surface passes through, one quad per grid edge it crosses. */
function remesh(h: number): PolyMesh {
  const lo: V3 = [-1.1 - h, -1.1 - h, -1.1 - h];
  const n = [2.3, 2.3, 3.4].map((s) => Math.ceil(s / h) + 3);
  const at = (i: number, j: number, k: number): V3 => [lo[0] + i * h, lo[1] + j * h, lo[2] + k * h];
  const id = (i: number, j: number, k: number) => (k * n[1] + j) * n[0] + i;
  const d = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) d[id(i, j, k)] = distance(at(i, j, k));
  const cell = new Map<number, number>();
  const verts: V3[] = [];
  const faces: number[][] = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const c = Array.from({ length: 8 }, (_, q) => [i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2)] as V3);
    const v = c.map((q) => d[id(...q)]);
    const cuts = E.filter(([a, b]) => v[a] < 0 !== v[b] < 0).map(([a, b]) => { const t = v[a] / (v[a] - v[b]); const [p, q] = [at(...c[a]), at(...c[b])]; return p.map((x, m) => x + (q[m] - x) * t) as V3; });
    if (!cuts.length) continue;
    cell.set(id(i, j, k), verts.length);
    verts.push(cuts.reduce(add).map((x) => x / cuts.length) as V3);
  }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const a = d[id(i, j, k)] < 0;
    const quad = (inside: boolean, q: number[]) => { const f = q.map((c) => cell.get(c)!); faces.push(inside ? f : f.reverse()); };
    if (a !== d[id(i + 1, j, k)] < 0) quad(a, [id(i, j - 1, k - 1), id(i, j, k - 1), id(i, j, k), id(i, j - 1, k)]);
    if (a !== d[id(i, j + 1, k)] < 0) quad(a, [id(i - 1, j, k - 1), id(i - 1, j, k), id(i, j, k), id(i, j, k - 1)]);
    if (a !== d[id(i, j, k + 1)] < 0) quad(a, [id(i - 1, j - 1, k), id(i, j - 1, k), id(i, j, k), id(i - 1, j, k)]);
  }
  return { verts, faces };
}

export default function RemeshDemo() {
  const { tr, num } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const mesh = useMemo(() => (p.done ? remesh(p.size) : BEFORE), [p.done, p.size]);
  const facts = useMemo(() => {
    const lengths = mesh.faces.flatMap((f) => f.map((v, i) => len(sub(mesh.verts[v], mesh.verts[f[(i + 1) % f.length]]))));
    return { parts: islands(mesh, [...mesh.faces.keys()]).length, long: lengths.reduce((a, b) => Math.max(a, b), 0) };
  }, [mesh]);
  const eyes = p.done && p.size <= 0.07;
  const note = !p.done ? tr("Bốn khối rời nằm xuyên nhau, và sừng bị kéo dài nên mỗi mặt dài hơn một mét. Cọ không nặn được gì trên đó.", "Four separate pieces run through each other, and the horn is stretched so that each face is over a meter long. No brush can sculpt that.")
    : p.size >= 0.16 ? tr("Voxel to: lưới nhẹ và đều, nhưng hai mắt gần như biến mất vì chúng nhỏ hơn một voxel.", "Large voxels: the mesh is light and even, but the eyes are almost gone because they are smaller than a voxel.")
      : eyes ? tr(`Voxel ${p.size} m giữ được mắt và đầu sừng, đổi lại ${num(mesh.faces.length)} mặt.`, `Voxels of ${p.size} m keep the eyes and the tip of the horn, at the price of ${num(mesh.faces.length)} faces.`)
        : tr("Cả bốn khối đã thành một mặt da liền, chỗ nào mặt cũng đều nhau. Giảm Voxel Size để rõ mắt hơn.", "All four pieces have become one skin with even faces everywhere. Lower Voxel Size to sharpen the eyes.");
  return (
    <Frame
      title={tr("Xây lại lưới bằng ô vuông đều", "Rebuild the mesh from even cells")}
      note={note}
      params={params}
      tasks={[
        { id: "one", label: tr("Biến các khối rời thành một lưới liền", "Turn the separate pieces into one connected mesh"), now: p.done && facts.parts === 1 },
        { id: "eyes", label: tr("Remesh mà vẫn thấy rõ hai mắt", "Remesh and still see both eyes clearly"), now: eyes },
        { id: "light", label: tr("Remesh sao cho còn dưới 600 mặt và xem chi tiết nào mất", "Remesh to fewer than 600 faces and see which details are lost"), now: p.done && mesh.faces.length < 600 },
      ]}
    >
      <View3D label={tr("Đầu quái vật có sừng", "A monster head with a horn")} camera={[1.2, -5.2, 1.9]} target={[0, 0, 0.6]} floor={null} parts={[{ mesh, color: p.done ? 0xb98a68 : (f) => [0xb98a68, 0x7f93b8, 0xd8dde6, 0xd8dde6][PARTS.findIndex((_, i) => f < PARTS.slice(0, i + 1).reduce((s, q) => s + q.faces.length, 0))], smooth: 50 }]} />
      <Facts items={[[tr("Khối rời", "Separate pieces"), String(facts.parts)], ["Faces", num(mesh.faces.length)], [tr("Cạnh dài nhất", "Longest edge"), `${facts.long.toFixed(2)} m`]]} />
      <Controls>
        <Range label="Voxel Size" hint="R" value={p.size} min={0.05} max={0.3} step={0.01} unit=" m" onChange={(size) => set({ size })} />
        <div className="flex flex-wrap items-center gap-2"><Button on={p.done} onClick={() => set({ done: true })}>Voxel Remesh (Ctrl R)</Button><Button disabled={!p.done} onClick={() => set({ done: false })}>{tr("Hoàn tác (Ctrl Z)", "Undo (Ctrl Z)")}</Button></div>
      </Controls>
    </Frame>
  );
}
