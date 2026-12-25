"use client";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Pause, Play } from "lucide-react";
import type * as THREE from "three";
import { useHub } from "@/hub/context";
import { CannotDraw, Interactive, useOnScreen, useTasks, type Task } from "@/hub/sandbox";
import { FILM, useShade, type Uniforms } from "@/hub/shade";
import { clear, useStage, type Stage } from "@/hub/stage";
import type { PolyMesh } from "@/lib/sandbox/subdiv";
import { edgeFaces, triangles, type Edge, type V3 } from "@/lib/sandbox/mesh";

/** What the lesson interactives of TabTab share: parameters with reset, the frame, and a declarative 3D view. */
export const RED = 0xff5566, GREEN = 0x8bdc3a, BLUE = 0x4b9dff, ORANGE = 0xffa040, CLAY = 0xb9bfca, WHITE = 0xffffff, DARK = 0x1b1f28;

export function useParams<S extends object>(start: S) {
  const [p, setP] = useState(start);
  return { p, set: (x: Partial<S> | ((o: S) => Partial<S>)) => setP((o) => ({ ...o, ...(typeof x === "function" ? x(o) : x) })), start: () => setP(start) };
}

export function Frame({ title, note, tasks, params, about, onReset, children }: { title: string; note: string; tasks: Task[]; params: { p: object; start: () => void }; about?: string; onReset?: () => void; children: ReactNode }) {
  const { tr } = useHub();
  const { items, reset } = useTasks(tasks);
  return (
    <Interactive
      title={title}
      note={note}
      tasks={items}
      state={Object.entries(params.p).map(([k, v]) => `${k} ${typeof v === "object" ? JSON.stringify(v)?.slice(0, 120) : v}`).join(", ")}
      about={about ?? tr("Kéo chuột trên hình để xoay. Mô phỏng khái niệm, không phải Blender.", "Drag the picture to turn it. A concept simulation, not Blender.")}
      onReset={() => { params.start(); onReset?.(); reset(); }}
    >
      {children}
    </Interactive>
  );
}

/** Controls under the picture. */
export const Controls = ({ children }: { children: ReactNode }) => <div className="grid gap-x-8 gap-y-4 p-4 sm:grid-cols-2">{children}</div>;
export function Button({ children, onClick, on, disabled }: { children: ReactNode; onClick: () => void; on?: boolean; disabled?: boolean }) {
  return (
    <button type="button" aria-pressed={on} disabled={disabled} onClick={onClick} className={`min-h-10 rounded-hub border px-3 text-[13px] disabled:opacity-40 ${on ? "border-hub-accent bg-hub-accent-soft font-semibold" : "border-hub-line hover:border-hub-line2"}`}>
      {children}
    </button>
  );
}
export function Row({ label, children }: { label: string; children: ReactNode }) {
  return <div role="group" aria-label={label}><div className="text-sm font-semibold">{label}</div><div className="mt-1 flex flex-wrap gap-1">{children}</div></div>;
}
/** One on/off setting. */
export function Check({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="size-5 accent-hub-accent" />
      <span><b className="font-semibold">{label}</b> {hint && <span className="text-hub-muted">{hint}</span>}</span>
    </label>
  );
}

/** One thing in the 3D view. Coordinates are Blender's (Z up). */
export interface Part {
  mesh?: PolyMesh;
  /** one color, or a color per face; null hides the face */
  color?: number | ((face: number) => number | null);
  opacity?: number;
  /** faces meeting at less than this angle (degrees) are shaded smooth */
  smooth?: number;
  /** draw the mesh's edges, in this color */
  wire?: number | null;
  /** texture coordinates of a face's corner, used with `map` */
  uv?: (face: number, corner: number) => [number, number];
  /** a picture for the faces; `key` names it, so it is only uploaded once */
  map?: { key: string; draw: () => HTMLCanvasElement; wrap?: "repeat" | "extend" | "mirror" };
  /** clicking a face reports this name */
  pick?: string;
  lines?: [V3, V3][];
  /** radius; lines become tubes, which stay visible when selected */
  thick?: number;
  arrow?: [V3, V3];
  dots?: V3[];
  size?: number;
  text?: string;
  at?: V3;
  /** draw over everything else */
  front?: boolean;
  unlit?: boolean;
}
export type Pick = (name: string, face: number, at: V3) => void;

