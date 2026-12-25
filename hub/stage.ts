"use client";
import { useEffect, useRef, useState } from "react";
import type * as THREE from "three";

/** A small Three.js scene: lights, floor grid, drag to orbit, redrawn only when something changes. Y is up. */
export interface StageView {
  camera: [number, number, number];
  target?: [number, number, number];
  fov?: number;
  /** height of the floor grid, or null for no grid */
  floor?: number | null;
}

async function makeStage(el: HTMLElement, { camera, target = [0, 0, 0], fov = 32, floor = 0 }: StageView) {
  const [T, { OrbitControls }] = await Promise.all([import("three"), import("three/examples/jsm/controls/OrbitControls.js")]);
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.domElement.style.display = "block";
  el.appendChild(renderer.domElement);
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(fov, 1, 0.05, 500);
  cam.position.set(...camera);
  scene.add(new T.HemisphereLight(0xdfe8ff, 0x20242e, 1.6));
  const sun = new T.DirectionalLight(0xffffff, 2.4);
  sun.position.set(3, 7, 5);
  scene.add(sun);
  if (floor !== null) {
    const grid = new T.GridHelper(12, 24, 0x4a5468, 0x2b3140);
    grid.position.y = floor;
    scene.add(grid);
  }
  const render = () => renderer.render(scene, cam);
  const orbit = new OrbitControls(cam, renderer.domElement);
  orbit.enableZoom = orbit.enablePan = false;
  orbit.maxPolarAngle = 1.6;
  orbit.target.set(...target);
  orbit.update();
  orbit.addEventListener("change", render);
  // OrbitControls blocks page scrolling on touch screens; vertical swipes should still scroll the lesson.
  renderer.domElement.style.touchAction = "pan-y";
  const resize = new ResizeObserver(() => {
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    cam.aspect = w / h;
    // Keep the subject inside narrow views.
    cam.fov = (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * Math.max(1, 1.3 / cam.aspect)) * 180) / Math.PI;
    cam.updateProjectionMatrix();
    render();
  });
  resize.observe(el);
  return {
    T,
    scene,
    cam,
    renderer,
    render,
    canvas: renderer.domElement,
    dispose() {
      resize.disconnect();
      orbit.dispose();
      clear(scene);
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
export type Stage = Awaited<ReturnType<typeof makeStage>>;

/** Frees and removes everything inside `root`. */
export function clear(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    for (const x of [m.material].flat()) x?.dispose();
  });
  root.clear();
}

/** Builds the scene once with `setup`, then calls the function it returns whenever `state` changes, and renders. */
export function useStage<S>(view: StageView, setup: (stage: Stage) => (state: S) => void, state: S) {
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const update = useRef<((state: S) => void) | null>(null);
  const current = useRef(state);
  current.current = state;
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let gone = false;
    makeStage(box.current!, view).then((s) => {
      if (gone) return s.dispose();
      stage.current = s;
      update.current = setup(s);
      update.current(current.current);
      s.render();
    }).catch(() => setFailed(true));
    return () => {
      gone = true;
      stage.current?.dispose();
      stage.current = update.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    update.current?.(state);
    stage.current?.render();
  }, [state]);
  return { box, stage, failed };
}
