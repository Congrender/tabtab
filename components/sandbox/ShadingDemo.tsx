"use client";
import { useHub } from "@/hub/context";
import { CannotDraw, Seg } from "@/hub/sandbox";
import { useStage } from "@/hub/stage";
import { box, triangles, tube, type V3 } from "@/lib/sandbox/mesh";
import { Check, Controls, Frame, useParams } from "./kit";

/** One scene in the four Viewport Shading modes, with X-Ray and overlays. A ball hides inside the crate and one crate face is flipped. */
type Mode = "wireframe" | "solid" | "material" | "rendered";
const START = { mode: "solid" as Mode, xray: false, overlays: true, orientation: false, statistics: false };
const CRATE = box([-1.5, -0.7, 0], [0.1, 0.9, 1.6]);
const FLIPPED = CRATE.faces.findIndex((f) => f.every((v) => CRATE.verts[v][0] > 0));
const CUP = tube(24, [[0.5, 0], [0.62, 0.3], [0.55, 0.9], [0.62, 1.1]]);
const at = (m: typeof CUP, d: V3) => ({ verts: m.verts.map((v): V3 => [v[0] + d[0], v[1] + d[1], v[2] + d[2]]), faces: m.faces });
const OBJECTS = [
  { mesh: CRATE, color: 0xb4763f, rough: 0.7, metal: 0, smooth: 0 },
  { mesh: at(tube(20, Array.from({ length: 11 }, (_, i): [number, number] => [0.42 * Math.sin(((i || 0.02) / 10.02) * Math.PI), 0.42 - 0.42 * Math.cos((i / 10) * Math.PI)])), [-0.7, 0.1, 0]), color: 0xd13b3b, rough: 0.35, metal: 0, smooth: 180 },
  { mesh: at(CUP, [1.4, 0.3, 0]), color: 0xd9b45b, rough: 0.25, metal: 1, smooth: 60 },
];

