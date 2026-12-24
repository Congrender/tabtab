"use client";
import { useMemo, useRef, useState } from "react";
import type * as THREE from "three";
import { useHub } from "@/hub/context";
import { CannotDraw, Facts, Interactive, useTasks } from "@/hub/sandbox";
import { clear, useStage, type Stage } from "@/hub/stage";
import { CORNERS, EDGES, EDGE_FACES, FACES, islands, pack } from "@/lib/sandbox/uvbox";

/** Mark seams on a box and watch it unwrap. */
const NONE = EDGES.map(() => false);
const NAMES = { vi: ["Trước", "Phải", "Sau", "Trái", "Trên", "Dưới"], en: ["Front", "Right", "Back", "Left", "Top", "Bottom"] };
/** One answer: every edge is cut except the five that hold the cross together. */
const FOLDS = [[0, 1], [1, 2], [0, 3], [0, 4], [0, 5]];
const ANSWER = EDGE_FACES.map((pair) => !FOLDS.some((f) => f.every((x) => pair.includes(x))));

/** Same idea as Blender's UV Grid / Color Grid test images. */
function checker() {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d")!;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "bold 46px sans-serif";
  for (let i = 0; i < 64; i++) {
    const [x, y] = [i % 8, i >> 3];
    const odd = (x + y) % 2;
    g.fillStyle = `hsl(${x * 40 + y * 9} ${odd ? 62 : 48}% ${odd ? 66 : 38}%)`;
    g.fillRect(x * 128, y * 128, 128, 128);
    g.fillStyle = odd ? "#12151c" : "#fff";
    g.fillText("ABCDEFGH"[x] + (8 - y), x * 128 + 64, y * 128 + 68);
  }
  return c;
}

