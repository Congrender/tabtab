"use client";
import { useEffect, useRef, useState } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { DOMAIN, createSmoke } from "@/lib/sandbox/smoke";
import { Check, Controls, Frame, PlayButton, calm, useParams, useSteps } from "./kit";

/** A 2D slice of a Gas domain. Resolution Divisions counts cells along the longest side. */
const START = { resolution: 38, vorticity: 0.2, dissolve: false, time: 60, fire: false };

export default function SmokeDemo() {
  const { tr, num } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const [playing, setPlaying] = useState(() => !calm());
  const canvas = useRef<HTMLCanvasElement>(null);
  const sim = useRef<ReturnType<typeof createSmoke> | null>(null);
  const settings = { dissipation: p.dissolve ? 9 / p.time : 0.03, cooling: 0.4, lifespan: 0.7, turbulence: p.vorticity, fire: p.fire };
  const draw = () => {
    const [c, s] = [canvas.current, sim.current];
    const g = c?.getContext("2d");
    if (!c || !s || !g) return;
    const image = g.createImageData(c.width, c.height);
    s.paint(image);
    g.putImageData(image, 0, 0);
  };
  const fresh = (resolution: number, warm: typeof settings) => {
    const s = createSmoke(DOMAIN.height / resolution);
    sim.current = s;
    if (canvas.current) [canvas.current.width, canvas.current.height] = [s.nx, s.ny];
    // Two seconds in advance, so the picture opens with smoke in it.
    for (let i = 0; i < 48; i++) s.step(1 / 24, warm);
    draw();
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new resolution needs a new grid; other settings act on the running simulation
  useEffect(() => fresh(p.resolution, settings), [p.resolution]);
  useSteps(canvas, playing, () => { sim.current?.step(1 / 24, settings); draw(); });
  const cells = (r: number) => Math.round((r * DOMAIN.width) / DOMAIN.height) ** 2 * r;
  const ratio = cells(p.resolution) / cells(START.resolution);
  const note = p.resolution < 26 ? tr("Voxel quá to nên xoáy nhỏ không tồn tại được, khói thành từng mảng nhòe. Hợp để thử nhanh.", "The voxels are too large for small swirls, so the smoke turns into soft blobs. Fine for a quick test.")
    : p.resolution >= 76 ? tr(`Chi tiết hơn hẳn, nhưng số voxel gấp ${num(Math.round(ratio))} lần lúc đầu, vì tăng theo cả ba chiều.`, `Far more detail, but ${num(Math.round(ratio))} times as many voxels as before, because all three directions grow.`)
      : p.dissolve ? tr(`Dissolve: khói tan dần sau khoảng ${p.time} khung. Số càng nhỏ tan càng nhanh.`, `Dissolve: the smoke fades within about ${p.time} frames. The smaller the number, the faster.`)
        : p.vorticity >= 0.6 ? tr("Vorticity cao thêm xoáy, cột khói lắc mạnh và rối. Quá tay thì trông như có gió loạn.", "High Vorticity adds swirls, so the column twists and breaks up. Too much looks like wild wind.")
          : p.fire ? tr("Fire + Smoke: lửa sáng gần nguồn, cháy hết thì còn khói.", "Fire + Smoke: flames glow near the source and leave smoke behind.")
            : tr("Hơi nóng đẩy khói lên trong Domain. Ngoài hộp thì không có gì được tính.", "Heat lifts the smoke inside the Domain. Nothing is computed outside the box.");
  return (
    <Frame
      title={tr("Khói trong hộp Domain", "Smoke in the Domain box")}
      note={note}
      params={params}
      onReset={() => fresh(START.resolution, { dissipation: 0.03, cooling: 0.4, lifespan: 0.7, turbulence: START.vorticity, fire: false })}
      about={tr("Một lát cắt 2D chạy thật trong trình duyệt. Số không khớp từng đơn vị với Mantaflow của Blender.", "A 2D slice that really runs in your browser. Numbers do not match Blender's Mantaflow one to one.")}
      tasks={[
        { id: "res", label: tr("Gấp đôi Resolution Divisions và đọc số voxel tăng bao nhiêu lần", "Double Resolution Divisions and read how many times more voxels there are"), now: p.resolution >= START.resolution * 2 },
        { id: "fade", label: tr("Làm khói tan hết trước khi tới nóc hộp", "Make the smoke vanish before it reaches the top of the box"), now: p.dissolve && p.time <= 22 },
        { id: "calm", label: tr("Làm lửa trại có khói bay thẳng, ít xoáy", "Make a campfire whose smoke rises calmly, with few swirls"), now: p.fire && p.vorticity <= 0.1 },
      ]}
    >
      <div className="bg-[#0b0d12] py-3"><canvas ref={canvas} role="img" aria-label={tr("Khói bay lên trong hộp", "Smoke rising in the box")} className="mx-auto block aspect-[2/3] h-[330px] border border-dashed border-[#5f6b82] sm:h-[420px]" /></div>
      <div className="border-t border-hub-line px-4 py-3"><PlayButton playing={playing} onClick={() => setPlaying((v) => !v)} /></div>
      <Facts items={[["Voxels", num(cells(p.resolution))], [tr("So với lúc đầu", "Compared to start"), `×${num(+ratio.toFixed(ratio < 1 ? 2 : 1))}`], [tr("Cỡ một voxel", "Voxel size"), `${((DOMAIN.height / p.resolution) * 100).toFixed(1)} cm`]]} />
      <Controls>
        <div className="space-y-3">
          <Range label="Resolution Divisions" value={p.resolution} min={18} max={90} step={2} onChange={(resolution) => set({ resolution })} />
          <Seg label="Flow Type" value={p.fire ? "f" : "s"} onChange={(v) => set({ fire: v === "f" })} options={[["s", "Smoke"], ["f", "Fire + Smoke"]]} />
        </div>
        <div>
          <Range label="Vorticity" value={p.vorticity} min={0} max={1} step={0.05} onChange={(vorticity) => set({ vorticity })} />
          <Check label="Dissolve" value={p.dissolve} onChange={(dissolve) => set({ dissolve })} />
          {p.dissolve && <Range label="Time" hint={tr("khung", "frames")} value={p.time} min={5} max={100} onChange={(time) => set({ time })} />}
        </div>
      </Controls>
    </Frame>
  );
}
