"use client";
import { useMemo } from "react";
import { useHub } from "@/hub/context";
import { CannotDraw, Facts, Range, Seg } from "@/hub/sandbox";
import { useStage } from "@/hub/stage";
import { Controls, Frame, useParams } from "./kit";

/** The same height picture used as Bump (light only) and as Displacement (real vertices) on a ball. */
type Mode = "bump" | "displacement" | "both";
const START = { mode: "bump" as Mode, strength: 0, scale: 0.15, level: 5 };
const W = 512, H = 256;
/** Rounded studs in rows, as heights from 0 to 1. `u` and `v` run once around and from pole to pole. */
function height(u: number, v: number) {
  const row = v * 9;
  const k = Math.floor(row);
  const around = Math.max(3, Math.round(18 * Math.sin(((k + 0.5) / 9) * Math.PI)));
  const x = (((u * around + (k % 2) * 0.5) % 1) + 1) % 1;
  const d = Math.max(Math.abs(x - 0.5), Math.abs(row - k - 0.5)) * 2;
  const t = Math.max(0, Math.min(1, (0.86 - d) / 0.3));
  return t * t * (3 - 2 * t);
}

export default function ReliefDemo() {
  const { tr, num } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const sides = 6 * 2 ** (p.level - 1);
  const moves = p.mode !== "bump";
  const { box, failed } = useStage<typeof p>({ camera: [2, 1.6, 4.4], target: [0, 0.95, 0], fov: 32, floor: 0 }, ({ T, scene }) => {
    const data = new Uint8Array(W * H * 4);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) data.set([...Array(3).fill(height((i + 0.5) / W, 1 - (j + 0.5) / H) * 255), 255], (j * W + i) * 4);
    const map = new T.DataTexture(data, W, H);
    map.wrapS = T.RepeatWrapping;
    map.magFilter = map.minFilter = T.LinearFilter;
    map.needsUpdate = true;
    const material = new T.MeshStandardMaterial({ color: 0xc58a5a, roughness: 0.55, bumpMap: map });
    const ball = new T.Mesh(new T.BufferGeometry(), material);
    const wire = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0x1b1f28, transparent: true, opacity: 0.45 }));
    ball.position.y = wire.position.y = 1.05;
    scene.add(ball, wire);
    return ({ mode, strength, scale, level }) => {
      const n = 6 * 2 ** (level - 1);
      const g = new T.SphereGeometry(0.95, n * 2, n);
      const [at, uv] = [g.attributes.position, g.attributes.uv];
      if (mode !== "bump") for (let i = 0; i < at.count; i++) { const s = 1 + (height(uv.getX(i), 1 - uv.getY(i)) - 0.5) * scale; at.setXYZ(i, at.getX(i) * s, at.getY(i) * s, at.getZ(i) * s); }
      if (mode !== "bump") g.computeVertexNormals();
      ball.geometry.dispose();
      ball.geometry = g;
      wire.geometry.dispose();
      wire.visible = level <= 4;
      wire.geometry = level <= 4 ? new T.WireframeGeometry(g) : new T.BufferGeometry();
      material.bumpScale = mode === "displacement" ? 0 : strength * 6;
    };
  }, p);
  const faces = useMemo(() => sides * 2 * sides, [sides]);
  const note = p.mode === "bump"
    ? !p.strength ? tr("Strength 0 nên quả cầu trơn. Kéo Strength lên và nhìn cả mặt lẫn đường viền.", "Strength is 0, so the ball is plain. Raise Strength and look at both the surface and the outline.")
      : tr(`Mặt cầu trông gồ ghề nhưng nhìn đường viền: vẫn tròn trơn. Bump chỉ đổi hướng normal, không dời đỉnh nào${p.level <= 3 ? ", nên lưới thưa vẫn đủ chi tiết" : ""}.`, `The surface looks bumpy, but look at the outline: still perfectly smooth. Bump only changes normals and moves no vertex${p.level <= 3 ? ", so even a coarse mesh shows full detail" : ""}.`)
    : p.level <= 4 ? tr("Displacement dời đỉnh thật, nhưng lưới quá thưa nên không đủ đỉnh để tạo ra gạch. Tăng Subdivision.", "Displacement moves real vertices, but this mesh is too coarse to form the studs. Raise Subdivision.")
      : p.mode === "both" ? tr("Displacement and Bump: khối lớn dời đỉnh thật, chi tiết nhỏ giả bằng Bump.", "Displacement and Bump: large shapes move real vertices, and Bump fakes the fine detail.")
        : tr(`Đường viền gồ ghề thật vì đỉnh đã dời. Cái giá là ${num(faces)} mặt.`, `The outline is really bumpy because the vertices moved. The price is ${num(faces)} faces.`);
  return (
    <Frame
      title={tr("Gồ ghề thật hay giả?", "Real bumps or fake ones?")}
      note={note}
      params={params}
      tasks={[
        { id: "cheap", label: tr("Làm bề mặt trông gồ ghề trên lưới chỉ có dưới 1.200 mặt", "Make the surface look bumpy on a mesh with fewer than 1,200 faces"), now: p.mode === "bump" && p.strength >= 0.4 && faces < 1200 },
        { id: "blob", label: tr("Dùng Displacement trên lưới thưa để thấy nó hỏng thế nào", "Use Displacement on a coarse mesh and see how it fails"), now: moves && p.level <= 4 && p.scale >= 0.1 },
        { id: "edge", label: tr("Làm đường viền quả cầu gồ ghề rõ thành từng viên", "Give the ball an outline where you can count the studs"), now: moves && p.level >= 6 && p.scale >= 0.1 },
      ]}
    >
      <div className="relative h-[280px] bg-[#12151c] sm:h-[380px]">
        <div ref={box} role="img" aria-label={tr("Quả cầu có họa tiết gạch nổi", "A ball with raised studs")} className="absolute inset-0 cursor-grab overflow-hidden" />
        <CannotDraw show={failed} />
      </div>
      <Facts items={[["Faces", num(faces)], [tr("Đỉnh bị dời", "Vertices moved"), moves ? num(sides * 2 * (sides - 1) + 2) : "0"], [tr("Đường viền", "Outline"), moves ? tr("Gồ ghề", "Bumpy") : tr("Trơn", "Smooth")]]} />
      <Controls>
        <Seg label={tr("Material ‣ Settings ‣ Displacement", "Material ‣ Settings ‣ Displacement")} value={p.mode} onChange={(v) => set({ mode: v as Mode })} options={[["bump", "Bump Only"], ["displacement", "Displacement Only"], ["both", "Displacement and Bump"]]} />
        <div>
          <Range label="Strength" hint="Bump" value={p.strength} min={0} max={1} step={0.05} onChange={(strength) => set({ strength })} />
          <Range label="Scale" hint="Displacement" value={p.scale} min={0} max={0.4} step={0.01} onChange={(scale) => set({ scale })} />
          <Range label="Subdivision" hint="Levels" value={p.level} min={1} max={7} onChange={(level) => set({ level })} />
        </div>
      </Controls>
    </Frame>
  );
}
