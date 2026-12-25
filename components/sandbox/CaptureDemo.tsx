"use client";
import { useHub } from "@/hub/context";
import { Facts, Seg } from "@/hub/sandbox";
import { add, cross, mul, sub, unit, type V3 } from "@/lib/sandbox/mesh";
import type { PolyMesh } from "@/lib/sandbox/subdiv";
import { Controls, Frame, Nodes, View3D, useParams } from "./kit";

/** Spline Parameter only exists on a curve. Capture Attribute keeps it through Curve to Mesh. */
type Place = "none" | "before" | "after";
const START = { capture: "none" as Place, use: "color" as "color" | "thick" | "lift" };
const ROWS = 60, SIDES = 14;
const curve = (t: number): V3 => { const a = t * Math.PI * 3.2; return [1.35 * Math.cos(a) * (1 - 0.35 * t), 1.35 * Math.sin(a) * (1 - 0.35 * t), 0.3]; };
const ramp = (t: number) => { const s = [[43, 74, 160], [46, 160, 150], [240, 190, 70], [230, 84, 60]]; const i = Math.min(2, Math.floor(t * 3)); const k = t * 3 - i; return s[i].reduce((h, x, c) => (h << 8) | Math.round(x + (s[i + 1][c] - x) * k), 0); };

export default function CaptureDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const works = p.capture === "before";
  // On a mesh Spline Parameter has no meaning, so Blender returns 0 everywhere.
  const value = (row: number) => (works ? row / ROWS : 0);
  const verts = Array.from({ length: ROWS + 1 }, (_, r) => {
    const t = r / ROWS;
    const d = unit(sub(curve(Math.min(1, t + 0.01)), curve(Math.max(0, t - 0.01))));
    const x = unit(cross([0, 0, 1], d));
    const y = cross(d, x);
    const wide = p.use === "thick" ? 0.05 + 0.24 * value(r) : 0.17;
    const c = add(curve(t), [0, 0, p.use === "lift" ? 1.6 * value(r) : 0]);
    return Array.from({ length: SIDES }, (_, s): V3 => { const a = (s / SIDES) * Math.PI * 2; return add(c, add(mul(x, wide * Math.cos(a)), mul(y, wide * Math.sin(a)))); });
  }).flat();
  const mesh: PolyMesh = { verts, faces: Array.from({ length: ROWS * SIDES }, (_, f) => { const [r, s] = [Math.floor(f / SIDES), f % SIDES]; const n = (s + 1) % SIDES; return [r * SIDES + s, (r + 1) * SIDES + s, (r + 1) * SIDES + n, r * SIDES + n]; }) };
  const note = p.capture === "none" ? tr("Spline Parameter được hỏi trên mesh, sau Curve to Mesh. Mesh không có spline nào, nên mọi đỉnh đều nhận 0.", "Spline Parameter is asked on the mesh, after Curve to Mesh. A mesh has no splines, so every vertex gets 0.")
    : p.capture === "after" ? tr("Capture đặt sau Curve to Mesh thì đã muộn: lúc chụp, đường cong không còn nữa, nên nó chụp toàn số 0.", "Capture after Curve to Mesh is too late: the curve is already gone, so it stores nothing but zeros.")
      : p.use === "color" ? tr("Chụp lúc còn là curve, đọc lại trên mesh: mỗi đỉnh nhớ mình nằm ở đâu dọc theo đường, từ 0 đến 1.", "Captured while it was still a curve, read back on the mesh: every vertex remembers how far along it sits, from 0 to 1.")
        : tr("Cùng con số đã chụp, dùng cho việc khác. Giá trị là của hình, muốn nối vào đâu cũng được.", "The same captured number, used for something else. It travels with the geometry, and you can plug it in anywhere.");
  return (
    <Frame
      title={tr("Chụp lại con số trước khi nó mất", "Save a number before it is lost")}
      note={note}
      params={params}
      tasks={[
        { id: "color", label: tr("Tô ống đổi màu từ đầu tới cuối", "Color the tube gradually from end to end"), now: works && p.use === "color" },
        { id: "late", label: tr("Đặt Capture sai chỗ để thấy nó chụp được gì", "Put Capture in the wrong place and see what it stores"), now: p.capture === "after" },
        { id: "spring", label: tr("Dùng con số đó để kéo ống thành hình lò xo", "Use the number to pull the tube up into a spring"), now: works && p.use === "lift" },
      ]}
    >
      <View3D label={tr("Ống cuộn theo đường cong", "A tube along a curve")} camera={[2.6, -5, 4]} target={[0, 0, 0.6]} parts={[{ mesh, color: (f) => ramp(value(Math.floor(f / SIDES) + 0.5) > 1 ? 1 : value(Math.floor(f / SIDES) + 0.5)), smooth: 50, wire: 0x10131a }]} />
      <Nodes items={[["Curve Spiral"], ...(p.capture === "before" ? ([["Capture Attribute", true]] as const) : []), ["Curve to Mesh"], ...(p.capture === "after" ? ([["Capture Attribute", true]] as const) : []), [{ color: tr("Vật liệu", "Material"), thick: "Set Position", lift: "Set Position ‣ Z" }[p.use]]]} />
      <Facts items={[[tr("Giá trị đầu ống", "Value at the start"), "0.00"], [tr("Giá trị giữa ống", "Value halfway"), value(ROWS / 2).toFixed(2)], [tr("Giá trị cuối ống", "Value at the end"), value(ROWS).toFixed(2)]]} />
      <Controls>
        <Seg label="Capture Attribute (Spline Parameter)" value={p.capture} onChange={(v) => set({ capture: v as Place })} options={[["none", tr("Không dùng", "Not used")], ["before", tr("Trước Curve to Mesh", "Before Curve to Mesh")], ["after", tr("Sau Curve to Mesh", "After Curve to Mesh")]]} />
        <Seg label={tr("Dùng giá trị để", "Use the value for")} value={p.use} onChange={(v) => set({ use: v as "color" })} options={[["color", tr("Tô màu", "Color")], ["thick", tr("Độ dày", "Thickness")], ["lift", tr("Kéo lên theo Z", "Lift along Z")]]} />
      </Controls>
    </Frame>
  );
}