const up = ([x, y, z]: V3): V3 => [x, z, -y];
type Textures = Map<string, THREE.Texture>;
function build({ T }: Stage, root: THREE.Group, parts: Part[], textures: Textures) {
  const picture = ({ key, draw, wrap = "repeat" }: NonNullable<Part["map"]>) => {
    const id = `${key} ${wrap}`;
    if (!textures.has(id)) {
      const t = new T.CanvasTexture(draw());
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 8;
      t.wrapS = t.wrapT = { repeat: T.RepeatWrapping, extend: T.ClampToEdgeWrapping, mirror: T.MirroredRepeatWrapping }[wrap];
      textures.set(id, t);
    }
    return textures.get(id)!;
  };
  const place = (o: THREE.Object3D, p: Part) => { if (p.front) o.renderOrder = 5; root.add(o); return o; };
  for (const p of parts) {
    const one = typeof p.color === "number" ? p.color : CLAY;
    // Transparent things are drawn last, so whatever goes in front must be among them.
    const flat = { color: one, transparent: p.opacity !== undefined || !!p.front, opacity: p.opacity ?? 1, depthTest: !p.front };
    if (p.mesh) {
      const t = triangles(p.mesh, p.smooth);
      const colorOf = typeof p.color === "function" ? p.color : null;
      const keep = colorOf ? p.mesh.faces.map((_, i) => colorOf(i)) : null;
      const pos: number[] = [], nor: number[] = [], col: number[] = [], uvs: number[] = [], faceOf: number[] = [];
      const c = new T.Color();
      for (let i = 0; i < t.faceOf.length; i++) {
        const hex = keep ? keep[t.faceOf[i]] : one;
        if (hex === null) continue;
        pos.push(t.position[i * 3], t.position[i * 3 + 1], t.position[i * 3 + 2]);
        nor.push(t.normal[i * 3], t.normal[i * 3 + 1], t.normal[i * 3 + 2]);
        if (keep) col.push(...c.setHex(hex).toArray());
        if (p.uv) uvs.push(...p.uv(t.faceOf[i], t.cornerOf[i]));
        if (i % 3 === 0) faceOf.push(t.faceOf[i]);
      }
      const g = new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(pos, 3)).setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
      if (keep) g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
      if (p.uv) g.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
      const look = { ...flat, color: keep ? WHITE : one, vertexColors: !!keep, side: T.DoubleSide, depthWrite: p.opacity === undefined, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, map: p.map ? picture(p.map) : null };
      const mesh = place(new T.Mesh(g, p.unlit ? new T.MeshBasicMaterial(look) : new T.MeshStandardMaterial({ ...look, roughness: 0.6 })), p);
      if (p.pick) mesh.userData = { pick: p.pick, faceOf };
      if (p.wire !== null) {
        const v = p.mesh.verts;
        const seg = [...edgeFaces(p.mesh).entries()].filter(([, f]) => !keep || f.some((i) => keep[i] !== null)).flatMap(([k]) => k.split("_").flatMap((i) => v[+i]));
        place(new T.LineSegments(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(seg, 3)), new T.LineBasicMaterial({ color: p.wire ?? DARK, transparent: true, opacity: p.opacity ?? 0.7 })), p);
      }
    }
    if (p.lines && !p.thick) place(new T.LineSegments(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(p.lines.flat(2), 3)), new T.LineBasicMaterial(flat)), p);
    const rod = (a: V3, b: V3, r: number, cone = false) => {
      const [from, to] = [new T.Vector3(...a), new T.Vector3(...b)];
      const m = new T.Mesh(cone ? new T.ConeGeometry(r, from.distanceTo(to), 14) : new T.CylinderGeometry(r, r, from.distanceTo(to), 8), new T.MeshBasicMaterial(flat));
      m.position.copy(from).lerp(to, 0.5);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize());
      place(m, p);
    };
    if (p.lines && p.thick) for (const [a, b] of p.lines) rod(a, b, p.thick);
    if (p.arrow) {
      const [a, b] = p.arrow;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const k = Math.max(0.05, 1 - 0.22 / (l || 1));
      const mid = a.map((x, i) => x + (b[i] - x) * k) as V3;
      if (l > 0.02) { rod(a, mid, p.thick ?? 0.025); rod(mid, b, (p.thick ?? 0.025) * 3.4, true); }
    }
    if (p.dots) place(new T.Points(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(p.dots.flat(), 3)), new T.PointsMaterial({ ...flat, size: p.size ?? 8, sizeAttenuation: false })), p);
    if (p.text && p.at) {
      const cv = document.createElement("canvas");
      const g = cv.getContext("2d")!;
      const font = "600 44px system-ui, sans-serif";
      g.font = font;
      cv.width = Math.ceil(g.measureText(p.text).width) + 24;
      cv.height = 64;
      g.font = font;
      g.lineJoin = "round";
      g.lineWidth = 10;
      g.strokeStyle = "#12151c";
      g.strokeText(p.text, 12, 48);
      g.fillStyle = `#${(typeof p.color === "number" ? p.color : WHITE).toString(16).padStart(6, "0")}`;
      g.fillText(p.text, 12, 48);
      const map = new T.CanvasTexture(cv);
      map.colorSpace = T.SRGBColorSpace;
      const s = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false }));
      s.position.set(...p.at);
      s.scale.set(((p.size ?? 0.34) * cv.width) / 64, p.size ?? 0.34, 1);
      s.renderOrder = 9;
      root.add(s);
    }
  }
}

