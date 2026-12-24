"use client";
import { useState } from "react";
import { useHub } from "./context";
import { CannotDraw, Facts, Interactive, Range, Seg, useTasks } from "./sandbox";
import { FILM, STUDIO, useShade } from "./shade";

/** One lamp of any type over a ball and a box: how its size, distance and power shape the light and the shadow. */
export type LampType = "point" | "sun" | "spot" | "area";
interface Control {
  label: string;
  unit?: string;
  min: number;
  max: number;
  step: number;
  start: number;
}
export interface LampNames {
  types: Record<LampType, string>;
  size: Record<LampType, Control>;
  power: Record<LampType, Control>;
  /** true when `power` counts stops (each +1 doubles the light) */
  stops: boolean;
  normalize: string;
  cone: string;
  softness: string;
  software: string;
}

const KIND: Record<LampType, number> = { point: 0, sun: 1, spot: 2, area: 3 };
const SHADER = `uniform float ki,sz,di,po,co,bl;${STUDIO}
const vec3 SC=vec3(-.42,.5,.1),BC=vec3(.72,.38,-.35),BS=vec3(.34,.38,.34);
#define RY mat3(.866,0.,.5,0.,1.,0.,-.5,0.,.866)
// A spot aims at the ball, the other lamps between the two objects.
vec3 aim(){return ki==2.?SC:vec3(0.,.45,0.);}
vec3 dir(){return normalize(vec3(-.62,.62,.30));}
float ball(vec3 o,vec3 d){vec3 q=o-SC;float b=dot(q,d),h=b*b-dot(q,q)+.25;if(h<0.)return 1e9;float t=-b-sqrt(h);return t>1e-3?t:1e9;}
float cube(vec3 o,vec3 d){o=RY*(o-BC);d=RY*d;vec3 m=1./d,n=m*o,k=abs(m)*BS,a=-n-k,b=-n+k;float x=max(max(a.x,a.y),a.z),y=min(min(b.x,b.y),b.z);return x<y&&x>1e-3?x:1e9;}
float cone(vec3 l){float h=co*.5,c=dot(l,dir()),o=cos(h),i=cos(h*(1.-bl));return bl<.01?step(o,c):smoothstep(o,i,c);}
// Direction to a random spot on the lamp in l, light arriving from it as the result.
float lamp(vec3 p,vec2 u,out vec3 l,out float far){vec3 D=dir(),a=normalize(cross(vec3(0.,1.,0.),D)),b=cross(D,a);far=1e4;float f=6.2831853*u.x,r=sqrt(u.y);
 if(ki==1.){float s=tan(sz*.5);l=normalize(D+(a*cos(f)+b*sin(f))*r*s);return po;}
 vec3 c=aim()+D*di,q;
 if(ki==3.)q=c+(a*(u.x-.5)+b*(u.y-.5))*sz-p;
 else{vec3 w=normalize(c-p);mat3 m=basis(w);q=c+(m[0]*cos(f)+m[1]*sin(f))*r*sz-p;}
 far=length(q);l=q/far;float e=po/(far*far);if(ki==3.)return e*max(dot(l,D),0.);return ki==2.?e*cone(normalize(c-p)):e;}
void main(){float r1=h1(vec3(gl_FragCoord.xy,fr*3.7)),r2=h1(vec3(gl_FragCoord.yx+9.,fr*5.3));vec2 q=(gl_FragCoord.xy+vec2(r1,r2)-.5*R)/R.y;q*=max(1.,1.5*R.y/R.x);
 vec3 o=vec3(.1,1.75,5.4),f=normalize(vec3(.08,.62,0.)-o),x=normalize(cross(f,vec3(0.,1.,0.))),y=cross(x,f),d=normalize(f*2.5+q.x*x+q.y*y);
 float t=1e9,g=0.;vec3 n=vec3(0.,1.,0.),al=vec3(.5,.5,.51);
 float s=-o.y/d.y;if(s>0.)t=s;s=(-3.2-o.z)/d.z;if(s>0.&&s<t){t=s;n=vec3(0.,0.,1.);}
 s=ball(o,d);if(s<t){t=s;n=normalize(o+d*s-SC);al=vec3(.72,.26,.16);g=1.;}
 s=cube(o,d);if(s<t){t=s;vec3 p=RY*(o+d*s-BC)/BS,a=abs(p);n=(a.x>a.y&&a.x>a.z?vec3(sign(p.x),0.,0.):a.y>a.z?vec3(0.,sign(p.y),0.):vec3(0.,0.,sign(p.z)))*RY;al=vec3(.62,.64,.66);g=0.;}
 vec3 p=o+d*t+n*2e-3,c=al*vec3(.035,.042,.06)*(1.+.6*n.y+.5*n.x);float e=0.,sp=0.;const int N=8;
 for(int i=0;i<N;i++){vec2 u=vec2(h1(vec3(gl_FragCoord.xy,fr*2.1+float(i))),(floor(float(i)*.5)+h1(vec3(gl_FragCoord.yx,fr*4.7+float(i))))/4.);vec3 l;float far,w=lamp(p,u,l,far),nl=dot(n,l);
  if(nl<=0.||w<=0.||min(ball(p,l),cube(p,l))<far)continue;e+=w*nl;if(g>.5){float nh=max(dot(n,normalize(l-d)),0.),a2=.012,k=nh*nh*(a2-1.)+1.;sp+=w*nl*.04*a2/(k*k*4.);}}
 c+=vec3(1.,.95,.88)*(al*e+sp)/float(N)/PI;gl_FragColor=vec4(POST(c),1.);}`;

