"use client";
import { useMemo } from "react";
import { useHub } from "@/hub/context";
import { Facts, Range } from "@/hub/sandbox";
import { add, cross, mul, sub, unit, type V3 } from "@/lib/sandbox/mesh";
import type { PolyMesh } from "@/lib/sandbox/subdiv";
import { Check, Controls, Frame, ORANGE, View3D, useParams } from "./kit";

/** The Geometry settings of a curve object turn one line into a ribbon or a tube. */
const START = { depth: 0, resolution: 1, extrude: 0, taper: false, end: 1, caps: false };
const N = 72;
const PATH: V3[] = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; const a = t * Math.PI * 2.6; return [-1.9 + 3.8 * t, 0.85 * Math.sin(a), 0.75 + 0.5 * Math.sin(a * 0.75 + 0.6)]; });

export default function TubeDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const mesh = useMemo<PolyMesh | null>(() => {
    if (!p.depth && !p.extrude) return null;
    const last = Math.max(2, Math.round(N * p.end));
    // Cross section: two half circles, moved apart by Extrude.
    const half = p.depth ? p.resolution + 2 : 1;
    const section: [number, number][] = p.depth
      ? [...Array.from({ length: half + 1 }, (_, i): [number, number] => { const a = (i / half) * Math.PI - Math.PI / 2; return [p.depth * Math.cos(a), p.depth * Math.sin(a) ]; }).map(([x, y]): [number, number] => [y, x + p.extrude]), ...Array.from({ length: half + 1 }, (_, i): [number, number] => { const a = (i / half) * Math.PI + Math.PI / 2; return [p.depth * Math.sin(a), p.depth * Math.cos(a) - p.extrude]; })]
      : [[0, -p.extrude], [0, p.extrude]];
    // Without Extrude both halves meet, so the doubled points are dropped.
    const ring = p.depth && !p.extrude ? section.filter((_, i) => i !== half + 1 && i !== section.length - 1) : section;
    const m = ring.length;
    const verts: V3[] = [];
    for (let i = 0; i <= last; i++) {
      const dir = unit(sub(PATH[Math.min(N, i + 1)], PATH[Math.max(0, i - 1)]));
      const side = unit(cross(dir, [0, 0, 1]));
      const up = cross(side, dir);
      const s = p.taper ? Math.max(0.02, 1 - i / last) : 1;
      for (const [a, b] of ring) verts.push(add(PATH[i], add(mul(side, a * s), mul(up, b * s))));
    }
    const faces: number[][] = [];
    for (let i = 0; i < last; i++) for (let k = 0; k < (p.depth ? m : m - 1); k++) { const [a, b] = [i * m + k, i * m + ((k + 1) % m)]; faces.push([a, b, b + m, a + m]); }
    if (p.caps && p.depth) faces.push([...Array(m).keys()].reverse(), [...Array(m).keys()].map((k) => last * m + k));
    return { verts, faces };
  }, [p]);
  const tube = p.depth > 0;
  const note = !mesh ? tr("Một đường curve không có bề mặt nên render ra không thấy gì. Tăng Depth hoặc Extrude.", "A curve has no surface, so a render shows nothing. Raise Depth or Extrude.")
    : !tube ? tr("Chỉ có Extrude: đường được kéo sang hai bên thành dải ruy băng mỏng.", "Extrude only: the line is pulled to both sides into a thin ribbon.")
      : p.taper ? tr("Taper Object làm ống nhỏ dần theo một curve khác. Ở đây curve đó đi từ 1 xuống 0, nên thành cái đuôi.", "A Taper Object thins the tube along another curve. Here that curve goes from 1 to 0, which makes a tail.")
        : p.end < 1 ? tr(`Factor End ${p.end}: ống chỉ được dựng trên ${Math.round(p.end * 100)}% đường. Đặt keyframe cho số này là ống mọc dần ra.`, `Factor End ${p.end}: the tube covers only ${Math.round(p.end * 100)}% of the line. Keyframe this number and the tube grows.`)
          : p.extrude ? tr("Có cả Depth lẫn Extrude: mặt cắt thành hình viên thuốc, hai đầu tròn.", "Depth and Extrude together: the cross section becomes a pill with round ends.")
            : p.resolution < 2 ? tr("Resolution thấp nên mặt cắt có góc, nhìn ra từng mặt phẳng.", "Low Resolution, so the cross section has corners and you can see flat faces.")
              : tr("Depth là bán kính ống. Sửa đường gốc lúc nào cũng được, ống chạy theo.", "Depth is the radius of the tube. Edit the original line any time and the tube follows.");
  return (
    <Frame
      title={tr("Từ một đường thành ống", "From a line to a tube")}
      note={note}
      params={params}
      tasks={[
        { id: "hose", label: tr("Làm ống nước tròn trịa, không thấy góc cạnh", "Make a smooth round hose with no visible corners"), now: tube && p.depth >= 0.08 && p.resolution >= 4 && !p.extrude && !p.taper && p.end === 1 },
        { id: "ribbon", label: tr("Làm dải ruy băng mỏng, không có độ dày", "Make a thin ribbon with no thickness"), now: !tube && p.extrude >= 0.1 },
        { id: "tail", label: tr("Làm một cái đuôi nhọn dần và mới mọc được một nửa", "Make a tail that narrows to a point and has grown only half way"), now: tube && p.taper && p.end <= 0.55 },
      ]}
    >
      <View3D label={tr("Đường cong và bề mặt sinh ra từ nó", "The curve and the surface made from it")} camera={[1.4, -5.6, 3.6]} target={[0, 0, 0.6]} parts={[...(mesh ? [{ mesh, color: 0x8fb0dc, smooth: 40, wire: tube ? null : 0x10131a }] : []), { lines: PATH.slice(1).map((q, i): [V3, V3] => [PATH[i], q]), thick: 0.012, color: ORANGE, front: true }]} />
      <Facts items={[[tr("Điểm của curve", "Curve points"), "5"], [tr("Đỉnh sinh ra", "Vertices made"), String(mesh?.verts.length ?? 0)], [tr("Đường kính", "Diameter"), `${(p.depth * 2).toFixed(2)} m`]]} />
      <Controls>
        <div>
          <Range label="Depth" hint="Bevel, Round" value={p.depth} min={0} max={0.35} step={0.01} unit=" m" onChange={(depth) => set({ depth })} />
          <Range label="Resolution" hint="Bevel" value={p.resolution} min={0} max={10} onChange={(resolution) => set({ resolution })} />
          <Range label="Extrude" value={p.extrude} min={0} max={0.4} step={0.02} unit=" m" onChange={(extrude) => set({ extrude })} />
        </div>
        <div>
          <Range label="Factor End" hint="Start & End Mapping" value={p.end} min={0.05} max={1} step={0.05} onChange={(end) => set({ end })} />
          <Check label="Taper Object" value={p.taper} onChange={(taper) => set({ taper })} />
          <Check label="Fill Caps" value={p.caps} onChange={(caps) => set({ caps })} />
        </div>
      </Controls>
    </Frame>
  );
}
