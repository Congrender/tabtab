"use client";
import { useState } from "react";
import { useHub } from "@/hub/context";
import { CannotDraw, Interactive, Range, Seg, useTasks } from "@/hub/sandbox";
import { FILM, TOOLS, linear, useShade } from "@/hub/shade";

/** Two balls in front of an orange one: how Transmission, Roughness and IOR turn a solid surface into glass. */
type Glass = { color: string; weight: number; rough: number; ior: number };
const SOLID: Glass = { color: "#dfe7ea", weight: 0, rough: 0.05, ior: 1.5 };
const PRESETS: Record<string, { vi: string; en: string; g: Glass }> = {
  solid: { vi: "Nhựa đục", en: "Opaque plastic", g: SOLID },
  glass: { vi: "Kính trong", en: "Clear glass", g: { color: "#ffffff", weight: 1, rough: 0, ior: 1.5 } },
  water: { vi: "Nước", en: "Water", g: { color: "#ffffff", weight: 1, rough: 0, ior: 1.33 } },
  bottle: { vi: "Chai xanh", en: "Green bottle", g: { color: "#6fbf8a", weight: 1, rough: 0, ior: 1.5 } },
  diamond: { vi: "Kim cương", en: "Diamond", g: { color: "#ffffff", weight: 1, rough: 0, ior: 2.4 } },
};

