"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { Lang, L10n } from "@/lib/types";
import Kbd from "@/components/Kbd";
import Shell, { SmallButton, type Task } from "./Shell";
import { createViewport, makeCube, numpadAction, type NavAction, type Viewport } from "@/lib/sandbox/viewport";

const TASKS: Task[] = [
  { id: "orbit", label: { vi: "Xoay quanh cảnh: kéo chuột giữa (MMB)", en: "Orbit: drag with the middle mouse button" } },
  { id: "pan", label: { vi: "Lia: Shift + kéo chuột giữa", en: "Pan: Shift + middle-drag" } },
  { id: "zoom", label: { vi: "Thu phóng: lăn chuột", en: "Zoom: scroll the wheel" } },
  { id: "front", label: { vi: "Nhìn từ trước: Numpad 1", en: "Front view: Numpad 1" } },
  { id: "top", label: { vi: "Nhìn từ trên: Numpad 7", en: "Top view: Numpad 7" } },
  { id: "right", label: { vi: "Nhìn từ phải: Numpad 3", en: "Right view: Numpad 3" } },
  { id: "ortho", label: { vi: "Đổi Perspective/Orthographic: Numpad 5", en: "Toggle perspective/orthographic: Numpad 5" } },
  { id: "frame", label: { vi: "Thu đối tượng vào giữa: Numpad .", en: "Frame the selection: Numpad ." } },
];

const VIEW_NAMES: Record<string, L10n> = {
  front: { vi: "Front", en: "Front" },
  back: { vi: "Back", en: "Back" },
  right: { vi: "Right", en: "Right" },
  left: { vi: "Left", en: "Left" },
  top: { vi: "Top", en: "Top" },
  bottom: { vi: "Bottom", en: "Bottom" },
};

const LAST: Partial<Record<NavAction, L10n>> = {
  orbit: { vi: "Xoay (MMB)", en: "Orbit (MMB)" },
  pan: { vi: "Lia (Shift + MMB)", en: "Pan (Shift + MMB)" },
  zoom: { vi: "Thu phóng (Wheel)", en: "Zoom (Wheel)" },
  frame: { vi: "Frame Selected (Numpad .)", en: "Frame Selected (Numpad .)" },
  home: { vi: "Frame All (Home)", en: "Frame All (Home)" },
};

export default function NavDemo({ lang }: { lang: Lang }) {
  const host = useRef<HTMLDivElement>(null);
  const vpRef = useRef<Viewport | null>(null);
  const cubeBox = useRef(new THREE.Box3());
  const allBox = useRef(new THREE.Box3());
  const [done, setDone] = useState<Set<string>>(new Set());
  const [view, setView] = useState<string>("user");
  const [ortho, setOrtho] = useState(false);
  const [last, setLast] = useState<string>("");

  const mark = useCallback((id: string) => setDone((d) => (d.has(id) ? d : new Set(d).add(id))), []);

  const onNav = useCallback(
    (a: NavAction) => {
      const vp = vpRef.current;
      if (a === "orbit" || a === "pan" || a === "zoom" || a === "frame" || a === "home") {
        if (a === "orbit") setView("user");
        setLast(LAST[a]?.[lang] ?? "");
      } else if (a === "ortho" || a === "persp") {
        setLast(`Numpad 5`);
      } else {
        setView(a);
        setLast(`${a === "back" || a === "left" || a === "bottom" ? "Ctrl + " : ""}Numpad ${a === "front" || a === "back" ? 1 : a === "right" || a === "left" ? 3 : 7}`);
      }
      if (vp) setOrtho(vp.isOrtho());
      if (a === "persp") mark("ortho");
      else mark(a);
    },
    [lang, mark],
  );

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const vp = createViewport(el, { onNav: (a) => onNavRef.current(a), leftDragOrbits: true });
    vpRef.current = vp;
    const cube = makeCube(2);
    cube.mesh.position.set(0, 0, 1);
    vp.scene.add(cube.mesh);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.6, 24), new THREE.MeshStandardMaterial({ color: 0x6f9fd8 }));
    cone.rotation.x = Math.PI / 2;
    cone.position.set(3.5, 2, 0.8);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.7, 32, 16), new THREE.MeshStandardMaterial({ color: 0xd86f6f }));
    ball.position.set(-3, -2, 0.7);
    vp.scene.add(cone, ball);
    cubeBox.current.setFromObject(cube.mesh);
    allBox.current.makeEmpty().expandByObject(cube.mesh).expandByObject(cone).expandByObject(ball);
    vp.render();
    return () => {
      vp.dispose();
      vpRef.current = null;
    };
  }, []);

  const onNavRef = useRef(onNav);
  onNavRef.current = onNav;

  const run = (a: NavAction) => {
    const vp = vpRef.current;
    if (!vp) return;
    if (a === "ortho") vp.toggleOrtho();
    else if (a === "frame") vp.frame(cubeBox.current);
    else if (a === "home") vp.frame(allBox.current);
    else if (a === "front" || a === "back" || a === "right" || a === "left" || a === "top" || a === "bottom") vp.setView(a);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const a = numpadAction(e.nativeEvent);
    if (!a) return;
    e.preventDefault();
    run(a);
  };

  const reset = () => {
    vpRef.current?.reset();
    setDone(new Set());
    setView("user");
    setOrtho(false);
    setLast("");
  };

  const hud = `${view === "user" ? "User" : VIEW_NAMES[view][lang]} ${ortho ? "Orthographic" : "Perspective"}`;

  return (
    <Shell
      ref={host}
      lang={lang}
      title={{ vi: "Thử điều hướng 3D Viewport", en: "Try navigating the 3D Viewport" }}
      intro={
        lang === "vi" ? (
          <>
            Kéo <Kbd>MMB</Kbd> để xoay, <Kbd>Shift</Kbd> + <Kbd>MMB</Kbd> để lia, lăn chuột để thu phóng. Không có chuột giữa? Kéo <Kbd>LMB</Kbd> cũng xoay được trong sandbox này. Máy không có Numpad thì dùng các nút bên dưới (trong Blender, bật <b>Emulate Numpad</b>).
          </>
        ) : (
          <>
            Drag <Kbd>MMB</Kbd> to orbit, <Kbd>Shift</Kbd> + <Kbd>MMB</Kbd> to pan, scroll to zoom. No middle button? Dragging <Kbd>LMB</Kbd> also orbits in this sandbox. No numpad? Use the buttons below (in Blender, enable <b>Emulate Numpad</b>).
          </>
        )
      }
      tasks={TASKS}
      done={done}
      hud={hud}
      status={last}
      onReset={reset}
      onKeyDown={onKeyDown}
      controls={
        <>
          <SmallButton onClick={() => run("front")}>Front 1</SmallButton>
          <SmallButton onClick={() => run("right")}>Right 3</SmallButton>
          <SmallButton onClick={() => run("top")}>Top 7</SmallButton>
          <SmallButton onClick={() => run("ortho")} pressed={ortho}>Ortho 5</SmallButton>
          <SmallButton onClick={() => run("frame")}>Frame .</SmallButton>
          <SmallButton onClick={() => run("home")}>Home</SmallButton>
        </>
      }
    />
  );
}
