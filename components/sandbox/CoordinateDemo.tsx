"use client";
import { useHub } from "@/hub/context";
import { Range, Seg } from "@/hub/sandbox";
import { checker } from "@/lib/sandbox/checker";
import { box, corners, normal, type V3 } from "@/lib/sandbox/mesh";
import { Controls, Frame, View3D, useParams } from "./kit";

/** Texture Coordinate > Mapping > Image Texture on a crate: which coordinates, which projection, what happens outside 0 to 1. */
type Source = "uv" | "generated" | "object";
type Wrap = "repeat" | "extend" | "clip" | "mirror";
const START = { source: "generated" as Source, projection: "flat" as "flat" | "box", wrap: "repeat" as Wrap, scale: 1, x: 0, y: 0 };
const [LO, HI]: [V3, V3] = [[-1, -0.7, -0.7], [1, 0.7, 0.7]];
const CRATE = box(LO, HI);
/** The same picture with a clear rim, so that stretching its edge pixels shows nothing. */
function clipped() {
  const c = document.createElement("canvas");
  c.width = c.height = 1152;
  c.getContext("2d")!.drawImage(checker(), 64, 64);
  return c;
}

export default function CoordinateDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const uv = (f: number, k: number): [number, number] => {
    const c = corners(CRATE, f);
    const v = c[k];
    const n = normal(c).map(Math.abs);
    const axis = n.indexOf(1) < 0 ? n.indexOf(Math.max(...n)) : n.indexOf(1);
    let q: number[];
    if (p.source === "uv") {
      // Every face is laid out upright on the whole image.
      const [a, b] = axis === 0 ? [1, 2] : axis === 1 ? [0, 2] : [0, 1];
      const mirrored = (axis === 0 && v[0] < 0) || (axis === 1 && v[1] > 0);
      const s = (v[a] - LO[a]) / (HI[a] - LO[a]);
      q = [mirrored ? 1 - s : s, (v[b] - LO[b]) / (HI[b] - LO[b])];
    } else {
      const at = p.source === "object" ? v : v.map((x, i) => (x - LO[i]) / (HI[i] - LO[i]));
      q = p.projection === "flat" ? [at[0], at[1]] : axis === 0 ? [at[1], at[2]] : axis === 1 ? [at[0], at[2]] : [at[0], at[1]];
    }
    const out: [number, number] = [q[0] * p.scale + p.x, q[1] * p.scale + p.y];
    // The clipped picture has a rim of 64 pixels.
    return p.wrap === "clip" ? [(out[0] * 1024 + 64) / 1152, (out[1] * 1024 + 64) / 1152] : out;
  };
  const free = p.source !== "uv";
  const streaks = free && p.projection === "flat";
  const single = p.wrap === "clip" && p.scale >= 1.8 && p.scale <= 2.6 && Math.abs(p.x + (p.scale - 1) / 2) <= 0.11 && Math.abs(p.y + (p.scale - 1) / 2) <= 0.11;
  const note = streaks ? tr("Flat chỉ đọc X và Y. Mặt trên thì đẹp, còn bốn mặt bên có Z thay đổi mà X, Y đứng yên nên ảnh bị kéo thành sọc.", "Flat reads only X and Y. The top looks fine, but on the four sides Z changes while X or Y stands still, so the image is pulled into streaks.")
    : free ? tr(`Box chiếu ảnh từ sáu phía nên không cần UV mà cũng không có sọc. ${p.source === "object" ? "Object đo bằng mét từ Origin: góc ảnh nằm ngay giữa mặt, và ô cờ vuông vức." : "Generated kéo ảnh cho vừa khối bao, nên trên mặt dài ô cờ bị giãn ngang."}`, `Box projects from six sides, so there are no streaks and no UVs are needed. ${p.source === "object" ? "Object measures in meters from the Origin: the image corner sits in the middle of a face, and the squares are square." : "Generated stretches the image to fit the bounding box, so the squares are wider on the long sides."}`)
      : p.wrap === "clip" ? tr("Clip: ngoài ô 0 đến 1 là trong suốt, nên chỉ còn đúng một bản ảnh. Hợp để dán nhãn hoặc logo.", "Clip: outside 0 to 1 the image is transparent, so there is exactly one copy. Good for labels and logos.")
        : p.wrap === "extend" ? tr("Extend: ngoài ô 0 đến 1 thì hàng pixel ở mép bị kéo dài ra mãi.", "Extend: outside 0 to 1 the pixels at the edge are stretched on forever.")
          : p.wrap === "mirror" ? tr("Mirror: bản kế bên bị lật ngược, nên mép luôn khớp nhau.", "Mirror: each neighboring copy is flipped, so the edges always match.")
            : tr(`UV: mỗi mặt đọc trọn ảnh theo UV đã trải. Mapping Scale ${p.scale} làm ảnh ${p.scale > 1 ? "nhỏ lại và lặp" : p.scale < 1 ? "to ra" : "vừa đúng một lần"}.`, `UV: each face reads the whole image through its layout. A Mapping Scale of ${p.scale} makes the image ${p.scale > 1 ? "smaller and repeated" : p.scale < 1 ? "larger" : "fit exactly once"}.`);
  return (
    <Frame
      title={tr("Ảnh lấy tọa độ từ đâu?", "Where does the image get its coordinates?")}
      note={note}
      params={params}
      tasks={[
        { id: "box", label: tr("Hết sọc trên các mặt bên mà không dùng UV", "Remove the streaks on the sides without using UVs"), now: free && p.projection === "box" },
        { id: "tile", label: tr("Dùng UV để ảnh lặp đúng 3 lần trên mỗi mặt", "Use UVs to repeat the image exactly 3 times on every face"), now: !free && p.scale === 3 && p.wrap === "repeat" },
        { id: "label", label: tr("Dán đúng một bản ảnh nhỏ vào giữa mỗi mặt, xung quanh để trống", "Put exactly one small image in the middle of each face with nothing around it"), now: !free && single },
      ]}
    >
      <View3D label={tr("Thùng dán ảnh thử", "A crate with a test image")} camera={[2.2, -4.4, 2.8]} target={[0, 0, 0]} floor={-0.71} parts={[{ mesh: CRATE, color: 0x3a4252 }, { mesh: { verts: CRATE.verts.map((v) => v.map((x) => x * 1.002) as V3), faces: CRATE.faces }, color: 0xffffff, wire: null, map: p.wrap === "clip" ? { key: "clip", draw: clipped, wrap: "extend" } : { key: "checker", draw: checker, wrap: p.wrap }, uv, ...(p.wrap === "clip" ? { opacity: 1 } : {}) }]} />
      <div className="flex flex-wrap items-center gap-y-2 border-t border-hub-line bg-[#171b24] px-4 py-3 text-[12px] font-semibold text-white sm:text-[13px]" aria-hidden>
        {[`Texture Coordinate ‣ ${{ uv: "UV", generated: "Generated", object: "Object" }[p.source]}`, `Mapping ‣ Scale ${p.scale}`, "Image Texture"].map((t, i) => <span key={t} className="flex items-center">{i > 0 && <span className="w-4 border-t-2 border-[#8f8fe0] sm:w-8" />}<span className="rounded-hub border border-white/25 bg-[#262c39] px-2.5 py-1.5">{t}</span></span>)}
      </div>
      <Controls>
        <div className="space-y-3">
          <Seg label="Texture Coordinate" value={p.source} onChange={(v) => set({ source: v as Source })} options={[["uv", "UV"], ["generated", "Generated"], ["object", "Object"]]} />
          {free && <Seg label="Projection" value={p.projection} onChange={(v) => set({ projection: v as "flat" | "box" })} options={[["flat", "Flat"], ["box", "Box"]]} />}
          <Seg label="Extension" value={p.wrap} onChange={(v) => set({ wrap: v as Wrap })} options={[["repeat", "Repeat"], ["extend", "Extend"], ["clip", "Clip"], ["mirror", "Mirror"]]} />
        </div>
        <div>
          <Range label="Scale X, Y" hint="Mapping" value={p.scale} min={0.2} max={5} step={0.2} onChange={(scale) => set({ scale: Math.round(scale * 10) / 10 })} />
          <Range label="Location X" hint="Mapping" value={p.x} min={-1} max={1} step={0.1} onChange={(x) => set({ x })} />
          <Range label="Location Y" hint="Mapping" value={p.y} min={-1} max={1} step={0.1} onChange={(y) => set({ y })} />
        </div>
      </Controls>
    </Frame>
  );
}
