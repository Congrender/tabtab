"use client";
import { useHub } from "@/hub/context";
import { Facts, Range } from "@/hub/sandbox";
import { bevelOutline, place, prism, type V3 } from "@/lib/sandbox/mesh";
import { Button, CLAY, Controls, Frame, ORANGE, Row, View3D, useParams } from "./kit";

/** A box with a Bevel modifier. The modifier works on the mesh, and Scale stretches the result afterwards. */
const START = { sx: 1, sy: 1, width: 0.2, mesh: [2, 2] as [number, number], applied: false, cleared: false };
const two = (n: number) => String(Math.round(n * 100) / 100);

export default function ApplyDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const [w, d] = p.mesh;
  const size = [w * p.sx, d * p.sy];
  const width = Math.min(p.width, w / 2 - 0.01, d / 2 - 0.01);
  const outline = bevelOutline([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], () => width, 5);
  const mesh = place(prism(outline, 0, 0.7), ([x, y, z]): V3 => [x * p.sx, y * p.sy, z]);
  const uneven = Math.abs(p.sx - p.sy) > 0.05;
  const long = Math.max(...size) / Math.min(...size) >= 1.9;
  const apply = () => set({ mesh: [size[0], size[1]], sx: 1, sy: 1, applied: true, cleared: false });
  const note = p.cleared && !uneven ? (p.applied ? tr("Alt S không đổi gì: Scale đã là 1 và cỡ mới nằm trong lưới rồi.", "Alt S changes nothing: Scale is already 1 and the new size now lives in the mesh.") : tr("Alt S trả Scale về 1 mà không đụng tới lưới, nên hộp nhảy về cỡ cũ.", "Alt S resets Scale to 1 without touching the mesh, so the box jumps back to its old size."))
    : uneven ? tr(`Bevel vát ${two(width)} m trên lưới gốc, rồi Scale mới kéo giãn: thành ${two(width * p.sx)} m theo X và ${two(width * p.sy)} m theo Y. Góc bị méo.`, `Bevel cuts ${two(width)} m on the original mesh, then Scale stretches it: ${two(width * p.sx)} m along X and ${two(width * p.sy)} m along Y. The corners are distorted.`)
      : p.applied && long ? tr("Lưới đã mang cỡ thật, Scale bằng 1, nên Bevel vát đều mọi góc dù hộp dài.", "The mesh has its real size and Scale is 1, so Bevel rounds every corner evenly even on a long box.")
        : tr("Scale đang đều nên góc vát tròn đều. Kéo Scale X để thấy vấn đề.", "Scale is even, so the bevel is round. Drag Scale X to see the problem.");
  return (
    <Frame
      title={tr("Vì sao Bevel bị méo?", "Why is the Bevel distorted?")}
      note={note}
      params={params}
      tasks={[
        { id: "bad", label: tr("Làm hộp dài gấp đôi trở lên và nhìn góc bị méo", "Make the box at least twice as long and look at the distorted corners"), now: uneven && long },
        { id: "fix", label: tr("Giữ nguyên hộp dài đó nhưng cho góc vát đều lại", "Keep that long box but make the corners even again"), now: p.applied && long && !uneven },
        { id: "clear", label: tr("Sau khi sửa, bấm Alt S và kiểm tra hộp có nhảy về cỡ cũ không", "After the fix, press Alt S and check whether the box jumps back"), now: p.applied && p.cleared && long && !uneven },
      ]}
    >
      <View3D label={tr("Hộp có modifier Bevel, nhìn từ trên", "A box with a Bevel modifier, seen from above")} camera={[1.4, -6.4, 7.6]} target={[0, 0, 0.3]} parts={[{ mesh, color: CLAY, smooth: 0 }, { lines: [0, 1, 2, 3].flatMap((k): [V3, V3][] => { const s = outline.length / 4; return Array.from({ length: s - 1 }, (_, i): [V3, V3] => [mesh.verts[outline.length + k * s + i], mesh.verts[outline.length + k * s + i + 1]]); }), thick: 0.025, color: ORANGE, front: true }]} />
      <Facts items={[["Dimensions X, Y", `${two(size[0])}, ${two(size[1])} m`], ["Scale X, Y", `${two(p.sx)}, ${two(p.sy)}`], [tr("Vát thật X, Y", "Real bevel X, Y"), `${two(width * p.sx)}, ${two(width * p.sy)}`]]} />
      <Controls>
        <div>
          <Range label="Scale X" value={p.sx} min={0.4} max={2.6} step={0.1} onChange={(sx) => set({ sx, cleared: false })} />
          <Range label="Scale Y" value={p.sy} min={0.4} max={2.6} step={0.1} onChange={(sy) => set({ sy, cleared: false })} />
          <Range label="Width" hint="Bevel" value={p.width} min={0.05} max={0.5} step={0.05} unit=" m" onChange={(width) => set({ width })} />
        </div>
        <Row label={tr("Lệnh", "Commands")}>
          <Button disabled={Math.max(...size) > 6 || Math.min(...size) < 0.5} onClick={apply}>Ctrl A: Apply Scale</Button>
          <Button onClick={() => set({ sx: 1, sy: 1, cleared: true })}>Alt S: Clear Scale</Button>
        </Row>
      </Controls>
    </Frame>
  );
}
