import * as THREE from "three";

/**
 * A tiny Blender-like 3D Viewport for lesson sandboxes.
 * Z is up, the floor grid shows the red X and green Y axes, and the camera
 * orbits as a turntable around a target point, the way Blender's default does.
 */

export type NavAction =
  | "orbit"
  | "pan"
  | "zoom"
  | "front"
  | "back"
  | "right"
  | "left"
  | "top"
  | "bottom"
  | "ortho"
  | "persp"
  | "frame"
  | "home";

export interface Viewport {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  camera: () => THREE.Camera;
  dom: HTMLCanvasElement;
  /** World point under a client pixel, on the plane through `origin` facing the view. */
  pointOnViewPlane: (clientX: number, clientY: number, origin: THREE.Vector3) => THREE.Vector3 | null;
  /** Project a world point to canvas pixels. */
  toScreen: (p: THREE.Vector3) => THREE.Vector2;
  setView: (v: "front" | "back" | "right" | "left" | "top" | "bottom") => void;
  toggleOrtho: () => void;
  frame: (box: THREE.Box3) => void;
  reset: () => void;
  isOrtho: () => boolean;
  /** Enable or disable mouse navigation (e.g. while a modal transform runs). */
  setNavEnabled: (on: boolean) => void;
  render: () => void;
  dispose: () => void;
}

export interface ViewportOptions {
  onNav?: (a: NavAction) => void;
  /** Also orbit with a left-button drag (for touch pads and phones). */
  leftDragOrbits?: boolean;
}

export const AXIS_COLORS = { x: 0xff3352, y: 0x8bdc00, z: 0x2890ff } as const;
export const SELECT_ACTIVE = 0xffaa40;

export function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function makeGrid(): THREE.Group {
  const g = new THREE.Group();
  const size = 20;
  const pts: number[] = [];
  for (let i = -size; i <= size; i++) {
    if (i === 0) continue;
    pts.push(i, -size, 0, i, size, 0, -size, i, 0, size, i, 0);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  g.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x555555, transparent: true, opacity: 0.55 })));
  const axis = (a: [number, number, number, number, number, number], c: number) => {
    const ge = new THREE.BufferGeometry();
    ge.setAttribute("position", new THREE.Float32BufferAttribute(a, 3));
    return new THREE.LineSegments(ge, new THREE.LineBasicMaterial({ color: c }));
  };
  g.add(axis([-size, 0, 0, size, 0, 0], AXIS_COLORS.x));
  g.add(axis([0, -size, 0, 0, size, 0], AXIS_COLORS.y));
  return g;
}

