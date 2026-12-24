"use client";
import { useState } from "react";
import { useHub, type L10n } from "./context";
import { CannotDraw, Interactive, Range, Seg, useTasks } from "./sandbox";
import { linear, useShade } from "./shade";

/** A PBR ball (GGX reflections, Fresnel, clear coat) in a studio built from formulas. A concept, not a render from the software. */
export interface MaterialNames {
  /** parameter names exactly as the software shows them */
  color: string;
  metal: string;
  rough: string;
  ior: string;
  coat: string;
  /** "not a render from ..." */
  software: string;
}

type Material = { color: string; metal: number; rough: number; ior: number; coat: number };
const PRESETS: { id: string; name: L10n; m: Material }[] = [
  { id: "plastic", name: { vi: "Nhựa bóng", en: "Glossy plastic" }, m: { color: "#c8372d", metal: 0, rough: 0.2, ior: 1.5, coat: 0 } },
  { id: "rubber", name: { vi: "Cao su", en: "Rubber" }, m: { color: "#2c2f36", metal: 0, rough: 0.8, ior: 1.5, coat: 0 } },
  { id: "gold", name: { vi: "Vàng", en: "Gold" }, m: { color: "#f2b84b", metal: 1, rough: 0.25, ior: 1.5, coat: 0 } },
  { id: "steel", name: { vi: "Thép xước", en: "Brushed steel" }, m: { color: "#b9bec6", metal: 1, rough: 0.45, ior: 1.5, coat: 0 } },
  { id: "car", name: { vi: "Sơn xe", en: "Car paint" }, m: { color: "#1b4fb8", metal: 0.6, rough: 0.5, ior: 1.5, coat: 1 } },
];

const TONE = "c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));";
const SHADER = `uniform vec3 C;uniform float me,ro,io,co;
const float PI=3.14159265;
float box(vec3 d,vec3 c,vec2 s,float soft){vec3 n=normalize(c);float t=dot(d,n);if(t<=0.)return 0.;vec3 q=d*length(c)/t-c;vec3 u=normalize(cross(vec3(0.,1.,.01),n)),v=cross(n,u);vec2 a=abs(vec2(dot(q,u),dot(q,v)))-s;return (1.-smoothstep(-soft,soft,a.x))*(1.-smoothstep(-soft,soft,a.y));}
vec3 env(vec3 d){vec3 c=mix(vec3(.10,.11,.13),vec3(.26,.28,.32),smoothstep(-.2,.9,d.y));if(d.y<0.)c=mix(c,vec3(.17,.165,.16),smoothstep(0.,-.12,d.y));
 c+=vec3(1.,.97,.92)*7.*box(d,vec3(-2.6,2.6,1.8),vec2(1.1,.8),.06);c+=vec3(.75,.86,1.)*3.*box(d,vec3(3.4,.9,.8),vec2(.35,1.5),.05);c+=vec3(1.)*2.*box(d,vec3(.4,3.4,-1.8),vec2(1.6,.35),.08);return c;}
float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec2 seq(float i,float r){return fract(vec2(i*.754877666+r,i*.569840291+fract(r*97.31)));}
mat3 basis(vec3 n){vec3 a=abs(n.y)<.99?vec3(0.,1.,0.):vec3(1.,0.,0.);vec3 t=normalize(cross(a,n));return mat3(t,cross(n,t),n);}
vec3 ggx(vec2 u,float a){float ph=2.*PI*u.x,c=sqrt((1.-u.y)/(1.+(a*a-1.)*u.y)),s=sqrt(max(0.,1.-c*c));return vec3(s*cos(ph),s*sin(ph),c);}
float gs(float x,float a){float k=a*.5;return x/(x*(1.-k)+k);}
vec3 spec(vec3 n,vec3 v,float r,vec3 f0,float rnd,out vec3 F){float a=max(.002,r*r);mat3 B=basis(n);vec3 s=vec3(0.);F=vec3(0.);const int N=40;
 for(int i=0;i<N;i++){vec3 h=B*ggx(seq(float(i)+.5,rnd),a);float vh=max(dot(v,h),1e-4);vec3 l=reflect(-v,h);float nl=dot(n,l),nh=max(dot(n,h),1e-4),nv=max(dot(n,v),1e-3);vec3 f=f0+(1.-f0)*pow(1.-vh,5.);F+=f;if(nl>0.)s+=env(l)*f*gs(nl,a)*gs(nv,a)*vh/(nh*nv);}F/=float(N);return s/float(N);}
void main(){vec2 q=(gl_FragCoord.xy-.5*R)/min(R.x,R.y)*2.3;float rn=fract(h1(vec3(gl_FragCoord.xy,7.13))+fr*.61803399);vec3 col;float r2=dot(q,q);
 vec3 bg=mix(vec3(.050,.056,.072),vec3(.115,.125,.15),smoothstep(-1.6,1.6,q.y));float sh=exp(-pow(length((q-vec2(.05,-1.06))*vec2(.85,6.)),2.)*1.4);bg*=1.-.7*sh;
 if(r2<1.){vec3 n=vec3(q,sqrt(1.-r2)),v=vec3(0.,0.,1.);float nv=n.z;mat3 B=basis(n);vec3 dif=vec3(0.);for(int i=0;i<24;i++){vec2 u=seq(float(i)+.5,rn);float s=sqrt(u.y);dif+=env(B*vec3(s*cos(6.2831853*u.x),s*sin(6.2831853*u.x),sqrt(1.-u.y)));}dif/=24.;
  float d0=pow((io-1.)/(io+1.),2.);vec3 F;vec3 sp=spec(n,v,ro,mix(vec3(d0),C,me),rn,F);col=sp+dif*C*(1.-me)*(1.-F);
  if(co>.001){vec3 Fc;vec3 cs=spec(n,v,.04,vec3(.04),rn,Fc);col=col*(1.-co*Fc)+cs*co;}
  col=mix(bg,col,smoothstep(1.,.985,sqrt(r2)));}else col=bg;
 gl_FragColor=vec4(POST(col),1.);}`;

