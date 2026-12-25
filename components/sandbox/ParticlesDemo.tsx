"use client";
import { useEffect, useRef, useState } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { random } from "@/lib/sandbox/noise";
import { Controls, Frame, PlayButton, calm, useParams, useSteps } from "./kit";

/** An emitter below, pushed around by Wind, Vortex and Turbulence. Meters, Y up. */
const START = { field: "none" as "none" | "wind" | "vortex" | "turbulence", strength: 0, gravity: 1, life: 50, speed: 5 };
interface Dot { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; life: number }
const [W, H, SCALE] = [900, 560, 110];
const swirl = (x: number, y: number, t: number, k: number) => Math.sin(x * 2.3 + t * 1.1 + k) * Math.cos(y * 1.9 - t * 0.7 + k * 2) + 0.6 * Math.sin(y * 4.1 + k * 5 + t);

export default function ParticlesDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const [playing, setPlaying] = useState(() => !calm());
  const canvas = useRef<HTMLCanvasElement>(null);
  const [sim] = useState(() => ({ dots: [] as Dot[], born: 0, frame: 0 }));
  const [seen, setSeen] = useState({ side: 0, high: 0, turn: 0, count: 0 });
  const step = (q: typeof START) => {
    const dt = 1 / 24;
    const t = ++sim.frame * dt;
    for (let i = 0; i < 9; i++) {
      const [a, b, c] = [1, 2, 3].map((s) => random(sim.born, s));
      sim.born = (sim.born + 1) % 9999;
      sim.dots.push({ x: (a - 0.5) * 0.7, y: 0, z: (b - 0.5) * 0.7, vx: (c - 0.5) * 1.1, vy: q.speed * (0.8 + 0.4 * a), vz: (b - 0.5) * 1.1, age: 0, life: q.life * (0.8 + 0.3 * c) });
    }
    const force = q.field === "none" ? 0 : q.strength;
    for (const d of sim.dots) {
      d.vy -= 9.81 * q.gravity * dt;
      if (q.field === "wind") d.vx += force * 0.7 * dt;
      if (q.field === "vortex") { const r = Math.hypot(d.x, d.z) + 0.15; d.vx += ((-d.z / r) * force * 1.6 - d.x * Math.abs(force) * 1.3) * dt; d.vz += ((d.x / r) * force * 1.6 - d.z * Math.abs(force) * 1.3) * dt; }
      if (q.field === "turbulence") { d.vx += swirl(d.x, d.y, t, 0) * force * 1.5 * dt; d.vy += swirl(d.y, d.x, t, 2) * force * dt; d.vz += swirl(d.z, d.y, t, 4) * force * 1.5 * dt; }
      const drag = Math.exp(-0.35 * dt);
      d.vx *= drag; d.vy *= drag; d.vz *= drag;
      d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      if (d.y < 0 && d.vy < 0) { d.y = 0; d.vy *= -0.2; d.vx *= 0.8; d.vz *= 0.8; }
      d.age++;
    }
    sim.dots = sim.dots.filter((d) => d.age < d.life);
  };
  const draw = () => {
    const g = canvas.current?.getContext("2d");
    if (!g) return;
    g.fillStyle = "#12151c";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#262c39";
    g.fillRect(0, H - 40, W, 40);
    g.fillStyle = "#5f6b82";
    g.fillRect(W / 2 - 40, H - 46, 80, 8);
    for (const d of [...sim.dots].sort((a, b) => b.z - a.z)) {
      const k = 1 / (1 + d.z * 0.12);
      const u = d.age / d.life;
      g.fillStyle = `hsla(${48 - 34 * u},100%,${76 - 26 * u}%,${1 - u * 0.75})`;
      g.beginPath();
      g.arc(W / 2 + d.x * SCALE * k, H - 46 - d.y * SCALE * k, 3.4 * k, 0, 7);
      g.fill();
    }
  };
  const fresh = (q: typeof START) => { sim.dots = []; sim.frame = 0; for (let i = 0; i < 40; i++) step(q); draw(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- fill the first picture once
  useEffect(() => fresh(START), []);
  useSteps(canvas, playing, () => {
    step(p);
    draw();
    if (sim.frame % 8 === 0) {
      const old = sim.dots.filter((d) => d.age > 12);
      const n = old.length || 1;
      setSeen({ count: sim.dots.length, side: old.reduce((s, d) => s + d.x, 0) / n, high: Math.max(0, ...sim.dots.map((d) => d.y)), turn: old.reduce((s, d) => s + Math.sign(d.x * d.vz - d.z * d.vx), 0) / n });
    }
  });
  const note = p.gravity === 0 && p.field === "none" ? tr("Field Weights ‣ Gravity bằng 0: hạt bay thẳng lên mãi cho tới khi hết Lifetime.", "Field Weights ‣ Gravity is 0: the particles rise until their Lifetime runs out.")
    : p.field === "none" || !p.strength ? tr("Chưa có Force Field: hạt bay lên rồi rơi xuống vì trọng lực. Chọn một loại lực và tăng Strength.", "No force field yet: the particles fly up and gravity brings them down. Pick a field and raise its Strength.")
      : p.field === "wind" ? tr(p.strength < 0 ? "Strength âm nên gió thổi ngược sang trái." : "Wind đẩy mọi hạt đều nhau theo một hướng. Strength âm thì thổi ngược lại.", p.strength < 0 ? "Strength is negative, so the wind blows to the left." : "Wind pushes every particle the same way. A negative Strength turns it around.")
        : p.field === "vortex" ? tr("Vortex kéo hạt chạy vòng quanh trục đứng, nên cột hạt xoắn lại như lốc xoáy.", "Vortex drives the particles around an upright axis, so the column twists like a tornado.")
          : tr("Turbulence đổi hướng đẩy theo từng chỗ, nên đường bay rối tự nhiên như khói hay tàn lửa.", "Turbulence pushes in a different direction at every spot, so the paths look as natural as embers or dust.");
  return (
    <Frame
      title={tr("Hạt bay trong trường lực", "Particles in a force field")}
      note={note}
      params={params}
      onReset={() => fresh(START)}
      about={tr("Mô phỏng thật chạy trong trình duyệt, đã rút gọn. Số không khớp từng đơn vị với Blender.", "A real but simplified simulation in your browser. Numbers do not match Blender one to one.")}
      tasks={[
        { id: "left", label: tr("Thổi cả đám hạt sang bên trái", "Blow the whole cloud to the left"), now: p.field === "wind" && seen.side < -0.6 },
        { id: "tornado", label: tr("Tạo cột lốc xoáy cao hơn 3 m", "Make a tornado more than 3 m high"), now: p.field === "vortex" && Math.abs(p.strength) >= 4 && seen.high > 3 && Math.abs(seen.turn) > 0.5 },
        { id: "ember", label: tr("Làm tàn lửa bay lơ lửng: gần như không trọng lực, đường bay rối", "Make floating embers: almost no gravity and tangled paths"), now: p.field === "turbulence" && p.strength >= 3 && p.gravity <= 0.2 },
      ]}
    >
      <canvas ref={canvas} width={W} height={H} role="img" aria-label={tr("Đám hạt đang bay", "The flying particles")} className="block h-auto w-full bg-[#12151c]" />
      <div className="border-t border-hub-line px-4 py-3"><PlayButton playing={playing} onClick={() => setPlaying((v) => !v)} /></div>
      <Facts items={[[tr("Hạt đang sống", "Particles alive"), String(seen.count)], [tr("Cao nhất", "Highest"), `${seen.high.toFixed(1)} m`], [tr("Lệch ngang", "Sideways drift"), `${seen.side.toFixed(1)} m`]]} />
      <Controls>
        <div className="space-y-3">
          <Seg label="Force Field" value={p.field} onChange={(v) => set({ field: v as "wind", strength: v === "none" ? 0 : 2 })} options={[["none", tr("Không có", "None")], ["wind", "Wind"], ["vortex", "Vortex"], ["turbulence", "Turbulence"]]} />
          {p.field !== "none" && <Range label="Strength" value={p.strength} min={-10} max={10} onChange={(strength) => set({ strength })} />}
        </div>
        <div>
          <Range label="Gravity" hint="Field Weights" value={p.gravity} min={0} max={1} step={0.1} onChange={(gravity) => set({ gravity })} />
          <Range label="Lifetime" hint={tr("khung", "frames")} value={p.life} min={10} max={80} onChange={(life) => set({ life })} />
          <Range label="Normal" hint={tr("Velocity, tốc độ bắn ra", "Velocity, launch speed")} value={p.speed} min={1} max={9} step={0.5} unit=" m/s" onChange={(speed) => set({ speed })} />
        </div>
      </Controls>
    </Frame>
  );
}
