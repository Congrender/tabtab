"use client";
import { useEffect, useMemo, useState } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { checker } from "@/lib/sandbox/checker";
import { add, corners, cross, cutBox, dot, edgeFaces, islands as groups, len, normal, sub, tube, unit, type V3 } from "@/lib/sandbox/mesh";
import type { PolyMesh } from "@/lib/sandbox/subdiv";
import { Controls, Frame, View3D, useParams } from "./kit";

/** The projections of the UV menu on three shapes, with the layout they give. */
type Method = "smart" | "cube" | "cylinder" | "sphere" | "view";
type P2 = [number, number];
const third = (a: number) => [-a, -a / 3, a / 3, a];
const SHAPES: Record<string, PolyMesh> = {
  crate: (() => { const m = cutBox(third(0.8), third(0.8), third(0.8)); return { verts: m.verts.map(([x, y, z]): V3 => [x, y, z + 0.8]), faces: m.faces }; })(),
  can: tube(24, Array.from({ length: 8 }, (_, i): [number, number] => [0.62, i * 0.25])),
  ball: (() => { const m = tube(24, Array.from({ length: 11 }, (_, i): [number, number] => { const a = ((i + 1) / 12) * Math.PI; return [0.9 * Math.sin(a), 0.9 - 0.9 * Math.cos(a)]; })); return m; })(),
};
const START = { shape: "can", method: "view" as Method, limit: 66 };

/** Smart UV Project: gathers faces around one direction, starting with the largest face left. */
function smart(m: PolyMesh, limit: number) {
  const n = m.faces.map((_, i) => normal(corners(m, i)));
  const size = m.faces.map((_, i) => { const c = corners(m, i); return c.slice(1, -1).reduce((s, v, k) => s + len(cross(sub(v, c[0]), sub(c[k + 2], c[0]))) / 2, 0); });
  const left = new Set(n.keys());
  const uv: P2[][] = [];
  const parts: number[][] = [];
  const cos = Math.cos((limit * Math.PI) / 180);
  while (left.size) {
    const seed = [...left].reduce((a, b) => (size[b] > size[a] + 1e-6 ? b : a));
    const near = [...left].filter((i) => i === seed || dot(n[i], n[seed]) > cos);
    near.forEach((i) => left.delete(i));
    const dir = unit(near.reduce((s, i) => add(s, n[i]), [0, 0, 0] as V3));
    const u = unit(Math.abs(dir[2]) > 0.9 ? cross([0, 1, 0], dir) : cross([0, 0, 1], dir));
    const v = cross(dir, u);
    for (const part of groups(m, near)) { parts.push(part); for (const i of part) uv[i] = corners(m, i).map((p): P2 => [dot(p, u), dot(p, v)]); }
  }
  // Pack the parts on shelves inside the square.
  const boxes = parts.map((part) => { const all = part.flatMap((i) => uv[i]); const lo = [0, 1].map((k) => Math.min(...all.map((q) => q[k]))); const hi = [0, 1].map((k) => Math.max(...all.map((q) => q[k]))); return { part, lo, w: hi[0] - lo[0], h: hi[1] - lo[1] }; }).sort((a, b) => b.h - a.h);
  const gap = 0.06;
  let best = { scale: 0, at: [] as P2[] };
  for (let width = 0.6; width < 14; width += 0.2) {
    let [x, y, row, wide] = [0, 0, 0, 0];
    const at = boxes.map((b): P2 => { if (x && x + b.w > width) { x = 0; y += row + gap; row = 0; } const q: P2 = [x, y]; x += b.w + gap; row = Math.max(row, b.h); wide = Math.max(wide, x - gap); return q; });
    const scale = 0.96 / Math.max(wide, y + row);
    if (scale > best.scale) best = { scale, at };
  }
  boxes.forEach((b, k) => { for (const i of b.part) uv[i] = uv[i].map(([x, y]): P2 => [0.02 + (x - b.lo[0] + best.at[k][0]) * best.scale, 0.02 + (y - b.lo[1] + best.at[k][1]) * best.scale]); });
  return uv;
}