/** Draws `parts`. `camera` and `target` are Blender coordinates. */
export function View3D({ parts, camera = [3.6, -5.6, 3.6], target = [0, 0, 0.5], fov = 34, floor = 0, label, onPick, tall }: { parts: Part[]; camera?: V3; target?: V3; fov?: number; floor?: number | null; label: string; onPick?: Pick; tall?: boolean }) {
  const pick = useRef(onPick);
  pick.current = onPick;
  const down = useRef<[number, number]>([0, 0]);
  const root = useRef<THREE.Group | null>(null);
  const { box, stage, failed } = useStage<Part[]>({ camera: up(camera), target: up(target), fov, floor }, (s) => {
    const group = new s.T.Group();
    group.rotation.x = -Math.PI / 2;
    s.scene.add(group);
    root.current = group;
    const textures: Textures = new Map();
    return (list) => {
      group.traverse((o) => { if (o.type === "Sprite") (o as THREE.Sprite).material.map?.dispose(); });
      clear(group);
      build(s, group, list, textures);
    };
  }, parts);
  const click = (e: React.PointerEvent) => {
    const s = stage.current;
    if (!s || !root.current || !pick.current || Math.hypot(e.clientX - down.current[0], e.clientY - down.current[1]) > 5) return;
    const r = s.canvas.getBoundingClientRect();
    const ray = new s.T.Raycaster();
    ray.setFromCamera(new s.T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), s.cam);
    const hit = ray.intersectObjects(root.current.children.filter((o) => o.userData.pick))[0];
    if (hit) { const q = root.current.worldToLocal(hit.point.clone()); pick.current(hit.object.userData.pick, hit.object.userData.faceOf[hit.faceIndex!], [q.x, q.y, q.z]); }
  };
  return (
    <div className={`relative bg-[#12151c] ${tall ? "h-[320px] sm:h-[430px]" : "h-[280px] sm:h-[380px]"}`} onPointerDown={(e) => { down.current = [e.clientX, e.clientY]; }} onPointerUp={click}>
      <div ref={box} role="img" aria-label={label} className={`absolute inset-0 overflow-hidden ${onPick ? "cursor-pointer" : "cursor-grab"}`} />
      <CannotDraw show={failed} />
    </div>
  );
}

