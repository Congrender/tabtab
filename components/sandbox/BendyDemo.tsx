"use client";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { bone, cross, sub, unit, type V3 } from "@/lib/sandbox/mesh";
import type { PolyMesh } from "@/lib/sandbox/subdiv";
import { Controls, Frame, ORANGE, View3D, useParams } from "./kit";

/** One bone split into segments along a Bézier curve, with a mesh that follows it. */
const START = { segments: 1, inX: 0, outX: 0, box: true };
const L = 2.2, SIDES = 14, ROWS = 36;

export default function BendyDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const n = p.segments;
  const curve = (t: number): V3 => { const s = 1 - t; return [3 * s * s * t * p.inX + 3 * s * t * t * p.outX, 0, 0.1 + 3 * s * s * t * (L / 3) + 3 * s * t * t * ((2 * L) / 3) + t ** 3 * L]; };
  const joints = Array.from({ length: n + 1 }, (_, i) => curve(i / n));
  const at = (t: number): V3 => { const i = Math.min(n - 1, Math.floor(t * n)); const k = t * n - i; const [a, b] = [joints[i], joints[i + 1]]; return [a[0] + (b[0] - a[0]) * k, 0, a[2] + (b[2] - a[2]) * k]; };
  const across = (t: number): V3 => { const d = unit(sub(at(Math.min(1, t + 0.02)), at(Math.max(0, t - 0.02)))); return cross([0, 1, 0], d); };
  const ringAt = (t: number, r: number, count: number, from = 0): V3[] => { const c = at(t), x = across(t); return Array.from({ length: count }, (_, s) => { const a = from + (s / count) * Math.PI * 2; return [c[0] + x[0] * r * Math.cos(a), r * Math.sin(a), c[2] + x[2] * r * Math.cos(a)] as V3; }); };
  const skin: PolyMesh = {
    verts: Array.from({ length: ROWS + 1 }, (_, i) => ringAt(i / ROWS, 0.34 - 0.12 * (i / ROWS), SIDES)).flat(),
    faces: Array.from({ length: ROWS * SIDES }, (_, f) => { const [i, s] = [Math.floor(f / SIDES), f % SIDES]; const m = (s + 1) % SIDES; return [i * SIDES + s, i * SIDES + m, (i + 1) * SIDES + m, (i + 1) * SIDES + s]; }),
  };
  const boxes: PolyMesh = { verts: joints.flatMap((_, i) => ringAt(i / n, 0.15, 4, Math.PI / 4)), faces: joints.slice(1).flatMap((_, i) => [0, 1, 2, 3].map((s) => [i * 4 + s, i * 4 + ((s + 1) % 4), i * 4 + 4 + ((s + 1) % 4), i * 4 + 4 + s])) };
  const curved = Math.abs(p.inX) >= 0.4 && Math.abs(p.outX) >= 0.4;
  const s = curved && p.inX * p.outX < 0;
  const note = n === 1 ? curved || p.inX || p.outX ? tr("Curve đã chỉnh nhưng xương chỉ có 1 đoạn nên vẫn thẳng đơ. Tăng Segments.", "The curve is set, but with a single segment the bone stays stiff. Raise Segments.") : tr("Segments 1 là xương cứng bình thường.", "With 1 segment this is an ordinary stiff bone.")
    : !p.inX && !p.outX ? tr("Xương đã chia đoạn nhưng hai đầu chưa uốn. Chỉnh Curve In X hoặc Curve Out X.", "The bone is split, but neither end bends yet. Change Curve In X or Curve Out X.")
      : n < 5 ? tr(`${n} đoạn: mesh vẫn thấy rõ từng khúc gãy.`, `${n} segments: you can still see each kink in the mesh.`)
        : s ? tr("Hai đầu uốn ngược nhau thành chữ S, giống xương sống. Chỉ một xương.", "The ends bend in opposite directions and form an S, like a spine. Just one bone.")
          : !p.box ? tr("Hiển thị dạng Stick: xương vẽ thẳng, nhưng mesh vẫn uốn mượt.", "Displayed as a Stick: the bone is drawn straight, but the mesh still bends smoothly.")
            : tr(`${n} đoạn nối theo đường cong, mesh uốn mượt như vòi bạch tuộc.`, `${n} segments follow the curve, and the mesh bends smoothly like a tentacle.`);
  return (
    <Frame
      title={tr("Một xương mà cong được", "One bone that can bend")}
      note={note}
      params={params}
      tasks={[
        { id: "c", label: tr("Uốn mượt thành chữ C, không thấy khúc gãy", "Bend it smoothly into a C, with no visible kinks"), now: n >= 8 && curved && !s },
        { id: "s", label: tr("Uốn thành chữ S như xương sống", "Bend it into an S, like a spine"), now: n >= 6 && s },
        { id: "stick", label: tr("Chứng minh mesh vẫn cong dù xương vẽ thẳng", "Show that the mesh stays bent even when the bone is drawn straight"), now: !p.box && n >= 6 && (Math.abs(p.inX) >= 0.4 || Math.abs(p.outX) >= 0.4) },
      ]}
    >
      <View3D
        label={tr("Xương và ống mesh", "The bone and its tube of mesh")}
        camera={[1.6, -5.6, 2.3]}
        target={[0, 0, 1.2]}
        parts={[
          { mesh: skin, color: 0x7f93b8, opacity: 0.45, smooth: 25, wire: null },
          p.box ? { mesh: boxes, color: ORANGE, wire: 0x3a2408 } : { mesh: bone(joints[0], joints[n], 0.03), color: ORANGE },
        ]}
      />
      <Facts items={[[tr("Số xương", "Bones"), "1"], [tr("Số đoạn", "Segments"), String(n)], [tr("Gãy lớn nhất", "Sharpest kink"), `${Math.round(Math.max(0, ...joints.slice(1, -1).map((_, i) => { const a = unit(sub(joints[i + 1], joints[i])), b = unit(sub(joints[i + 2], joints[i + 1])); return (Math.acos(Math.min(1, a[0] * b[0] + a[2] * b[2])) * 180) / Math.PI; })))}°`]]} />
      <Controls>
        <div className="space-y-3">
          <Range label="Segments" value={p.segments} min={1} max={16} onChange={(segments) => set({ segments })} />
          <Seg label="Display As" value={p.box ? "b" : "s"} onChange={(v) => set({ box: v === "b" })} options={[["b", "B-Bone"], ["s", "Stick"]]} />
        </div>
        <div>
          <Range label="Curve In X" value={p.inX} min={-1.5} max={1.5} step={0.1} onChange={(inX) => set({ inX })} />
          <Range label="Curve Out X" value={p.outX} min={-1.5} max={1.5} step={0.1} onChange={(outX) => set({ outX })} />
        </div>
      </Controls>
    </Frame>
  );
}
