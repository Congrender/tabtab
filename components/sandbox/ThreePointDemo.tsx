"use client";
import { useState } from "react";
import { useHub } from "@/hub/context";
import { CannotDraw, Facts, Interactive, Range, Seg, useTasks } from "@/hub/sandbox";
import { FILM, STUDIO, useShade } from "@/hub/shade";

/** Key, fill and rim lamps around a small character, with a plan of the set. */
const START = { angle: 0, key: 300, fill: 0, rim: 0, solo: "all" };
/** Lamp position: angle around the subject (0 = at the camera), height and distance in meters, and lamp size. */
const FILL = { angle: -50, up: 0.4, far: 2.6 };
const RIM = { angle: 138, up: 1.2, far: 1.8 };

const SHADER = `uniform float ka,kp,fp,rp;${STUDIO}
const int N=7;
vec4 part(int i){return i==0?vec4(0.,1.05,0.,.52):i==1?vec4(0.,-.12,0.,.72):i==2?vec4(-.53,1.2,-.05,.2):i==3?vec4(.53,1.2,-.05,.2):i==4?vec4(0.,.95,.46,.17):i==5?vec4(-.19,1.2,.45,.075):vec4(.19,1.2,.45,.075);}
vec3 color(int i){return i==1?vec3(.10,.24,.36):i<4?vec3(.52,.30,.17):i==4?vec3(.70,.50,.34):vec3(.02);}
int id;float hit(vec3 o,vec3 d){float t=1e9;id=-1;for(int i=0;i<N;i++){vec4 s=part(i);vec3 q=o-s.xyz;float b=dot(q,d),h=b*b-dot(q,q)+s.w*s.w;if(h<0.)continue;float k=-b-sqrt(h);if(k>1e-3&&k<t){t=k;id=i;}}return t;}
// Light from one Area lamp aimed at the head, with a little gloss for the eyes and nose (g).
vec3 lamp(vec3 p,vec3 n,vec3 v,float g,float an,float up,float far,float size,float w,vec3 tint,float sd){if(w<=0.)return vec3(0.);an=radians(an);
 vec3 c=vec3(-sin(an)*far,.85+up,cos(an)*far),D=normalize(vec3(0.,.85,0.)-c),a=normalize(cross(vec3(0.,1.,0.),D)),b=cross(D,a);float e=0.;
 for(int i=0;i<3;i++){vec2 u=vec2(h1(vec3(gl_FragCoord.xy,fr*2.1+float(i)+sd)),h1(vec3(gl_FragCoord.yx,fr*4.7+float(i)+sd)))-.5;vec3 l=c+(a*u.x+b*u.y)*size-p;float r=length(l);l/=r;float nl=dot(n,l),m=dot(-l,D);if(nl<=0.||m<=0.||hit(p,l)<r)continue;
  float nh=max(dot(n,normalize(l+v)),0.),q=nh*nh*(.02-1.)+1.;e+=w*m*nl/(r*r)*(1.+g*.001/(q*q));}
 return tint*e/3.;}
void main(){vec2 q=(gl_FragCoord.xy+vec2(h1(vec3(gl_FragCoord.xy,fr*3.7)),h1(vec3(gl_FragCoord.yx+9.,fr*5.3)))-.5*R)/R.y;q*=max(1.,.8*R.y/R.x);
 vec3 o=vec3(0.,1.2,5.6),f=normalize(vec3(0.,.85,0.)-o),x=normalize(cross(f,vec3(0.,1.,0.))),y=cross(x,f),d=normalize(f*2.7+q.x*x+q.y*y);
 float t=hit(o,d);int k=id;vec3 c=vec3(.012,.013,.017);
 if(k>=0){vec4 s=part(k);vec3 p=o+d*t,n=(p-s.xyz)/s.w,al=color(k),v=-d;p+=n*2e-3;float g=k>4?40.:1.;
  vec3 l=lamp(p,n,v,g,ka,1.1,2.6,1.,kp,vec3(1.,.93,.84),0.)+lamp(p,n,v,g,${FILL.angle}.,${FILL.up},${FILL.far},2.,fp,vec3(.86,.93,1.),20.)+lamp(p,n,v,g,${RIM.angle}.,${RIM.up},${RIM.far},.8,rp,vec3(1.),40.);
  c=al*(l/PI+.006);}
 gl_FragColor=vec4(POST(c),1.);}`;

