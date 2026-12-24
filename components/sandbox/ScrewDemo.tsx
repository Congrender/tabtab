"use client";
import { useMemo, useRef, useState } from "react";
import { useHub } from "@/hub/context";
import { CannotDraw, Interactive, Range, Seg, useTasks } from "@/hub/sandbox";
import { clear, useStage } from "@/hub/stage";

/** Draw a profile and spin it with the Screw modifier. Profile points are [distance from the axis, height] in centimeters. */
type Point = [number, number];
interface Profile {
  points: Point[];
  /** joined end to end, like a circle */
  closed?: boolean;
}
const PROFILES: Record<string, { vi: string; en: string; profile: Profile }> = {
  vase: { vi: "Bình", en: "Vase", profile: { points: [[2, 4], [46, 6], [70, 60], [58, 120], [28, 158], [28, 186], [34, 206]] } },
  glass: { vi: "Ly", en: "Glass", profile: { points: [[2, 4], [54, 8], [9, 26], [8, 90], [46, 118], [62, 160], [52, 206]] } },
  wire: { vi: "Vòng tròn nhỏ", en: "Small circle", profile: { closed: true, points: Array.from({ length: 6 }, (_, i): Point => [70 + Math.round(11 * Math.cos((i * Math.PI) / 3)), 20 + Math.round(11 * Math.sin((i * Math.PI) / 3))]) } },
};
const START = { profile: PROFILES.vase.profile, angle: 360, screw: 0, iterations: 1, steps: 32, smooth: true };

/** A smooth line through the points (Catmull-Rom). */
function curve({ points: p, closed }: Profile, parts = 8): Point[] {
  const n = p.length;
  const get = (i: number) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  const out: Point[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
    for (let j = 0; j < parts; j++) {
      const t = j / parts;
      const f = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      out.push([Math.max(0, f(0)), f(1)]);
    }
  }
  out.push(closed ? out[0] : p[n - 1]);
  return out;
}

