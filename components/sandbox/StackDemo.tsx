"use client";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useHub } from "@/hub/context";
import { CannotDraw, Facts, Interactive, Range, useTasks } from "@/hub/sandbox";
import { useStage } from "@/hub/stage";
import { catmullClark, toBuffers, type PolyMesh } from "@/lib/sandbox/subdiv";

/** The same four modifiers in a different order give a different object. Z is up, as in Blender. */
type Kind = "subdivision" | "mirror" | "twist" | "array";
type V3 = [number, number, number];
const NAMES: Record<Kind, string> = { subdivision: "Subdivision Surface", mirror: "Mirror", twist: "Simple Deform (Twist)", array: "Array" };
const START = { order: ["subdivision", "mirror", "twist", "array"] as Kind[], off: ["twist", "array"] as Kind[], levels: 2, angle: 90, count: 3 };

/** Right half of a small robot torso with an arm, open where the mirror plane cuts it. Its chest is pointed and its top dips there, so a bad join shows. */
const BASE: PolyMesh = (() => {
  const verts: V3[] = [];
  const faces: number[][] = [];
  const at = (p: V3) => {
    const i = verts.findIndex((q) => q.every((v, k) => Math.abs(v - p[k]) < 1e-6));
    return i >= 0 ? i : verts.push(p) - 1;
  };
  const quad = (...p: V3[]) => faces.push(p.map(at));
  const zs = [0, 0.7, 1.3];
  for (const [a, b] of [[0, 0.7], [0.7, 1.3]]) {
    quad([0, -0.35, a], [0.55, -0.35, a], [0.55, -0.35, b], [0, -0.35, b]);
    quad([0.55, 0.35, a], [0, 0.35, a], [0, 0.35, b], [0.55, 0.35, b]);
  }
  quad([0, 0.35, 0], [0.55, 0.35, 0], [0.55, -0.35, 0], [0, -0.35, 0]);
  quad([0, -0.35, zs[2]], [0.55, -0.35, zs[2]], [0.55, 0.35, zs[2]], [0, 0.35, zs[2]]);
  quad([0.55, -0.35, 0], [0.55, 0.35, 0], [0.55, 0.35, 0.7], [0.55, -0.35, 0.7]);
  const [n, f, x] = [0.55, 1.15, 0.35];
  quad([n, -x, 0.7], [f, -x, 0.7], [f, -x, 1.3], [n, -x, 1.3]);
  quad([f, x, 0.7], [n, x, 0.7], [n, x, 1.3], [f, x, 1.3]);
  quad([n, x, 0.7], [f, x, 0.7], [f, -x, 0.7], [n, -x, 0.7]);
  quad([n, -x, 1.3], [f, -x, 1.3], [f, x, 1.3], [n, x, 1.3]);
  quad([f, -x, 0.7], [f, x, 0.7], [f, x, 1.3], [f, -x, 1.3]);
  return { verts: verts.map(([x, y, z]): V3 => (x ? [x, y, z] : [x, y < 0 ? y - 0.45 : y, z > 1 ? z - 0.3 : z])), faces };
})();

const run: Record<Kind, (m: PolyMesh, p: typeof START) => PolyMesh> = {
  subdivision: (m, { levels }) => {
    for (let i = 0; i < levels; i++) m = catmullClark(m, true);
    return m;
  },
  // Points on the mirror plane are merged with their own mirror image.
  mirror: ({ verts, faces }) => {
    const out = [...verts];
    const twin = verts.map(([x, y, z]) => (Math.abs(x) < 0.001 ? -1 : out.push([-x, y, z]) - 1)).map((k, i) => (k < 0 ? i : k));
    return { verts: out, faces: [...faces, ...faces.map((f) => f.map((v) => twin[v]).reverse())] };
  },
  twist: ({ verts, faces }, { angle }) => {
    const top = Math.max(...verts.map((v) => v[2]));
    return {
      faces,
      verts: verts.map(([x, y, z]) => {
        const a = ((angle * Math.PI) / 180) * (z / top);
        return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];
      }),
    };
  },
  array: ({ verts, faces }, { count }) => {
    const zs = verts.map((v) => v[2]);
    const step = Math.max(...zs) - Math.min(...zs);
    const copies = Array.from({ length: count }, (_, i) => i);
    return { verts: copies.flatMap((i) => verts.map(([x, y, z]): V3 => [x, y, z + i * step])), faces: copies.flatMap((i) => faces.map((f) => f.map((v) => v + i * verts.length))) };
  },
};

