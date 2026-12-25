"use client";
import { useEffect, useRef } from "react";
import type * as THREE from "three";
import { CannotDraw } from "@/hub/sandbox";
import { useStage } from "@/hub/stage";
import type { V3 } from "@/lib/sandbox/mesh";
import { count, stroke, type Brush, type Clay } from "@/lib/sandbox/clay";

/**
 * Sculpting with the mouse or a finger: a stroke that starts on the clay sculpts, one that starts beside it turns the view.
 * The clay is changed in place; `version` tells the view to draw it again after changes from outside.
 */
export default function SculptView({ clay, version, brush, onStroke, color, wire, camera = [1.5, 1.2, 4], target = [0, 0, 0], label }: { clay: Clay; version: number; brush: Brush; onStroke: (used: Brush) => void; color?: (c: Clay, i: number) => V3; wire?: boolean; camera?: V3; target?: V3; label: string }) {
  const mesh = useRef<THREE.Mesh | null>(null);
  const lines = useRef<THREE.LineSegments | null>(null);
  const ring = useRef<THREE.LineLoop | null>(null);
  const live = useRef<{ s: ReturnType<typeof stroke>; used: Brush; plane: THREE.Plane } | null>(null);
  const props = useRef({ clay, brush, color, wire });
  props.current = { clay, brush, color, wire };
  const shown = useRef<[Clay | null, number]>([null, -1]);

  const { box, stage, failed } = useStage<number>({ camera, target, fov: 34, floor: null }, ({ T, scene }) => {
    const m = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ roughness: 0.62, vertexColors: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
    m.frustumCulled = false;
    const l = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0x14171f, transparent: true, opacity: 0.55 }));
    l.frustumCulled = false;
    const r = new T.LineLoop(new T.BufferGeometry().setFromPoints(Array.from({ length: 48 }, (_, i) => new T.Vector3(Math.cos((i / 24) * Math.PI), Math.sin((i / 24) * Math.PI), 0))), new T.LineBasicMaterial({ color: 0xffa040, depthTest: false }));
    r.visible = false;
    r.renderOrder = 3;
    scene.add(m, l, r);
    mesh.current = m;
    lines.current = l;
    ring.current = r;
    shown.current = [null, -1];
    return () => sync(T);
  }, version);

  const sync = (T: typeof THREE) => {
    const { clay: c, color: paint, wire: net } = props.current;
    const g = mesh.current!.geometry;
    if (shown.current[0] !== c || shown.current[1] !== c.topology) {
      g.setIndex(c.tri);
      for (const k of ["position", "normal", "color"]) g.setAttribute(k, new T.Float32BufferAttribute(new Float32Array(c.p.length), 3));
      lines.current!.geometry.dispose();
      lines.current!.geometry = new T.BufferGeometry();
      if (net) lines.current!.geometry.setIndex(c.tri.flatMap((v, i) => { const w = c.tri[i % 3 === 2 ? i - 2 : i + 1]; return v < w ? [v, w] : []; }));
      lines.current!.geometry.setAttribute("position", g.attributes.position);
      g.boundingSphere = new T.Sphere(new T.Vector3(), 50);
      shown.current = [c, c.topology];
    }
    lines.current!.visible = !!net;
    g.attributes.position.array.set(c.p);
    g.attributes.normal.array.set(c.normal);
    const tint = g.attributes.color.array;
    for (let i = 0; i < count(c); i++) tint.set(paint ? paint(c, i) : [0.47, 0.24, 0.14], i * 3);
    for (const k of ["position", "normal", "color"]) g.attributes[k].needsUpdate = true;
  };
  const redraw = () => { const s = stage.current; if (s) { sync(s.T as unknown as typeof THREE); s.render(); } };
  useEffect(redraw, [clay, version, wire]); // eslint-disable-line react-hooks/exhaustive-deps

  const aim = (e: React.PointerEvent) => {
    const s = stage.current!;
    const r = s.canvas.getBoundingClientRect();
    const ray = new s.T.Raycaster();
    ray.setFromCamera(new s.T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), s.cam);
    return ray;
  };
  const touch = (e: React.PointerEvent) => (mesh.current && stage.current ? aim(e).intersectObject(mesh.current)[0] : undefined);
  const down = (e: React.PointerEvent) => {
    const hit = touch(e);
    if (!hit || e.button) return;
    // Keep the orbit controls from seeing a stroke.
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const b = props.current.brush;
    const used: Brush = e.shiftKey ? { ...b, type: "smooth", strength: 0.6, invert: false } : { ...b, invert: b.invert !== e.ctrlKey };
    const s = stage.current!;
    const back = s.cam.getWorldDirection(new s.T.Vector3()).negate();
    live.current = { s: stroke(props.current.clay, used, hit.point.toArray() as V3), used, plane: new s.T.Plane().setFromNormalAndCoplanarPoint(back, hit.point) };
    redraw();
  };
  const move = (e: React.PointerEvent) => {
    const s = stage.current;
    if (!s) return;
    const l = live.current;
    const hit = l?.s.free ? undefined : touch(e);
    if (l) {
      const at = l.s.free ? aim(e).ray.intersectPlane(l.plane, new s.T.Vector3()) : hit?.point;
      if (at) l.s.to(at.toArray() as V3);
    }
    const r = ring.current!;
    r.visible = !!hit?.face;
    if (hit?.face) { r.position.copy(hit.point); r.scale.setScalar(props.current.brush.size); r.quaternion.setFromUnitVectors(new s.T.Vector3(0, 0, 1), hit.face.normal); }
    if (l) redraw(); else s.render();
  };
  const up = () => { const l = live.current; if (!l) return; live.current = null; onStroke(l.used); };
  return (
    <div className="relative h-[300px] touch-none bg-[#12151c] sm:h-[420px] [&_canvas]:!touch-none" onPointerDownCapture={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => { if (ring.current && !live.current) { ring.current.visible = false; stage.current?.render(); } }}>
      <div ref={box} role="img" aria-label={label} className="absolute inset-0 cursor-crosshair overflow-hidden" />
      <CannotDraw show={failed} />
    </div>
  );
}
