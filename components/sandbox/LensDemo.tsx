"use client";
import { useEffect, useRef, useState } from "react";
import type * as THREE from "three";
import { useHub } from "@/hub/context";
import { CannotDraw, Facts, Interactive, Range, Seg, useTasks } from "@/hub/sandbox";

/** A thin-lens camera: the scene is drawn from many points on the lens and averaged. Scene units are centimeters. */
interface Lens {
  /** focal length in mm, for Blender's default 36 mm wide sensor */
  focal: number;
  stop: number;
  dof: boolean;
  /** focus follows the character (Focus Object) */
  follow: boolean;
  focus: number;
  /** move the camera so the character keeps its size */
  keep: boolean;
  distance: number;
}
const START: Lens = { focal: 50, stop: 8, dof: true, follow: true, focus: 400, keep: true, distance: 400 };
const STOPS = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16];
const COLUMNS = { count: 7, first: 160, gap: 260 };
const away = (p: Lens) => (p.keep ? p.focal * 8 : p.distance);

/** Nearest and farthest sharp distance in cm, allowing a 0.03 mm blur circle on the sensor. */
function sharpRange(focal: number, stop: number, focus: number) {
  const hyperfocal = (focal * focal) / (stop * 0.03) + focal;
  const s = focus * 10;
  return [(hyperfocal * s) / (hyperfocal + s - focal) / 10, s >= hyperfocal ? Infinity : (hyperfocal * s) / (hyperfocal - s + focal) / 10];
}