export function createViewport(container: HTMLElement, opts: ViewportOptions = {}): Viewport {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x3d3d3d);
  const dom = renderer.domElement;
  dom.style.display = "block";
  dom.style.width = "100%";
  dom.style.height = "100%";
  dom.style.touchAction = "none";
  container.appendChild(dom);

  const scene = new THREE.Scene();
  scene.add(makeGrid());
  scene.add(new THREE.HemisphereLight(0xffffff, 0x404040, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8);
  sun.position.set(4, -3, 8);
  scene.add(sun);

  const persp = new THREE.PerspectiveCamera(50, 1, 0.05, 500);
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, -500, 500);
  for (const c of [persp, ortho]) c.up.set(0, 0, 1);

  // Turntable orbit state (Blender default view looks from front-right, above).
  const START = { yaw: THREE.MathUtils.degToRad(-50), pitch: THREE.MathUtils.degToRad(26), dist: 11, target: new THREE.Vector3(0, 0, 0.6) };
  let yaw = START.yaw;
  let pitch = START.pitch;
  let dist = START.dist;
  const target = START.target.clone();
  let useOrtho = false;
  let navOn = true;
  let w = 1;
  let h = 1;

  const cam = () => (useOrtho ? ortho : persp);

  function update() {
    const cp = Math.cos(pitch);
    const offset = new THREE.Vector3(Math.sin(yaw) * cp, -Math.cos(yaw) * cp, Math.sin(pitch)).multiplyScalar(dist);
    for (const c of [persp, ortho]) {
      c.position.copy(target).add(offset);
      c.lookAt(target);
    }
    const half = dist * Math.tan(THREE.MathUtils.degToRad(persp.fov / 2));
    const aspect = w / h;
    ortho.left = -half * aspect;
    ortho.right = half * aspect;
    ortho.top = half;
    ortho.bottom = -half;
    persp.aspect = aspect;
    persp.updateProjectionMatrix();
    ortho.updateProjectionMatrix();
  }

  function render() {
    renderer.render(scene, cam());
  }

  function resize() {
    const r = container.getBoundingClientRect();
    w = Math.max(1, r.width);
    h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    update();
    render();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  // ---- Mouse navigation -------------------------------------------------
  let drag: null | { mode: "orbit" | "pan" | "zoom"; x: number; y: number } = null;

  function onPointerDown(e: PointerEvent) {
    if (!navOn) return;
    const mmb = e.button === 1;
    const lmbOrbit = opts.leftDragOrbits && e.button === 0;
    if (!mmb && !lmbOrbit) return;
    e.preventDefault();
    dom.setPointerCapture(e.pointerId);
    const mode = e.shiftKey ? "pan" : e.ctrlKey ? "zoom" : "orbit";
    drag = { mode, x: e.clientX, y: e.clientY };
  }
  function onPointerMove(e: PointerEvent) {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (drag.mode === "orbit") {
      yaw -= dx * 0.008;
      pitch = THREE.MathUtils.clamp(pitch + dy * 0.008, -1.55, 1.55);
      if (useOrtho && autoOrtho) setPersp(false);
    } else if (drag.mode === "pan") {
      const scale = (2 * dist * Math.tan(THREE.MathUtils.degToRad(persp.fov / 2))) / h;
      const c = cam();
      const right = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 0);
      const up = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 1);
      target.addScaledVector(right, -dx * scale).addScaledVector(up, dy * scale);
    } else {
      dist = THREE.MathUtils.clamp(dist * Math.exp(dy * 0.01), 1, 120);
    }
    update();
    render();
    opts.onNav?.(drag.mode);
  }
  function onPointerUp(e: PointerEvent) {
    if (drag && dom.hasPointerCapture(e.pointerId)) dom.releasePointerCapture(e.pointerId);
    drag = null;
  }
  function onWheel(e: WheelEvent) {
    if (!navOn) return;
    e.preventDefault();
    if (e.ctrlKey && !e.deltaMode && Math.abs(e.deltaY) < 50) {
      // trackpad pinch
      dist = THREE.MathUtils.clamp(dist * Math.exp(e.deltaY * 0.01), 1, 120);
    } else {
      dist = THREE.MathUtils.clamp(dist * (e.deltaY > 0 ? 1.12 : 1 / 1.12), 1, 120);
    }
    update();
    render();
    opts.onNav?.("zoom");
  }
  const blockMenu = (e: Event) => e.preventDefault();
  const blockMiddle = (e: MouseEvent) => e.button === 1 && e.preventDefault();
  dom.addEventListener("pointerdown", onPointerDown);
  dom.addEventListener("pointermove", onPointerMove);
  dom.addEventListener("pointerup", onPointerUp);
  dom.addEventListener("pointercancel", onPointerUp);
  dom.addEventListener("wheel", onWheel, { passive: false });
  dom.addEventListener("contextmenu", blockMenu);
  dom.addEventListener("mousedown", blockMiddle);
  dom.addEventListener("auxclick", blockMiddle);

  // Blender switches back to perspective when you orbit out of an auto-ortho preset view.
  let autoOrtho = false;
  function setPersp(ortho: boolean) {
    useOrtho = ortho;
    if (!ortho) autoOrtho = false;
  }

  const VIEWS: Record<"front" | "back" | "right" | "left" | "top" | "bottom", [number, number]> = {
    front: [0, 0],
    back: [Math.PI, 0],
    right: [Math.PI / 2, 0],
    left: [-Math.PI / 2, 0],
    top: [0, Math.PI / 2 - 1e-4],
    bottom: [0, -Math.PI / 2 + 1e-4],
  };

  const vp: Viewport = {
    scene,
    renderer,
    dom,
    camera: cam,
    pointOnViewPlane(cx, cy, origin) {
      const r = dom.getBoundingClientRect();
      const ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      const ray = new THREE.Raycaster();
      ray.setFromCamera(ndc, cam());
      const n = new THREE.Vector3();
      cam().getWorldDirection(n);
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, origin);
      return ray.ray.intersectPlane(plane, new THREE.Vector3());
    },
    toScreen(p) {
      const v = p.clone().project(cam());
      return new THREE.Vector2(((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h);
    },
    setView(v) {
      [yaw, pitch] = VIEWS[v];
      if (!useOrtho) {
        useOrtho = true;
        autoOrtho = true;
      }
      update();
      render();
      opts.onNav?.(v);
    },
    toggleOrtho() {
      useOrtho = !useOrtho;
      autoOrtho = false;
      update();
      render();
      opts.onNav?.(useOrtho ? "ortho" : "persp");
    },
    frame(box) {
      const c = box.getCenter(new THREE.Vector3());
      const r = box.getBoundingSphere(new THREE.Sphere()).radius;
      target.copy(c);
      dist = Math.max(2, (r / Math.tan(THREE.MathUtils.degToRad(persp.fov / 2))) * 1.15);
      update();
      render();
      opts.onNav?.("frame");
    },
    reset() {
      yaw = START.yaw;
      pitch = START.pitch;
      dist = START.dist;
      target.copy(START.target);
      useOrtho = false;
      autoOrtho = false;
      update();
      render();
    },
    isOrtho: () => useOrtho,
    setNavEnabled(on) {
      navOn = on;
      if (!on) drag = null;
    },
    render,
    dispose() {
      ro.disconnect();
      dom.removeEventListener("pointerdown", onPointerDown);
      dom.removeEventListener("pointermove", onPointerMove);
      dom.removeEventListener("pointerup", onPointerUp);
      dom.removeEventListener("pointercancel", onPointerUp);
      dom.removeEventListener("wheel", onWheel);
      dom.removeEventListener("contextmenu", blockMenu);
      dom.removeEventListener("mousedown", blockMiddle);
      dom.removeEventListener("auxclick", blockMiddle);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose?.();
      });
      renderer.dispose();
      dom.remove();
    },
  };
  resize();
  return vp;
}

/** Map a key event to a numpad view command, the way Blender's default keymap does. */
export function numpadAction(e: KeyboardEvent): NavAction | null {
  const ctrl = e.ctrlKey || e.metaKey;
  switch (e.code) {
    case "Numpad1":
      return ctrl ? "back" : "front";
    case "Numpad3":
      return ctrl ? "left" : "right";
    case "Numpad7":
      return ctrl ? "bottom" : "top";
    case "Numpad5":
      return "ortho";
    case "NumpadDecimal":
      return "frame";
    case "Home":
      return "home";
  }
  return null;
}

/** A gray Blender-like default cube with an outline that turns orange when selected. */
export function makeCube(size = 2): { mesh: THREE.Mesh; outline: THREE.LineSegments; setSelected: (s: boolean) => void } {
  const geo = new THREE.BoxGeometry(size, size, size);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xb4b4b4, roughness: 0.6 }));
  const outline = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: SELECT_ACTIVE }));
  mesh.add(outline);
  // Origin dot
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: SELECT_ACTIVE, depthTest: false }));
  dot.renderOrder = 10;
  mesh.add(dot);
  return {
    mesh,
    outline,
    setSelected(s) {
      outline.visible = s;
      dot.visible = s;
    },
  };
}
