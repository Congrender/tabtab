"use client";
import { useEffect, useRef, useState } from "react";
import { useHub, type L10n } from "./context";
import { CannotDraw, Interactive, Range, Seg, useTasks } from "./sandbox";
import { FILM, TOOLS, useShade } from "./shade";

/** Lighting a scene with a panorama. Each "HDRI" is a sky made from a formula with up to two light sources. */
export interface SkyNames {
  rotate: string;
  power: { label: string; unit?: string; min: number; max: number; step: number; start: number };
  /** true when `power` counts stops */
  stops: boolean;
  /** the setting that hides the panorama but keeps its light */
  background: { label: string; shown: string; hidden: string };
  software: string;
}

type Rgb = [number, number, number];
/** light color, direction (azimuth), height, radius; angles in degrees */
type Source = { light: Rgb; at: [number, number, number] };
interface Sky {
  name: L10n;
  zenith: Rgb;
  horizon: Rgb;
  ground: Rgb;
  main: Source;
  second?: Source;
  note: L10n;
}
const SKIES: Record<string, Sky> = {
  sun: { name: { vi: "Nắng gắt", en: "Hard sun" }, zenith: [0.1, 0.19, 0.42], horizon: [0.42, 0.52, 0.66], ground: [0.16, 0.14, 0.12], main: { light: [3.1, 2.8, 2.3], at: [-50, 42, 1.5] }, note: { vi: "Một chấm rất nhỏ và rất sáng cho bóng sắc nét. Phần bóng ngả xanh vì chỉ còn bầu trời chiếu vào.", en: "A tiny, very bright spot gives sharp shadows. They look blue because only the sky still lights them." } },
  cloud: { name: { vi: "Trời mây", en: "Overcast" }, zenith: [0.85, 0.88, 0.94], horizon: [0.62, 0.65, 0.7], ground: [0.18, 0.18, 0.17], main: { light: [0.25, 0.25, 0.25], at: [-40, 60, 40] }, note: { vi: "Cả bầu trời là đèn, nên gần như không có bóng. Đẹp để kiểm tra vật liệu, nhưng dễ bệt.", en: "The whole sky is the lamp, so there is almost no shadow. Good for checking materials, but it can look flat." } },
  studio: { name: { vi: "Studio", en: "Studio" }, zenith: [0.035, 0.037, 0.045], horizon: [0.06, 0.062, 0.07], ground: [0.03, 0.03, 0.03], main: { light: [2, 1.95, 1.85], at: [-55, 40, 17] }, second: { light: [0.55, 0.72, 1], at: [115, 20, 12] }, note: { vi: "Hai hộp đèn: một chính, một viền màu lạnh. Nhìn hai vệt sáng trên quả cầu gương.", en: "Two softboxes: a main one and a cool rim. Look for both in the mirror ball." } },
  dusk: { name: { vi: "Hoàng hôn", en: "Sunset" }, zenith: [0.05, 0.07, 0.17], horizon: [0.55, 0.26, 0.14], ground: [0.05, 0.045, 0.05], main: { light: [2.6, 1.15, 0.38], at: [-70, 9, 4] }, note: { vi: "Nguồn sáng thấp nên bóng rất dài, màu cam đối với nền xanh tím.", en: "A low source makes very long shadows, orange against the blue-violet sky." } },
};
const NONE: Source = { light: [0, 0, 0], at: [0, 0, 5] };

