"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { Lang } from "@/lib/types";
import Kbd from "@/components/Kbd";
import Shell, { SmallButton, type Task } from "./Shell";
import { AXIS_COLORS, createViewport, makeCube, numpadAction, type Viewport } from "@/lib/sandbox/viewport";

type Mode = "G" | "R" | "S";
type Axis = "x" | "y" | "z";
/** Axis lock: a single axis, or a plane given by the excluded axis (Shift + key). */
type Lock = { axis: Axis; plane: boolean } | null;

const TASKS: Task[] = [
  { id: "move", label: { vi: "Di chuyển tự do: G, rê chuột, bấm LMB", en: "Move freely: G, move the mouse, click LMB" } },
  { id: "moveX2", label: { vi: "Dời đúng 2 m theo trục X: G X 2 Enter", en: "Move exactly 2 m along X: G X 2 Enter" } },
  { id: "rotZ45", label: { vi: "Xoay 45° quanh Z: R Z 45 Enter", en: "Rotate 45° around Z: R Z 45 Enter" } },
  { id: "scale05", label: { vi: "Thu nhỏ một nửa: S 0.5 Enter", en: "Scale to half: S 0.5 Enter" } },
  { id: "plane", label: { vi: "Trượt trên sàn: G Shift Z", en: "Slide on the floor: G Shift Z" } },
  { id: "cancel", label: { vi: "Hủy giữa chừng: RMB hoặc Esc", en: "Cancel midway: RMB or Esc" } },
  { id: "clear", label: { vi: "Trả về gốc: Alt G, Alt R hoặc Alt S", en: "Reset: Alt G, Alt R or Alt S" } },
];

const AX: Record<Axis, THREE.Vector3> = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const fmt = (n: number, d = 3) => Number(n.toFixed(d)).toString();

interface Op {
  mode: Mode;
  lock: Lock;
  num: string;
  startMouse: THREE.Vector2;
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
  scale: THREE.Vector3;
  /** Result of the last update, used for the header and for task checks. */
  value: number;
  delta: THREE.Vector3;
}