const PASSES = 72;
async function build(el: HTMLElement) {
  const T = await import("three");
  const renderer = new T.WebGLRenderer({ antialias: false });
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true;
  renderer.domElement.className = "block h-full w-full";
  el.appendChild(renderer.domElement);
  const scene = new T.Scene();
  const night = new T.Color(0.035, 0.05, 0.085);
  scene.background = night;
  scene.fog = new T.Fog(night, 900, 3600);
  scene.add(new T.HemisphereLight(0xbfd0ff, 0x30281f, 0.9));
  const sun = new T.DirectionalLight(0xfff0dc, 3);
  sun.position.set(-300, 420, 320);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -900, bottom: -900, right: 900, top: 900, far: 3000 });
  sun.shadow.normalBias = 3;
  scene.add(sun);
  const add = (g: THREE.BufferGeometry, color: number, x: number, y: number, z: number, roughness = 0.55) => {
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ color, roughness }));
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  add(new T.PlaneGeometry(9000, 9000), 0x59616f, 0, 0, 0, 0.9).rotation.x = -Math.PI / 2;
  // The character: a chess pawn, 1.6 m tall.
  const pawn = [[0, 0], [30, 0], [30, 8], [22, 16], [13, 40], [10, 90], [13, 108], [20, 114], [10, 120], [0, 121]].map(([x, y]) => new T.Vector2(x, y));
  add(new T.LatheGeometry(pawn, 48), 0xff8a4c, 0, 0, 0, 0.35);
  add(new T.SphereGeometry(21, 48, 32), 0xff8a4c, 0, 138, 0, 0.35);
  const column = new T.CylinderGeometry(20, 20, 300, 32);
  const cap = new T.BoxGeometry(60, 16, 60);
  const bulb = new T.SphereGeometry(5, 16, 12);
  for (let i = 0; i < COLUMNS.count; i++) {
    for (const side of [-1, 1]) {
      const z = -COLUMNS.first - i * COLUMNS.gap;
      add(column, 0xa9b4c8, side * 175, 150, z);
      add(cap, 0xa9b4c8, side * 175, 308, z);
      add(cap, 0xa9b4c8, side * 175, 8, z);
      // Brighter than white, so they spread into discs when out of focus.
      const lamp = new T.Mesh(bulb, new T.MeshBasicMaterial({ color: new T.Color(side > 0 ? 9 : 14, side > 0 ? 7 : 6, side > 0 ? 12 : 2.2), fog: false }));
      lamp.position.set(side * 125, 190 + (i % 3) * 22, z + 60);
      scene.add(lamp);
    }
  }
  const camera = new T.PerspectiveCamera(30, 16 / 9, 5, 12000);

  const half = { type: T.HalfFloatType };
  const single = new T.WebGLRenderTarget(4, 4, half);
  const sum = new T.WebGLRenderTarget(4, 4, { ...half, depthBuffer: false });
  const vertexShader = "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}";
  const flat = { vertexShader, depthTest: false, depthWrite: false };
  const accumulate = new T.ShaderMaterial({ ...flat, uniforms: { t: { value: single.texture } }, fragmentShader: "uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(t,u).rgb,1.);}", blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor });
  const show = new T.ShaderMaterial({ ...flat, uniforms: { t: { value: sum.texture }, k: { value: 1 } }, fragmentShader: "uniform sampler2D t;uniform float k;varying vec2 u;void main(){vec3 c=max(texture2D(t,u).rgb*k,0.);c=mix(12.92*c,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(min(c,1.),1.);}" });
  const quad = new T.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>(new T.PlaneGeometry(2, 2), accumulate);
  quad.frustumCulled = false;
  const screen = new T.Scene().add(quad);
  const flatCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  let frame = 0;
  let last = START;
  const draw = (p: Lens) => {
    last = p;
    cancelAnimationFrame(frame);
    const { width: w, height: h } = single;
    if (w < 8) return;
    const distance = away(p);
    const focus = p.follow ? distance : p.focus;
    const radius = p.dof ? p.focal / 10 / (2 * p.stop) : 0;
    camera.fov = (2 * Math.atan((36 * 9) / 16 / 2 / p.focal) * 180) / Math.PI;
    renderer.setRenderTarget(sum);
    renderer.setClearColor(0, 1);
    renderer.clear();
    let n = 0;
    const pass = () => {
      for (let j = 0; j < 6; j++, n++) {
        const r = radius * Math.sqrt((n + 0.5) / PASSES);
        const dx = r * Math.cos(n * 2.399963);
        const dy = r * Math.sin(n * 2.399963);
        camera.position.set(dx, 108 + dy, distance);
        camera.updateProjectionMatrix();
        // Shear the view so points at the focus distance stay put; add a sub-pixel shift for smooth edges.
        const e = camera.projectionMatrix.elements;
        e[8] += (-e[0] * dx) / focus + (((n * 0.754877) % 1) - 0.5) * (2 / w);
        e[9] += (-e[5] * dy) / focus + (((n * 0.56984) % 1) - 0.5) * (2 / h);
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
        renderer.setRenderTarget(single);
        renderer.clear();
        renderer.render(scene, camera);
        quad.material = accumulate;
        renderer.setRenderTarget(sum);
        renderer.render(screen, flatCamera);
      }
      quad.material = show;
      show.uniforms.k.value = 1 / n;
      renderer.setRenderTarget(null);
      renderer.render(screen, flatCamera);
      if (n < PASSES) frame = requestAnimationFrame(pass);
    };
    pass();
  };
  const resize = new ResizeObserver(() => {
    if (!el.clientWidth) return;
    const scale = Math.min(devicePixelRatio, 1.5);
    const w = Math.round(el.clientWidth * scale);
    const h = Math.round(el.clientHeight * scale);
    renderer.setSize(w, h, false);
    single.setSize(w, h);
    sum.setSize(w, h);
    draw(last);
  });
  resize.observe(el);
  return {
    draw,
    dispose() {
      resize.disconnect();
      cancelAnimationFrame(frame);
      single.dispose();
      sum.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

export default function LensDemo() {
  const { lang, tr } = useHub();
  const box = useRef<HTMLDivElement>(null);
  const live = useRef<Awaited<ReturnType<typeof build>> | null>(null);
  const [p, setP] = useState(START);
  const [failed, setFailed] = useState(false);
  const current = useRef(p);
  current.current = p;
  const set = (x: Partial<Lens>) => setP((o) => ({ ...o, ...x }));
  useEffect(() => {
    let gone = false;
    build(box.current!).then((x) => {
      if (gone) return x.dispose();
      live.current = x;
      x.draw(current.current);
    }).catch(() => setFailed(true));
    return () => {
      gone = true;
      live.current?.dispose();
      live.current = null;
    };
  }, []);
  useEffect(() => live.current?.draw(p), [p]);

  const distance = away(p);
  const focus = p.follow ? distance : p.focus;
  const [near, far] = sharpRange(p.focal, p.stop, focus);
  const sharp = !p.dof || (distance >= near && distance <= far);
  const meters = (cm: number) => (cm === Infinity ? "∞" : `${(cm / 100).toFixed(cm < 1000 ? 2 : 1).replace(".", lang === "vi" ? "," : ".")} m`);
  const view = (2 * Math.atan(18 / p.focal) * 180) / Math.PI;
  const { items, reset } = useTasks([
    { id: "tele", label: tr("Giữ nguyên cỡ nhân vật mà làm hàng cột như dồn sát lại sau lưng", "Keep the character the same size and make the columns crowd up behind it"), now: p.keep && p.focal >= 100 },
    { id: "blur", label: tr("Làm nền mờ hẳn trong khi nhân vật vẫn nét", "Blur the background strongly while the character stays sharp"), now: p.dof && p.stop <= 2 && sharp && p.focal >= 50 },
    { id: "rack", label: tr("Chuyển điểm nét ra hàng cột phía sau, để nhân vật mờ đi", "Move the focus to the columns behind, so the character goes soft"), now: p.dof && !p.follow && !sharp && focus >= distance + COLUMNS.first },
  ]);
  const note =
    !p.dof ? tr("Depth of Field đang tắt nên mọi thứ đều nét, dù F-Stop là bao nhiêu.", "Depth of Field is off, so everything is sharp whatever the F-Stop.")
      : !sharp ? tr("Nhân vật nằm ngoài vùng nét. Đưa Focus Distance về đúng khoảng cách tới nhân vật để lấy nét lại.", "The character is outside the sharp zone. Set Focus Distance back to the character's distance to refocus.")
        : p.keep && p.focal <= 28 ? tr("Tiêu cự ngắn và máy đứng sát: hàng cột trải dài, không gian sâu hút.", "A short focal length up close: the columns stretch away and the space feels deep.")
          : p.keep && p.focal >= 85 ? tr("Tiêu cự dài và máy lùi xa: hàng cột như dồn lại. Chính khoảng cách máy làm phối cảnh dẹt đi, không phải ống kính.", "A long focal length from far away: the columns crowd together. It is the distance that flattens perspective, not the lens itself.")
            : p.stop <= 2 ? tr("F-Stop nhỏ: vùng nét mỏng, đèn phía sau nở thành đốm tròn.", "Small F-Stop: a thin sharp zone, and the lights behind swell into discs.")
              : p.stop >= 8 ? tr("F-Stop lớn: gần như mọi thứ đều nét. Giảm F-Stop để tách nhân vật khỏi nền.", "Large F-Stop: nearly everything is sharp. Lower it to lift the character off the background.")
                : tr("Nhân vật nét, nền mờ vừa. Đổi tiêu cự và để ý hàng cột phía sau.", "The character is sharp and the background a little soft. Change the focal length and watch the columns.");
  const LIMIT = 1500;
  const x = (cm: number) => 24 + (Math.min(cm, LIMIT) / LIMIT) * 600;
  const spread = Math.tan((view / 2) * (Math.PI / 180)) * 600;
  return (
    <Interactive
      title={tr("Tiêu cự, F-Stop và vùng nét", "Focal length, F-Stop and the sharp zone")}
      note={note}
      tasks={items}
      state={`Focal Length ${p.focal} mm, F-Stop ${p.stop}, Depth of Field ${p.dof}, focus ${meters(focus)}, camera ${meters(distance)}`}
      about={tr("Tính theo công thức thấu kính mỏng với sensor rộng 36 mm. Mô phỏng khái niệm, không phải ảnh render của Blender.", "Uses the thin-lens formula with a 36 mm wide sensor. A concept simulation, not a Blender render.")}
      onReset={() => { setP(START); reset(); }}
    >
      <div className="relative aspect-video bg-[#12151c]">
        <div ref={box} role="img" aria-label={tr(`Ảnh chụp ở ${p.focal} mm, F-Stop ${p.stop}`, `Picture at ${p.focal} mm, F-Stop ${p.stop}`)} className="absolute inset-0 overflow-hidden" />
        <CannotDraw show={failed} />
      </div>
      <svg viewBox="0 0 640 100" className="block w-full bg-[#12151c]" role="img" aria-label={tr(`Nhìn từ trên: nét từ ${meters(near)} đến ${meters(far)}`, `From above: sharp from ${meters(near)} to ${meters(far)}`)}>
        {p.dof && <rect x={x(near)} width={Math.max(2, x(far) - x(near))} y="10" height="72" fill="#6ea0ff" opacity=".25" />}
        <path d={`M24 46L624 ${46 - spread}M24 46L624 ${46 + spread}`} stroke="#8992a6" strokeDasharray="4 4" />
        <rect x="8" y="39" width="16" height="14" rx="2" fill="#dfe5f2" />
        {p.dof && <line x1={x(focus)} x2={x(focus)} y1="6" y2="86" stroke="#6ea0ff" strokeWidth="2" />}
        <circle cx={x(distance)} cy="46" r="7" fill="#ff8a4c" />
        {Array.from({ length: COLUMNS.count }, (_, i) => distance + COLUMNS.first + i * COLUMNS.gap).filter((d) => d < LIMIT).flatMap((d) => [20, 72].map((y) => <circle key={`${d} ${y}`} cx={x(d)} cy={y} r="4" fill="#a9b4c8" />))}
        <text x="632" y="97" fontSize="13" textAnchor="end" fill="#aab3c5">{tr("nhìn từ trên xuống, dải xanh là vùng nét", "from above, the blue band is sharp")}</text>
      </svg>
      <Facts items={[[tr("Góc nhìn ngang", "Horizontal view"), `${view.toFixed(0)}°`], [tr("Máy cách nhân vật", "Camera to character"), meters(distance)], [tr("Vùng nét", "Sharp zone"), p.dof ? `${meters(near)} – ${meters(far)}` : tr("toàn cảnh", "everything")]]} />
      <div className="grid gap-x-8 gap-y-3 p-4 sm:grid-cols-2">
        <div className="space-y-3">
          <Range label="Focal Length" hint={tr("tiêu cự", "zoom of the lens")} value={p.focal} min={18} max={135} unit=" mm" onChange={(focal) => set({ focal })} />
          <Seg label={tr("Khi đổi tiêu cự", "When focal length changes")} options={[["1", tr("Dời máy, giữ cỡ nhân vật", "Move camera, keep size")], ["0", tr("Máy đứng yên", "Camera stays")]]} value={p.keep ? "1" : "0"} onChange={(v) => set({ keep: v === "1", distance })} />
          {!p.keep && <Range label={tr("Khoảng cách máy", "Camera distance")} value={p.distance} min={150} max={1080} step={10} unit=" cm" onChange={(d) => set({ distance: d })} />}
        </div>
        <div className="space-y-3">
          <Seg label="F-Stop" options={STOPS.map((s) => [String(s), String(s)] as const)} value={String(p.stop)} onChange={(v) => set({ stop: +v })} />
          <Seg label="Depth of Field" options={[["1", tr("Bật", "On")], ["0", tr("Tắt", "Off")]]} value={p.dof ? "1" : "0"} onChange={(v) => set({ dof: v === "1" })} />
          <Seg label={tr("Lấy nét theo", "Focus by")} options={[["1", tr("Focus Object: nhân vật", "Focus Object: character")], ["0", "Focus Distance"]]} value={p.follow ? "1" : "0"} onChange={(v) => set({ follow: v === "1", focus: Math.round(distance) })} />
          {!p.follow && <Range label="Focus Distance" hint={tr("tính từ máy quay", "from the camera")} value={p.focus} min={60} max={1500} step={5} unit=" cm" onChange={(f) => set({ focus: f })} />}
        </div>
      </div>
    </Interactive>
  );
}
