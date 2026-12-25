"use client";
import { useMemo } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { len, plane, sub, type V3 } from "@/lib/sandbox/mesh";
import { Check, Controls, Frame, ORANGE, View3D, useParams } from "./kit";

/** One vertex lifted with Proportional Editing on a sheet that is slit in two halves. */
type Shape = "smooth" | "sphere" | "root" | "sharp" | "linear" | "constant";
const CURVE: Record<Shape, (t: number) => number> = {
  smooth: (t) => 3 * t * t - 2 * t * t * t,
  sphere: (t) => Math.sqrt(2 * t - t * t),
  root: (t) => Math.sqrt(t),
  sharp: (t) => t * t,
  linear: (t) => t,
  constant: () => 1,
};
const START = { on: true, z: 1, radius: 0.4, shape: "smooth" as Shape, connected: false };
const N = 24;
/** The sheet, with the middle column of vertices doubled so the front half of the seam is open. */
const SHEET = (() => {
  const m = plane(N, N, 5, 5);
  const verts = [...m.verts];
  const twin = new Map<number, number>();
  for (let j = 0; j < N * 0.8; j++) { const v = j * (N + 1) + N / 2; twin.set(v, verts.push([...m.verts[v]] as V3) - 1); }
  const faces = m.faces.map((f, i) => (i % N >= N / 2 ? f.map((v) => twin.get(v) ?? v) : f));
  for (const [a, b] of twin) { verts[a] = [verts[a][0] - 0.07, verts[a][1], 0]; verts[b] = [verts[b][0] + 0.07, verts[b][1], 0]; }
  return { verts, faces };
})();
const PICK = 8 * (N + 1) + N / 2 - 3;
/** Distance along the surface, needed for Connected Only. */
const ALONG = (() => {
  const near: [number, number][][] = SHEET.verts.map(() => []);
  for (const f of SHEET.faces) for (const a of f) for (const b of f) if (a !== b) near[a].push([b, len(sub(SHEET.verts[a], SHEET.verts[b]))]);
  const d = SHEET.verts.map(() => Infinity);
  d[PICK] = 0;
  const left = new Set(d.keys());
  while (left.size) {
    let v = -1;
    for (const x of left) if (v < 0 || d[x] < d[v]) v = x;
    left.delete(v);
    for (const [w, l] of near[v]) d[w] = Math.min(d[w], d[v] + l);
  }
  return d;
})();

