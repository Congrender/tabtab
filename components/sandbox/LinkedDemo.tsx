"use client";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { tube, place, add, type V3 } from "@/lib/sandbox/mesh";
import { Button, Controls, Frame, ORANGE, Row, View3D, WHITE, useParams, type Part } from "./kit";

/** Objects share or own their mesh. Editing a mesh changes every object that uses it. */
interface Data { waist: number; height: number }
const COLORS = [0x8fb7e6, 0xe6b48f, 0xa5d68b, 0xd59be0, 0xe3d47a, 0x8fd9cf];
const START = { objects: [{ mesh: 0 }] as { mesh: number }[], meshes: [{ waist: 0.6, height: 1.4 }] as Data[], active: 0 };
const NAMES = ["Vase", "Vase.001", "Vase.002", "Vase.003", "Vase.004", "Vase.005"];

export default function LinkedDemo() {
  const { tr, num } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const mine = p.objects[p.active].mesh;
  const data = p.meshes[mine];
  const users = (m: number) => p.objects.filter((o) => o.mesh === m).length;
  const full = p.objects.length >= 6;
  const live = new Set(p.objects.map((o) => o.mesh));
  const edit = (x: Partial<Data>) => set({ meshes: p.meshes.map((m, i) => (i === mine ? { ...m, ...x } : m)) });
  const copy = (linked: boolean) => set({ objects: [...p.objects, { mesh: linked ? mine : p.meshes.length }], meshes: linked ? p.meshes : [...p.meshes, data], active: p.objects.length });
  const single = () => set({ objects: p.objects.map((o, i) => (i === p.active ? { mesh: p.meshes.length } : o)), meshes: [...p.meshes, data] });
  const shape = (m: Data) => tube(20, Array.from({ length: 13 }, (_, i): [number, number] => { const t = i / 12; return [0.2 + 0.32 * (1 - (1 - m.waist) * Math.sin(t * Math.PI)), t * m.height]; }));
  const size = shape(data).verts.length;
  const x = (i: number) => (i - (p.objects.length - 1) / 2) * 1.25;
  const parts: Part[] = p.objects.flatMap((o, i): Part[] => [
    { mesh: place(shape(p.meshes[o.mesh]), (v) => add(v, [x(i), 0, 0])), color: COLORS[o.mesh % COLORS.length], smooth: 50, wire: i === p.active ? ORANGE : null, pick: String(i) },
    { text: NAMES[i], at: [x(i), -0.7, -0.05] as V3, size: 0.22, color: i === p.active ? ORANGE : WHITE },
  ]);
  const differs = [...live].some((m) => [...live].some((n) => p.meshes[m].waist !== p.meshes[n].waist || p.meshes[m].height !== p.meshes[n].height));
  const touched = data.waist !== START.meshes[0].waist || data.height !== START.meshes[0].height;
  const note = p.objects.length === 1 ? tr("Một đối tượng, một mesh. Tạo thêm bản sao rồi chỉnh hình một cái bất kỳ.", "One object, one mesh. Make copies, then reshape any of them.")
    : users(mine) > 1 ? tr(`${users(mine)} đối tượng cùng màu đang dùng chung mesh này. Kéo Waist là cả ${users(mine)} đổi cùng lúc.`, `${users(mine)} objects of this color share the mesh. Drag Waist and all ${users(mine)} change at once.`)
      : tr(`${NAMES[p.active]} có mesh riêng. Sửa nó không đụng tới bản nào khác.`, `${NAMES[p.active]} has its own mesh. Editing it touches no other copy.`);
  return (
    <Frame
      title={tr("Bản sao riêng và bản sao dùng chung", "Separate copies and shared copies")}
      note={note}
      params={params}
      about={tr("Cùng màu là cùng một mesh. Bấm vào bình để chọn. Mô phỏng khái niệm, không phải Blender.", "Same color means the same mesh. Click a vase to select it. A concept simulation, not Blender.")}
      tasks={[
        { id: "all", label: tr("Có ít nhất 4 bình và sửa hình cả 4 chỉ bằng một lần kéo", "Have at least 4 vases and reshape all 4 with one drag"), now: users(mine) >= 4 && touched },
        { id: "own", label: tr("Thêm một bình có dáng khác hẳn các bình còn lại", "Add one vase with a different shape from the rest"), now: p.objects.length > 1 && differs && [...live].some((m) => users(m) === 1) && [...live].some((m) => users(m) > 1) },
        { id: "mesh", label: tr("Có 5 bình trở lên mà Blender chỉ phải lưu 2 mesh", "Have 5 or more vases while Blender stores just 2 meshes"), now: p.objects.length >= 5 && live.size === 2 },
      ]}
    >
      <View3D label={tr(`${p.objects.length} bình`, `${p.objects.length} vases`)} parts={parts} onPick={(n) => set({ active: +n })} camera={[0.6, -9, 3]} target={[0, 0, 0.7]} />
      <Facts items={[[tr("Đối tượng", "Objects"), String(p.objects.length)], [tr("Mesh đang lưu", "Meshes stored"), String(live.size)], [tr("Đỉnh phải lưu", "Vertices stored"), num(live.size * size)]]} />
      <Controls>
        <div className="space-y-3">
          <Row label={tr("Tạo bản sao của bình đang chọn", "Copy the selected vase")}>
            <Button disabled={full} onClick={() => copy(false)}>Shift D: Duplicate</Button>
            <Button disabled={full} onClick={() => copy(true)}>Alt D: Duplicate Linked</Button>
            <Button disabled={users(mine) < 2} onClick={single}>Make Single User</Button>
          </Row>
          <Seg label={tr("Đang chọn", "Selected")} value={String(p.active)} onChange={(v) => set({ active: +v })} options={p.objects.map((_, i) => [String(i), NAMES[i]] as const)} />
        </div>
        <div>
          <Range label={tr("Eo bình", "Waist")} hint="Edit Mode" value={data.waist} min={0.1} max={1.6} step={0.1} onChange={(waist) => edit({ waist })} />
          <Range label={tr("Chiều cao", "Height")} hint="Edit Mode" value={data.height} min={0.6} max={2.2} step={0.1} unit=" m" onChange={(height) => edit({ height })} />
        </div>
      </Controls>
    </Frame>
  );
}
