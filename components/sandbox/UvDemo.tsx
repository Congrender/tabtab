"use client";
import { useEffect, useMemo, useState } from "react";
import { useHub } from "@/hub/context";
import { Facts } from "@/hub/sandbox";
import { checker } from "@/lib/sandbox/checker";
import { corners, cross, len, plane, sub, type V3 } from "@/lib/sandbox/mesh";
import { Button, Controls, Frame, Knob, ORANGE, Row, View3D, useParams } from "./kit";

/** A bent sheet of four faces and its nine UV points. */
type P2 = [number, number];
const N = 2;
const SHEET = (() => { const m = plane(N, N, 2.4, 2.4); return { verts: m.verts.map(([x, y]): V3 => [x, y * 0.55, (y + 1.2) * 0.8 + (x ? 0 : 0.35)]), faces: m.faces }; })();
const FLAT: P2[] = plane(N, N, 1, 1).verts.map(([x, y]) => [0.5 + x * 0.6, 0.5 + y * 0.6]);
const START = { uv: FLAT, active: 4 };
/** The editor shows U and V from -1 to 2. */
const px = ([u, v]: P2): P2 => [(u + 1) * 100, (2 - v) * 100];
const uvOf = ([x, y]: P2): P2 => [x / 100 - 1, 2 - y / 100];
const area = (p: V3[]) => { let a = 0; for (let i = 1; i < p.length - 1; i++) a += len(cross(sub(p[i], p[0]), sub(p[i + 1], p[0]))) / 2; return a; };