function project(m: PolyMesh, method: Method, limit: number): P2[][] {
  if (method === "smart") return smart(m, limit);
  const mid = 0.9;
  return m.faces.map((_, i) => {
    const c = corners(m, i);
    if (method === "view") return c.map(([x, , z]): P2 => [0.5 + x / 2, 0.5 + (z - mid) / 2]);
    if (method === "cube") {
      const n = normal(c).map(Math.abs);
      const axis = n.indexOf(Math.max(...n));
      return c.map(([x, y, z]): P2 => (axis === 0 ? [0.5 + y / 2, 0.5 + (z - mid) / 2] : axis === 1 ? [0.5 + x / 2, 0.5 + (z - mid) / 2] : [0.5 + x / 2, 0.5 + y / 2]));
    }
    const turn = c.map(([x, y]) => Math.atan2(y, x) / (Math.PI * 2) + 0.5);
    const near = turn.map((t) => t - Math.round(t - turn[0]));
    if (method === "cylinder") return c.map(([, , z], k): P2 => [near[k], 0.5 + (z - mid) / (Math.PI * 2 * 0.62)]);
    return c.map((p, k): P2 => { const q = sub(p, [0, 0, mid]); return [near[k], 0.5 + Math.asin(q[2] / (len(q) || 1)) / (Math.PI * 2)]; });
  });
}

/** Share of the surface that is stretched, number of islands, and how much of the layout lies on top of itself. */
function judge(m: PolyMesh, uv: P2[][]) {
  let [bad, all] = [0, 0];
  m.faces.forEach((f, i) => {
    const c = corners(m, i);
    const [a, b] = [sub(c[1], c[0]), sub(c[2], c[0])];
    const [p, q] = [[uv[i][1][0] - uv[i][0][0], uv[i][1][1] - uv[i][0][1]], [uv[i][2][0] - uv[i][0][0], uv[i][2][1] - uv[i][0][1]]];
    const x = unit(a);
    const y = unit(sub(b, x.map((v) => v * dot(b, x)) as V3));
    const [ax, bx, by] = [dot(a, x), dot(b, x), dot(b, y)];
    // Singular values of the map from the face to the image.
    const [j1, j2] = [p[0] / ax, p[1] / ax];
    const [k1, k2] = [(q[0] - j1 * bx) / by, (q[1] - j2 * bx) / by];
    const [s, t] = [Math.hypot(j1 + k2, j2 - k1), Math.hypot(j1 - k2, j2 + k1)];
    const [big, small] = [(s + t) / 2, Math.abs(s - t) / 2];
    const w = c.slice(1, -1).reduce((r, v, k) => r + len(cross(sub(v, c[0]), sub(c[k + 2], c[0]))) / 2, 0);
    if (big > small * 1.25) bad += w;
    all += w;
  });
  const seams = new Set<string>();
  const at = (f: number, v: number) => uv[f][m.faces[f].indexOf(v)];
  for (const [k, fs] of edgeFaces(m)) if (fs.length === 2 && k.split("_").some((v) => { const [p, q] = fs.map((f) => at(f, +v)); return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; })) seams.add(k);
  const parent = m.faces.map((_, i) => i);
  const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i])));
  for (const [k, fs] of edgeFaces(m)) if (fs.length === 2 && !seams.has(k)) parent[root(fs[0])] = root(fs[1]);
  const inside = ([x, y]: P2, poly: P2[]) => poly.reduce((r, [ax, ay], k) => { const [bx, by] = poly[(k + 1) % poly.length]; return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !r : r; }, false);
  const centers = uv.map((q): P2 => [q.reduce((s, r) => s + r[0], 0) / q.length, q.reduce((s, r) => s + r[1], 0) / q.length]);
  const hidden = centers.filter((c, i) => uv.some((q, k) => k !== i && inside(c, q))).length / uv.length;
  return { stretch: bad / all, islands: new Set(parent.map((_, i) => root(i))).size, hidden };
}

