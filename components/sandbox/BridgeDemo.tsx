"use client";
import { useMemo } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { add, circle, len, mean, mix, mul, sub, unit, cross, type V3 } from "@/lib/sandbox/mesh";
import { Check, Controls, Frame, ORANGE, View3D, useParams } from "./kit";

/** Bridge Edge Loops between two rings that do not face each other. */
const N = 16;
const START = { bridge: false, cuts: 0, twist: 3, path: false };
const LEFT = circle(N, 0.62).map(([a, b]): V3 => [-1.5, a, 0.75 + b]);
/** The right ring lies flat, facing up. */
const RIGHT = circle(N, 0.45).map(([a, b]): V3 => [1.25 - b, a, 1.9]);
const FLOW: [V3, V3] = [[1, 0, 0], [0, 0, 1]];

export default function BridgeDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const { mesh, waist } = useMemo(() => {
    const twist = ((p.twist % N) + N) % N;
    const ends = [LEFT, RIGHT];
    const c = ends.map(mean) as [V3, V3];
    const reach = len(sub(c[1], c[0])) * 1.25;
    const rows = Array.from({ length: p.cuts + 2 }, (_, k): V3[] => {
      const t = k / (p.cuts + 1);
      const at = (i: number): V3 => {
        const [a, b] = [LEFT[i], RIGHT[(i + twist) % N]];
        if (!p.path) return mix(a, b, t);
        // Follow a curve that leaves both rings straight out, and turn the ring with it.
        const [h1, h2] = [t * t * t - 2 * t * t + t, t * t * t - t * t];
        const s = 3 * t * t - 2 * t * t * t;
        const center = add(mix(c[0], c[1], s), add(mul(FLOW[0], h1 * reach), mul(FLOW[1], h2 * reach)));
        const turn = (t * Math.PI) / 2;
        const u: V3 = [-Math.sin(turn), 0, Math.cos(turn)];
        const local = (v: V3, flat: boolean): [number, number] => [v[1], flat ? -v[0] : v[2]];
        const [pa, pb] = [local(sub(a, c[0]), false), local(sub(b, c[1]), true)];
        // Interpolating angle and radius keeps the tube open while it twists.
        const [ra, rb] = [Math.hypot(...pa), Math.hypot(...pb)];
        const from = Math.atan2(pa[1], pa[0]);
        let by = (twist / N) * Math.PI * 2;
        if (by > Math.PI) by -= Math.PI * 2;
        const [r, w] = [ra + (rb - ra) * t, from + by * t];
        return add(center, add([0, r * Math.cos(w), 0], mul(u, r * Math.sin(w))));
      };
      return Array.from({ length: N }, (_, i) => at(i));
    });
    const small = rows.map((r) => { const m = mean(r); return Math.min(...r.map((v, i) => len(cross(sub(m, v), unit(sub(r[(i + 1) % N], v)))))); });
    return { mesh: { verts: rows.flat(), faces: rows.slice(1).flatMap((_, k) => Array.from({ length: N }, (_, i) => { const [a, b] = [k * N + i, k * N + ((i + 1) % N)]; return [a, a + N, b + N, b]; })) }, waist: Math.min(...small) };
  }, [p]);
  const turned = Math.min(((p.twist % N) + N) % N, N - (((p.twist % N) + N) % N));
  // Real width halfway between the rings, also when there is no cut there.
  const mid = Array.from({ length: N }, (_, i) => mix(LEFT[i], RIGHT[(i + p.twist + N) % N], 0.5));
  const open = p.path ? waist : mean(mid.map((v) => [len(sub(v, mean(mid))), 0, 0] as V3))[0];
  const loops = [LEFT, RIGHT].flatMap((r) => r.map((v, i): [V3, V3] => [v, r[(i + 1) % N]]));
  const note = !p.bridge ? tr("Hai vòng cạnh cùng một mesh, mỗi vòng 16 đỉnh, quay về hai hướng khác nhau. Bật Bridge để nối.", "Two edge loops in one mesh, 16 vertices each, facing different ways. Turn on Bridge to join them.")
    : turned >= 6 ? tr("Đỉnh mỗi vòng nối sang gần như phía đối diện, nên ống thắt lại ở giữa.", "Each vertex connects to almost the opposite side, so the tube pinches in the middle.")
      : turned ? tr(`Twist ${p.twist}: đỉnh số 1 nối với đỉnh lệch ${turned} nấc, nên các cạnh chạy xéo quanh ống.`, `Twist ${p.twist}: vertex 1 joins a vertex ${turned} step(s) away, so the edges run diagonally around the tube.`)
        : p.path && p.cuts >= 3 ? tr("Blend Path uốn ống theo hướng hai vòng đang quay mặt về. Các vòng cắt ở giữa cho ống chỗ để cong.", "Blend Path bends the tube along the way both loops face. The cuts in between give it room to curve.")
          : p.path ? tr("Đã chọn Blend Path nhưng gần như chưa có vòng cắt nào ở giữa, nên ống vẫn chưa cong được. Tăng Number of Cuts.", "Blend Path is on, but with almost no cuts in between the tube cannot bend yet. Raise Number of Cuts.")
            : tr("Các cạnh chạy thẳng từ vòng này sang vòng kia. Linear chỉ kéo thẳng, dù có thêm vòng cắt.", "The edges run straight from one loop to the other. Linear stays straight no matter how many cuts you add.");
  return (
    <Frame
      title={tr("Nối hai vòng cạnh", "Join two edge loops")}
      note={note}
      params={params}
      tasks={[
        { id: "straight", label: tr("Nối hai vòng mà các cạnh không bị xoắn", "Join the loops with no twist in the edges"), now: p.bridge && turned === 0 },
        { id: "pipe", label: tr("Biến chỗ nối thành khuỷu ống cong mượt", "Turn the join into a smoothly curved pipe elbow"), now: p.bridge && p.path && p.cuts >= 6 && turned === 0 },
        { id: "pinch", label: tr("Làm ống thắt lại như bị vặn khăn", "Make the tube pinch like a wrung towel"), now: p.bridge && !p.path && turned >= 6 },
      ]}
    >
      <View3D label={tr("Hai vòng cạnh và ống nối", "Two edge loops and the tube between them")} camera={[1.2, -6.6, 3]} target={[0, 0, 1.1]} parts={[...(p.bridge ? [{ mesh, color: 0x9fb0c9, wire: 0x10131a }] : []), { lines: loops, thick: 0.025, color: ORANGE }, { dots: [LEFT[0], RIGHT[0]], color: 0xffffff, size: 10, front: true }]} />
      <Facts items={[[tr("Mặt mới", "New faces"), p.bridge ? String(mesh.faces.length) : "0"], [tr("Bán kính ở giữa", "Radius in the middle"), p.bridge ? `${open.toFixed(2)} m` : "-"], ["Twist", String(p.twist)]]} />
      <Controls>
        <div className="space-y-3">
          <Check label="Bridge Edge Loops" value={p.bridge} onChange={(bridge) => set({ bridge })} />
          <Seg label="Interpolation" value={p.path ? "path" : "linear"} onChange={(v) => set({ path: v === "path" })} options={[["linear", "Linear"], ["path", "Blend Path"]]} />
        </div>
        <div>
          <Range label="Number of Cuts" value={p.cuts} min={0} max={12} onChange={(cuts) => set({ cuts })} />
          <Range label="Twist" value={p.twist} min={-8} max={8} onChange={(twist) => set({ twist })} />
        </div>
      </Controls>
    </Frame>
  );
}
