"use client";
import { useMemo, useRef } from "react";
import { useHub } from "@/hub/context";
import { CannotDraw, Facts, Range, Seg } from "@/hub/sandbox";
import { useStage } from "@/hub/stage";
import { add, corners, mean, mul, normal, triangles, tube, type V3 } from "@/lib/sandbox/mesh";
import { Button, Check, Controls, Frame, Row, useParams } from "./kit";

/** A can with a few flipped faces. Light uses the normals as they are, so flipped faces look wrong. */
const N = 16;
const CAN = tube(N, [[0.8, 0], [0.8, 0.6], [0.8, 1.2], [0.8, 1.8]]);
const WRONG = [2 + N + 13, 2 + N + 14, 2 + 2 * N + 10];
type Shade = "flat" | "smooth" | "auto";
const START = { flipped: WRONG, orientation: false, lines: false, shade: "flat" as Shade, angle: 30, fixed: "" };

export default function NormalsDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const mesh = useMemo(() => ({ verts: CAN.verts, faces: CAN.faces.map((f, i) => (p.flipped.includes(i) ? [...f].reverse() : f)) }), [p.flipped]);
  const angle = p.shade === "flat" ? 0 : p.shade === "smooth" ? 180 : p.angle;
  const pick = useRef<(f: number) => void>(() => {});
  pick.current = (f) => set({ flipped: p.flipped.includes(f) ? p.flipped.filter((x) => x !== f) : [...p.flipped, f], fixed: "hand" });
  const shown = useMemo(() => ({ mesh, angle, orientation: p.orientation, lines: p.lines }), [mesh, angle, p.orientation, p.lines]);
  const { box, stage, failed } = useStage<typeof shown>({ camera: [1.9, 3.1, 4.6], target: [0, 0.85, 0], fov: 34 }, (s) => {
    const { T, scene } = s;
    const root = new T.Group();
    root.rotation.x = -Math.PI / 2;
    // Winding is ignored while drawing, so the shading depends only on the stored normals, as in Blender.
    const glsl = (m: InstanceType<typeof T.MeshStandardMaterial>) => { m.onBeforeCompile = (x) => { x.fragmentShader = x.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;"); }; return m; };
    const body = new T.Mesh(new T.BufferGeometry(), glsl(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, vertexColors: true, side: T.DoubleSide })));
    const ticks = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0x54e0ff }));
    root.add(body, ticks);
    scene.add(root);
    body.name = "body";
    return ({ mesh, angle, orientation, lines }) => {
      const t = triangles(mesh, angle);
      const c = new T.Color();
      body.geometry.dispose();
      body.geometry = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(t.position, 3)).setAttribute("normal", new T.Float32BufferAttribute(t.normal, 3)).setAttribute("color", new T.Float32BufferAttribute(t.faceOf.flatMap((f) => c.setHex(!orientation ? 0xc9ced8 : dotOut(mesh.faces[f].map((v) => mesh.verts[v])) ? 0x3f6fe0 : 0xff3b46).toArray()), 3));
      body.userData.faceOf = t.faceOf;
      ticks.visible = lines;
      ticks.geometry.dispose();
      ticks.geometry = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(mesh.faces.flatMap((_, f) => { const k = corners(mesh, f); const m = mean(k); return [...m, ...add(m, mul(normal(k), 0.3))]; }), 3));
    };
  }, shown);
  const down = useRef([0, 0]);
  const click = (e: React.PointerEvent) => {
    const s = stage.current;
    if (!s || Math.hypot(e.clientX - down.current[0], e.clientY - down.current[1]) > 5) return;
    const r = s.canvas.getBoundingClientRect();
    const ray = new s.T.Raycaster();
    ray.setFromCamera(new s.T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), s.cam);
    const body = s.scene.getObjectByName("body")!;
    const hit = ray.intersectObject(body)[0];
    if (hit) pick.current(body.userData.faceOf[hit.faceIndex! * 3]);
  };
  const wrong = p.flipped.length;
  const auto = p.shade === "auto";
  const note = wrong && p.orientation ? tr(`Còn ${wrong} mặt đỏ, tức là normal quay vào trong. Bấm vào mặt đỏ để Flip, hoặc bấm Recalculate Outside.`, `${wrong} red face(s) left: their normals point inward. Click a red face to flip it, or use Recalculate Outside.`)
    : wrong ? tr("Vài mặt tối hoặc sáng lạ dù cùng một chất liệu. Bật Face Orientation để biết chắc mặt nào bị lật.", "A few faces look oddly dark or bright although the material is the same. Turn on Face Orientation to see which ones are flipped.")
      : p.shade === "smooth" ? tr("Shade Smooth làm mượt cả chỗ nắp gặp thân, nên quanh miệng lon có vệt bóng loang lạ.", "Shade Smooth also blends where the lid meets the side, which leaves strange gradients around the rim.")
        : auto ? (p.angle < 23 ? tr("Hai mặt bên lệch nhau 22,5 độ, lớn hơn Angle, nên thân lon vẫn gãy từng mặt.", "Neighboring side faces differ by 22.5 degrees, more than Angle, so the side is still faceted.") : p.angle >= 90 ? tr("Angle từ 90 độ trở lên nuốt luôn góc vuông ở miệng lon, giống hệt Shade Smooth.", "An Angle of 90 degrees or more also swallows the right angle at the rim, just like Shade Smooth.") : tr("Góc giữa các mặt bên nhỏ hơn Angle nên mượt. Góc 90 độ ở miệng lon lớn hơn Angle nên vẫn sắc.", "The angle between side faces is below Angle, so they are smooth. The 90 degree rim is above it, so it stays crisp."))
          : tr("Mọi normal đã quay ra ngoài. Giờ thử các kiểu Shade: lưới không đổi, chỉ bóng đổi.", "All normals point outward now. Try the Shade modes: the mesh does not change, only the shading.");
  return (
    <Frame
      title={tr("Mặt lật và cách tô bóng", "Flipped faces and shading")}
      note={note}
      params={params}
      about={tr("Bấm một mặt để Flip, kéo để xoay. Mô phỏng khái niệm, không phải Blender.", "Click a face to flip it, drag to turn. A concept simulation, not Blender.")}
      tasks={[
        { id: "find", label: tr("Bật đúng overlay để thấy những mặt bị lật", "Turn on the overlay that reveals the flipped faces"), now: p.orientation && wrong > 0 },
        { id: "fix", label: tr("Làm cho mọi mặt quay ra ngoài", "Make every face point outward"), now: wrong === 0 },
        { id: "auto", label: tr("Thân lon mượt nhưng miệng lon vẫn sắc cạnh", "Smooth side, but a crisp rim"), now: wrong === 0 && auto && p.angle >= 23 && p.angle < 90 },
      ]}
    >
      <div className="relative h-[280px] bg-[#12151c] sm:h-[380px]" onPointerDown={(e) => { down.current = [e.clientX, e.clientY]; }} onPointerUp={click}>
        <div ref={box} role="img" aria-label={tr("Cái lon có vài mặt bị lật", "A can with some flipped faces")} className="absolute inset-0 cursor-pointer overflow-hidden" />
        <CannotDraw show={failed} />
      </div>
      <Facts items={[["Vertices", String(CAN.verts.length)], ["Faces", String(CAN.faces.length)], [tr("Mặt bị lật", "Flipped faces"), p.orientation || p.lines || !wrong ? String(wrong) : "?"]]} />
      <Controls>
        <div>
          <Check label="Face Orientation" hint="Overlays" value={p.orientation} onChange={(orientation) => set({ orientation })} />
          <Check label="Normals" hint="Overlays" value={p.lines} onChange={(lines) => set({ lines })} />
          <Row label={tr("Sửa normal", "Fix normals")}>
            <Button onClick={() => set({ flipped: [], fixed: "outside" })}>Shift N: Recalculate Outside</Button>
            <Button onClick={() => set({ flipped: CAN.faces.map((_, i) => i).filter((i) => !p.flipped.includes(i)) })}>{tr("Flip tất cả", "Flip all")}</Button>
          </Row>
        </div>
        <div className="space-y-3">
          <Seg label="Shade" value={p.shade} onChange={(v) => set({ shade: v as Shade })} options={[["flat", "Shade Flat"], ["smooth", "Shade Smooth"], ["auto", "Shade Auto Smooth"]]} />
          <Range label="Angle" hint="Smooth by Angle" value={p.angle} min={0} max={180} step={5} unit="°" onChange={(angle) => set({ angle, shade: "auto" })} />
        </div>
      </Controls>
    </Frame>
  );
}
/** Whether a face of the can points away from its middle. */
function dotOut(c: V3[]) {
  const [n, m] = [normal(c), mean(c)];
  return n[0] * m[0] + n[1] * m[1] + n[2] * (m[2] - 0.9) > 0;
}
