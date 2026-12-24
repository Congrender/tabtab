"use client";
import { useMemo, useState } from "react";
import { useHub } from "@/hub/context";
import { CannotDraw, Facts, Interactive, Range, Seg, useTasks } from "@/hub/sandbox";
import { useStage } from "@/hub/stage";

/** Cubes on grid points, then Randomize Transforms, Realize Instances and an Extrude Mesh with a random offset. */
const START = { grid: 8, scale: 0, seed: 0, realize: false, extrude: false };
const random = (i: number, salt: number) => {
  const v = Math.sin(i * 127.1 + salt * 311.7 + 7.3) * 43758.5453;
  return v - Math.floor(v);
};
const HALF = 0.17;

/** Triangles of a cube whose six faces are each pushed out by a random amount. `copy` picks the random numbers. */
function cube(extrude: boolean, copy: number, seed: number) {
  const out: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]) => out.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let f = 0; f < 6; f++) {
    const axis = f % 3;
    const side = f < 3 ? 1 : -1;
    const at = (u: number, v: number, w: number) => {
      const q = [0, 0, 0];
      q[axis] = side * w;
      q[(axis + 1) % 3] = u * HALF * side;
      q[(axis + 2) % 3] = v * HALF;
      return q;
    };
    const low = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => at(u, v, HALF));
    // The bottom face stays, so every cube still stands on the ground.
    const push = extrude && !(axis === 1 && side < 0) ? 0.02 + 0.3 * random(copy * 6 + f, 40 + seed) * (axis === 1 ? 2.6 : 0.45) : 0;
    const high = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => at(u, v, HALF + push));
    quad(high[0], high[1], high[2], high[3]);
    if (push) low.forEach((_, i) => quad(low[i], low[(i + 1) % 4], high[(i + 1) % 4], high[i]));
  }
  return out;
}

