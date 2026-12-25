"use client";
import { useMemo } from "react";
import { useHub } from "@/hub/context";
import { Facts, Seg } from "@/hub/sandbox";
import { edgeKey, loop, ring, sides, sub, len, cross, tube, type Edge, type V3 } from "@/lib/sandbox/mesh";
import { Button, Controls, Frame, ORANGE, Row, View3D, WHITE, segments, useParams } from "./kit";

/** A bottle of quads with an n-gon cap and two triangles, to see where loops and rings run and where they stop. */
const N = 16;
const RINGS: [number, number][] = [[0.75, 0], [0.8, 0.4], [0.8, 0.8], [0.8, 1.2], [0.72, 1.6], [0.42, 1.95], [0.36, 2.3]];
const BOTTLE = (() => {
  const m = tube(N, RINGS);
  // One quad on the front is split into two triangles.
  const v = 2 * N + 12;
  const i = m.faces.findIndex((f) => f[0] === v && f[1] === v + 1);
  const [a, b, c, d] = m.faces[i];
  m.faces.splice(i, 1, [a, b, c], [a, c, d]);
  return m;
})();
type Mode = "loop" | "ring" | "face";
const AROUND: Edge = [4 * N + 13, 4 * N + 14];
const ALONG: Edge = [N + 14, 2 * N + 14];
const SPLIT: Edge = [2 * N + 12, 2 * N + 13];
const START = { edge: null as Edge | null, mode: "loop" as Mode };

export default function LoopDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const found = useMemo(() => {
    if (!p.edge) return null;
    if (p.mode === "loop") return { ...loop(BOTTLE, p.edge), faces: [] as number[] };
    const r = ring(BOTTLE, p.edge);
    return p.mode === "ring" ? { ...r, faces: [] as number[] } : { ...r, edges: [] as Edge[] };
  }, [p]);
  const click = (_: string, face: number, at: V3) => {
    const far = ([a, b]: Edge) => { const [A, B] = [BOTTLE.verts[a], BOTTLE.verts[b]]; return len(cross(sub(at, A), sub(B, A))) / len(sub(B, A)); };
    set({ edge: sides(BOTTLE.faces[face]).reduce((x, y) => (far(y) < far(x) ? y : x)) });
  };
  const same = (e: Edge) => !!p.edge && edgeKey(...p.edge) === edgeKey(...e);
  const count = found ? (p.mode === "face" ? found.faces.length : found.edges.length) : 0;
  const note = !p.edge ? tr("Bấm vào một cạnh bất kỳ trên chai.", "Click any edge of the bottle.")
    : p.mode === "loop"
      ? found!.closed ? tr("Vòng khép kín: ở mỗi đỉnh có đúng bốn cạnh, vòng đi thẳng qua cho tới khi gặp lại chính nó.", "A closed loop: every vertex has exactly four edges, so the loop goes straight on until it meets itself.")
        : tr("Loop dừng ở đỉnh không có đúng bốn cạnh, tức một pole: viền nắp chai, đáy chai, hoặc góc của hai tam giác.", "The loop stops at a vertex that does not have exactly four edges, a pole: the rim of the cap, the bottom, or a corner of the two triangles.")
      : found!.closed ? tr("Ring gồm các cạnh song song, băng ngang từng tứ giác một, và khép kín quanh chai.", "A ring takes the parallel edges, crossing one quad after another, and closes around the bottle.")
        : tr("Ring chỉ băng qua được tứ giác. Gặp tam giác hoặc n-gon ở nắp là dừng, nên Loop Cut ở đây cũng dừng.", "A ring can only cross quads. It stops at a triangle or at the n-gon cap, and so would a Loop Cut.");
  return (
    <Frame
      title={tr("Loop và ring chạy tới đâu?", "How far do loops and rings run?")}
      note={note}
      params={params}
      about={tr("Bấm để chọn cạnh, kéo để xoay. Mô phỏng khái niệm, không phải Blender.", "Click to pick an edge, drag to turn. A concept simulation, not Blender.")}
      tasks={[
        { id: "closed", label: tr("Chọn một edge loop khép kín quanh cổ hoặc thân chai", "Select a closed edge loop around the neck or body"), now: p.mode === "loop" && !!found?.closed },
        { id: "stop", label: tr("Tìm một edge loop bị dừng giữa chừng", "Find an edge loop that stops partway"), now: p.mode === "loop" && !!found && !found.closed },
        { id: "face", label: tr("Chọn cả một hàng mặt khép kín quanh chai", "Select a whole closed row of faces around the bottle"), now: p.mode === "face" && !!found?.closed },
      ]}
    >
      <View3D
        label={tr("Chai làm từ tứ giác", "A bottle made of quads")}
        camera={[0.8, -6.4, 3.6]}
        target={[0, 0, 1.1]}
        tall
        onPick={click}
        parts={[
          { mesh: BOTTLE, color: (f) => (found?.faces.includes(f) ? ORANGE : BOTTLE.faces[f].length === 4 ? 0x8f9bb0 : 0x6f7f9f), wire: 0x10131a, pick: "bottle" },
          ...(found?.edges.length ? [{ lines: segments(BOTTLE, found.edges), thick: 0.018, color: ORANGE }] : []),
          ...(p.edge ? [{ lines: segments(BOTTLE, [p.edge]), thick: 0.03, color: WHITE }] : []),
        ]}
      />
      <Facts items={[[p.mode === "face" ? tr("Mặt được chọn", "Faces selected") : tr("Cạnh được chọn", "Edges selected"), String(count)], [tr("Khép kín", "Closed"), !found ? "-" : found.closed ? tr("Có", "Yes") : tr("Không", "No")], [tr("Phím", "Keys"), p.mode === "ring" ? "Ctrl Alt LMB" : "Alt LMB"]]} />
      <Controls>
        <Seg label={tr("Kiểu chọn", "Selection")} value={p.mode} onChange={(v) => set({ mode: v as Mode })} options={[["loop", "Edge Loop"], ["ring", "Edge Ring"], ["face", "Face Loop"]]} />
        <Row label={tr("Hoặc chọn nhanh một cạnh", "Or pick an edge here")}>
          <Button on={same(AROUND)} onClick={() => set({ edge: AROUND })}>{tr("Cạnh ngang", "Across")}</Button>
          <Button on={same(ALONG)} onClick={() => set({ edge: ALONG })}>{tr("Cạnh dọc", "Upright")}</Button>
          <Button on={same(SPLIT)} onClick={() => set({ edge: SPLIT })}>{tr("Cạnh dưới hai tam giác", "Below the triangles")}</Button>
        </Row>
      </Controls>
    </Frame>
  );
}