const SHADER = `uniform vec3 Z,H,Gd,La,Lb,Pa,Pb;uniform float ev,rt,bg;${TOOLS}
vec3 dirOf(vec3 P){float a=radians(P.x+rt),e=radians(P.y);return vec3(sin(a)*cos(e),sin(e),cos(a)*cos(e));}
float sol(float r){return 2.*PI*(1.-cos(radians(r)));}
vec3 lamp(vec3 d,vec3 L,vec3 P){float c=dot(d,dirOf(P)),r=cos(radians(P.z)),s=(1.-r)*.12;return L/sol(P.z)*smoothstep(r-s,r+s,c);}
vec3 sky(vec3 d){return d.y>0.?mix(H,Z,pow(d.y,.55)):mix(H,Gd,smoothstep(0.,-.12,d.y));}
vec3 env(vec3 d){return sky(d)+lamp(d,La,Pa)+(Lb.r>0.?lamp(d,Lb,Pb):vec3(0.));}
// Checkerboard, the usual sign for a transparent background.
vec3 back(vec3 d){if(bg>.5)return env(d);vec2 q=floor(gl_FragCoord.xy/14.);return vec3(mod(q.x+q.y,2.)>.5?.09:.05)/ev;}
const vec3 S1=vec3(-.62,.5,0.),S2=vec3(.55,.42,.35),BC=vec3(.75,.55,-.75);
float sph(vec3 o,vec3 d,vec3 c,float r){vec3 q=o-c;float b=dot(q,d),h=b*b-dot(q,q)+r*r;if(h<0.)return 1e9;float t=-b-sqrt(h);return t>1e-3?t:1e9;}
float cube(vec3 o,vec3 d,out vec3 n){vec3 m=1./d,k=m*(o-BC),s=abs(m)*vec3(.3,.55,.3),a=-k-s,b=-k+s;float t=max(max(a.x,a.y),a.z),u=min(min(b.x,b.y),b.z);n=-sign(d)*step(a.yzx,a.xyz)*step(a.zxy,a.xyz);return t<u&&t>1e-3?t:1e9;}
float open(vec3 o,vec3 d){vec3 n;return min(min(sph(o,d,S1,.5),sph(o,d,S2,.42)),cube(o,d,n))>1e8?1.:0.;}
vec3 lit(vec3 p,vec3 n,float sd){vec3 e=vec3(0.);
 for(int i=0;i<4;i++){float f=float(i);vec2 u=vec2(h1(vec3(gl_FragCoord.xy,fr*2.3+f+sd)),(f+h1(vec3(gl_FragCoord.yx,fr*4.1+f+sd)))/4.);float s=sqrt(u.y);vec3 d=basis(n)*vec3(s*cos(2.*PI*u.x),s*sin(2.*PI*u.x),sqrt(1.-u.y));e+=sky(d)*(d.y<0.?1.:open(p,d))*.25;}
 for(int k=0;k<2;k++){vec3 L=k==0?La:Lb,P=k==0?Pa:Pb;if(L.r<=0.)continue;mat3 b=basis(dirOf(P));float cr=cos(radians(P.z));
  for(int i=0;i<4;i++){float f=float(i)+float(k)*7.;vec2 u=vec2(h1(vec3(gl_FragCoord.xy,fr*3.1+f+sd+50.)),h1(vec3(gl_FragCoord.yx,fr*5.7+f+sd+90.)));float c=mix(1.,cr,u.y),s=sqrt(1.-c*c);vec3 d=b*vec3(s*cos(2.*PI*u.x),s*sin(2.*PI*u.x),c);float nl=dot(n,d);if(nl>0.&&d.y>0.)e+=L*nl*open(p,d)/PI*.25;}}
 return e;}
// Returns a negative color when the ray meets the mirror ball.
vec3 shade(vec3 o,vec3 d,float dep){vec3 n=vec3(0.,1.,0.),al=vec3(.42),bn;float t=1e9,mir=0.,fl=0.,s;if(d.y<0.){t=-o.y/d.y;fl=1.;}
 s=sph(o,d,S1,.5);if(s<t){t=s;mir=1.;fl=0.;}s=sph(o,d,S2,.42);if(s<t){t=s;n=normalize(o+d*s-S2);al=vec3(.62,.6,.57);mir=fl=0.;}s=cube(o,d,bn);if(s<t){t=s;n=bn;al=vec3(.62,.2,.13);mir=fl=0.;}
 if(t>1e8)return dep<.5?back(d):env(d);if(mir>.5)return vec3(-1.);vec3 p=o+d*t+n*2e-3,c=al*lit(p,n,dep*13.);
 if(fl>.5){vec3 far=normalize(vec3(d.x,.001,d.z));c=mix(c,dep<.5?back(far):env(far),smoothstep(3.,9.,length(p.xz)));}return c;}
void main(){vec2 q=(gl_FragCoord.xy+vec2(h1(vec3(gl_FragCoord.xy,fr*3.7)),h1(vec3(gl_FragCoord.yx+9.,fr*5.3)))-.5*R)/R.y;q*=max(1.,1.4*R.y/R.x);
 vec3 o=vec3(0.,1.25,5.2),f=normalize(vec3(.05,.62,0.)-o),x=normalize(cross(f,vec3(0.,1.,0.))),y=cross(x,f),d=normalize(f*2.3+q.x*x+q.y*y);
 vec3 c=shade(o,d,0.);if(c.x<0.){vec3 p=o+d*sph(o,d,S1,.5),n=normalize(p-S1);c=shade(p+n*2e-3,reflect(d,n),1.)*.92;}
 gl_FragColor=vec4(POST(c*ev),1.);}`;

