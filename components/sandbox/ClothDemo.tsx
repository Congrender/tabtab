"use client";
import { useRef, useState } from "react";
import type * as THREE from "three";
import { useHub } from "@/hub/context";
import { CannotDraw, Facts, Range, Seg } from "@/hub/sandbox";
import { useStage } from "@/hub/stage";
import { BALL, GRID, SPAN, createCloth, type Pin } from "@/lib/sandbox/cloth";
import { Button, Controls, Frame, PlayButton, calm, useParams, useSteps } from "./kit";

/** A sheet that hangs from its Pin Group or falls on a ball. */
const START = { pin: "corners" as Pin, quality: 1, tension: 15, bending: 0.5, wind: 0 };

export default function ClothDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const [playing, setPlaying] = useState(() => !calm());
  const [seen, setSeen] = useState({ stretch: 0, reach: 0, touch: 0, age: 0 });
  const [cloth] = useState(() => ({ now: createCloth(START.pin), age: 0 }));
  const sheet = useRef<THREE.Mesh | null>(null);
  const copy = () => { const g = sheet.current?.geometry; if (!g) return; g.attributes.position.array.set(cloth.now.p); g.attributes.position.needsUpdate = true; g.computeVertexNormals(); };
  const { box, stage, failed } = useStage<Pin>({ camera: [1.6, 1.9, 4.3], target: [0, 1, 0], fov: 36 }, ({ T, scene }) => {
    const m = new T.Mesh(new T.PlaneGeometry(SPAN, SPAN, GRID - 1, GRID - 1), new T.MeshStandardMaterial({ color: 0xd9793b, roughness: 0.75, side: T.DoubleSide }));
    m.frustumCulled = false;
    const pole = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 2.3, 12).translate(-SPAN / 2 - 0.03, 1.15, 0), new T.MeshStandardMaterial({ color: 0xaeb6c4 }));
    const ball = new T.Mesh(new T.SphereGeometry(BALL.radius, 40, 24), new T.MeshStandardMaterial({ color: 0x5b8fc9, roughness: 0.5 }));
    ball.position.set(BALL.center[0], BALL.center[1], BALL.center[2]);
    scene.add(m, pole, ball);
    sheet.current = m;
    return (pin) => { pole.visible = pin !== "none"; ball.visible = pin === "none"; copy(); };
  }, p.pin);
  const restart = (pin: Pin) => { cloth.now = createCloth(pin); cloth.age = 0; setSeen({ stretch: 0, reach: 0, touch: 0, age: 0 }); copy(); stage.current?.render(); };
  useSteps(box, playing, () => {
    // Blender's stiffness values stand for the solver's powers of ten.
    cloth.now.step(1 / 24, { stretch: 1 + Math.log10(p.tension) * 3, bend: p.bending <= 0 ? -3 : Math.log10(p.bending) * 1.6 + 0.6, substeps: p.quality, iterations: 5, wind: p.wind, damping: 0.2 });
    copy();
    stage.current?.render();
    if (++cloth.age % 6 === 0) setSeen({ ...cloth.now.measure(), age: cloth.age });
  });
  const settled = seen.age > 48;
  const percent = seen.stretch * 100;
  const pinned = p.pin !== "none";
  const note = settled && percent > 6 ? tr("Vải giãn như cao su dù Tension không thấp: solver chưa kịp giải hết. Tăng Quality Steps trước.", "The cloth stretches like rubber although Tension is not low: the solver runs out of time. Raise Quality Steps first.")
    : !pinned && p.wind > 2 ? tr("Không có gì giữ tấm vải nên gió thổi nó bay khỏi quả cầu. Đưa Strength về 0 rồi chạy lại từ khung 1.", "Nothing holds the sheet, so the wind blows it off the ball. Set Strength to 0 and restart from frame 1.")
    : !pinned ? tr("Pin Group trống nên cả tấm rơi tự do rồi vắt lên quả cầu. Quả cầu phải bật Collision ở tab Physics.", "The Pin Group is empty, so the whole sheet falls and drapes over the ball. The ball needs Collision in its Physics tab.")
      : p.wind ? tr("Force Field Wind đẩy từng đỉnh, còn các sợi kéo chúng lại với nhau. Đỉnh trong Pin Group không nhúc nhích.", "A Wind force field pushes every vertex while the threads pull them together. Vertices in the Pin Group do not move.")
        : p.bending >= 10 ? tr("Bending cao: vải cứng như bìa. Vải thật thường Tension cao và Bending thấp.", "High Bending: the cloth is stiff like card. Real fabric is usually high in Tension and low in Bending.")
          : tr("Chỉ các đỉnh thuộc Pin Group đứng yên, phần còn lại chịu trọng lực.", "Only the vertices of the Pin Group stay put, gravity takes the rest.");
  return (
    <Frame
      title={tr("Treo, thổi và phủ một tấm vải", "Hang, blow and drape a sheet")}
      note={note}
      params={params}
      onReset={() => restart(START.pin)}
      about={tr("Mô phỏng thật chạy trong trình duyệt, cùng nguyên lý nhưng rút gọn. Số không khớp từng đơn vị với Blender và vải không va vào chính nó.", "A real but simplified simulation in your browser. Numbers do not match Blender one to one, and the cloth does not collide with itself.")}
      tasks={[
        { id: "flag", label: tr("Làm lá cờ bay ngang ra khỏi cột", "Make the flag fly out sideways from the pole"), now: settled && pinned && p.wind > 0 && seen.reach > 0.82 },
        { id: "tight", label: tr("Treo vải mà nó giãn dưới 1%, không đổi Tension", "Hang the cloth with less than 1% stretch, without changing Tension"), now: settled && pinned && p.tension === START.tension && percent < 1 },
        { id: "drape", label: tr("Phủ vải lên quả cầu", "Drape the cloth over the ball"), now: settled && !pinned && seen.touch > 25 },
      ]}
    >
      <div className="relative h-[320px] bg-[#12151c] sm:h-[430px]">
        <div ref={box} role="img" aria-label={tr("Tấm vải đang chuyển động", "Moving cloth")} className="absolute inset-0 cursor-grab overflow-hidden" />
        <CannotDraw show={failed} />
      </div>
      <div className="flex flex-wrap gap-2 border-t border-hub-line px-4 py-3"><PlayButton playing={playing} onClick={() => setPlaying((v) => !v)} /><Button onClick={() => restart(p.pin)}>{tr("Chạy lại từ khung 1", "Restart from frame 1")}</Button></div>
      <Facts items={[[tr("Vải giãn trung bình", "Average stretch"), `${percent.toFixed(1)}%`], ["Vertices", String(GRID * GRID)], [tr("Đỉnh trong Pin Group", "Vertices in the Pin Group"), String({ corners: 2, edge: GRID, none: 0 }[p.pin])]]} />
      <Controls>
        <div className="space-y-3">
          <Seg label="Pin Group" value={p.pin} onChange={(v) => { set({ pin: v as Pin }); restart(v as Pin); }} options={[["corners", tr("Hai góc trái", "Two left corners")], ["edge", tr("Cả cạnh trái", "Whole left edge")], ["none", tr("Trống", "Empty")]]} />
          <Range label="Strength" hint={tr("Force Field Wind", "Wind force field")} value={p.wind} min={0} max={12} onChange={(wind) => set({ wind })} />
        </div>
        <div>
          <Range label="Quality Steps" value={p.quality} min={1} max={10} onChange={(quality) => set({ quality })} />
          <Range label="Tension" hint="Stiffness" value={p.tension} min={1} max={80} onChange={(tension) => set({ tension })} />
          <Range label="Bending" hint="Stiffness" value={p.bending} min={0} max={50} step={0.5} onChange={(bending) => set({ bending })} />
        </div>
      </Controls>
    </Frame>
  );
}
