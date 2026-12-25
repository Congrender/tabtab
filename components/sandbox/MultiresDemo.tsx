"use client";
import { useState } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { clay as make, get, outermost, stroke, type Brush, type Clay } from "@/lib/sandbox/clay";
import { add, box, len, sub, type V3 } from "@/lib/sandbox/mesh";
import { catmullClark, type PolyMesh } from "@/lib/sandbox/subdiv";
import { Button, Controls, Frame, useParams } from "./kit";
import SculptView from "./SculptView";

/** Every level stores what was sculpted on it, on top of the subdivided level below. */
const START = { type: "draw" as "draw" | "grab", size: 0.22 };
const TOP = 4;
const BASE = catmullClark(box([-1.25, -1.25, -1.25], [1.25, 1.25, 1.25]));
type Layers = V3[][];
const EMPTY: Layers = Array.from({ length: TOP + 1 }, () => []);
function build(layers: Layers, level: number): PolyMesh {
  let m = BASE;
  for (let k = 1; k <= level; k++) { const s = catmullClark(m); m = { verts: s.verts.map((v, i) => (layers[k][i] ? add(v, layers[k][i]) : v)), faces: s.faces }; }
  return m;
}
const toClay = (m: PolyMesh) => make(m.verts, m.faces.flatMap(([a, b, c, d]) => [a, b, c, a, c, d]));
const amount = (l: V3[]) => l.reduce((s, v) => s + len(v), 0);

export default function MultiresDemo() {
  const { tr, num } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const [state, setState] = useState(() => ({ level: 1, layers: EMPTY, clay: toClay(build(EMPTY, 1)) as Clay, n: 0, coarse: false, order: false }));
  const { level, layers, clay } = state;
  const brush: Brush = { type: p.type, size: p.size, strength: 0.8, falloff: "smooth", invert: false };
  const go = (to: number) => setState((o) => ({ ...o, level: to, n: o.n + 1, clay: toClay(build(o.layers, to)) }));
  const fine = amount(layers[3]) + amount(layers[4]) > 0.5;
  const broad = amount(layers[1]) > 0.5;
  const done = (b: Brush) => setState((o) => {
    const clean = build(o.layers.map((l, k) => (k === o.level ? [] : l)), o.level).verts;
    const own = clean.map((v, i) => sub(get(o.clay, i), v));
    return { ...o, n: o.n + 1, layers: o.layers.map((l, k) => (k === o.level ? own : l)), coarse: o.coarse || (o.level === 1 && b.type === "draw" && b.size <= 0.25), order: o.order || (o.level === 1 && b.type === "grab" && amount(o.layers[3]) + amount(o.layers[4]) > 0.5) };
  });
  const sample = () => {
    if (p.type === "grab") {
      const from = outermost(clay, [0, 1, 0.1]);
      const s = stroke(clay, { ...brush, size: 0.9 }, from);
      s.to(add(from, [0.35, 0.7, 0]));
      done({ ...brush, size: 0.9 });
      return;
    }
    for (const y of [-0.35, 0, 0.35]) {
      const path = Array.from({ length: 30 }, (_, i) => { const a = -0.8 + (i / 29) * 1.6; return [Math.sin(a), y + 0.08 * Math.sin(a * 12), Math.cos(a)] as V3; });
      const s = stroke(clay, brush, outermost(clay, path[0]));
      path.forEach((v) => s.to(outermost(clay, v)));
    }
    done(brush);
  };
  const quads = clay.tri.length / 6;
  const note = state.order && level >= 3 ? tr("Dáng lớn đã đổi mà các đường khắc vẫn còn và đi theo: mỗi mức giữ phần nặn của riêng nó.", "The overall shape changed and the engraved lines came along: every level keeps its own sculpting.")
    : level === 1 && fine ? tr("Ở mức 1 không thấy chi tiết, nhưng nó không mất: nó nằm ở mức cao hơn. Dùng Grab đổi dáng rồi lên lại mức 4.", "You cannot see the detail on level 1, but it is not lost: it lives on a higher level. Change the shape with Grab, then go back to level 4.")
      : level === 1 && state.coarse ? tr("Nét nhỏ trên mức 1 thành mấy cục to, vì mỗi mặt rộng gần bằng cọ. Lên mức cao hơn để khắc.", "A small stroke on level 1 turns into lumps, because each face is almost as wide as the brush. Go up to engrave.")
        : level >= 3 && fine ? tr(`Mức ${level} có ${num(quads)} mặt nên giữ được đường khắc mảnh.`, `Level ${level} has ${num(quads)} faces, enough to hold thin lines.`)
          : tr("Mức thấp để sửa khối lớn, mức cao để khắc chi tiết. Đổi mức không làm mất gì.", "Use low levels for large shapes and high ones for detail. Switching levels loses nothing.");
  return (
    <Frame
      title={tr("Nặn trên nhiều tầng", "Sculpt on several levels")}
      note={note}
      params={{ p: { ...p, level }, start: params.start }}
      onReset={() => setState({ level: 1, layers: EMPTY, clay: toClay(build(EMPTY, 1)), n: 0, coarse: false, order: false })}
      about={tr("Kéo trên khối để nặn, kéo bên ngoài để xoay. Mô phỏng rút gọn, không phải Blender.", "Drag on the clay to sculpt, beside it to turn. A simplified simulation, not Blender.")}
      tasks={[
        { id: "coarse", label: tr("Khắc nét nhỏ ở mức 1 để thấy nó không đủ mặt", "Engrave a small stroke on level 1 and see that it lacks faces"), now: state.coarse },
        { id: "fine", label: tr("Khắc vài đường mảnh ở mức 3 hoặc 4", "Engrave some thin lines on level 3 or 4"), now: fine },
        { id: "shape", label: tr("Đổi dáng lớn ở mức 1 bằng Grab rồi lên mức cao: chi tiết vẫn còn", "Change the shape on level 1 with Grab, then go back up: the detail is still there"), now: state.order && broad && level >= 3 },
      ]}
    >
      <SculptView clay={clay} version={state.n} brush={brush} onStroke={done} wire={level <= 3} camera={[1.1, 1.2, 5.3]} target={[0, 0.35, 0]} label={tr("Khối nặn nhiều mức", "Clay with several levels")} />
      <Facts items={[["Sculpt Level", String(level)], ["Faces", num(quads)], [tr("Mức có nét nặn", "Levels with sculpting"), layers.map((l, k) => (amount(l) > 0.05 ? k : 0)).filter(Boolean).join(", ") || "0"]]} />
      <Controls>
        <div className="space-y-3">
          <Seg label="Sculpt Level" value={String(level)} onChange={(v) => go(+v)} options={["1", "2", "3", "4"].map((v) => [v, v] as const)} />
          <div className="text-sm text-hub-muted">{tr("Alt 1 xuống một mức, Alt 2 lên một mức", "Alt 1 goes down a level, Alt 2 goes up")}</div>
        </div>
        <div className="space-y-2">
          <Seg label="Brush" value={p.type} onChange={(v) => set({ type: v as "draw", size: v === "grab" ? 0.8 : 0.22 })} options={[["draw", "Draw"], ["grab", "Grab"]]} />
          <Range label="Size" value={p.size} min={0.1} max={1} step={0.02} unit=" m" onChange={(size) => set({ size })} />
          <Button onClick={sample}>{tr("Chạy nét mẫu", "Run a sample stroke")}</Button>
        </div>
      </Controls>
    </Frame>
  );
}