const wrap = (x: number) => ((((x + 180) % 360) + 360) % 360) - 180;

/** The sky unrolled into a flat image: direction across, height up. */
function paint(canvas: HTMLCanvasElement, s: Sky) {
  const g = canvas.getContext("2d")!;
  const { width: w, height: h } = canvas;
  const image = g.createImageData(w, h);
  const rad = Math.PI / 180;
  const sources = [s.main, s.second ?? NONE].filter((x) => x.light[0]);
  for (let y = 0; y < h; y++) {
    const up = (0.5 - (y + 0.5) / h) * Math.PI;
    const sin = Math.sin(up);
    const base = s.horizon.map((v, j) => (sin > 0 ? v + (s.zenith[j] - v) * sin ** 0.55 : v + (s.ground[j] - v) * Math.min(1, -sin / 0.12)));
    for (let x = 0; x < w; x++) {
      const across = ((x + 0.5) / w - 0.5) * 360;
      const c = [...base];
      for (const { light, at: [azimuth, height, radius] } of sources) {
        const cos = Math.sin(height * rad) * sin + Math.cos(height * rad) * Math.cos(up) * Math.cos((across - azimuth) * rad);
        // Sources smaller than 2.5 degrees would vanish at this resolution.
        if (cos > Math.cos(Math.max(radius, 2.5) * rad)) light.forEach((v, j) => (c[j] += v / (2 * Math.PI * (1 - Math.cos(radius * rad)))));
      }
      c.forEach((v, j) => (image.data[(y * w + x) * 4 + j] = 255 * Math.min(1, (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14)) ** (1 / 2.2)));
      image.data[(y * w + x) * 4 + 3] = 255;
    }
  }
  g.putImageData(image, 0, 0);
}

function Strip({ sky, left }: { sky: Sky; left: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => paint(canvas.current!, sky), [sky]);
  return <canvas ref={canvas} width={360} height={150} aria-hidden className="absolute top-0 h-full w-[100.4%]" style={{ left: `${left}%` }} />;
}