export default function SeamDemo() {
  const { lang, tr } = useHub();
  const [seams, setSeams] = useState(NONE);
  const [shown, setShown] = useState(false);
  const [image, setImage] = useState("");
  const pressed = useRef([0, 0]);
  const parts = useMemo(() => islands(seams), [seams]);
  const layout = useMemo(() => ({ seams, uv: pack(parts), closed: new Set(parts.filter((i) => i.missing).flatMap((i) => i.faces)) }), [seams, parts]);
  const missing = parts.reduce((n, i) => n + i.missing, 0);
  const cuts = seams.filter(Boolean).length;

  const { box, stage, failed } = useStage<typeof layout>({ camera: [1.95, 1.5, 3.1], floor: -0.52 }, ({ T, scene }) => {
    const picture = checker();
    setImage(picture.toDataURL("image/jpeg", 0.8));
    const texture = new T.CanvasTexture(picture);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 8;
    const group = new T.Group();
    scene.add(group);
    return ({ seams, uv, closed }) => {
      clear(group);
      const order = [0, 1, 2, 0, 2, 3];
      FACES.forEach((f, i) => {
        const g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(order.flatMap((k) => CORNERS[f[k]]), 3));
        g.setAttribute("uv", new T.Float32BufferAttribute(order.flatMap((k) => uv[i][k]), 2));
        g.computeVertexNormals();
        group.add(new T.Mesh(g, new T.MeshStandardMaterial(closed.has(i) ? { color: 0x5b6272, roughness: 0.8 } : { map: texture, roughness: 0.75 })));
      });
      EDGES.forEach(([a, b], e) => {
        const p = new T.Vector3(...CORNERS[a]);
        const q = new T.Vector3(...CORNERS[b]);
        const radius = seams[e] ? 0.018 : 0.006;
        const m = new T.Mesh(new T.CylinderGeometry(radius, radius, p.distanceTo(q), 8), new T.MeshBasicMaterial({ color: seams[e] ? 0xff2a1a : 0x12151c }));
        m.position.copy(p).add(q).multiplyScalar(0.5);
        m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.sub(p).normalize());
        group.add(m);
      });
    };
  }, layout);

  const flip = (e: number) => {
    setShown(false);
    setSeams((o) => o.map((x, i) => (i === e ? !x : x)));
  };
  const pick = (x: number, y: number) => {
    const e = stage.current && nearestEdge(stage.current, x, y);
    if (e !== null && e !== undefined) flip(e);
  };
  const { items, reset } = useTasks([
    { id: "flat", label: tr("Đánh dấu seam sao cho cả hộp trải phẳng, không còn phần xám", "Mark seams so the whole box lies flat, with no gray part left"), now: !shown && !missing },
    { id: "one", label: tr("Làm lại với ít seam nhất, để cả hộp chỉ là một island", "Do it again with the fewest seams, so the box is a single island"), now: !shown && !missing && parts.length === 1 },
  ]);
  const note = !cuts ? tr("Chưa có seam nào: hộp khép kín nên không trải phẳng được. Bấm vào một cạnh để đánh dấu.", "No seams yet: the box is closed, so it cannot lie flat. Click an edge to mark it.")
    : missing ? tr(`Phần màu xám còn khép kín. Cần thêm ít nhất ${missing} seam nữa. Trong Blender, Unwrap vẫn chạy nhưng phần này sẽ bị bóp méo.`, `The gray part is still closed and needs at least ${missing} more seams. In Blender, Unwrap would still run, but this part would come out distorted.`)
      : parts.length === 1 ? tr("Một island duy nhất, không méo, và chỉ cần 7 seam. Hoa văn chạy liền qua các cạnh không cắt.", "A single island, no distortion, and only 7 seams. The pattern runs unbroken across the uncut edges.")
        : tr(`Trải phẳng được, thành ${parts.length} island với ${cuts} seam. Càng nhiều island thì càng nhiều chỗ hoa văn bị ngắt.`, `It lies flat as ${parts.length} islands with ${cuts} seams. The more islands, the more places the pattern breaks.`);
  const button = "min-h-10 rounded-hub border border-hub-line px-3 text-[13px] hover:border-hub-line2";

  return (
    <Interactive
      title={tr("Đánh dấu seam và Unwrap", "Mark seams and unwrap")}
      note={note}
      tasks={items}
      state={`seam: ${seams.flatMap((on, e) => (on ? [EDGE_FACES[e].map((f) => NAMES.en[f]).join("/")] : [])).join(", ") || "-"}`}
      about={tr("Mỗi lần bấm một cạnh tương đương Mark Seam hoặc Clear Seam rồi Unwrap lại. Mô phỏng khái niệm, không phải UV Editor thật.", "Each click on an edge stands for Mark Seam or Clear Seam, then Unwrap again. A concept simulation, not the real UV Editor.")}
      onReset={() => { setSeams(NONE); setShown(false); reset(); }}
    >
      <div className="grid gap-px bg-hub-line sm:grid-cols-2">
        <div className="relative min-h-[300px] bg-[#12151c]">
          <div
            ref={box}
            role="img"
            aria-label={tr("Hộp 3D, bấm vào cạnh để đánh dấu seam", "3D box, click an edge to mark a seam")}
            className="absolute inset-0 cursor-pointer overflow-hidden"
            onPointerDown={(e) => (pressed.current = [e.clientX, e.clientY])}
            onPointerUp={(e) => { if (Math.hypot(e.clientX - pressed.current[0], e.clientY - pressed.current[1]) < 5) pick(e.clientX, e.clientY); }}
          />
          <CannotDraw show={failed} />
          <div className="pointer-events-none absolute left-3 top-3 rounded-hub bg-black/55 px-3 py-1.5 text-[12px] text-white/90">{tr("Bấm cạnh để cắt, kéo để xoay", "Click an edge to cut, drag to turn")}</div>
        </div>
        <div className="grid place-items-center bg-[#12151c] p-3">
          <svg viewBox="-0.02 -0.02 1.04 1.04" className="block aspect-square w-full max-w-[320px]" role="img" aria-label={tr("Bản trải UV", "UV layout")}>
            {image && <image href={image} width="1" height="1" opacity={missing ? 0.25 : 0.55} />}
            <rect width="1" height="1" fill="none" stroke="#8992a6" strokeWidth=".004" />
            {FACES.map((_, i) => {
              if (layout.closed.has(i)) return null;
              const p = layout.uv[i];
              return (
                <g key={i}>
                  <polygon points={p.map(([x, y]) => `${x},${1 - y}`).join(" ")} fill="#ff9d3c" fillOpacity=".25" stroke="#fff" strokeWidth=".007" />
                  <text x={(p[0][0] + p[2][0]) / 2} y={1 - (p[0][1] + p[2][1]) / 2} fontSize=".05" fontWeight="700" textAnchor="middle" dominantBaseline="middle" fill="#fff" stroke="#12151c" strokeWidth=".012" paintOrder="stroke">{NAMES[lang][i]}</text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
      <Facts items={[["Seam", String(cuts)], ["Island", String(parts.length)], [tr("Còn thiếu", "Still missing"), String(missing)]]} />
      <div className="p-4">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => { setShown(false); setSeams(NONE); }} className={button}>{tr("Bỏ hết seam", "Clear all seams")}</button>
          <button type="button" onClick={() => { setShown(true); setSeams(ANSWER); }} className={button}>{tr("Xem một đáp án", "Show one answer")}</button>
        </div>
        <details className="mt-3 text-sm">
          <summary className="min-h-8 cursor-pointer text-hub-muted">{tr("Chọn cạnh bằng nút", "Pick edges with buttons")}</summary>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {EDGE_FACES.map((f, e) => (
              <button key={e} type="button" aria-pressed={seams[e]} onClick={() => flip(e)} className={`min-h-10 rounded-hub border px-2.5 text-[13px] ${seams[e] ? "border-hub-accent bg-hub-accent-soft font-semibold" : "border-hub-line"}`}>{NAMES[lang][f[0]]} / {NAMES[lang][f[1]]}</button>
            ))}
          </div>
        </details>
      </div>
    </Interactive>
  );
}

/** The visible edge closest to a click, or null when none is within reach. */
function nearestEdge({ T, cam, canvas }: Stage, clientX: number, clientY: number) {
  const r = canvas.getBoundingClientRect();
  cam.updateMatrixWorld();
  const v = (i: number) => new T.Vector3(...CORNERS[i]);
  const onScreen = (i: number) => {
    const p: THREE.Vector3 = v(i).project(cam);
    return [r.left + ((p.x + 1) / 2) * r.width, r.top + ((1 - p.y) / 2) * r.height];
  };
  const facing = FACES.map(([a, b, , d]) => v(b).sub(v(a)).cross(v(d).sub(v(a))).dot(cam.position.clone().sub(v(a))) > 0);
  let best: { e: number | null; far: number } = { e: null, far: 20 };
  EDGES.forEach(([a, b], e) => {
    if (!EDGE_FACES[e].some((f) => facing[f])) return;
    const [p, q] = [onScreen(a), onScreen(b)];
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
    const t = Math.max(0, Math.min(1, ((clientX - p[0]) * dx + (clientY - p[1]) * dy) / (dx * dx + dy * dy)));
    const far = Math.hypot(p[0] + t * dx - clientX, p[1] + t * dy - clientY);
    if (far < best.far) best = { e, far };
  });
  return best.e;
}
