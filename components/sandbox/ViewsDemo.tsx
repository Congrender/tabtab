"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useHub } from "@/hub/context";
import { Facts } from "@/hub/sandbox";
import { createViewport, numpadAction, type Viewport } from "@/lib/sandbox/viewport";
import { Button, Controls, Frame, Row, useParams } from "./kit";

/** Three equal cubes at different depths, seen through the numpad views. */
type View = "user" | "front" | "back" | "right" | "left" | "top" | "bottom";
const START = { view: "user" as View, ortho: false, local: false };
const DEPTH = [-4, 0, 4];

export default function ViewsDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const host = useRef<HTMLDivElement>(null);
  const vp = useRef<Viewport | null>(null);
  const cubes = useRef<THREE.Mesh[]>([]);
  const [sizes, setSizes] = useState<number[]>([]);
  const measure = () => {
    const v = vp.current;
    if (!v) return;
    // Height of each cube on screen, measured across its center.
    setSizes(cubes.current.map((c) => { const up = new THREE.Vector3().setFromMatrixColumn(v.camera().matrixWorld, 1).multiplyScalar(0.5); return Math.round(v.toScreen(c.position.clone().add(up)).distanceTo(v.toScreen(c.position.clone().sub(up)))); }));
  };
  useEffect(() => {
    const box = host.current!;
    const v = createViewport(box, {
      leftDragOrbits: true,
      onNav: (a) => {
        if (a === "orbit") set({ view: "user", ortho: v.isOrtho() });
        else if (a === "ortho" || a === "persp") set({ ortho: v.isOrtho() });
        else if (a !== "pan" && a !== "zoom" && a !== "frame" && a !== "home") set({ view: a, ortho: true });
        requestAnimationFrame(measure);
      },
    });
    vp.current = v;
    v.dom.style.touchAction = "pan-y";
    // The wheel should keep scrolling the lesson.
    const wheel = (e: Event) => e.stopPropagation();
    box.addEventListener("wheel", wheel, { capture: true });
    cubes.current = DEPTH.map((y, i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), new THREE.MeshStandardMaterial({ color: [0xe8875c, 0xb9bfca, 0x6fa8dc][i], roughness: 0.6 }));
      m.position.set((i - 1) * 2.2, y, 0.7);
      v.scene.add(m);
      return m;
    });
    v.render();
    measure();
    return () => { box.removeEventListener("wheel", wheel, { capture: true }); v.dispose(); vp.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    cubes.current.forEach((c, i) => { c.visible = !p.local || i === 1; });
    vp.current?.render();
  }, [p.local]);
  const go = (v: Exclude<View, "user">) => vp.current?.setView(v);
  const names: Record<View, string> = { user: "User", front: "Front", back: "Back", right: "Right", left: "Left", top: "Top", bottom: "Bottom" };
  const title = `${names[p.view]} ${p.ortho ? "Orthographic" : "Perspective"}${p.local ? " (Local)" : ""}`;
  const equal = sizes.length === 3 && Math.max(...sizes) - Math.min(...sizes) <= 1;
  const note = p.local ? tr("Local View chỉ hiện vật đang chọn (khối xám). Hai khối kia vẫn còn trong cảnh. Bấm Numpad / lần nữa để thấy lại.", "Local View shows only the selected object (the gray cube). The other two are still in the scene. Press Numpad / again to see them.")
    : p.ortho && p.view !== "user" ? tr(`Góc ${names[p.view]} tự chuyển sang Orthographic. Ba khối to bằng nhau, nên chỉ còn vị trí để so.`, `The ${names[p.view]} view switches to Orthographic by itself. All three cubes look the same size, so only their positions differ.`)
      : p.ortho ? tr("Orthographic: xa hay gần cũng to bằng nhau. Tiện để so kích thước, nhưng khó đoán khối nào ở trước.", "Orthographic: near or far, the size is the same. Good for comparing sizes, but it is hard to tell which cube is in front.")
        : tr("Perspective: ba khối cùng cỡ thật, nhưng khối cam ở gần nên trông to hơn khối xanh ở xa.", "Perspective: the three cubes are really the same size, but the orange one is near and looks bigger than the far blue one.");
  return (
    <Frame
      title={tr("Numpad và hai kiểu phối cảnh", "The numpad and the two kinds of perspective")}
      note={note}
      params={params}
      onReset={() => { vp.current?.reset(); requestAnimationFrame(measure); }}
      about={tr("Kéo chuột để xoay. Bấm vào hình rồi dùng Numpad thật cũng được. Mô phỏng khái niệm, không phải Blender.", "Drag to orbit. You can also click the picture and use your real numpad. A concept simulation, not Blender.")}
      tasks={[
        { id: "top", label: tr("Nhìn thẳng từ trên xuống", "Look straight down from above"), now: p.view === "top" },
        { id: "same", label: tr("Ở một góc nhìn tự do, làm cho ba khối trông to bằng nhau", "From a free angle, make the three cubes look the same size"), now: p.view === "user" && p.ortho && equal },
        { id: "local", label: tr("Chỉ để lại khối xám trên màn hình mà không xóa hai khối kia", "Leave only the gray cube on screen without deleting the others"), now: p.local },
      ]}
    >
      <div className="relative">
        <div ref={host} tabIndex={0} role="application" aria-label={title} onPointerDown={(e) => e.currentTarget.focus({ preventScroll: true })} onKeyDown={(e) => { const a = numpadAction(e.nativeEvent); if (e.code === "NumpadDivide") { e.preventDefault(); set({ local: !p.local }); } else if (a === "ortho") { e.preventDefault(); vp.current?.toggleOrtho(); } else if (a && a in names) { e.preventDefault(); go(a as Exclude<View, "user">); } }} className="h-[280px] cursor-grab overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-hub-accent sm:h-[380px]" />
        <div className="pointer-events-none absolute left-3 top-2 rounded bg-black/55 px-2 py-1 text-[13px] text-white">{title}</div>
      </div>
      <Facts items={[[tr("Khối cam (gần)", "Orange (near)"), `${sizes[0] ?? 0} px`], [tr("Khối xám", "Gray"), `${sizes[1] ?? 0} px`], [tr("Khối xanh (xa)", "Blue (far)"), `${sizes[2] ?? 0} px`]]} />
      <Controls>
        <Row label={tr("Numpad: góc nhìn", "Numpad: views")}>
          <Button on={p.view === "top"} onClick={() => go("top")}>7 Top</Button>
          <Button on={p.view === "front"} onClick={() => go("front")}>1 Front</Button>
          <Button on={p.view === "right"} onClick={() => go("right")}>3 Right</Button>
          <Button on={p.view === "back"} onClick={() => go("back")}>Ctrl 1 Back</Button>
        </Row>
        <Row label={tr("Numpad: kiểu nhìn", "Numpad: view modes")}>
          <Button on={p.ortho} onClick={() => vp.current?.toggleOrtho()}>5 Perspective/Orthographic</Button>
          <Button on={p.local} onClick={() => set({ local: !p.local })}>/ Local View</Button>
        </Row>
      </Controls>
    </Frame>
  );
}