export default function SkyLight({ names }: { names: SkyNames }) {
  const { lang, tr } = useHub();
  const [id, setId] = useState("sun");
  const [turn, setTurn] = useState(0);
  const [power, setPower] = useState(names.power.start);
  const [shown, setShown] = useState(true);
  const held = useRef<{ x: number; turn: number } | null>(null);
  const s = SKIES[id];
  const second = s.second ?? NONE;
  const gain = names.stops ? 2 ** (power - names.power.start) : power / names.power.start;
  const { canvas, failed } = useShade(SHADER, { Z: s.zenith, H: s.horizon, Gd: s.ground, La: s.main.light, Lb: second.light, Pa: s.main.at, Pb: second.at, ev: Math.max(gain, 0.001), rt: turn, bg: shown ? 1 : 0 }, FILM, 28);
  const behind = id !== "cloud" && Math.abs(wrap(s.main.at[0] + turn)) > 145;
  const { items, reset } = useTasks([
    { id: "behind", label: tr("Xoay để nguồn sáng nằm sau lưng vật, bóng đổ về phía bạn", "Turn the sky until the light is behind the objects and shadows fall toward you"), now: behind },
    { id: "hide", label: tr("Ẩn nền mà vẫn giữ ánh sáng và hình phản chiếu trên quả cầu gương", "Hide the background but keep the light and the reflections in the mirror ball"), now: !shown },
  ]);
  const note = !shown ? tr(`${names.background.label}: nền biến mất, nhưng bầu trời vẫn chiếu sáng và vẫn hiện trong quả cầu gương.`, `${names.background.label}: the background is gone, but the sky still lights the scene and still shows in the mirror ball.`)
    : behind ? tr("Nguồn sáng ở sau lưng vật: bóng đổ về phía bạn và viền vật sáng lên. Kiểu ngược sáng này tạo chiều sâu tốt.", "The light is behind the objects: shadows fall toward you and edges light up. Backlight like this adds depth.")
      : s.note[lang];
  const title = tr("Chiếu sáng bằng ảnh toàn cảnh", "Lighting with a panorama");
  return (
    <Interactive
      title={title}
      note={note}
      tasks={items}
      state={`${s.name[lang]}, ${names.rotate} ${turn}, ${names.power.label} ${power}, ${names.background.label}: ${shown ? names.background.shown : names.background.hidden}`}
      about={tr(`Bầu trời dựng bằng công thức, không phải ảnh HDRI thật và không phải ảnh render của ${names.software}.`, `The skies are formulas, not real HDRI photos, and this is not a render from ${names.software}.`)}
      onReset={() => { setId("sun"); setTurn(0); setPower(names.power.start); setShown(true); reset(); }}
    >
      <div className="relative h-[270px] bg-[#0f1218] sm:h-[370px]">
        <canvas ref={canvas} role="img" aria-label={`${title}: ${s.name[lang]}`} className="absolute inset-0 h-full w-full" />
        <CannotDraw show={failed} />
      </div>
      <div
        className="relative h-[84px] cursor-ew-resize touch-pan-y select-none overflow-hidden border-y border-hub-line sm:h-[104px]"
        onPointerDown={(e) => { held.current = { x: e.clientX, turn }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const h = held.current; if (h) setTurn(Math.round(wrap(h.turn + ((e.clientX - h.x) / e.currentTarget.clientWidth) * 360))); }}
        onPointerUp={() => (held.current = null)}
        onPointerCancel={() => (held.current = null)}
      >
        {[-1, 0, 1].map((i) => <Strip key={i} sky={s} left={(turn / 360 + i) * 100} />)}
        <span className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-white/60" />
        <span className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-black/60 px-1.5 text-[11px] text-white">{tr("phía sau máy quay", "behind the camera")}</span>
      </div>
      <div className="px-4 pt-3 text-[13px] text-hub-muted">{tr("Dải trên là ảnh toàn cảnh trải phẳng. Kéo ngang để xoay.", "The strip above is the panorama laid flat. Drag it sideways to turn it.")}</div>
      <div className="grid gap-x-8 gap-y-3 p-4 sm:grid-cols-2">
        <Seg label={tr("Bầu trời", "Sky")} options={Object.entries(SKIES).map(([k, x]) => [k, x.name[lang]] as const)} value={id} onChange={setId} />
        <Seg label={names.background.label} options={[["1", names.background.shown], ["0", names.background.hidden]]} value={shown ? "1" : "0"} onChange={(v) => setShown(v === "1")} />
        <Range label={names.rotate} hint={tr("xoay ngang", "turn sideways")} value={turn} min={-180} max={180} unit="°" onChange={setTurn} />
        <Range label={names.power.label} hint={tr("độ mạnh", "how strong")} value={power} min={names.power.min} max={names.power.max} step={names.power.step} unit={names.power.unit} onChange={setPower} />
      </div>
    </Interactive>
  );
}