export default function ScrewDemo() {
  const { lang, tr } = useHub();
  const [p, setP] = useState(START);
  const set = (x: Partial<typeof START>) => setP((o) => ({ ...o, ...x }));
  const svg = useRef<SVGSVGElement>(null);
  const held = useRef(-1);
  const line = useMemo(() => curve(p.profile), [p.profile]);

  const { box, failed } = useStage<typeof p>({ camera: [1.8, 2.3, 4.4], target: [0, 1, 0] }, ({ T, scene }) => {
    const group = new T.Group();
    scene.add(group);
    return ({ profile, angle, screw, iterations, steps, smooth }) => {
      clear(group);
      const shape = curve(profile);
      const rings = steps * iterations;
      const position: number[] = [];
      const index: number[] = [];
      for (let r = 0; r <= rings; r++) {
        const turn = ((angle * Math.PI) / 180) * (r / steps);
        for (const [x, y] of shape) position.push((x / 100) * Math.cos(turn), y / 100 + screw * (r / steps), (-x / 100) * Math.sin(turn));
      }
      for (let r = 0; r < rings; r++) {
        for (let i = 0; i < shape.length - 1; i++) {
          const a = r * shape.length + i;
          const b = a + shape.length;
          index.push(a, a + 1, b, a + 1, b + 1, b);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
      g.setIndex(index);
      g.computeVertexNormals();
      const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xffb35c, roughness: 0.4, side: T.DoubleSide, flatShading: !smooth }));
      // The profile itself, so its place on the finished shape stays visible.
      const edge = new T.Line(new T.BufferGeometry().setFromPoints(shape.map(([x, y]) => new T.Vector3(x / 100, y / 100, 0))), new T.LineBasicMaterial({ color: 0xffffff, depthTest: false }));
      edge.renderOrder = 1;
      group.add(mesh, edge);
    };
  }, p);

  const move = (i: number, x: number, y: number) => set({ profile: { ...p.profile, points: p.profile.points.map((q, k) => (k === i ? [Math.round(Math.max(0, Math.min(115, x))), Math.round(Math.max(2, Math.min(214, y)))] : q)) } });
  const preset = Object.keys(PROFILES).find((k) => PROFILES[k].profile === p.profile) ?? "";
  const { points, closed } = p.profile;
  const radii = points.map(([x]) => x);
  const heights = line.map(([, y]) => y);
  const tall = (Math.max(...heights) - Math.min(...heights)) / 100;
  const { items, reset } = useTasks([
    { id: "lip", label: tr("Kéo các chấm để miệng bình loe rộng hơn thân", "Drag the dots until the rim flares wider than the body"), now: !preset && !closed && radii[radii.length - 1] > Math.max(...radii.slice(0, -1)) + 4 },
    { id: "spring", label: tr("Biến vòng tròn nhỏ thành lò xo ít nhất 4 vòng, các vòng không chạm nhau", "Turn the small circle into a spring of at least 4 turns that do not touch"), now: !!closed && p.angle === 360 && p.iterations >= 4 && p.screw > tall * 1.1 },
    { id: "hex", label: tr("Làm một vật tiện có đúng 6 mặt quanh trục, thấy rõ từng mặt phẳng", "Make a turned object with exactly 6 sides, each one visibly flat"), now: !closed && p.angle === 360 && p.steps === 6 && !p.smooth && p.screw === 0 },
  ]);
  const note =
    p.screw > 0 && !closed ? tr("Mỗi vòng bị nâng lên một đoạn bằng Screw, nên bình không còn khép kín. Để vật tiện tròn, đặt Screw = 0.", "Every turn is lifted by Screw, so the vase no longer closes. For a turned object, set Screw to 0.")
      : p.screw > 0 && p.screw <= tall ? tr("Screw nhỏ hơn bề dày sợi dây nên các vòng đè lên nhau.", "Screw is smaller than the wire is thick, so the turns overlap.")
        : p.screw > 0 ? tr("Lò xo: mỗi vòng cao thêm một đoạn bằng Screw, và Iterations là số vòng.", "A spring: each turn rises by Screw, and Iterations is the number of turns.")
          : p.angle < 360 ? tr("Chưa quay đủ vòng nên còn hở, giống miếng bánh bị cắt. Nhìn vào chỗ hở để thấy biên dạng gốc.", "The turn is not complete, so it stays open like a cut cake. The opening shows the original profile.")
            : p.steps <= 8 ? tr("Steps là số mặt quanh trục. Bật Smooth Shading chỉ làm mặt trông mượt, đường viền vẫn gãy.", "Steps is the number of sides around the axis. Smooth Shading only makes the faces look smooth; the outline stays angular.")
              : closed ? tr("Vòng tròn quay quanh trục tạo ra cái vòng xuyến. Thêm Screw và Iterations để thành lò xo.", "A circle spun around the axis makes a ring. Add Screw and Iterations to get a spring.")
                : tr("Bạn chỉ vẽ nửa mặt cắt ở bên trái, Screw quay nó quanh trục thành khối. Sửa một chấm là cả khối đổi theo.", "You draw only half the cross-section on the left, and Screw spins it around the axis. Move one dot and the whole object follows.");
  return (
    <Interactive
      title={tr("Từ một đường tới khối tròn xoay", "From a line to a turned object")}
      note={note}
      tasks={items}
      state={`${preset || JSON.stringify(points)}, Angle ${p.angle}, Screw ${p.screw}, Iterations ${p.iterations}, Steps ${p.steps}, Smooth ${p.smooth}`}
      about={tr("Kéo các chấm trắng, hoặc chọn chấm rồi dùng phím mũi tên. Mô phỏng khái niệm, không phải Blender.", "Drag the white dots, or select one and use the arrow keys. A concept simulation, not Blender.")}
      onReset={() => { setP(START); reset(); }}
    >
      <div className="grid grid-cols-2 gap-px bg-hub-line">
        <div className="bg-[#12151c]">
          <svg
            ref={svg}
            viewBox="-10 -6 140 232"
            className="block h-[320px] w-full touch-none select-none sm:h-[380px]"
            role="group"
            aria-label={tr("Biên dạng", "Profile")}
            onPointerMove={(e) => {
              if (held.current < 0) return;
              const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
              move(held.current, q.x, 220 - q.y);
            }}
            onPointerUp={() => (held.current = -1)}
            onPointerCancel={() => (held.current = -1)}
          >
            <line x1="0" x2="0" y1="0" y2="222" stroke="#2890ff" strokeWidth="1.5" />
            <text x="5" y="8" fontSize="8" fill="#7db8ff">{tr("trục Z", "Z axis")}</text>
            <polyline points={line.map(([x, y]) => `${x},${220 - y}`).join(" ")} fill="none" stroke="#ffb35c" strokeWidth="2.5" />
            {points.map(([x, y], i) => (
              <g key={i}>
                <circle cx={x} cy={220 - y} r="12" fill="transparent" className="cursor-grab" onPointerDown={(e) => { held.current = i; svg.current!.setPointerCapture(e.pointerId); }} />
                <circle
                  data-point={i}
                  cx={x}
                  cy={220 - y}
                  r="5"
                  fill="#12151c"
                  stroke="#fff"
                  strokeWidth="2"
                  tabIndex={0}
                  role="slider"
                  aria-label={tr(`Điểm ${i + 1}, khoảng cách tới trục`, `Point ${i + 1}, distance from the axis`)}
                  aria-valuenow={x}
                  aria-valuemin={0}
                  aria-valuemax={115}
                  className="cursor-grab outline-none focus-visible:stroke-[#6ea0ff]"
                  onPointerDown={(e) => { held.current = i; svg.current!.setPointerCapture(e.pointerId); }}
                  onKeyDown={(e) => {
                    const d = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, 3], ArrowDown: [0, -3] }[e.key];
                    if (!d) return;
                    e.preventDefault();
                    move(i, x + d[0], y + d[1]);
                  }}
                />
              </g>
            ))}
          </svg>
        </div>
        <div className="relative bg-[#12151c]">
          <div ref={box} role="img" aria-label={tr("Khối tạo bởi Screw, kéo để xoay", "Object made by Screw, drag to turn")} className="absolute inset-0 cursor-grab overflow-hidden" />
          <CannotDraw show={failed} />
        </div>
      </div>
      <div className="grid gap-x-8 gap-y-3 p-4 sm:grid-cols-2">
        <Seg label={tr("Biên dạng mẫu", "Sample profile")} options={Object.entries(PROFILES).map(([k, x]) => [k, x[lang]] as const)} value={preset} onChange={(k) => set({ profile: PROFILES[k].profile })} />
        <Seg label="Smooth Shading" options={[["1", tr("Bật", "On")], ["0", tr("Tắt", "Off")]]} value={p.smooth ? "1" : "0"} onChange={(v) => set({ smooth: v === "1" })} />
        <Range label="Angle" hint={tr("góc của một vòng", "angle of one turn")} value={p.angle} min={30} max={360} step={10} unit="°" onChange={(angle) => set({ angle })} />
        <Range label="Steps Viewport" hint={tr("số bước mỗi vòng", "steps per turn")} value={p.steps} min={3} max={64} onChange={(steps) => set({ steps })} />
        <Range label="Screw" hint={tr("độ cao thêm sau mỗi vòng", "rise after each turn")} value={p.screw} min={0} max={1} step={0.05} unit=" m" onChange={(screw) => set({ screw })} />
        <Range label="Iterations" hint={tr("số vòng", "number of turns")} value={p.iterations} min={1} max={6} onChange={(iterations) => set({ iterations })} />
      </div>
    </Interactive>
  );
}