export default function MaterialBall({ names }: { names: MaterialNames }) {
  const { lang, tr } = useHub();
  const [m, setM] = useState<Material>(PRESETS[0].m);
  const set = (x: Partial<Material>) => setM((o) => ({ ...o, ...x }));
  const { canvas, failed } = useShade(SHADER, { C: linear(m.color), me: m.metal, ro: m.rough, io: m.ior, co: m.coat }, TONE);
  const preset = PRESETS.find((p) => p.m === m)?.id ?? "";
  const title = tr("Quả cầu vật liệu", "Material ball");

  // None of the presets satisfies a task: the learner has to move the sliders.
  const { items, reset } = useTasks([
    { id: "mirror", label: tr("Biến quả cầu thành gương kim loại: hình đèn sắc nét, không còn vệt mờ", "Turn the ball into a metal mirror: crisp lamp shapes, no blur"), now: m.metal === 1 && m.rough <= 0.05 },
    { id: "edge", label: tr(`Giữ phi kim, làm phản chiếu mạnh hẳn lên chỉ bằng ${names.ior}`, `Stay non-metal and make reflections much stronger with ${names.ior} alone`), now: m.metal === 0 && m.coat === 0 && m.ior >= 2.2 },
    { id: "coat", label: tr("Phủ một lớp bóng lên bề mặt phi kim đang nhám", "Put a glossy coat over a rough non-metal surface"), now: m.metal === 0 && m.rough >= 0.6 && m.coat >= 0.8 },
  ]);

  const note =
    m.coat >= 0.5 && m.rough >= 0.35 ? tr("Hai lớp: lớp dưới nhám nên tản rộng, lớp phủ bên trên vẫn phản chiếu sắc nét.", "Two layers: the rough one below spreads light, the coat on top still reflects sharply.")
      : m.metal > 0.05 && m.metal < 0.95 ? tr(`${names.metal} ở giữa 0 và 1 hiếm gặp ngoài đời. Chỉ nên dùng ở chỗ chuyển tiếp, như kim loại bám bụi.`, `${names.metal} between 0 and 1 is rare in real life. Use it only where materials blend, such as dusty metal.`)
        : m.metal >= 0.95 ? tr("Kim loại: màu nằm trong phản chiếu, không còn phần khuếch tán.", "Metal: the color is in the reflection, and there is no diffuse part left.")
          : m.rough >= 0.6 ? tr("Phản chiếu tản rộng tới mức gần như mất hình. Ánh sáng vẫn còn, chỉ trải ra.", "Reflections spread so wide they lose their shape. The light is still there, just spread out.")
            : m.ior >= 2 ? tr(`${names.ior} cao: mặt trước của quả cầu cũng phản chiếu mạnh, không chỉ phần viền.`, `High ${names.ior}: the front of the ball reflects strongly too, not only the edge.`)
              : m.ior <= 1.05 ? tr(`${names.ior} gần 1: gần như không còn phản chiếu, chỉ còn màu của vật.`, `${names.ior} near 1: almost no reflection, only the object's own color.`)
                : tr("Phi kim: phản chiếu có màu của đèn, và mạnh hẳn lên ở viền.", "Non-metal: reflections keep the color of the lamps and get much stronger at the edge.");

  return (
    <Interactive
      title={title}
      note={note}
      tasks={items}
      state={`${names.color} ${m.color}, ${names.metal} ${m.metal}, ${names.rough} ${m.rough}, ${names.ior} ${m.ior}, ${names.coat} ${m.coat}`}
      about={tr(`Mô phỏng khái niệm trong trình duyệt, không phải ảnh render của ${names.software}.`, `A concept simulation in your browser, not a render from ${names.software}.`)}
      onReset={() => { setM(PRESETS[0].m); reset(); }}
    >
      <div className="grid sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="relative min-h-[300px] bg-[#0f1218]">
          <canvas ref={canvas} role="img" aria-label={`${title}: ${names.metal} ${m.metal}, ${names.rough} ${m.rough}`} className="absolute inset-0 h-full w-full" />
          <CannotDraw show={failed} />
        </div>
        <div className="space-y-3 p-4">
          <Seg label={tr("Mẫu có sẵn", "Presets")} options={PRESETS.map((p) => [p.id, p.name[lang]] as const)} value={preset} onChange={(id) => setM(PRESETS.find((p) => p.id === id)!.m)} />
          <label className="flex min-h-10 items-center justify-between gap-3 text-sm">
            <b className="font-semibold">{names.color}</b>
            <input type="color" value={m.color} onChange={(e) => set({ color: e.target.value })} className="h-10 w-16 rounded-hub border border-hub-line bg-transparent" />
          </label>
          <Range label={names.metal} hint={tr("phi kim hay kim loại", "non-metal or metal")} value={m.metal} min={0} max={1} step={0.05} onChange={(metal) => set({ metal })} />
          <Range label={names.rough} hint={tr("bóng hay nhám", "glossy or matte")} value={m.rough} min={0} max={1} step={0.01} onChange={(rough) => set({ rough })} />
          <Range label={names.ior} hint={tr("độ mạnh phản chiếu", "reflection strength")} value={m.ior} min={1} max={2.5} step={0.05} onChange={(ior) => set({ ior })} />
          <Range label={names.coat} hint={tr("lớp phủ bóng", "glossy layer on top")} value={m.coat} min={0} max={1} step={0.05} onChange={(coat) => set({ coat })} />
        </div>
      </div>
    </Interactive>
  );
}
