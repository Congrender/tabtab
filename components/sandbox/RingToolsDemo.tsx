"use client";
import { useMemo } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range } from "@/hub/sandbox";
import { add, len, mean, mix, sub, type V3 } from "@/lib/sandbox/mesh";
import type { PolyMesh } from "@/lib/sandbox/subdiv";
import { Button, CLAY, Controls, Frame, ORANGE, Row, View3D, useParams } from "./kit";

/** A ragged ring of vertices around a hole, cleaned with the edge loop tools of Blender 5.3. */
const N = 16;
const RAGGED: V3[] = Array.from({ length: N }, (_, i) => {
  const a = (i / N) * Math.PI * 2 + [0, 0.16, -0.1, 0.12, -0.14, 0.06, 0.15, -0.12][i % 8];
  const r = 1 + [0.12, -0.2, 0.22, -0.05, -0.24, 0.18, 0.02, -0.16, 0.2, -0.1, 0.16, -0.22, 0.08, 0.2, -0.18, 0.05][i];
  return [r * 1.15 * Math.cos(a), r * Math.sin(a), 0.32 * Math.sin(i * 2.3) + 0.12];
});
const OUTER: V3[] = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; const k = 2.1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return [k * Math.cos(a), k * Math.sin(a), 0]; });
const START = { ring: RAGGED, factor: 1, last: "" };
type Tool = "circle" | "flatten" | "space" | "relax";

const next = (r: V3[], i: number) => r[(i + 1) % N];
function target(tool: Tool, r: V3[]): V3[] {
  const c = mean(r);
  if (tool === "flatten") return r.map(([x, y]): V3 => [x, y, c[2]]);
  if (tool === "circle") {
    const radius = r.reduce((s, v) => s + Math.hypot(v[0] - c[0], v[1] - c[1]), 0) / N;
    // Evenly spaced around the circle, starting where the ring is on average.
    const shift = r.reduce((s, v, i) => { let d = Math.atan2(v[1] - c[1], v[0] - c[0]) - (i / N) * Math.PI * 2; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2; return s + d / N; }, 0);
    return r.map((_, i): V3 => { const a = (i / N) * Math.PI * 2 + shift; return [c[0] + radius * Math.cos(a), c[1] + radius * Math.sin(a), c[2]]; });
  }
  if (tool === "relax") {
    let q = r;
    for (let k = 0; k < 3; k++) { const o = q; q = o.map((v, i) => mix(v, mix(o[(i + N - 1) % N], next(o, i), 0.5), 0.5)); }
    return q;
  }
  let q = r;
  for (let k = 0; k < 40; k++) {
    const cut = [0];
    q.forEach((v, i) => cut.push(cut[i] + len(sub(next(q, i), v))));
    const o = q;
    q = o.map((v, i) => { const want = (i / N) * cut[N]; let j = 0; while (cut[j + 1] < want - 1e-9 && j < N - 1) j++; return i ? mix(o[j], next(o, j), (want - cut[j]) / (cut[j + 1] - cut[j])) : v; });
  }
  return q;
}
const spread = (l: number[]) => (Math.max(...l) - Math.min(...l)) / (l.reduce((a, b) => a + b, 0) / l.length);