/** Position lines of mesh edges, for highlighting. */
export const segments = (m: PolyMesh, edges: Edge[]): [V3, V3][] => edges.map(([a, b]) => [m.verts[a], m.verts[b]]);
/** The three world axes as colored arrows. */
export const axes = (at: V3 = [0, 0, 0], size = 1, dirs: [V3, V3, V3] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], front = true): Part[] =>
  dirs.map((d, i) => ({ arrow: [at, [at[0] + d[0] * size, at[1] + d[1] * size, at[2] + d[2] * size]], color: [RED, GREEN, BLUE][i], front }));

/** GLSL: `ray` turns a pixel into a camera ray for `ShadeView`. Y is up. */
export const RAY = `uniform float yaw,pitch;
void ray(vec2 frag,float far,float lens,vec3 at,out vec3 o,out vec3 d){vec2 q=(frag-.5*R)/R.y;q*=max(1.,1.25*R.y/R.x);o=at+far*vec3(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch));vec3 f=normalize(at-o),x=normalize(cross(f,vec3(0.,1.,0.))),y=cross(x,f);d=normalize(f*lens+q.x*x+q.y*y);}
`;
/** A fragment shader that can be turned by dragging or with the arrow keys. */
export function ShadeView({ shader, uniforms, label, frames = 24, yaw = 0.5, pitch = 0.45, tone = FILM }: { shader: string; uniforms: Uniforms; label: string; frames?: number; yaw?: number; pitch?: number; tone?: string }) {
  const [turn, setTurn] = useState([yaw, pitch]);
  const last = useRef<[number, number] | null>(null);
  const { canvas, failed } = useShade(shader, { ...uniforms, yaw: turn[0], pitch: turn[1] }, tone, frames);
  const by = (x: number, y: number) => setTurn(([a, b]) => [a - x, Math.max(0.05, Math.min(1.45, b + y))]);
  const key = (e: React.KeyboardEvent) => {
    const step = ({ ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] } as Record<string, [number, number]>)[e.key];
    if (step) { e.preventDefault(); by(...step); }
  };
  return (
    <div className="relative h-[280px] bg-[#12151c] sm:h-[380px]">
      <canvas ref={canvas} tabIndex={0} role="img" aria-label={label} onKeyDown={key} onPointerDown={(e) => { last.current = [e.clientX, e.clientY]; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { if (last.current) { by((e.clientX - last.current[0]) * 0.008, (e.clientY - last.current[1]) * 0.008); last.current = [e.clientX, e.clientY]; } }} onPointerUp={() => { last.current = null; }} onPointerCancel={() => { last.current = null; }} className="absolute inset-0 h-full w-full cursor-grab touch-pan-y" />
      <CannotDraw show={failed} />
    </div>
  );
}

/** A draggable, keyboard-friendly handle inside an SVG whose user units are given by `viewBox`. */
export function Knob({ at, onMove, label, color = "#ffa040", size = 7, square, step = 0.1, onPick }: { at: [number, number]; onMove: (to: [number, number]) => void; label: string; color?: string; size?: number; square?: boolean; step?: number; onPick?: () => void }) {
  const held = useRef(false);
  const move = (e: React.PointerEvent<SVGGElement>) => {
    if (!held.current) return;
    const svg = e.currentTarget.ownerSVGElement!;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
    onMove([p.x, p.y]);
  };
  const key = (e: React.KeyboardEvent) => {
    const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (d) { e.preventDefault(); onMove([at[0] + d[0] * step, at[1] + d[1] * step]); }
  };
  return (
    <g role="button" tabIndex={0} aria-label={label} transform={`translate(${at[0]} ${at[1]})`} className="cursor-grab outline-none [&:focus-visible>.halo]:opacity-60" style={{ touchAction: "none" }} onKeyDown={key} onFocus={onPick} onPointerDown={(e) => { held.current = true; e.currentTarget.setPointerCapture(e.pointerId); onPick?.(); }} onPointerMove={move} onPointerUp={() => { held.current = false; }} onPointerCancel={() => { held.current = false; }}>
      <circle className="halo" r={size * 2.2} fill={color} opacity={0.001} />
      {square ? <rect x={-size} y={-size} width={size * 2} height={size * 2} fill={color} stroke="#12151c" strokeWidth={size * 0.25} /> : <circle r={size} fill={color} stroke="#12151c" strokeWidth={size * 0.25} />}
    </g>
  );
}