export default function UvDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const [image, setImage] = useState("");
  useEffect(() => setImage(checker().toDataURL("image/jpeg", 0.75)), []);
  const all = (fn: (d: P2) => P2) => { const c: P2 = [0, 1].map((k) => p.uv.reduce((s, q) => s + q[k], 0) / p.uv.length) as P2; set({ uv: p.uv.map((q) => { const d = fn([q[0] - c[0], q[1] - c[1]]); return [c[0] + d[0], c[1] + d[1]]; }) }); };
  const ratio = useMemo(() => SHEET.faces.map((f, i) => area(f.map((v): V3 => [p.uv[v][0], p.uv[v][1], 0])) / area(corners(SHEET, i))), [p.uv]);
  const uneven = Math.max(...ratio) / Math.max(1e-4, Math.min(...ratio));
  const total = ratio.reduce((a, b) => a + b, 0) / 4 / 0.0475;
  const outside = p.uv.every(([u, v]) => u < 0 || u > 1 || v < 0 || v > 1);
  const some = p.uv.some(([u, v]) => u < 0 || u > 1 || v < 0 || v > 1);
  const width = Math.hypot(p.uv[2][0] - p.uv[0][0], p.uv[2][1] - p.uv[0][1]);
  const note = outside ? tr("Cả island nằm ngoài ô 0 đến 1 mà vật vẫn có hình, vì ảnh được lặp lại vô tận.", "The whole island is outside the 0 to 1 square, yet the object still has a pattern, because the image repeats forever.")
    : uneven > 1.6 ? tr("Một mặt UV to hơn mặt khác nhiều, nên cùng ô cờ mà trên vật chỗ to chỗ nhỏ. Vật 3D không hề đổi hình.", "One UV face is much larger than another, so the same checker looks big in one place and small in another. The 3D shape itself has not changed.")
      : width > 0.95 ? tr("Island phủ nhiều ảnh hơn nên ô cờ trên vật nhỏ lại và dày hơn. Phóng to UV là thu nhỏ hoa văn.", "The island covers more of the image, so the squares on the object get smaller. Scaling UVs up scales the pattern down.")
        : width < 0.4 ? tr("Island chỉ phủ một mẩu ảnh nên mẩu đó bị kéo to trên vật, dễ bị mờ.", "The island covers only a small piece of the image, which gets stretched large on the object and may look blurry.")
          : some ? tr("Phần UV lọt ra ngoài ô 0 đến 1 sẽ đọc bản lặp lại của ảnh.", "The part outside the 0 to 1 square reads a repeated copy of the image.")
            : tr("Mỗi đỉnh của tấm cong có một chấm trên ảnh. Dời chấm là đổi mẩu ảnh được dán lên đó.", "Each vertex of the bent sheet has a dot on the image. Move the dot to change which piece of the image is pasted there.");
  return (
    <Frame
      title={tr("Kéo điểm UV, xem ô cờ trên vật", "Move UV points and watch the checker")}
      note={note}
      params={params}
      about={tr("Trái: vật 3D. Phải: UV Editor, kéo chấm hoặc dùng phím mũi tên. Mô phỏng khái niệm, không phải Blender.", "Left: the 3D object. Right: the UV Editor; drag dots or use arrow keys. A concept simulation, not Blender.")}
      tasks={[
        { id: "warp", label: tr("Kéo một điểm UV để ô cờ méo ở một góc mà vật không đổi hình", "Move one UV point so the checker warps in one corner while the object keeps its shape"), now: uneven > 1.6 },
        { id: "small", label: tr("Làm ô cờ trên vật nhỏ đi một nửa mà không méo", "Make the squares on the object half as big without warping them"), now: width >= 1.15 && uneven < 1.25 },
        { id: "out", label: tr("Đưa cả island ra khỏi ô 0 đến 1 và xem vật còn hình không", "Move the whole island out of the 0 to 1 square and check the object"), now: outside },
      ]}
    >
      <div className="grid sm:grid-cols-2">
        <View3D label={tr("Tấm cong dán ô cờ", "A bent sheet with a checker pattern")} camera={[1.6, -5.6, 3.2]} target={[0, 0, 1]} parts={[{ mesh: SHEET, color: 0xffffff, map: { key: "checker", draw: checker }, uv: (f, k) => p.uv[SHEET.faces[f][k]] }, { dots: [SHEET.verts[p.active]], color: ORANGE, size: 13, front: true }]} />
        <svg viewBox="0 0 300 300" className="block h-auto w-full select-none border-t border-hub-line bg-[#1a1f2a] sm:h-[380px] sm:border-l sm:border-t-0" role="group" aria-label="UV Editor">
          {image && [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => <image key={`${i}${j}`} href={image} x={100 + i * 100} y={100 + j * 100} width={100} height={100} opacity={i || j ? 0.18 : 0.85} />))}
          <rect x={100} y={100} width={100} height={100} fill="none" stroke="#fff" />
          <text x={100} y={213} fontSize={11} fill="#fff">0, 0</text>
          <text x={180} y={95} fontSize={11} fill="#fff">1, 1</text>
          {SHEET.faces.map((f, i) => <polygon key={i} points={f.map((v) => px(p.uv[v]).join()).join(" ")} fill="#ffa040" fillOpacity={0.18} stroke="#12151c" strokeWidth={2} />)}
          {p.uv.map((q, i) => <Knob key={i} at={px(q)} size={4} step={4} color={i === p.active ? "#ffffff" : "#ffa040"} label={tr(`Điểm UV ${i + 1}`, `UV point ${i + 1}`)} onPick={() => set({ active: i })} onMove={(to) => { const [u, v] = uvOf([Math.max(3, Math.min(297, to[0])), Math.max(3, Math.min(297, to[1]))]); set({ active: i, uv: p.uv.map((o, k) => (k === i ? [u, v] : o)) }); }} />)}
        </svg>
      </div>
      <Facts items={[[tr("Bề ngang island", "Island width"), `${width.toFixed(2)} U`], [tr("Chênh lệch giữa các mặt", "Difference between faces"), `${uneven.toFixed(1)}×`], [tr("Ảnh được dùng", "Image covered"), `${Math.round(total * 36)}%`]]} />
      <Controls>
        <Row label={tr("Cả island", "Whole island")}>
          <Button onClick={() => all(([u, v]) => [u * 1.25, v * 1.25])}>S 1.25</Button>
          <Button onClick={() => all(([u, v]) => [u * 0.8, v * 0.8])}>S 0.8</Button>
          <Button onClick={() => all(([u, v]) => [(u - v) * Math.SQRT1_2, (u + v) * Math.SQRT1_2])}>R 45</Button>
          <Button onClick={() => set({ uv: p.uv.map(([u, v]) => [u + 0.25, v]) })}>G X 0.25</Button>
          <Button onClick={() => set({ uv: p.uv.map(([u, v]) => [u - 0.25, v]) })}>G X -0.25</Button>
          <Button onClick={() => set({ uv: FLAT })}>{tr("Về ban đầu", "Start over")}</Button>
        </Row>
      </Controls>
    </Frame>
  );
}