export default function InstanceDemo() {
  const { tr, num } = useHub();
  const [p, setP] = useState(START);
  const set = (x: Partial<typeof START>) => setP((o) => ({ ...o, ...x }));
  const count = p.grid * p.grid;
  const verts = p.extrude ? 32 : 8;
  const stored = p.realize ? count * verts : verts;

  const { box, failed } = useStage<typeof p>({ camera: [4.2, 4.4, 7], target: [0, 0.1, 0], fov: 38 }, ({ T, scene }) => {
    const material = new T.MeshStandardMaterial({ color: 0x79b6e8, roughness: 0.6, flatShading: true, side: T.DoubleSide });
    const mesh = new T.Mesh(new T.BufferGeometry(), material);
    scene.add(mesh);
    return ({ grid, scale, seed, realize, extrude }) => {
      const single = cube(extrude, 0, seed);
      const position: number[] = [];
      const v = new T.Vector3();
      const m = new T.Matrix4();
      const spin = new T.Quaternion();
      const up = new T.Vector3(0, 1, 0);
      for (let i = 0; i < grid * grid; i++) {
        const s = Math.max(0.15, 1 + scale * (random(i, seed + 1) * 2 - 1)) * Math.min(1, 14 / grid);
        const step = 5.2 / grid;
        spin.setFromAxisAngle(up, scale * random(i, seed + 2) * 6.28);
        m.compose(v.set((Math.floor(i / grid) - (grid - 1) / 2) * step, HALF * s, ((i % grid) - (grid - 1) / 2) * step).clone(), spin, new T.Vector3(s, s, s));
        const part = realize && extrude ? cube(true, i, seed) : single;
        for (let k = 0; k < part.length; k += 3) { v.set(part[k], part[k + 1], part[k + 2]).applyMatrix4(m); position.push(v.x, v.y, v.z); }
      }
      mesh.geometry.dispose();
      mesh.geometry = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(position, 3));
      mesh.geometry.computeVertexNormals();
      material.color.setHex(realize ? 0xe8a35c : 0x79b6e8);
    };
  }, p);

  const { items, reset } = useTasks([
    { id: "many", label: tr("Đặt hơn 500 khối mà Blender vẫn chỉ lưu một mesh", "Place more than 500 cubes while Blender still stores one mesh"), now: count > 500 && !p.realize },
    { id: "vary", label: tr("Làm các khối to nhỏ, xoay khác nhau mà không Realize", "Vary the size and rotation of the cubes without realizing"), now: p.scale >= 0.3 && !p.realize },
    { id: "unique", label: tr("Bật Extrude Mesh và làm cho mỗi khối trồi ra một kiểu riêng", "Turn on Extrude Mesh and make every cube stick out in its own way"), now: p.extrude && p.realize },
  ]);
  const note = p.realize
    ? p.extrude ? tr("Sau Realize mọi mặt nằm trong một mesh lớn, nên Random Value cho mỗi mặt một số riêng và khối nào cũng khác.", "After Realize all faces live in one big mesh, so Random Value gives each face its own number and every cube differs.")
      : tr(`Hình trông y như cũ nhưng giờ có ${num(stored)} đỉnh thật. Chỉ nên Realize khi node sau đó cần từng bản sao.`, `It looks the same, but now there are ${num(stored)} real vertices. Realize only when a later node needs each copy.`)
    : p.extrude ? tr("Extrude Mesh chạy một lần trên mesh gốc, rồi mọi instance dùng lại kết quả đó. Vì vậy khối nào cũng trồi ra giống nhau.", "Extrude Mesh runs once on the source mesh and every instance reuses the result. So all cubes stick out the same way.")
      : p.scale > 0 ? tr("Randomize Transforms chỉ đổi vị trí, xoay và scale của từng instance. Mesh gốc vẫn là một.", "Randomize Transforms only changes the position, rotation and scale of each instance. There is still one source mesh.")
        : tr(`${count} khối, mỗi khối chỉ nhớ dùng mesh nào và đặt ở đâu. Mesh thật chỉ có ${verts} đỉnh.`, `${count} cubes, and each only remembers which mesh to use and where to put it. The real mesh has just ${verts} vertices.`);
  const yes = [["0", tr("Tắt", "Off")], ["1", tr("Bật", "On")]] as const;
  return (
    <Interactive
      title={tr("Nhiều bản sao, một mesh", "Many copies, one mesh")}
      note={note}
      tasks={items}
      state={`Grid ${p.grid} x ${p.grid}, Randomize Transforms ${p.scale}, Seed ${p.seed}, Realize ${p.realize}, Extrude ${p.extrude}`}
      about={tr("Xanh là instance, cam là hình đã Realize. Mô phỏng khái niệm, không phải Blender.", "Blue means instances, orange means realized geometry. A concept simulation, not Blender.")}
      onReset={() => { setP(START); reset(); }}
    >
      <div className="relative h-[280px] bg-[#12151c] sm:h-[400px]">
        <div ref={box} role="img" aria-label={tr(`${count} khối trên lưới`, `${count} cubes on a grid`)} className="absolute inset-0 cursor-grab overflow-hidden" />
        <CannotDraw show={failed} />
      </div>
      <Facts items={[["Instances", num(p.realize ? 0 : count)], [tr("Khối nhìn thấy", "Cubes you see"), num(count)], [tr("Đỉnh phải lưu", "Vertices stored"), num(stored)]]} />
      <div className="grid gap-x-8 gap-y-3 p-4 sm:grid-cols-2">
        <Range label="Vertices X, Y" hint="Grid" value={p.grid} min={2} max={30} onChange={(grid) => set({ grid })} />
        <Range label="Randomize Transforms" hint="Rotation, Scale" value={p.scale} min={0} max={0.8} step={0.1} onChange={(scale) => set({ scale })} />
        <Seg label="Realize Instances" options={yes} value={p.realize ? "1" : "0"} onChange={(v) => set({ realize: v === "1" })} />
        <Seg label={tr("Extrude Mesh, Offset Scale ngẫu nhiên", "Extrude Mesh, random Offset Scale")} options={yes} value={p.extrude ? "1" : "0"} onChange={(v) => set({ extrude: v === "1" })} />
        <Range label="Seed" value={p.seed} min={0} max={20} onChange={(seed) => set({ seed })} />
      </div>
    </Interactive>
  );
}