/** Scene light per watt, for lamps at the distances above. */
const GAIN = 0.075;

export default function ThreePointDemo() {
  const { tr, num } = useHub();
  const [p, setP] = useState(START);
  const set = (x: Partial<typeof START>) => setP((o) => ({ ...o, ...x }));
  const on = (k: string, watts: number) => (p.solo === "all" || p.solo === k ? watts * GAIN : 0);
  const { canvas, failed } = useShade(SHADER, { ka: p.angle, kp: on("key", p.key), fp: on("fill", p.fill), rp: on("rim", p.rim) }, FILM, 32);
  const ratio = p.fill / Math.max(p.key, 1);
  const side = p.angle >= 30 && p.angle <= 60;
  const { items, reset } = useTasks([
    { id: "key", label: tr("Đưa Key chếch khoảng 45° để khuôn mặt nổi khối", "Move Key to about 45° so the face gains shape"), now: side && p.key >= 100 },
    { id: "fill", label: tr("Thêm Fill bằng 25–50% Key: vùng tối còn thấy được, bóng không mất", "Add Fill at 25–50% of Key: the dark side becomes readable, the shadow stays"), now: side && p.key >= 100 && ratio >= 0.25 && ratio <= 0.5 },
    { id: "rim", label: tr("Bật Rim cho tới khi viền tai và đầu tách khỏi nền", "Raise Rim until the ears and head stand out from the background"), now: p.rim >= 150 },
  ]);
  const note =
    p.solo !== "all" ? tr("Đang xem riêng một đèn. Cách nhanh nhất để biết đèn đó góp gì; đèn nào không thêm được gì thì bỏ.", "You are seeing one lamp alone. It is the quickest way to learn what each lamp adds; drop the ones that add nothing.")
      : p.angle < 20 ? tr("Key ở sát máy quay: bóng nấp sau lưng nhân vật, khuôn mặt bẹt như chụp đèn flash.", "Key sits next to the camera: shadows hide behind the character and the face looks flat, like a flash photo.")
        : p.angle > 70 ? tr("Key chiếu ngang: nửa khuôn mặt chìm vào bóng tối. Kịch tính, nhưng khó đọc.", "Key comes from the side: half the face falls into darkness. Dramatic, but hard to read.")
          : p.fill === 0 ? tr("Khối đã rõ, nhưng phía tối đen kịt. Thêm Fill ở phía đối diện.", "The shape is clear, but the dark side is pitch black. Add Fill on the opposite side.")
            : ratio > 0.6 ? tr("Fill gần bằng Key nên bóng gần như biến mất và khối bị bẹt lại.", "Fill nearly matches Key, so the shadow almost disappears and the shape flattens again.")
              : p.rim < 100 ? tr("Hai đèn trước đã cân. Phần đầu vẫn lẫn vào nền tối: tăng Rim.", "The two front lamps are balanced. The head still melts into the dark background: raise Rim.")
                : ratio < 0.25 ? tr("Fill dưới một phần tư Key: tương phản mạnh, hợp với cảnh căng thẳng.", "Fill is under a quarter of Key: strong contrast, right for a tense scene.")
                  : tr("Đủ ba đèn: Key tạo khối, Fill đỡ vùng tối, Rim tách viền khỏi nền.", "All three at work: Key gives shape, Fill lifts the dark side, Rim separates the edge.");
  const spot = (angle: number, far: number) => [100 - Math.sin((angle * Math.PI) / 180) * far * 27, 104 + Math.cos((angle * Math.PI) / 180) * far * 28];
  const lamps = [
    { id: "key", name: "Key", at: spot(p.angle, 2.6), watts: p.key, color: "#ffc861" },
    { id: "fill", name: "Fill", at: spot(FILL.angle, FILL.far), watts: p.fill, color: "#8ec5ff" },
    { id: "rim", name: "Rim", at: spot(RIM.angle, RIM.far), watts: p.rim, color: "#ffffff" },
  ];
  return (
    <Interactive
      title={tr("Bố trí ba đèn", "Setting three lamps")}
      note={note}
      tasks={items}
      state={`Key ${p.angle}° ${p.key} W, Fill ${p.fill} W, Rim ${p.rim} W, ${p.solo}`}
      about={tr("Ba đèn Area, cỡ 1 m, 2 m và 0,8 m. Số W dùng để so các đèn với nhau. Mô phỏng khái niệm, không phải ảnh render của Blender.", "Three Area lamps, 1 m, 2 m and 0.8 m in size. Watts are for comparing the lamps. A concept simulation, not a Blender render.")}
      onReset={() => { setP(START); reset(); }}
    >
      <div className="grid bg-[#0f1218] sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="relative h-[300px] sm:h-[380px]">
          <canvas ref={canvas} role="img" aria-label={tr("Nhân vật dưới ba đèn", "Character lit by three lamps")} className="absolute inset-0 h-full w-full" />
          <CannotDraw show={failed} />
        </div>
        <svg viewBox="0 0 200 220" className="mx-auto block h-[200px] w-full border-t border-[#2b3140] sm:h-full sm:border-l sm:border-t-0" role="img" aria-label={tr(`Sơ đồ nhìn từ trên: Key ở ${p.angle}°`, `Plan from above: Key at ${p.angle}°`)}>
          <text x="8" y="16" fontSize="10" fill="#aab3c5">{tr("nhìn từ trên xuống", "from above")}</text>
          <circle cx="100" cy="104" r="70.2" fill="none" stroke="#2b3140" strokeDasharray="3 4" />
          {lamps.map(({ id, name, at: [x, y], watts, color }) => {
            const lit = watts > 0 && (p.solo === "all" || p.solo === id);
            return (
              <g key={id} opacity={lit ? 1 : 0.35}>
                {lit && <line x1={x} y1={y} x2="100" y2="104" stroke={color} strokeWidth={1 + watts / 120} opacity=".45" />}
                <circle cx={x} cy={y} r="8" fill={color} />
                <text x={x - 12} y={y + 4} fontSize="11" fontWeight="600" textAnchor="end" fill="#fff">{name}</text>
              </g>
            );
          })}
          <circle cx="100" cy="104" r="13" fill="#b0713f" />
          <path d="M92 198h16v12h-16zM95 198l5-7 5 7z" fill="#dfe5f2" />
          <text x="116" y="208" fontSize="10" fill="#aab3c5">{tr("máy quay", "camera")}</text>
        </svg>
      </div>
      <Facts items={[["Key : Fill", p.fill ? `${num(+(p.key / p.fill).toFixed(1))} : 1` : "–"], [tr("Fill so với Key", "Fill vs Key"), `${Math.round(ratio * 100)}%`], [tr("Góc Key", "Key angle"), `${p.angle}°`]]} />
      <div className="grid gap-x-8 gap-y-3 p-4 sm:grid-cols-2">
        <Range label={tr("Góc Key", "Key angle")} hint={tr("lệch khỏi máy quay", "away from the camera")} value={p.angle} min={0} max={90} unit="°" onChange={(angle) => set({ angle })} />
        <Range label="Key ‣ Power" hint={tr("đèn chính", "main lamp")} value={p.key} min={0} max={600} step={10} unit=" W" onChange={(key) => set({ key })} />
        <Range label="Fill ‣ Power" hint={tr("đèn phụ", "softens the dark side")} value={p.fill} min={0} max={600} step={10} unit=" W" onChange={(fill) => set({ fill })} />
        <Range label="Rim ‣ Power" hint={tr("đèn viền", "outlines the edge")} value={p.rim} min={0} max={600} step={10} unit=" W" onChange={(rim) => set({ rim })} />
        <Seg label={tr("Xem riêng từng đèn", "See one lamp alone")} options={[["all", tr("Cả ba", "All")], ["key", "Key"], ["fill", "Fill"], ["rim", "Rim"]]} value={p.solo} onChange={(solo) => set({ solo })} />
      </div>
    </Interactive>
  );
}