const SHADER = `uniform vec3 C;uniform float wt,ro,io;${TOOLS}
float sd=0.;float rnd(){sd+=1.;return h1(vec3(gl_FragCoord.x+sd*37.13,gl_FragCoord.y+sd*17.31+fr*53.7,fr*31.7+sd*7.93));}
vec3 sphere(){float z=2.*rnd()-1.,a=2.*PI*rnd(),r=sqrt(1.-z*z);return vec3(r*cos(a),r*sin(a),z);}
// Balls 0 and 1 have the material being edited; ball 2 is plain orange.
vec3 ctr(int i){return i==0?vec3(-1.,1.6,0.):i==1?vec3(1.75,.8,1.5):vec3(1.35,1.35,-3.4);}
float rad(int i){return i==0?1.6:i==1?.8:1.35;}
const vec3 LA=vec3(3.2,3.,2.7),LB=vec3(1.1,1.25,1.5);const float CA=.93,CB=.95;
vec3 dA(){return normalize(vec3(-.45,.72,.6));}vec3 dB(){return normalize(vec3(.75,.6,-.5));}
vec3 sky(vec3 d){return mix(vec3(.10,.105,.12),vec3(.20,.22,.27),smoothstep(-.1,.9,d.y));}
vec3 env(vec3 d){return sky(d)+LA/(2.*PI*(1.-CA))*smoothstep(CA-.006,CA+.006,dot(d,dA()))+LB/(2.*PI*(1.-CB))*smoothstep(CB-.006,CB+.006,dot(d,dB()));}
vec3 toward(vec3 a,float c){float z=mix(1.,c,rnd()),s=sqrt(1.-z*z),f=2.*PI*rnd();return basis(a)*vec3(s*cos(f),s*sin(f),z);}
// Light left after passing the balls: glass lets it through, brighter near the middle.
vec3 shadow(vec3 p,vec3 d,int self){vec3 T=vec3(1.);for(int i=0;i<3;i++){if(i==self)continue;vec3 q=p-ctr(i);float r=rad(i),b=dot(q,d),h=b*b-dot(q,q)+r*r;if(h>0.&&b<0.)T*=i==2?vec3(0.):wt*C*(.25+.75*smoothstep(0.,.75,sqrt(h)/r));}return T;}
vec3 lit(vec3 p,vec3 n,int self){vec3 a=toward(dA(),CA),b=toward(dB(),CB);return LA/PI*max(dot(n,a),0.)*shadow(p,a,self)+LB/PI*max(dot(n,b),0.)*shadow(p,b,self)+vec3(.17,.185,.215)*(.7+.3*n.y);}
vec3 back(vec3 o,vec3 d){if(d.y>-1e-3)return env(d);vec3 p=o-d*o.y/d.y;float k=mod(floor(p.x/.9)+floor(p.z/.9),2.);return mix(mix(vec3(.16,.17,.19),vec3(.62,.6,.56),k)*lit(p,vec3(0.,1.,0.),-1),sky(d),smoothstep(12.,34.,length(p.xz)));}
int id;float near(vec3 o,vec3 d){float t=1e9;id=-1;for(int i=0;i<3;i++){vec3 q=o-ctr(i);float r=rad(i),b=dot(q,d),h=b*b-dot(q,q)+r*r;if(h>0.){float s=-b-sqrt(h);if(s>1e-3&&s<t){t=s;id=i;}}}return t;}
float fresnel(float c){float r=(io-1.)/(io+1.);r*=r;return r+(1.-r)*pow(1.-clamp(c,0.,1.),5.);}
vec3 trace(vec3 o,vec3 d){vec3 T=vec3(1.);
 for(int g=0;g<6;g++){float t=near(o,d);if(id<0||(d.y<0.&&-o.y/d.y<t))return T*back(o,d);
  int k=id;vec3 c=ctr(k);float r=rad(k);vec3 p=o+d*t,n=(p-c)/r;if(k==2)return T*vec3(.85,.32,.05)*lit(p,n,2);
  vec3 m=normalize(n+sphere()*ro*ro*.95);if(dot(m,d)>-.02)m=n;
  if(rnd()<fresnel(-dot(m,d))){d=reflect(d,m);o=p+n*2e-3;continue;}
  if(rnd()>=wt)return T*C*lit(p,n,k);
  T*=C;d=refract(d,m,1./io);vec3 q=p;bool left=false;
  for(int j=0;j<7;j++){q+=d*max(-2.*dot(q-c,d),0.);vec3 N=(q-c)/r,M=normalize(N+sphere()*ro*ro*.95),e=refract(d,-M,io);if(dot(e,e)>.1&&rnd()>fresnel(dot(e,M))){d=e;o=q+N*2e-3;left=true;break;}d=reflect(d,-N);q=c+N*r*.9995;}
  if(!left)return T*sky(d);}
 return T*sky(d);}
void main(){vec2 q=(gl_FragCoord.xy+vec2(rnd(),rnd())-.5*R)/R.y;q*=max(1.,1.25*R.y/R.x);vec3 o=vec3(0.,3.3,11.),f=normalize(vec3(.1,1.3,0.)-o),x=normalize(cross(f,vec3(0.,1.,0.))),y=cross(x,f),d=normalize(f*2.6+q.x*x+q.y*y);
 gl_FragColor=vec4(POST(min(trace(o,d),vec3(9.))),1.);}`;