export default function ProjectionDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const [image, setImage] = useState("");
  useEffect(() => setImage(checker().toDataURL("image/jpeg", 0.75)), []);
  const mesh = SHAPES[p.shape];
  const uv = useMemo(() => project(mesh, p.method, p.limit), [mesh, p.method, p.limit]);
  const score = useMemo(() => judge(mesh, uv), [mesh, uv]);
  const clean = score.stretch < 0.01;
  const names: Record<Method, string> = { smart: "Smart UV Project", cube: "Cube Projection", cylinder: "Cylinder Projection", sphere: "Sphere Projection", view: "Project from View" };
  const note = {
    view: tr("Project from View dán ảnh thẳng từ trước mặt, như máy chiếu. Mặt nghiêng đi bị kéo sọc, mặt sau trùng với mặt trước.", "Project from View pastes the image straight from the front, like a projector. Faces that turn away are streaked, and the back repeats the front."),
    cube: p.shape === "crate" ? tr("Cube Projection hợp với hộp: không mặt nào méo. Nhưng sáu mặt nằm chồng lên nhau trong UV, nên không vẽ riêng từng mặt được.", "Cube Projection suits a crate: no face is warped. But all six sides lie on top of each other in the layout, so you cannot paint them separately.") : tr("Mỗi mặt được chiếu theo trục gần nhất. Trên vật cong, chỗ đổi trục bị gãy hoa văn.", "Each face is projected along its nearest axis. On a curved object the pattern breaks where the axis changes."),
    cylinder: p.shape === "can" ? tr("Thân lon cuộn ra thành một dải liền, vừa khít như nhãn chai. Chỉ hai nắp bị kéo sọc.", "The side of the can rolls out into one strip, just like a label. Only the two lids are streaked.") : tr("Ống trụ ảo không khớp với vật này nên hoa văn bị bóp ở chỗ vật không thẳng đứng.", "The imaginary cylinder does not fit this object, so the pattern is squeezed wherever the surface is not upright."),
    sphere: p.shape === "ball" ? tr("Quả bóng trải ra như bản đồ thế giới: quanh xích đạo đều, càng gần hai cực càng bị kéo ngang.", "The ball unrolls like a world map: even around the equator, more and more stretched toward the poles.") : tr("Chiếu cầu lên vật không tròn thì hoa văn to nhỏ khác nhau.", "A spherical projection on something that is not round gives an uneven pattern."),
    smart: tr(`Smart UV Project cắt vật thành ${score.islands} island. Angle Limit thấp thì nhiều mảnh, ít méo; cao thì ít mảnh, méo hơn.`, `Smart UV Project cuts the object into ${score.islands} islands. A low Angle Limit gives many pieces with little stretch; a high one gives fewer pieces with more.`),
  }[p.method];
  return (
    <Frame
      title={tr("Chọn kiểu chiếu cho đúng vật", "Match the projection to the object")}
      note={note}
      params={params}
      about={tr("Tỉ lệ ngang dọc đã được cân sẵn. Kéo hình để xoay. Mô phỏng khái niệm, không phải Blender.", "Width and height are already balanced. Drag the picture to turn it. A concept simulation, not Blender.")}
      tasks={[
        { id: "can", label: tr("Quấn hoa văn liền một vòng quanh thân lon, chỉ còn hai nắp bị méo", "Wrap the pattern around the side of the can in one piece, so that only the lids are stretched"), now: p.shape === "can" && p.method === "cylinder" },
        { id: "crate", label: tr("Trải thùng gỗ sao cho không mặt nào méo và không mặt nào chồng lên nhau", "Lay out the crate with no warped faces and no faces on top of each other"), now: p.shape === "crate" && clean && score.hidden < 0.02 },
        { id: "ball", label: tr("Trải quả bóng bằng Smart UV Project mà chỉ còn tối đa 6 island", "Lay out the ball with Smart UV Project in 6 islands or fewer"), now: p.shape === "ball" && p.method === "smart" && score.islands <= 6 },
      ]}
    >
      <div className="grid sm:grid-cols-2">
        <View3D label={tr("Vật dán ô cờ", "The object with a checker pattern")} camera={[2, -4.6, 2.9]} target={[0, 0, 0.85]} parts={[{ mesh, color: 0xffffff, map: { key: "checker", draw: checker }, uv: (f, k) => uv[f][k], smooth: 40, wire: null }]} />
        <svg viewBox="-0.05 -0.05 1.1 1.1" className="block h-[260px] w-full border-t border-hub-line bg-[#1a1f2a] sm:h-[380px] sm:border-l sm:border-t-0" role="img" aria-label={tr("Bố cục UV", "UV layout")}>
          {image && <image href={image} width={1} height={1} opacity={0.5} />}
          <rect width={1} height={1} fill="none" stroke="#fff" strokeWidth={0.004} />
          {uv.map((q, i) => <polygon key={i} points={q.map(([u, v]) => `${u.toFixed(4)},${(1 - v).toFixed(4)}`).join(" ")} fill="#ffa040" fillOpacity={0.14} stroke="#ffd9a8" strokeWidth={0.0025} />)}
        </svg>
      </div>
      <Facts items={[["Islands", String(score.islands)], [tr("Bề mặt bị méo", "Stretched surface"), `${Math.round(score.stretch * 100)}%`], [tr("Mặt chồng nhau", "Overlapping faces"), `${Math.round(score.hidden * 100)}%`]]} />
      <Controls>
        <Seg label={tr("Vật", "Object")} value={p.shape} onChange={(shape) => set({ shape })} options={[["crate", tr("Thùng gỗ", "Crate")], ["can", tr("Lon", "Can")], ["ball", tr("Bóng", "Ball")]]} />
        <div className="space-y-3">
          <Seg label={tr("Menu U", "U menu")} value={p.method} onChange={(v) => set({ method: v as Method })} options={Object.entries(names)} />
          {p.method === "smart" && <Range label="Angle Limit" value={p.limit} min={15} max={89} step={1} unit="°" onChange={(limit) => set({ limit })} />}
        </div>
      </Controls>
    </Frame>
  );
}