export default function StackDemo() {
  const { tr, num } = useHub();
  const [p, setP] = useState(START);
  const set = (x: Partial<typeof START>) => setP((o) => ({ ...o, ...x }));
  const on = (k: Kind) => !p.off.includes(k);
  const active = p.order.filter(on);
  const before = (a: Kind, b: Kind) => on(a) && on(b) && p.order.indexOf(a) < p.order.indexOf(b);
  const mesh = useMemo(() => p.order.filter((k) => !p.off.includes(k)).reduce((m, k) => run[k](m, p), BASE), [p]);
  const smooth = on("subdivision") && p.levels > 0;
  const tall = on("array") ? p.count * 1.3 : 1.3;
  const shown = useMemo(() => ({ mesh, smooth, tall }), [mesh, smooth, tall]);

  const { box, failed } = useStage<typeof shown>({ camera: [-2.2, 2.6, 5.2], target: [0, 1, 0], fov: 34 }, ({ T, scene }) => {
    const material = new T.MeshStandardMaterial({ color: 0xd7a15f, roughness: 0.42, side: T.DoubleSide });
    const body = new T.Mesh(new T.BufferGeometry(), material);
    const wire = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0x1b1f28, transparent: true, opacity: 0.35 }));
    const group = new T.Group();
    group.rotation.x = -Math.PI / 2;
    group.add(body, wire);
    scene.add(group);
    return ({ mesh, smooth, tall }) => {
      const b = toBuffers(mesh, !smooth);
      body.geometry.dispose();
      body.geometry = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(b.pos, 3));
      body.geometry.setIndex(b.idx);
      body.geometry.computeVertexNormals();
      wire.geometry.dispose();
      wire.geometry = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(b.lines, 3));
      group.scale.setScalar(Math.min(1.5, 2.5 / tall));
    };
  }, shown);

  const { items, reset } = useTasks([
    { id: "whole", label: tr("Đổi thứ tự để hai nửa thành một thân liền, không còn gờ ở giữa", "Change the order so the two halves become one body with no ridge in the middle"), now: before("mirror", "subdivision") && p.levels > 0 },
    { id: "tower", label: tr("Dựng tháp ít nhất 3 tầng xoắn liền một mạch từ chân tới đỉnh", "Build a tower of at least 3 floors with one continuous twist from bottom to top"), now: before("array", "twist") && p.count >= 3 && p.angle >= 60 },
    { id: "source", label: tr("Tắt hết modifier để xem lưới gốc có mất gì không", "Turn every modifier off and check whether the original mesh lost anything"), now: active.length === 0 },
  ]);
  const move = (i: number, by: number) => {
    const order = [...p.order];
    [order[i], order[i + by]] = [order[i + by], order[i]];
    set({ order });
  };
  const note = !active.length ? tr("Lưới gốc vẫn y nguyên: nửa thân, 16 đỉnh. Mọi thứ bạn thấy lúc trước chỉ là phép tính chồng lên nó.", "The original mesh is untouched: half a body, 16 vertices. All you saw before was computed on top of it.")
    : !on("mirror") ? tr("Mirror đang tắt nên chỉ còn nửa bạn thực sự dựng.", "Mirror is off, so only the half you really modeled is left.")
      : before("twist", "array") ? tr("Twist chạy trước Array: một tầng được xoắn xong rồi mới nhân bản, nên mỗi tầng lại bắt đầu từ góc 0.", "Twist runs before Array: one floor is twisted, then copied, so every floor starts from angle 0 again.")
        : before("array", "twist") ? tr("Array chạy trước Twist: cả tháp là một khối khi bị xoắn, nên góc tăng đều từ chân tới đỉnh.", "Array runs before Twist: the tower is one object when it gets twisted, so the angle grows evenly to the top.")
          : before("twist", "mirror") ? tr("Twist chạy trước Mirror nên mỗi nửa xoắn về một phía và hai nửa rời nhau.", "Twist runs before Mirror, so each half twists its own way and the halves come apart.")
            : before("subdivision", "mirror") ? tr("Subdivision làm tròn từng nửa riêng rồi Mirror mới ghép, nên giữa thân có gờ. Đưa Mirror lên trên.", "Subdivision rounds each half on its own before Mirror joins them, which leaves a ridge. Move Mirror up.")
              : before("mirror", "subdivision") ? tr("Mirror ghép hai nửa trước, nên Subdivision thấy một thân liền và làm mượt qua đường giữa.", "Mirror joins the halves first, so Subdivision sees one body and smooths across the middle.")
                : tr("Stack được tính từ trên xuống. Kết quả của dòng trên là đầu vào của dòng dưới.", "The stack runs from top to bottom. The result of one row is the input of the next.");
  const small = "grid size-10 place-items-center rounded-hub border border-hub-line-strong hover:border-hub-accent disabled:opacity-30";
  return (
    <Interactive
      title={tr("Đổi thứ tự modifier", "Reorder the modifiers")}
      note={note}
      tasks={items}
      state={`${p.order.map((k) => (on(k) ? k : `(${k})`)).join(" > ")}, Levels ${p.levels}, Angle ${p.angle}, Count ${p.count}`}
      about={tr("Kéo chuột trên hình để xoay. Mô phỏng khái niệm, không phải Blender.", "Drag the picture to turn it. A concept simulation, not Blender.")}
      onReset={() => { setP(START); reset(); }}
    >
      <div className="relative h-[300px] bg-[#12151c] sm:h-[400px]">
        <div ref={box} role="img" aria-label={tr("Kết quả của modifier stack", "Result of the modifier stack")} className="absolute inset-0 cursor-grab overflow-hidden" />
        <CannotDraw show={failed} />
      </div>
      <Facts items={[[tr("Đỉnh gốc", "Original vertices"), num(BASE.verts.length)], [tr("Đỉnh sau stack", "Vertices after the stack"), num(mesh.verts.length)], [tr("Mặt sau stack", "Faces after the stack"), num(mesh.faces.length)]]} />
      <div className="grid gap-x-8 gap-y-4 p-4 sm:grid-cols-2">
        <div role="list" aria-label="Modifier stack" className="space-y-1.5">
          {p.order.map((k, i) => (
            <div role="listitem" key={k} className={"flex items-center gap-1.5 rounded-hub border border-hub-line bg-hub-sunken p-1.5 " + (on(k) ? "" : "text-hub-muted")}>
              <button type="button" aria-pressed={on(k)} onClick={() => set({ off: on(k) ? [...p.off, k] : p.off.filter((x) => x !== k) })} className={"min-h-10 min-w-14 rounded-hub border px-2 text-[13px] font-semibold " + (on(k) ? "border-hub-accent bg-hub-accent-soft" : "border-hub-line-strong")} aria-label={`Realtime ${NAMES[k]}`}>
                {on(k) ? tr("Bật", "On") : tr("Tắt", "Off")}
              </button>
              <span className="grow text-sm font-semibold">{NAMES[k]}</span>
              <button type="button" className={small} disabled={i === 0} onClick={() => move(i, -1)} aria-label={tr(`Đưa ${NAMES[k]} lên`, `Move ${NAMES[k]} up`)}><ArrowUp size={16} aria-hidden /></button>
              <button type="button" className={small} disabled={i === p.order.length - 1} onClick={() => move(i, 1)} aria-label={tr(`Đưa ${NAMES[k]} xuống`, `Move ${NAMES[k]} down`)}><ArrowDown size={16} aria-hidden /></button>
            </div>
          ))}
        </div>
        <div className="space-y-3">
          <Range label="Levels Viewport" hint="Subdivision Surface" value={p.levels} min={0} max={3} onChange={(levels) => set({ levels })} />
          <Range label="Angle" hint="Simple Deform" value={p.angle} min={0} max={180} step={10} unit="°" onChange={(angle) => set({ angle })} />
          <Range label="Count" hint="Array" value={p.count} min={1} max={5} onChange={(count) => set({ count })} />
        </div>
      </div>
    </Interactive>
  );
}