export default function GlassDemo() {
  const { lang, tr } = useHub();
  const [g, setG] = useState(SOLID);
  const set = (x: Partial<Glass>) => setG((o) => ({ ...o, ...x }));
  const { canvas, failed } = useShade(SHADER, { C: linear(g.color), wt: g.weight, ro: g.rough, io: g.ior }, FILM, 96);
  const preset = Object.keys(PRESETS).find((k) => PRESETS[k].g === g) ?? "";
  const c = linear(g.color);
  const tinted = Math.max(...c) - Math.min(...c) > 0.12;
  const { items, reset } = useTasks([
    { id: "vanish", label: tr("Giữ Transmission = 1 mà làm quả cầu gần như biến mất", "Keep Transmission at 1 and make the balls almost disappear"), now: g.weight === 1 && g.ior <= 1.05 && !tinted },
    { id: "frosted", label: tr("Làm kính mờ có màu: thấy quả cam phía sau nhưng không rõ nét", "Make tinted frosted glass: the orange ball shows through, but blurred"), now: g.weight >= 0.95 && tinted && g.rough >= 0.2 && g.rough <= 0.55 },
  ]);
  const note = g.weight === 0 ? tr("Transmission = 0: bề mặt đục. Đổi IOR lúc này chỉ làm phản chiếu mạnh hay yếu.", "Transmission is 0: the surface is opaque. Changing IOR now only makes reflections stronger or weaker.")
    : g.weight < 0.95 ? tr("Ở giữa 0 và 1: một phần ánh sáng đi xuyên, một phần dừng ở bề mặt. Kính thật thường là 1.", "Between 0 and 1, some light goes through and some stops at the surface. Real glass is usually 1.")
      : g.ior <= 1.05 ? tr("IOR gần 1: ánh sáng đi thẳng qua và không phản chiếu, nên quả cầu gần như biến mất. Không khí có IOR bằng 1.", "IOR near 1: light goes straight through with no reflection, so the balls all but vanish. Air has an IOR of 1.")
        : g.rough >= 0.2 ? tr("Kính mờ: ánh sáng vẫn đi qua, nhưng mỗi tia lệch một chút nên hình phía sau nhòe đi.", "Frosted glass: light still passes, but every ray strays a little, so what is behind blurs.")
          : g.ior >= 2 ? tr("IOR cao: ánh sáng bẻ gập mạnh và phản chiếu nhiều. Đây là lý do kim cương lấp lánh.", "High IOR: light bends hard and reflects a lot. That is why diamonds sparkle.")
            : tinted ? tr("Màu nhuộm vào ánh sáng đi xuyên qua. Màu càng tối thì kính càng đục, nên chọn màu nhạt.", "The color tints the light passing through. Dark colors make the glass murky, so pick a light one.")
              : tr("Kính trong: hình phía sau bị lộn ngược vì quả cầu đặc bẻ cong ánh sáng như thấu kính.", "Clear glass: the view behind is upside down, because a solid ball bends light like a lens.");
  return (
    <Interactive
      title={tr("Từ đục thành kính", "From solid to glass")}
      note={note}
      tasks={items}
      state={`Base Color ${g.color}, Transmission Weight ${g.weight}, Roughness ${g.rough}, IOR ${g.ior}`}
      about={tr("Giống cách Cycles tính khúc xạ. EEVEE cần bật Raytracing mới ra gần như vậy. Mô phỏng khái niệm, không phải ảnh render của Blender.", "This works like refraction in Cycles. EEVEE needs Raytracing turned on to get close. A concept simulation, not a Blender render.")}
      onReset={() => { setG(SOLID); reset(); }}
    >
      <div className="relative h-[270px] bg-[#0f1218] sm:h-[380px]">
        <canvas ref={canvas} role="img" aria-label={tr(`Hai quả cầu, Transmission ${g.weight}, IOR ${g.ior}`, `Two balls, Transmission ${g.weight}, IOR ${g.ior}`)} className="absolute inset-0 h-full w-full" />
        <CannotDraw show={failed} />
      </div>
      <div className="space-y-3 p-4">
        <Seg label={tr("Mẫu có sẵn", "Presets")} options={Object.entries(PRESETS).map(([k, p]) => [k, p[lang]] as const)} value={preset} onChange={(k) => setG(PRESETS[k].g)} />
        <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
          <Range label="Transmission ‣ Weight" hint={tr("đục hay trong", "solid or clear")} value={g.weight} min={0} max={1} step={0.05} onChange={(weight) => set({ weight })} />
          <Range label="Roughness" hint={tr("trong hay mờ", "clear or frosted")} value={g.rough} min={0} max={1} step={0.05} onChange={(rough) => set({ rough })} />
          <Range label="IOR" hint={tr("độ bẻ cong ánh sáng", "how much light bends")} value={g.ior} min={1} max={2.5} step={0.01} onChange={(ior) => set({ ior })} />
          <label className="flex min-h-10 items-center justify-between gap-3 text-sm">
            <b className="font-semibold">Base Color</b>
            <input type="color" value={g.color} onChange={(e) => set({ color: e.target.value })} className="h-10 w-16 rounded-hub border border-hub-line bg-transparent" />
          </label>
        </div>
      </div>
    </Interactive>
  );
}
