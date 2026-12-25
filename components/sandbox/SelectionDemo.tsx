"use client";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { corners, mean, normal, tube, type V3 } from "@/lib/sandbox/mesh";
import { random } from "@/lib/sandbox/noise";
import { Check, Controls, Frame, Nodes, View3D, useParams } from "./kit";

/** A Boolean field picks faces; Delete or Separate Geometry uses it. */
type Source = "height" | "box" | "random" | "normal";
const START = { source: "height" as Source, value: 1.6, not: false, node: "none" as "none" | "delete" | "separate" };
const BALL = tube(28, Array.from({ length: 15 }, (_, i): [number, number] => { const a = ((i + 1) / 16) * Math.PI; return [Math.sin(a), 1 - Math.cos(a)]; }));
const MIDDLE = BALL.faces.map((_, f) => mean(corners(BALL, f)));
const NORMAL = BALL.faces.map((_, f) => normal(corners(BALL, f)));

export default function SelectionDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const rule = (f: number) => {
    const [x, y, z] = MIDDLE[f];
    if (p.source === "height") return z > p.value;
    if (p.source === "box") return Math.abs(x - 0.6) < p.value / 2 && Math.abs(y + 0.6) < p.value / 2 && Math.abs(z - 1) < p.value / 2;
    if (p.source === "random") return random(f, 3) < p.value;
    return NORMAL[f][2] > Math.cos((p.value * Math.PI) / 180);
  };
  const picked = BALL.faces.map((_, f) => rule(f) !== p.not);
  const share = picked.filter(Boolean).length / picked.length;
  const bowl = p.source === "height" && Math.abs(p.value - 1) <= 0.1;
  const slider = { height: ["B (Greater Than)", 0, 2, 0.1, " m"], box: ["Size", 0.2, 2.4, 0.1, " m"], random: ["Probability", 0, 1, 0.05, ""], normal: ["Angle", 5, 180, 5, "°"] }[p.source] as [string, number, number, number, string];
  const names = { height: "Compare: Position Z > B", box: "Box Selection", random: "Random Value: Boolean", normal: "Normal Selection" };
  const pct = `${Math.round(share * 100)}%`;
  const note = share === 0 ? tr("Field trả về sai cho mọi mặt, nên node phía sau không làm gì.", "The field is false for every face, so the next node has nothing to do.")
    : p.node === "none" ? tr(`Mặt cam là nơi field trả về đúng: ${pct} số mặt. Chưa có gì bị xóa, field chỉ là câu trả lời đúng hay sai cho từng mặt.`, `Orange faces are where the field is true: ${pct} of them. Nothing is deleted yet; a field only answers true or false for each face.`)
      : p.node === "delete" ? tr(`Delete Geometry xóa ${pct} số mặt có câu trả lời đúng. Bật Not thì xóa phần ngược lại.`, `Delete Geometry removed the ${pct} of faces that answered true. Turn on Not to remove the others instead.`)
        : tr("Separate Geometry không xóa gì: phần được chọn ra ổ Selection, phần còn lại ra ổ Inverted, để xử lý riêng.", "Separate Geometry deletes nothing: the selected part leaves through Selection and the rest through Inverted, ready for separate treatment.");
  const shift = (v: V3): V3 => [v[0] + 0.5, v[1], v[2] + 0.55];
  const upper = { verts: BALL.verts.map(shift), faces: BALL.faces };
  const cam = p.node === "separate";
  return (
    <Frame
      title={tr("Hỏi từng mặt: đúng hay sai?", "Ask every face: true or false?")}
      note={note}
      params={params}
      tasks={[
        { id: "bowl", label: tr("Biến quả cầu thành cái bát mở miệng lên trên", "Turn the ball into a bowl that is open at the top"), now: p.node === "delete" && bowl && !p.not },
        { id: "dome", label: tr("Đổi cái bát thành mái vòm mà không chỉnh con số", "Turn the bowl into a dome without changing the number"), now: p.node === "delete" && bowl && p.not },
        { id: "split", label: tr("Tách khoảng một nửa số mặt ra riêng, rải ngẫu nhiên, mà không xóa mặt nào", "Split off about half of the faces at random without deleting any"), now: p.node === "separate" && p.source === "random" && share > 0.4 && share < 0.6 },
      ]}
    >
      <View3D
        label={tr("Quả cầu và phần được chọn", "The ball and the selected part")}
        camera={[3, -4.8, 3.6]}
        target={cam ? [0.2, 0, 1.2] : [0, 0, 1]}
        parts={[
          { mesh: BALL, color: (f) => (picked[f] ? (p.node === "none" ? 0xffa040 : null) : 0x7f93b8) },
          ...(p.node === "separate" ? [{ mesh: upper, color: (f: number) => (picked[f] ? 0xffa040 : null) }] : []),
        ]}
      />
      <Nodes items={[[p.not ? `${names[p.source]} ‣ Not` : names[p.source], true], [{ none: "Viewer", delete: "Delete Geometry", separate: "Separate Geometry" }[p.node]]]} />
      <Facts items={[[tr("Mặt được chọn", "Faces selected"), `${picked.filter(Boolean).length} / ${picked.length}`], [tr("Mặt còn lại", "Faces left"), String(p.node === "delete" ? picked.filter((v) => !v).length : picked.length)], [tr("Số phần", "Parts"), p.node === "separate" && share > 0 && share < 1 ? "2" : "1"]]} />
      <Controls>
        <div className="space-y-3">
          <Seg label="Selection" value={p.source} onChange={(v) => set({ source: v as Source, value: { height: 1.6, box: 1.2, random: 0.2, normal: 45 }[v as Source] })} options={[["height", "Compare Z"], ["box", "Box"], ["random", "Random"], ["normal", "Normal"]]} />
          <Range label={slider[0]} value={p.value} min={slider[1]} max={slider[2]} step={slider[3]} unit={slider[4]} onChange={(value) => set({ value })} />
          <Check label="Not" hint={tr("đảo đúng thành sai", "swap true and false")} value={p.not} onChange={(not) => set({ not })} />
        </div>
        <Seg label={tr("Nối vào", "Plug it into")} value={p.node} onChange={(v) => set({ node: v as "none" })} options={[["none", tr("Chỉ xem", "Just look")], ["delete", "Delete Geometry"], ["separate", "Separate Geometry"]]} />
      </Controls>
    </Frame>
  );
}