/** Calls `step` about 24 times a second while playing and on screen. */
export function useSteps(ref: RefObject<Element | null>, playing: boolean, step: () => void) {
  const visible = useOnScreen(ref);
  const latest = useRef(step);
  latest.current = step;
  useEffect(() => {
    if (!playing || !visible) return;
    let last = 0;
    let id = requestAnimationFrame(function tick(ms) {
      if (ms - last > 38) { last = ms; latest.current(); }
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [ref, playing, visible]);
}
/** Whether a simulation may start by itself. */
export const calm = () => typeof matchMedia === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches;
export function PlayButton({ playing, onClick }: { playing: boolean; onClick: () => void }) {
  const { tr } = useHub();
  return <button type="button" onClick={onClick} className="inline-flex min-h-10 items-center gap-2 rounded-hub bg-hub-accent px-4 text-sm font-semibold text-hub-on-accent">{playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}{playing ? tr("Dừng", "Stop") : tr("Chạy", "Play")}</button>;
}
/** A chain of nodes above or below the picture. `on` marks the active ones. */
export function Nodes({ items }: { items: (readonly [string, boolean?])[] }) {
  return <div aria-hidden className="flex flex-wrap items-center gap-y-2 border-t border-hub-line bg-[#171b24] px-4 py-3 text-[12px] font-semibold text-white sm:text-[13px]">{items.map(([t, on], i) => <span key={t} className="flex items-center">{i > 0 && <span className="w-3 border-t-2 border-[#00d6a3] sm:w-6" />}<span className={`rounded-hub border px-2.5 py-1.5 ${on ? "border-[#ffa040] bg-[#5a3a12]" : "border-white/25 bg-[#262c39]"}`}>{t}</span></span>)}</div>;
}

/** A playhead that loops over frames 0 to `length`, and rests while its box is off screen. */
export function usePlayhead(length: number, fps = 24) {
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(box);
  const now = useRef(0);
  now.current = frame;
  useEffect(() => {
    if (!playing || !visible) return;
    const began = performance.now() - (now.current % length) * (1000 / fps);
    let id = requestAnimationFrame(function step(ms) {
      setFrame((Math.max(0, ms - began) * (fps / 1000)) % length);
      id = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(id);
  }, [playing, visible, length, fps]);
  return { frame: Math.min(frame, length), length, playing, box, toggle: () => setPlaying((v) => !v), seek: (f: number) => { setPlaying(false); setFrame(f); }, reset: () => { setPlaying(false); setFrame(0); } };
}
/** Play button and frame slider. `keys` marks the frames that hold keyframes. */
export function Timeline({ head, keys = [], first = 1 }: { head: ReturnType<typeof usePlayhead>; keys?: number[]; first?: number }) {
  const { tr } = useHub();
  return (
    <div ref={head.box} className="flex items-center gap-3 border-t border-hub-line px-4 py-2">
      <button type="button" onClick={head.toggle} aria-label={head.playing ? tr("Dừng", "Pause") : tr("Phát", "Play")} className="grid size-11 shrink-0 place-items-center rounded-hub border border-hub-line hover:border-hub-line2">{head.playing ? <Pause size={18} /> : <Play size={18} />}</button>
      <div className="relative min-w-0 flex-1 pt-2">
        {keys.map((k, i) => <span key={i} aria-hidden className="absolute top-0 size-2 -translate-x-1/2 rotate-45 bg-hub-accent" style={{ left: `calc(${(k / head.length) * 100}% + ${8 - (k / head.length) * 16}px)` }} />)}
        <input type="range" aria-label={tr("Khung hiện tại", "Current Frame")} min={0} max={head.length} step={1} value={Math.floor(head.frame)} onChange={(e) => head.seek(+e.target.value)} className="block h-8 w-full accent-hub-accent" />
      </div>
      <span className="w-10 shrink-0 text-right font-mono text-sm">{Math.floor(head.frame) + first}</span>
    </div>
  );
}