export default function LampShadow({ names, start }: { names: LampNames; start: LampType }) {
  const { tr, num } = useHub();
  const fresh = (type: LampType) => ({ type, size: names.size[type].start, power: names.power[type].start, dist: 2.5, cone: 60, soft: 0.15, norm: true });
  const [p, setP] = useState(() => fresh(start));
  const set = (x: Partial<typeof p>) => setP((o) => ({ ...o, ...x }));
  const { type } = p;
  const size = names.size[type];
  const power = names.power[type];
  // Lamps are set so each type starts at a readable brightness; the slider changes it from there.
  const base = { point: 24, sun: 3, spot: 24, area: 24 }[type];
  const gain = (names.stops ? 2 ** (p.power - power.start) : p.power / power.start) * (p.norm || type === "sun" ? 1 : (p.size / size.start) ** 2);
  const angular = type === "sun" ? 2 * Math.tan((p.size * Math.PI) / 360) : (p.size * (type === "area" ? 1 : 2)) / p.dist;
  const { canvas, failed } = useShade(SHADER, { ki: KIND[type], sz: type === "sun" ? (p.size * Math.PI) / 180 : p.size, di: p.dist, po: base * gain, co: (p.cone * Math.PI) / 180, bl: p.soft }, FILM, 32);
  const reaching = gain * (type === "sun" ? 1 : (2.5 / p.dist) ** 2);
  const times = (v: number) => `×${num(+v.toFixed(v < 10 ? 2 : 0))}`;

  const { items, reset } = useTasks([
    { id: "soft", label: tr(`Làm bóng mềm hẳn ra chỉ bằng ${size.label}, giữ nguyên khoảng cách`, `Make the shadow clearly soft with ${size.label} alone, keeping the distance`), now: type !== "sun" && angular >= 0.45 && p.dist === 2.5 },
    { id: "sun", label: tr(`Chọn ${names.types.sun} rồi đưa đèn ra xa: ánh sáng có đổi không?`, `Pick ${names.types.sun} and move the lamp away: does the light change?`), now: type === "sun" && p.dist >= 4.5 },
    { id: "beam", label: tr(`Dùng ${names.types.spot} để gom sáng vào quả cầu, viền vùng sáng mờ dần`, `Use ${names.types.spot} to light just the ball, with a fading edge`), now: type === "spot" && p.cone <= 32 && p.soft >= 0.5 },
  ]);

  const note =
    type === "sun" ? (p.dist !== 2.5 ? tr("Đèn đã dời đi mà ảnh không đổi. Loại đèn này coi như ở xa vô tận, chỉ hướng xoay có tác dụng.", "The lamp moved and the picture did not change. This type counts as infinitely far away, so only its rotation matters.")
      : p.size >= 8 ? tr("Góc rộng như trời mỏng mây: tia vẫn cùng hướng, nhưng mép bóng nhòe đi.", "A wide angle, like a hazy sun: the rays still share a direction, but the shadow edge blurs.")
        : tr("Các tia chiếu song song, nên bóng không loe ra và độ sáng như nhau ở mọi nơi.", "The rays are parallel, so shadows do not spread and brightness is the same everywhere."))
      : !p.norm ? tr(`Tắt ${names.normalize}: đèn càng to thì tỏa càng nhiều sáng, nên đổi cỡ cũng đổi luôn độ sáng của ảnh.`, `${names.normalize} is off: a bigger lamp gives more light, so changing its size also changes the brightness.`)
        : type === "spot" ? (p.soft >= 0.5 ? tr(`${names.softness} chỉ làm mềm viền vùng sáng. Mép bóng của vật vẫn do ${size.label} quyết định.`, `${names.softness} only softens the edge of the lit area. The object's shadow still depends on ${size.label}.`)
          : tr("Chùm sáng hình nón. Ngoài nón không có ánh sáng, nên phần sàn xung quanh tối.", "A cone of light. Outside it there is none, so the floor around stays dark."))
          : angular >= 0.45 ? tr("Đèn to so với khoảng cách: bóng chuyển dần từ đậm sang nhạt. Chỗ vật chạm sàn vẫn sắc nét.", "The lamp is large for its distance, so the shadow fades gradually. It stays sharp where objects touch the floor.")
            : angular <= 0.12 ? tr("Đèn nhỏ so với khoảng cách: mép bóng sắc như cắt.", "The lamp is small for its distance: the shadow edge is razor sharp.")
              : tr("Đưa đèn ra xa gấp đôi thì ánh sáng tới vật chỉ còn một phần tư.", "Move the lamp twice as far and only a quarter of the light arrives.");
  const title = tr("Loại đèn, cỡ đèn và bóng", "Lamp type, size and shadow");
  return (
    <Interactive
      title={title}
      note={note}
      tasks={items}
      state={`${names.types[type]}, ${size.label} ${p.size}${size.unit ?? ""}, ${power.label} ${p.power}${power.unit ?? ""}, ${p.dist} m, ${names.normalize} ${p.norm}, ${names.cone} ${p.cone}, ${names.softness} ${p.soft}`}
      about={tr(`Độ sáng ban đầu của mỗi loại đèn được chọn cho dễ nhìn. Mô phỏng khái niệm, không phải ảnh render của ${names.software}.`, `Each type starts at a brightness chosen to be easy to see. A concept simulation, not a render from ${names.software}.`)}
      onReset={() => { setP(fresh(start)); reset(); }}
    >
      <div className="relative h-[270px] bg-[#0f1218] sm:h-[370px]">
        <canvas ref={canvas} role="img" aria-label={`${title}: ${names.types[type]}, ${size.label} ${p.size}`} className="absolute inset-0 h-full w-full" />
        <CannotDraw show={failed} />
      </div>
      <Facts items={[[tr("Ánh sáng tới vật", "Light arriving"), times(reaching)], [tr("Mép bóng", "Shadow edge"), angular <= 0.12 ? tr("sắc", "sharp") : angular < 0.45 ? tr("hơi mềm", "a bit soft") : tr("rất mềm", "very soft")], [tr("Độ sáng theo khoảng cách", "Brightness by distance"), type === "sun" ? tr("không đổi", "constant") : tr("giảm nhanh", "falls fast")]]} />
      <div className="space-y-3 p-4">
        <Seg label={tr("Loại đèn", "Lamp type")} options={(Object.keys(KIND) as LampType[]).map((k) => [k, names.types[k]] as const)} value={type} onChange={(k) => setP((o) => ({ ...fresh(k as LampType), dist: o.dist, norm: o.norm }))} />
        <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
          <Range label={size.label} hint={tr("cỡ đèn", "lamp size")} value={p.size} min={size.min} max={size.max} step={size.step} unit={size.unit} onChange={(v) => set({ size: v })} />
          <Range label={power.label} hint={tr("độ mạnh", "how strong")} value={p.power} min={power.min} max={power.max} step={power.step} unit={power.unit} onChange={(v) => set({ power: v })} />
          <Range label={tr("Khoảng cách", "Distance")} hint={tr("đèn tới vật", "lamp to object")} value={p.dist} min={1.5} max={5} step={0.1} unit=" m" onChange={(dist) => set({ dist })} />
          {type === "spot" && <Range label={names.cone} hint={tr("góc nón", "how wide")} value={p.cone} min={10} max={120} unit="°" onChange={(cone) => set({ cone })} />}
          {type === "spot" && <Range label={names.softness} hint={tr("độ mềm viền vùng sáng", "edge of the lit area")} value={p.soft} min={0} max={1} step={0.05} onChange={(soft) => set({ soft })} />}
          {type !== "sun" && <Seg label={names.normalize} options={[["1", tr("Bật", "On")], ["0", tr("Tắt", "Off")]]} value={p.norm ? "1" : "0"} onChange={(v) => set({ norm: v === "1" })} />}
        </div>
      </div>
    </Interactive>
  );
}
