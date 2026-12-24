"use client";
import { useMemo, useState } from "react";
import { useHub } from "@/hub/context";
import { CannotDraw, Interactive, Range, Seg, useTasks } from "@/hub/sandbox";
import { useStage } from "@/hub/stage";

/** Grid > Set Position, with different fields plugged into Offset Z. The field runs once per point. */
type Source = "value" | "x" | "distance" | "index" | "random";
const START = { source: "value" as Source, verts: 12, scale: 0.4, sizes: [] as number[] };
const SIZE = 4;

const random = (i: number) => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Blender numbers grid points column by column: Y runs first, then X. */
function points(n: number, source: Source, scale: number) {
  return Array.from({ length: n * n }, (_, i) => {
    const x = (Math.floor(i / n) / (n - 1) - 0.5) * SIZE;
    const y = ((i % n) / (n - 1) - 0.5) * SIZE;
    const raw = { value: 1, x, distance: Math.hypot(x, y), index: i * 0.005, random: random(i) }[source];
    return { x, y, raw, z: raw * scale };
  });
}

export default function FieldDemo() {
  const { tr } = useHub();
  const [p, setP] = useState(START);
  // Remembers which grid sizes were tried with Index, for the last task.
  const set = (x: Partial<typeof START>) => setP((o) => {
    const next = { ...o, ...x };
    return { ...next, sizes: next.source !== "index" ? [] : next.sizes.includes(next.verts) ? next.sizes : [...next.sizes, next.verts] };
  });
  const cloud = useMemo(() => points(p.verts, p.source, p.scale), [p.verts, p.source, p.scale]);
  const shown = useMemo(() => ({ cloud, n: p.verts }), [cloud, p.verts]);

  const { box, failed } = useStage<typeof shown>({ camera: [4, 4, 7.4], target: [0, 0.1, 0], fov: 36, floor: -0.02 }, ({ T, scene }) => {
    const mesh = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: T.DoubleSide, flatShading: true }));
    const dots = new T.Points(new T.BufferGeometry(), new T.PointsMaterial({ color: 0xffffff, size: 4, sizeAttenuation: false }));
    scene.add(mesh, dots);
    return ({ cloud, n }) => {
      const zs = cloud.map((q) => q.raw);
      const [lo, hi] = [Math.min(...zs), Math.max(...zs)];
      const color = new T.Color();
      const position = new T.Float32BufferAttribute(cloud.flatMap((q) => [q.x, Math.max(-3, Math.min(5, q.z)), -q.y]), 3);
      const index: number[] = [];
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
      for (const o of [mesh, dots]) { o.geometry.dispose(); o.geometry = new T.BufferGeometry().setAttribute("position", position); }
      mesh.geometry.setAttribute("color", new T.Float32BufferAttribute(cloud.flatMap((q) => color.setHSL(hi - lo < 1e-6 ? 0.6 : 0.62 - 0.55 * ((q.raw - lo) / (hi - lo)), 0.65, 0.55).toArray()), 3));
      mesh.geometry.setIndex(index);
      mesh.geometry.computeVertexNormals();
    };
  }, shown);

  const field = p.source !== "value";
  const { items, reset } = useTasks([
    { id: "slope", label: tr("Biến lưới phẳng thành một mặt dốc đều theo trục X", "Turn the flat grid into an even slope along X"), now: p.source === "x" && Math.abs(p.scale) >= 0.2 },
    { id: "bowl", label: tr("Làm một cái phễu úp ngược: cao nhất ở giữa lưới", "Make an upside-down funnel: highest in the middle of the grid"), now: p.source === "distance" && p.scale <= -0.2 },
    { id: "index", label: tr("Tìm field khiến hình đổi hẳn chỉ vì Grid có thêm đỉnh, rồi thử với hai cỡ lưới", "Find the field whose shape changes just because the Grid has more vertices, and try two grid sizes"), now: p.source === "index" && p.sizes.length > 1 },
  ]);
  const names: Record<Source, string> = { value: "Value", x: "Position ‣ X", distance: "Position ‣ Length", index: "Index × 0.005", random: "Random Value" };
  const note = {
    value: tr("Value là một số duy nhất nên mọi điểm nhận cùng một Offset: cả lưới chỉ được nhấc lên. Link nét liền.", "Value is one single number, so every point gets the same Offset and the grid just lifts. The link is solid."),
    x: tr("Cùng một chỉ dẫn, nhưng mỗi điểm tự trả lời bằng X của chính nó. Vì vậy ô Offset nhận link nét đứt: đó là field.", "One instruction, but every point answers with its own X. That is why the link into Offset is dashed: it is a field."),
    distance: tr("Khoảng cách tới gốc tính từ Position của từng điểm. Hình không phụ thuộc số đỉnh, chỉ mịn hơn khi thêm đỉnh.", "The distance to the origin comes from each point's Position. The shape does not depend on the vertex count; it only gets finer."),
    index: tr("Index là số thứ tự, không phải vị trí. Thêm đỉnh thì số thứ tự đổi hết và hình đổi theo, nên đừng dựa vào nó.", "Index is a serial number, not a place. Add vertices and all numbers change, and so does the shape. Do not rely on it."),
    random: tr("Random Value cho mỗi điểm một số riêng, dựa trên ID của điểm. Cũng là field, nên cũng nét đứt.", "Random Value gives every point its own number based on its ID. It is a field too, so its link is dashed."),
  }[p.source];
  const node = "rounded-hub border border-white/25 bg-[#262c39] px-2.5 py-1.5 text-[12px] font-semibold text-white sm:text-[13px]";
  const rows = [0, 1, p.verts, p.verts * p.verts - 1];
  return (
    <Interactive
      title={tr("Một chỉ dẫn, mỗi điểm một đáp án", "One instruction, one answer per point")}
      note={note}
      tasks={items}
      state={`${names[p.source]}, Vertices ${p.verts} x ${p.verts}, Multiply ${p.scale}`}
      about={tr("Kéo hình để xoay. Màu là giá trị field ở từng điểm. Mô phỏng khái niệm, không phải Blender.", "Drag the picture to turn it. Color is the field value at each point. A concept simulation, not Blender.")}
      onReset={() => { setP(START); reset(); }}
    >
      <div className="relative h-[280px] bg-[#12151c] sm:h-[380px]">
        <div ref={box} role="img" aria-label={tr("Lưới sau Set Position", "Grid after Set Position")} className="absolute inset-0 cursor-grab overflow-hidden" />
        <CannotDraw show={failed} />
      </div>
      <div className="flex flex-wrap items-center gap-y-2 border-t border-hub-line bg-[#171b24] px-4 py-3" role="img" aria-label={tr(`${names[p.source]} nối vào Offset của Set Position bằng link ${field ? "nét đứt" : "nét liền"}`, `${names[p.source]} feeds Offset on Set Position through a ${field ? "dashed" : "solid"} link`)}>
        <span className={node}>{names[p.source]}</span>
        <span className={"w-5 border-t-2 sm:w-10 " + (field ? "border-dashed border-[#c9a6ff]" : "border-[#a1a1a1]")} />
        <span className={node}>Multiply {p.scale}</span>
        <span className={"w-5 border-t-2 sm:w-10 " + (field ? "border-dashed border-[#c9a6ff]" : "border-[#a1a1a1]")} />
        <span className={node}>Set Position ‣ Offset Z</span>
      </div>
      <div className="grid gap-x-8 gap-y-4 p-4 sm:grid-cols-2">
        <div className="space-y-3">
          <Seg label={tr("Nối vào Offset Z", "Plug into Offset Z")} options={Object.entries(names)} value={p.source} onChange={(k) => set({ source: k as Source })} />
          <Range label="Multiply" value={p.scale} min={-1} max={1} step={0.1} onChange={(scale) => set({ scale })} />
          <Range label="Vertices X, Y" hint="Grid" value={p.verts} min={4} max={30} onChange={(verts) => set({ verts })} />
        </div>
        <div>
          <div className="mb-1 text-sm font-semibold">{tr("Spreadsheet, vài điểm", "Spreadsheet, a few points")}</div>
          <table className="m-0 w-full border-collapse font-mono text-[12px]">
            <thead><tr className="border-b border-hub-line-strong text-left"><th className="py-1 font-semibold">Index</th><th className="font-semibold">X, Y</th><th className="font-semibold">Offset Z</th></tr></thead>
            <tbody>{rows.map((i) => <tr key={i} className="border-b border-hub-line"><td className="py-1">{i}</td><td>{cloud[i].x.toFixed(2)}, {cloud[i].y.toFixed(2)}</td><td>{cloud[i].z.toFixed(2)}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </Interactive>
  );
}