export default function FalloffDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const weight = useMemo(() => SHEET.verts.map((v, i) => {
    if (i === PICK) return 1;
    const d = p.connected ? ALONG[i] : len(sub(v, SHEET.verts[PICK]));
    return p.on && d < p.radius ? CURVE[p.shape](1 - d / p.radius) : 0;
  }), [p]);
  const verts = SHEET.verts.map((v, i): V3 => [v[0], v[1], weight[i] * p.z]);
  const moved = weight.filter((w) => w > 0).length;
  const other = SHEET.verts.some((v, i) => v[0] > 0.05 && weight[i] > 0.05);
  const ring = Array.from({ length: 48 }, (_, i): V3 => { const a = (i / 48) * Math.PI * 2; const c = SHEET.verts[PICK]; return [c[0] + p.radius * Math.cos(a), c[1] + p.radius * Math.sin(a), p.z]; });
  const names: Record<Shape, string> = { smooth: "Smooth", sphere: "Sphere", root: "Root", sharp: "Sharp", linear: "Linear", constant: "Constant" };
  const note = !p.on ? tr("Proportional Editing tắt: chỉ đúng đỉnh được chọn đi lên, thành một cái gai.", "Proportional Editing is off: only the selected vertex moves, making a spike.")
    : moved < 10 ? tr(`Vòng tròn mới chạm ${moved} đỉnh nên hình vẫn gồ ghề. Trong Blender bạn lăn chuột khi đang kéo để nới vòng.`, `The circle reaches only ${moved} vertices, so the shape is still rough. In Blender you scroll the wheel while dragging to widen it.`)
      : other && !p.connected ? tr("Vòng tròn chạm sang mảnh bên kia khe, nên mảnh đó cũng bị kéo lên dù không nối ở đây.", "The circle reaches across the slit, so the other flap is pulled up too although it is not joined here.")
        : p.connected ? tr("Connected Only đo khoảng cách dọc theo các cạnh nối nhau, nên mảnh bên kia khe đứng yên.", "Connected Only measures along joined edges, so the flap across the slit stays put.")
          : p.shape === "constant" ? tr("Constant: mọi đỉnh trong vòng đi cùng một đoạn, nên thành bệ phẳng có vách đứng.", "Constant: every vertex in the circle moves the same amount, which makes a flat plateau with steep walls.")
            : tr(`${names[p.shape]}: đỉnh càng xa tâm càng đi ít. Kiểu Falloff quyết định sườn dốc trông thế nào.`, `${names[p.shape]}: vertices farther from the center move less. The Falloff type decides how the slope looks.`);
  return (
    <Frame
      title={tr("Kéo một đỉnh, vùng quanh nó đi theo", "Move one vertex and its surroundings follow")}
      note={note}
      params={params}
      tasks={[
        { id: "hill", label: tr("Tạo một ngọn đồi thoai thoải, chân đồi rộng ít nhất 2 m", "Make a gentle hill at least 2 m wide"), now: p.on && ["smooth", "sphere"].includes(p.shape) && p.radius >= 1 && Math.abs(p.z) >= 0.5 },
        { id: "slit", label: tr("Vẫn đồi đó, nhưng mảnh bên kia khe không nhúc nhích", "The same hill, but the flap across the slit does not move"), now: p.on && p.connected && !other && p.radius >= 1 && Math.abs(p.z) >= 0.5 },
        { id: "flat", label: tr("Tạo một bệ phẳng có vách đứng", "Make a flat plateau with steep walls"), now: p.on && p.shape === "constant" && p.radius >= 0.8 && Math.abs(p.z) >= 0.5 },
      ]}
    >
      <View3D
        label={tr("Tấm lưới bị kéo một đỉnh", "A sheet with one vertex pulled")}
        camera={[2.8, -7, 4.2]}
        target={[0, 0, 0.3]}
        floor={null}
        parts={[
          { mesh: { verts, faces: SHEET.faces }, color: (f) => { const w = Math.max(...SHEET.faces[f].map((v) => weight[v])); return w > 0 ? [0x8f9bb0, 0xa9a092, 0xc9a574, 0xe9a957][Math.min(3, Math.floor(w * 4))] : 0x77839a; }, smooth: 0 },
          { dots: [verts[PICK]], color: ORANGE, size: 13, front: true },
          ...(p.on ? [{ lines: ring.map((v, i): [V3, V3] => [v, ring[(i + 1) % 48]]), color: 0xffffff, front: true }] : []),
        ]}
      />
      <Facts items={[[tr("Đỉnh đang chọn", "Selected vertices"), "1"], [tr("Đỉnh bị kéo theo", "Vertices pulled along"), String(moved - 1)], [tr("Mảnh bên kia khe", "Flap across the slit"), other ? tr("Bị kéo", "Pulled") : tr("Đứng yên", "Still")]]} />
      <Controls>
        <div>
          <Range label="Move Z" hint="G, Z" value={p.z} min={-1.5} max={2} step={0.1} unit=" m" onChange={(z) => set({ z })} />
          <Range label="Proportional Size" value={p.radius} min={0.2} max={3} step={0.1} unit=" m" onChange={(radius) => set({ radius })} />
          <Check label="Proportional Editing" hint="O" value={p.on} onChange={(on) => set({ on })} />
          <Check label="Connected Only" hint="Alt O" value={p.connected} onChange={(connected) => set({ connected })} />
        </div>
        <Seg label="Falloff" value={p.shape} onChange={(v) => set({ shape: v as Shape })} options={Object.entries(names)} />
      </Controls>
    </Frame>
  );
}