export default function RingToolsDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const mesh: PolyMesh = useMemo(() => {
    const middle = p.ring.map((v, i) => mix(v, OUTER[i], 0.55)).map(([x, y, z]): V3 => [x, y, z * 0.6]);
    const rows = [p.ring, middle, OUTER, p.ring.map((v): V3 => add(v, [0, 0, -0.5]))];
    const strip = (a: number, b: number) => Array.from({ length: N }, (_, i) => [a * N + i, b * N + i, b * N + ((i + 1) % N), a * N + ((i + 1) % N)]);
    return { verts: rows.flat(), faces: [...strip(0, 1), ...strip(1, 2), ...strip(3, 0)] };
  }, [p.ring]);
  const c = mean(p.ring);
  const height = Math.max(...p.ring.map((v) => v[2])) - Math.min(...p.ring.map((v) => v[2]));
  const round = spread(p.ring.map((v) => len(sub(v, c))));
  const even = spread(p.ring.map((v, i) => len(sub(next(p.ring, i), v))));
  const run = (tool: Tool) => { const t = target(tool, p.ring); set({ ring: p.ring.map((v, i) => mix(v, t[i], p.factor)), last: tool }); };
  const flat = height < 0.02;
  const note = ({
    circle: tr("To Circle đưa mọi đỉnh về một đường tròn khớp nhất, đồng thời làm phẳng và giãn đều.", "To Circle moves every vertex onto the best fitting circle, and also flattens and spaces them."),
    flatten: tr("Flatten chỉ ép đỉnh về cùng một mặt phẳng. Nhìn từ trên, vòng vẫn méo như cũ.", "Flatten only presses the vertices onto one plane. Seen from above, the ring is as ragged as before."),
    space: tr("Space Edge Loops Evenly trượt đỉnh dọc theo vòng cho khoảng cách đều nhau. Dáng méo được giữ gần như nguyên.", "Space Edge Loops Evenly slides the vertices along the ring until the gaps match. The ragged shape is mostly kept."),
    relax: tr("Relax kéo mỗi đỉnh về giữa hai đỉnh bên cạnh. Vòng mượt dần nhưng cũng co nhỏ lại. Bấm vài lần để thấy.", "Relax pulls each vertex toward the middle of its neighbors. The ring gets smoother but also shrinks. Press it a few times."),
  } as Record<string, string>)[p.last] ?? tr("Vòng cạnh quanh lỗ đang lồi lõm cả ba chiều. Thử từng lệnh; nút Vòng méo ban đầu giống Ctrl Z.", "The edge loop around the hole is uneven in all three directions. Try each command; the Original ring button works like Ctrl Z.");
  return (
    <Frame
      title={tr("Nắn một vòng cạnh méo", "Straighten a ragged edge loop")}
      note={note + (p.last && p.factor < 1 ? tr(` Factor ${p.factor} nên mới đi được một phần.`, ` Factor is ${p.factor}, so it only went part of the way.`) : "")}
      params={params}
      tasks={[
        { id: "flat", label: tr("Làm miệng lỗ phẳng hẳn nhưng vẫn giữ dáng méo", "Make the rim completely flat but keep its ragged outline"), now: flat && round > 0.2 },
        { id: "even", label: tr("Làm các đoạn cạnh dài bằng nhau mà vòng chưa thành hình tròn", "Make all edges the same length without turning the ring into a circle"), now: even < 0.05 && round > 0.12 },
        { id: "round", label: tr("Biến lỗ thành hình tròn chuẩn", "Turn the hole into a true circle"), now: round < 0.01 && flat },
      ]}
    >
      <View3D label={tr("Lỗ với vòng cạnh màu cam", "A hole with an orange edge loop")} camera={[0.8, -4.8, 5.6]} target={[0, 0, 0]} floor={null} parts={[{ mesh, color: (f) => (f >= 2 * N ? 0x59657c : CLAY) }, { lines: p.ring.map((v, i): [V3, V3] => [v, next(p.ring, i)]), thick: 0.022, color: ORANGE }, { dots: p.ring, color: 0xffffff, size: 6, front: true }]} />
      <Facts items={[[tr("Độ gồ ghề", "Height range"), `${height.toFixed(2)} m`], [tr("Lệch khỏi hình tròn", "Off a circle"), `${Math.round(round * 100)}%`], [tr("Cạnh dài ngắn lệch", "Edge length spread"), `${Math.round(even * 100)}%`]]} />
      <Controls>
        <Row label="Mesh ‣ Transform">
          <Button onClick={() => run("circle")}>To Circle</Button>
          <Button onClick={() => run("flatten")}>Flatten</Button>
          <Button onClick={() => run("space")}>Space Edge Loops Evenly</Button>
          <Button onClick={() => run("relax")}>Relax Edge Loops</Button>
          <Button onClick={() => set({ ring: RAGGED, last: "" })}>{tr("Vòng méo ban đầu", "Original ring")}</Button>
        </Row>
        <Range label="Factor" value={p.factor} min={0.1} max={1} step={0.1} onChange={(factor) => set({ factor })} />
      </Controls>
    </Frame>
  );
}
