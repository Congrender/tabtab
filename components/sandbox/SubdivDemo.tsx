"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Lang } from "@/lib/types";
import Kbd from "@/components/Kbd";
import Shell, { SmallButton, type Task } from "./Shell";
import { createViewport, numpadAction, type Viewport } from "@/lib/sandbox/viewport";
import { catmullClark, gridBox, toBuffers, type PolyMesh } from "@/lib/sandbox/subdiv";

const TASKS: Task[] = [
  { id: "l1", label: { vi: "Kéo Levels lên 1", en: "Raise Levels to 1" } },
  { id: "l3", label: { vi: "Kéo Levels lên 3 và xem số mặt", en: "Raise Levels to 3 and read the face count" } },
  { id: "smooth", label: { vi: "Bật Shade Smooth", en: "Turn on Shade Smooth" } },
  { id: "loops", label: { vi: "Thêm loop đỡ cạnh để giữ góc sắc", en: "Add support loops to keep corners crisp" } },
  { id: "cage", label: { vi: "Tắt lưới gốc (cage) để nhìn kết quả", en: "Hide the original cage to see the result" } },
];

const SUPPORT: Record<string, number[]> = {
  none: [-1, 1],
  far: [-1, -0.6, 0.6, 1],
  near: [-1, -0.85, 0.85, 1],
};

export default function SubdivDemo({ lang }: { lang: Lang }) {
  const host = useRef<HTMLDivElement>(null);
  const vpRef = useRef<Viewport | null>(null);
  const objRef = useRef<{ mesh: THREE.Mesh; wire: THREE.LineSegments; cage: THREE.LineSegments } | null>(null);
  const [level, setLevel] = useState(0);
  const [smooth, setSmooth] = useState(false);
  const [support, setSupport] = useState<keyof typeof SUPPORT>("none");
  const [showCage, setShowCage] = useState(true);
  const [done, setDone] = useState<Set<string>>(new Set());
  const mark = useCallback((id: string) => setDone((d) => (d.has(id) ? d : new Set(d).add(id))), []);

  const base: PolyMesh = useMemo(() => gridBox(SUPPORT[support]), [support]);
  const result = useMemo(() => {
    let m = base;
    for (let i = 0; i < level; i++) m = catmullClark(m);
    return m;
  }, [base, level]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const vp = createViewport(el, { leftDragOrbits: true });
    vpRef.current = vp;
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xb4b4b4, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
    const wire = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0.55 }));
    const cage = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffaa40 }));
    const g = new THREE.Group();
    g.position.set(0, 0, 1.2);
    g.scale.setScalar(1.2);
    g.add(mesh, wire, cage);
    vp.scene.add(g);
    objRef.current = { mesh, wire, cage };
    return () => {
      vp.dispose();
      vpRef.current = null;
    };
  }, []);

  useEffect(() => {
    const o = objRef.current;
    const vp = vpRef.current;
    if (!o || !vp) return;
    const b = toBuffers(result, !smooth);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(b.pos, 3));
    geo.setIndex(b.idx);
    geo.computeVertexNormals();
    o.mesh.geometry.dispose();
    o.mesh.geometry = geo;
    const wg = new THREE.BufferGeometry();
    wg.setAttribute("position", new THREE.Float32BufferAttribute(b.lines, 3));
    o.wire.geometry.dispose();
    o.wire.geometry = wg;
    const cb = toBuffers(base, true);
    const cg = new THREE.BufferGeometry();
    cg.setAttribute("position", new THREE.Float32BufferAttribute(cb.lines, 3));
    o.cage.geometry.dispose();
    o.cage.geometry = cg;
    o.cage.visible = showCage && level > 0;
    vp.render();
  }, [result, base, smooth, showCage, level]);

  const setL = (l: number) => {
    setLevel(l);
    if (l >= 1) mark("l1");
    if (l >= 3) mark("l3");
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey && /^Digit[0-3]$/.test(e.code)) {
      e.preventDefault();
      setL(Number(e.code.slice(5)));
      return;
    }
    const a = numpadAction(e.nativeEvent);
    const vp = vpRef.current;
    if (a && vp) {
      e.preventDefault();
      if (a === "ortho") vp.toggleOrtho();
      else if (a === "frame" || a === "home") vp.reset();
      else if (a === "front" || a === "back" || a === "right" || a === "left" || a === "top" || a === "bottom") vp.setView(a);
    }
  };

  const reset = () => {
    setLevel(0);
    setSmooth(false);
    setSupport("none");
    setShowCage(true);
    setDone(new Set());
    vpRef.current?.reset();
  };

  const L = (vi: string, en: string) => (lang === "vi" ? vi : en);

  return (
    <Shell
      ref={host}
      lang={lang}
      title={{ vi: "Thử modifier Subdivision Surface", en: "Try the Subdivision Surface modifier" }}
      intro={
        lang === "vi" ? (
          <>
            Đổi <b>Levels Viewport</b> để thấy mỗi mặt chia thành 4 và khối tròn dần. Đường cam là lưới gốc (cage) bạn sửa trong Edit Mode. Trong Blender, ở Object Mode bấm <Kbd>Ctrl</Kbd> + <Kbd>1</Kbd>…<Kbd>3</Kbd> để thêm modifier này với số cấp tương ứng.
          </>
        ) : (
          <>
            Change <b>Levels Viewport</b> to see every face split into 4 and the block round off. The orange lines are the original cage you edit in Edit Mode. In Blender's Object Mode, <Kbd>Ctrl</Kbd> + <Kbd>1</Kbd>…<Kbd>3</Kbd> adds this modifier with that level.
          </>
        )
      }
      tasks={TASKS}
      done={done}
      hud={`Levels ${level} · ${L("Mặt", "Faces")} ${result.faces.length}`}
      status={`${L("Lưới gốc", "Cage")}: ${base.faces.length} ${L("mặt", "faces")} → ${L("kết quả", "result")}: ${result.faces.length} ${L("mặt", "faces")}`}
      onReset={reset}
      onKeyDown={onKeyDown}
      controls={
        <>
          <label className="inline-flex items-center gap-2 text-xs">
            Levels
            <input
              type="range"
              min={0}
              max={3}
              step={1}
              value={level}
              onChange={(e) => setL(Number(e.target.value))}
              className="accent-[var(--accent)]"
              aria-valuetext={`${level}`}
            />
            <span className="w-3 font-mono">{level}</span>
          </label>
          <SmallButton
            pressed={smooth}
            onClick={() => {
              setSmooth(!smooth);
              if (!smooth) mark("smooth");
            }}
          >
            Shade Smooth
          </SmallButton>
          <SmallButton
            pressed={support !== "none"}
            onClick={() => {
              const next = support === "none" ? "far" : support === "far" ? "near" : "none";
              setSupport(next);
              if (next !== "none") mark("loops");
            }}
          >
            {support === "none" ? L("Loop đỡ: không", "Support loops: off") : support === "far" ? L("Loop đỡ: xa cạnh", "Support loops: far") : L("Loop đỡ: sát cạnh", "Support loops: close")}
          </SmallButton>
          <SmallButton
            pressed={showCage}
            onClick={() => {
              setShowCage(!showCage);
              if (showCage) mark("cage");
            }}
          >
            {L("Hiện cage", "Show cage")}
          </SmallButton>
        </>
      }
    />
  );
}