export default function ShadingDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const { box: ref, failed } = useStage<typeof p>({ camera: [3.4, 3.4, 5.6], target: [0, 0.6, 0], fov: 36 }, ({ T, scene, renderer }) => {
    renderer.shadowMap.enabled = true;
    const root = new T.Group();
    root.rotation.x = -Math.PI / 2;
    scene.add(root);
    const grid = scene.children.find((o) => o.type === "GridHelper")!;
    const sun = scene.children.find((o) => o.type === "DirectionalLight") as InstanceType<typeof T.DirectionalLight>;
    const sky = scene.children.find((o) => o.type === "HemisphereLight") as InstanceType<typeof T.HemisphereLight>;
    const lamp = new T.SpotLight(0xffb46a, 90, 20, 0.7, 0.5);
    lamp.position.set(-3, 5, 3.4);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(1024, 1024);
    lamp.shadow.radius = 6;
    lamp.shadow.bias = -0.002;
    scene.add(lamp);
    const ground = new T.Mesh(new T.PlaneGeometry(14, 14), new T.MeshStandardMaterial({ color: 0x5d6b7d, roughness: 0.9 }));
    ground.position.z = -0.01;
    ground.receiveShadow = true;
    root.add(ground);
    const list = OBJECTS.map((o) => {
      const t = triangles(o.mesh, o.smooth);
      const geometry = () => new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(t.position, 3)).setAttribute("normal", new T.Float32BufferAttribute(t.normal, 3));
      const mesh = new T.Mesh(geometry(), new T.MeshStandardMaterial({ side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
      mesh.castShadow = mesh.receiveShadow = true;
      const c = new T.Color();
      mesh.geometry.setAttribute("color", new T.Float32BufferAttribute(t.faceOf.flatMap((f) => c.setHex(o.mesh === CRATE && f === FLIPPED ? 0xff3b46 : 0x3f6fe0).toArray()), 3));
      const sides = new Set(o.mesh.faces.flatMap((f) => f.map((v, i) => [v, f[(i + 1) % f.length]].sort((a, b) => a - b).join())));
      const wire = new T.LineSegments(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute([...sides].flatMap((k) => k.split(",").flatMap((v) => o.mesh.verts[+v])), 3)), new T.LineBasicMaterial({ color: 0xd8dee9 }));
      root.add(mesh, wire);
      return { ...o, body: mesh, wire };
    });
    const outline = list[0].wire;
    return ({ mode, xray, overlays, orientation }) => {
      const lit = mode === "rendered";
      sun.intensity = lit ? 0 : mode === "solid" ? 1.6 : 2.6;
      sky.intensity = lit ? 0.4 : mode === "solid" ? 2 : 1.4;
      lamp.visible = lit;
      ground.visible = lit || mode === "material";
      grid.visible = overlays;
      for (const o of list) {
        const m = o.body.material;
        const paint = orientation && overlays;
        const color = mode === "material" || lit;
        o.body.visible = mode !== "wireframe" || paint;
        m.vertexColors = paint;
        m.color.setHex(paint ? 0xffffff : color ? o.color : 0xb9bfca);
        m.roughness = color ? o.rough : 0.8;
        m.metalness = color && !paint ? o.metal * 0.25 : 0;
        const ghost = (xray && !color) || (paint && mode === "wireframe");
        m.transparent = ghost;
        m.opacity = ghost ? 0.45 : 1;
        m.depthWrite = !ghost;
        m.needsUpdate = true;
        o.wire.visible = mode === "wireframe" || (o.wire === outline && overlays && !lit);
        o.wire.material.color.setHex(o.wire === outline && overlays ? 0xffa040 : 0xd8dee9);
      }
    };
  }, p);
  const seen = p.mode === "wireframe" || (p.xray && p.mode === "solid");
  const names: Record<Mode, string> = { wireframe: "Wireframe", solid: "Solid", material: "Material Preview", rendered: "Rendered" };
  const count = OBJECTS.reduce((s, o) => [s[0] + o.mesh.verts.length, s[1] + o.mesh.faces.length], [0, 0]);
  const note = p.orientation && p.overlays ? tr("Xanh là mặt trước, đỏ là mặt sau. Mặt phải của thùng quay ngược vào trong: normal của nó bị lật.", "Blue is the front, red is the back. The right side of the crate points inward: its normal is flipped.")
    : {
      wireframe: tr("Chỉ còn cạnh, nên nhìn xuyên được mọi vật. Có một thứ nằm trong thùng.", "Only edges are left, so you can see through everything. There is something inside the crate."),
      solid: p.xray ? tr("X-Ray làm vật trong suốt nhưng vẫn thấy khối. Ở Edit Mode, bạn còn chọn được cả đỉnh phía sau.", "X-Ray makes objects see-through while you still see their volume. In Edit Mode you can also select the vertices behind.") : tr("Solid: nhẹ và rõ khối, không quan tâm vật liệu hay đèn. Đây là chế độ để dựng hình.", "Solid: fast and clear, with no materials or lamps. This is the mode for modeling."),
      material: tr("Có màu và độ bóng, nhưng ánh sáng là của HDRI có sẵn chứ không phải đèn trong cảnh.", "Colors and gloss appear, but the light comes from a built-in HDRI, not from the lamps in the scene."),
      rendered: p.overlays ? tr("Đúng đèn và bóng đổ của cảnh. Lưới sàn vẫn hiện vì nó là overlay, ảnh render sẽ không có.", "The real lamps and shadows of the scene. The floor grid is still there because it is an overlay; the render will not have it.") : tr("Đây gần như là ảnh cuối: đèn thật của cảnh, không còn lớp phủ nào.", "This is close to the final image: the real lamps of the scene and no overlays."),
    }[p.mode];
  return (
    <Frame
      title={tr("Một cảnh, bốn chế độ Shading", "One scene, four shading modes")}
      note={note}
      params={params}
      tasks={[
        { id: "inside", label: tr("Tìm xem có gì nằm trong thùng", "Find out what is inside the crate"), now: seen },
        { id: "flip", label: tr("Tìm mặt bị lật ngược trên thùng", "Find the flipped face on the crate"), now: p.orientation && p.overlays },
        { id: "final", label: tr("Xem cảnh giống ảnh cuối nhất: đủ đèn, không còn lưới sàn", "See the scene as close to the final image as possible: real lamps, no floor grid"), now: p.mode === "rendered" && !p.overlays },
      ]}
    >
      <div className="relative h-[280px] bg-[#12151c] sm:h-[380px]">
        <div ref={ref} role="img" aria-label={tr(`Cảnh ở chế độ ${names[p.mode]}`, `The scene in ${names[p.mode]} mode`)} className="absolute inset-0 cursor-grab overflow-hidden" />
        {p.statistics && p.overlays && <div className="pointer-events-none absolute left-3 top-2 font-mono text-[12px] leading-4 text-white/85">Objects 0/3<br />Vertices {count[0]}<br />Faces {count[1]}</div>}
        <CannotDraw show={failed} />
      </div>
      <Controls>
        <div className="space-y-2">
          <Seg label="Viewport Shading" value={p.mode} onChange={(v) => set({ mode: v as Mode })} options={Object.entries(names)} />
          <Check label="X-Ray" hint="Alt Z" value={p.xray} onChange={(xray) => set({ xray })} />
        </div>
        <div>
          <Check label="Show Overlays" value={p.overlays} onChange={(overlays) => set({ overlays })} />
          <Check label="Face Orientation" hint="Overlays" value={p.orientation} onChange={(orientation) => set({ orientation })} />
          <Check label="Statistics" hint="Overlays" value={p.statistics} onChange={(statistics) => set({ statistics })} />
        </div>
      </Controls>
    </Frame>
  );
}