export default function GRSDemo({ lang }: { lang: Lang }) {
  const host = useRef<HTMLDivElement>(null);
  const vpRef = useRef<Viewport | null>(null);
  const cubeRef = useRef<THREE.Mesh | null>(null);
  const lineRef = useRef<THREE.Line | null>(null);
  const mouse = useRef(new THREE.Vector2());
  const mods = useRef({ ctrl: false, shift: false });
  const opRef = useRef<Op | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [header, setHeader] = useState("");
  const [status, setStatus] = useState("");
  const [tf, setTf] = useState({ loc: [0, 0, 1], rot: [0, 0, 0], scl: [1, 1, 1] });

  const mark = useCallback((id: string) => setDone((d) => (d.has(id) ? d : new Set(d).add(id))), []);

  const syncTf = useCallback(() => {
    const c = cubeRef.current;
    if (!c) return;
    const e = new THREE.Euler().setFromQuaternion(c.quaternion, "XYZ");
    setTf({
      loc: c.position.toArray().map((v) => +v.toFixed(2)),
      rot: [e.x, e.y, e.z].map((v) => +THREE.MathUtils.radToDeg(v).toFixed(1)),
      scl: c.scale.toArray().map((v) => +v.toFixed(2)),
    });
  }, []);

  const hint = lang === "vi" ? "LMB/Enter: xác nhận · RMB/Esc: hủy · X Y Z: khóa trục · gõ số" : "LMB/Enter: confirm · RMB/Esc: cancel · X Y Z: lock axis · type a number";

  const showLock = useCallback((lock: Lock, at: THREE.Vector3) => {
    const line = lineRef.current;
    if (!line) return;
    line.visible = !!lock && !lock.plane;
    if (lock && !lock.plane) {
      line.position.copy(at);
      line.rotation.set(0, 0, 0);
      if (lock.axis === "x") line.rotation.set(0, 0, 0);
      if (lock.axis === "y") line.rotation.set(0, 0, Math.PI / 2);
      if (lock.axis === "z") line.rotation.set(0, -Math.PI / 2, 0);
      (line.material as THREE.LineBasicMaterial).color.set(AXIS_COLORS[lock.axis]);
    }
  }, []);

  /** Recompute the object's transform from the mouse or typed number. */
  const apply = useCallback(() => {
    const op = opRef.current;
    const vp = vpRef.current;
    const c = cubeRef.current;
    if (!op || !vp || !c) return;
    const typed = op.num !== "" && op.num !== "-" ? parseFloat(op.num) : null;
    c.position.copy(op.pos);
    c.quaternion.copy(op.quat);
    c.scale.copy(op.scale);
    const lockName = op.lock ? (op.lock.plane ? `${lang === "vi" ? "mặt phẳng loại trừ" : "plane excluding"} ${op.lock.axis.toUpperCase()}` : `${lang === "vi" ? "trục" : "global"} ${op.lock.axis.toUpperCase()}`) : "";
    const numTxt = op.num ? ` [${op.num}|]` : "";
    if (op.mode === "G") {
      let d = new THREE.Vector3();
      if (typed !== null) {
        d.copy(AX[op.lock?.plane ? "x" : (op.lock?.axis ?? "x")]).multiplyScalar(typed);
      } else {
        const a = vp.pointOnViewPlane(op.startMouse.x, op.startMouse.y, op.pos);
        const b = vp.pointOnViewPlane(mouse.current.x, mouse.current.y, op.pos);
        if (a && b) d = b.sub(a);
        if (mods.current.shift) d.multiplyScalar(0.1);
        if (op.lock) {
          const v = AX[op.lock.axis];
          if (op.lock.plane) d.addScaledVector(v, -d.dot(v));
          else d = v.clone().multiplyScalar(d.dot(v));
        }
        if (mods.current.ctrl) d.set(Math.round(d.x), Math.round(d.y), Math.round(d.z));
      }
      c.position.add(d);
      op.delta.copy(d);
      op.value = d.length();
      setHeader(`D: ${fmt(d.x)} m  ${fmt(d.y)} m  ${fmt(d.z)} m${lockName ? ` ${lang === "vi" ? "theo" : "along"} ${lockName}` : ""}${numTxt}`);
    } else if (op.mode === "R") {
      const cam = vp.camera();
      const toViewer = new THREE.Vector3();
      cam.getWorldDirection(toViewer).negate();
      const axis = op.lock && !op.lock.plane ? AX[op.lock.axis].clone() : toViewer.clone();
      let deg: number;
      if (typed !== null) deg = typed;
      else {
        const o = vp.toScreen(op.pos);
        const r = vp.dom.getBoundingClientRect();
        const s = new THREE.Vector2(op.startMouse.x - r.left, op.startMouse.y - r.top).sub(o);
        const m = new THREE.Vector2(mouse.current.x - r.left, mouse.current.y - r.top).sub(o);
        // y grows downward on screen, so a counter-clockwise drag has a negative atan2 change.
        let ang = -(Math.atan2(m.y, m.x) - Math.atan2(s.y, s.x));
        ang = Math.atan2(Math.sin(ang), Math.cos(ang));
        if (axis.dot(toViewer) < 0) ang = -ang;
        deg = THREE.MathUtils.radToDeg(ang);
        if (mods.current.shift) deg *= 0.1;
        if (mods.current.ctrl) deg = Math.round(deg / 5) * 5;
      }
      const q = new THREE.Quaternion().setFromAxisAngle(axis, THREE.MathUtils.degToRad(deg));
      c.quaternion.premultiply(q);
      op.value = deg;
      setHeader(`Rot: ${fmt(deg, 2)}°${lockName ? ` ${lang === "vi" ? "quanh" : "along"} ${lockName}` : ""}${numTxt}`);
    } else {
      let f: number;
      if (typed !== null) f = typed;
      else {
        const o = vp.toScreen(op.pos);
        const r = vp.dom.getBoundingClientRect();
        const s = new THREE.Vector2(op.startMouse.x - r.left, op.startMouse.y - r.top).distanceTo(o);
        const m = new THREE.Vector2(mouse.current.x - r.left, mouse.current.y - r.top).distanceTo(o);
        f = m / Math.max(1, s);
        if (mods.current.shift) f = 1 + (f - 1) * 0.1;
        if (mods.current.ctrl) f = Math.round(f * 10) / 10;
      }
      const k = new THREE.Vector3(f, f, f);
      if (op.lock && !op.lock.plane) k.set(1, 1, 1).setComponent("xyz".indexOf(op.lock.axis), f);
      if (op.lock?.plane) k.setComponent("xyz".indexOf(op.lock.axis), 1);
      c.scale.multiply(k);
      op.value = f;
      setHeader(`Scale: ${fmt(k.x)}  ${fmt(k.y)}  ${fmt(k.z)}${lockName ? ` ${lang === "vi" ? "theo" : "along"} ${lockName}` : ""}${numTxt}`);
    }
    vp.render();
  }, [lang]);

  const end = useCallback(
    (confirm: boolean, silent = false) => {
      const op = opRef.current;
      const vp = vpRef.current;
      const c = cubeRef.current;
      if (!op || !vp || !c) return;
      if (!confirm) {
        c.position.copy(op.pos);
        c.quaternion.copy(op.quat);
        c.scale.copy(op.scale);
        if (!silent) mark("cancel");
      } else {
        const near = (a: number, b: number) => Math.abs(a - b) < 0.011;
        if (op.mode === "G") {
          if (op.value > 0.01) mark("move");
          if (op.lock && !op.lock.plane && op.lock.axis === "x" && near(Math.abs(op.delta.x), 2)) mark("moveX2");
          if (op.lock?.plane && op.lock.axis === "z" && op.value > 0.01) mark("plane");
        } else if (op.mode === "R") {
          if (op.lock && !op.lock.plane && op.lock.axis === "z" && near(Math.abs(op.value), 45)) mark("rotZ45");
        } else if (!op.lock && near(op.value, 0.5)) mark("scale05");
      }
      opRef.current = null;
      showLock(null, op.pos);
      vp.setNavEnabled(true);
      vp.render();
      setHeader("");
      setStatus("");
      syncTf();
    },
    [mark, showLock, syncTf],
  );

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const vp = createViewport(el);
    vpRef.current = vp;
    const cube = makeCube(2);
    cube.mesh.position.set(0, 0, 1);
    vp.scene.add(cube.mesh);
    cubeRef.current = cube.mesh;
    // Local axes arrows so rotation is easy to see.
    for (const [k, v] of Object.entries(AX) as [Axis, THREE.Vector3][]) {
      const arrow = new THREE.ArrowHelper(v, new THREE.Vector3(), 1.7, AXIS_COLORS[k], 0.25, 0.14);
      cube.mesh.add(arrow);
    }
    const lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-60, 0, 0), new THREE.Vector3(60, 0, 0)]);
    const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: AXIS_COLORS.x }));
    line.visible = false;
    vp.scene.add(line);
    lineRef.current = line;
    vp.render();

    const onMove = (e: PointerEvent) => {
      mouse.current.set(e.clientX, e.clientY);
      mods.current = { ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey };
      if (opRef.current) apply();
    };
    const onDown = (e: PointerEvent) => {
      if (!opRef.current) return;
      if (e.button === 0) end(true);
      else if (e.button === 2) end(false);
    };
    vp.dom.addEventListener("pointermove", onMove);
    vp.dom.addEventListener("pointerdown", onDown);
    const r = vp.dom.getBoundingClientRect();
    mouse.current.set(r.left + r.width * 0.75, r.top + r.height * 0.4);
    return () => {
      vp.dom.removeEventListener("pointermove", onMove);
      vp.dom.removeEventListener("pointerdown", onDown);
      vp.dispose();
      vpRef.current = null;
    };
  }, [apply, end]);

  const start = (mode: Mode) => {
    const c = cubeRef.current;
    const vp = vpRef.current;
    if (!c || !vp) return;
    if (opRef.current) end(false, true);
    opRef.current = {
      mode,
      lock: null,
      num: "",
      startMouse: mouse.current.clone(),
      pos: c.position.clone(),
      quat: c.quaternion.clone(),
      scale: c.scale.clone(),
      value: 0,
      delta: new THREE.Vector3(),
    };
    vp.setNavEnabled(false);
    setStatus(hint);
    apply();
  };

  const clear = (mode: Mode) => {
    const c = cubeRef.current;
    if (!c) return;
    if (mode === "G") c.position.set(0, 0, 0);
    if (mode === "R") c.quaternion.identity();
    if (mode === "S") c.scale.set(1, 1, 1);
    mark("clear");
    vpRef.current?.render();
    syncTf();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const k = e.code.startsWith("Key") ? e.code.slice(3).toLowerCase() : e.key.toLowerCase();
    const op = opRef.current;
    mods.current = { ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey };
    if (!op) {
      if ((k === "g" || k === "r" || k === "s") && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        if (e.altKey) clear(k.toUpperCase() as Mode);
        else start(k.toUpperCase() as Mode);
        return;
      }
      const a = numpadAction(e.nativeEvent);
      const vp = vpRef.current;
      if (a && vp) {
        e.preventDefault();
        if (a === "ortho") vp.toggleOrtho();
        else if (a === "frame" && cubeRef.current) vp.frame(new THREE.Box3().setFromObject(cubeRef.current));
        else if (a === "home") vp.reset();
        else if (a === "front" || a === "back" || a === "right" || a === "left" || a === "top" || a === "bottom") vp.setView(a);
      }
      return;
    }
    e.preventDefault();
    if (k === "escape") return end(false);
    if (k === "enter") return end(true);
    if (k === "x" || k === "y" || k === "z") {
      const plane = e.shiftKey;
      op.lock = op.lock && op.lock.axis === k && op.lock.plane === plane ? null : { axis: k, plane };
      if (op.mode === "R" && plane) op.lock = { axis: k, plane: false };
      showLock(op.lock, op.pos);
      return apply();
    }
    if (k === "g" || k === "r" || k === "s") {
      // Switch operation like Blender does.
      const keep = { ...op };
      end(false, true);
      start(k.toUpperCase() as Mode);
      if (opRef.current) opRef.current.startMouse = keep.startMouse;
      return;
    }
    if (/^[0-9]$/.test(e.key) || e.key === "." || e.key === ",") {
      op.num += e.key === "," ? "." : e.key;
      return apply();
    }
    if (e.key === "-") {
      op.num = op.num.startsWith("-") ? op.num.slice(1) : "-" + op.num;
      return apply();
    }
    if (e.key === "Backspace") {
      op.num = op.num.slice(0, -1);
      return apply();
    }
  };

  const onKeyUp = () => {
    if (opRef.current) apply();
  };

  const reset = () => {
    if (opRef.current) end(false, true);
    const c = cubeRef.current;
    if (c) {
      c.position.set(0, 0, 1);
      c.quaternion.identity();
      c.scale.set(1, 1, 1);
    }
    vpRef.current?.reset();
    vpRef.current?.render();
    setDone(new Set());
    syncTf();
  };

  return (
    <div onKeyUp={onKeyUp}>
      <Shell
        ref={host}
        lang={lang}
        title={{ vi: "Thử G, R, S và khóa trục", en: "Try G, R, S and axis locking" }}
        intro={
          lang === "vi" ? (
            <>
              Bấm vào khung, rồi gõ <Kbd>G</Kbd> (di chuyển), <Kbd>R</Kbd> (xoay) hoặc <Kbd>S</Kbd> (co giãn) và rê chuột. Trong lúc đó bấm <Kbd>X</Kbd>, <Kbd>Y</Kbd>, <Kbd>Z</Kbd> để khóa trục, gõ số để nhập chính xác, <Kbd>Enter</Kbd> hoặc <Kbd>LMB</Kbd> để xác nhận. Kéo <Kbd>MMB</Kbd> để xoay góc nhìn.
            </>
          ) : (
            <>
              Click the view, then type <Kbd>G</Kbd> (move), <Kbd>R</Kbd> (rotate) or <Kbd>S</Kbd> (scale) and move the mouse. Meanwhile press <Kbd>X</Kbd>, <Kbd>Y</Kbd>, <Kbd>Z</Kbd> to lock an axis, type a number for precision, <Kbd>Enter</Kbd> or <Kbd>LMB</Kbd> to confirm. Drag <Kbd>MMB</Kbd> to orbit the view.
            </>
          )
        }
        tasks={TASKS}
        done={done}
        hud={header || undefined}
        status={
          status || (
            <span>
              Location {tf.loc.join(", ")} · Rotation {tf.rot.join("°, ")}° · Scale {tf.scl.join(", ")}
            </span>
          )
        }
        onReset={reset}
        onKeyDown={onKeyDown}
        controls={
          <>
            <SmallButton onClick={() => { host.current?.focus(); start("G"); }}>G</SmallButton>
            <SmallButton onClick={() => { host.current?.focus(); start("R"); }}>R</SmallButton>
            <SmallButton onClick={() => { host.current?.focus(); start("S"); }}>S</SmallButton>
          </>
        }
      />
    </div>
  );
}
