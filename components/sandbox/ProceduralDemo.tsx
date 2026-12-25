"use client";
import { useHub } from "@/hub/context";
import { Range, Seg } from "@/hub/sandbox";
import { Controls, Frame, RAY, ShadeView, useParams } from "./kit";

/** Noise and Voronoi through a Color Ramp, on a ball and a floor. No UVs anywhere. */
type Texture = "noise" | "voronoi";
type Feature = "f1" | "edge";
const START = { texture: "noise" as Texture, feature: "f1" as Feature, scale: 3, detail: 0, rough: 0.5, random: 1, low: 0, high: 1, constant: false };
const SHADER = `uniform float ty,ft,sc,de,ro,rn,lo,hi,co;${RAY}
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float g(vec3 i,vec3 f){return dot(h3(i)*2.-1.,f);}
float perlin(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(g(i,f),g(i+vec3(1,0,0),f-vec3(1,0,0)),u.x),mix(g(i+vec3(0,1,0),f-vec3(0,1,0)),g(i+vec3(1,1,0),f-vec3(1,1,0)),u.x),u.y),mix(mix(g(i+vec3(0,0,1),f-vec3(0,0,1)),g(i+vec3(1,0,1),f-vec3(1,0,1)),u.x),mix(g(i+vec3(0,1,1),f-vec3(0,1,1)),g(i+vec3(1),f-vec3(1)),u.x),u.y),u.z);}
float noise(vec3 p){float s=0.,a=1.,n=0.;for(int i=0;i<9;i++){float w=clamp(de-float(i)+1.,0.,1.);if(w<=0.)break;s+=perlin(p)*a*w;n+=a*w;a*=ro;p=p*2.+vec3(5.2,1.3,2.8);}return .5+s/n*.75;}
float voronoi(vec3 p){vec3 i=floor(p),f=fract(p),m=vec3(0.);float d=9.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 c=vec3(x,y,z),r=c+.5+(h3(i+c)-.5)*rn-f;float l=length(r);if(l<d){d=l;m=r;}}
 if(ft<.5)return d;float e=9.;
 for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++)for(int z=-2;z<=2;z++){vec3 c=vec3(x,y,z),r=c+.5+(h3(i+c)-.5)*rn-f,k=r-m;float l=length(k);if(l>1e-3)e=min(e,dot(.5*(m+r),k/l));}return e;}
vec3 ramp(float f){float t=hi<=lo?step(lo,f):clamp((f-lo)/(hi-lo),0.,1.);if(co>.5)t=step(hi,f);return mix(vec3(.018,.022,.03),vec3(.82,.44,.16),t);}
float rn2(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
vec3 tex(vec3 p){vec3 q=p*sc;return ramp(ty<.5?noise(q):voronoi(q));}
void main(){vec2 j=vec2(rn2(gl_FragCoord.xy+fr),rn2(gl_FragCoord.yx+fr*1.7))-.5;vec3 o,d;ray(gl_FragCoord.xy+j,6.,2.5,vec3(.15,.8,0.),o,d);vec3 L=normalize(vec3(.6,.9,.55)),c=vec3(.0055,.0075,.0115);
 vec3 s=vec3(-.95,.85,0.),q=o-s;float b=dot(q,d),h=b*b-dot(q,q)+.72;float t=1e9;vec3 n;
 if(h>0.){t=-b-sqrt(h);n=normalize(q+d*t);vec3 p=n*.85;c=tex(p)*(.2+1.05*max(dot(n,L),0.))+.35*pow(max(dot(reflect(d,n),L),0.),40.);}
 else{vec3 bc=vec3(1.05,.75,0.),m=1./d,k=m*(o-bc),e=abs(m)*vec3(.72),a=-k-e,z=-k+e;float u=max(max(a.x,a.y),a.z),v=min(min(z.x,z.y),z.z);
  if(u<v&&u>0.){n=-sign(d)*step(a.yzx,a.xyz)*step(a.zxy,a.xyz);c=tex(o+d*u-bc)*(.24+.95*max(dot(n,L),0.));}
  else if(d.y<0.){vec3 p=o-d*o.y/d.y;float sh=1.;vec3 r=p-s;float w=dot(r,L),x=w*w-dot(r,r)+.72;if(x>0.&&w<0.)sh=.35;c=vec3(.03,.037,.05)*sh*exp(-.02*dot(p,p));}}
 gl_FragColor=vec4(POST(c),1.);}`;

export default function ProceduralDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const noise = p.texture === "noise";
  const edge = !noise && p.feature === "edge";
  const sharp = p.constant || p.high - p.low <= 0.12;
  const note = noise
    ? sharp ? tr("Hai điểm màu sát nhau (hoặc Constant) biến vân mờ thành mảng có ranh giới rõ, như vết gỉ hay vết sơn.", "Two stops close together (or Constant) turn soft noise into patches with a clear border, like rust or paint.")
      : p.detail >= 4 ? tr("Detail cao chồng thêm nhiều lớp nhiễu nhỏ dần. Roughness quyết định các lớp nhỏ đó rõ tới đâu.", "High Detail stacks more and more layers of finer noise. Roughness decides how strong those fine layers are.")
        : tr("Noise mới chỉ có một lớp nên trông như mây mờ. Tăng Detail, rồi kéo hai điểm của Color Ramp lại gần nhau.", "With a single layer, Noise looks like soft clouds. Raise Detail, then move the two Color Ramp stops closer together.")
    : p.random === 0 ? tr("Randomness 0: các điểm hạt giống nằm đúng giữa ô lưới, nên thành lưới vuông đều tăm tắp.", "Randomness 0: the seed points sit in the middle of a grid, so the cells line up perfectly.")
      : edge ? tr("Distance to Edge đo khoảng cách tới viền ô. Kéo hai điểm màu về gần 0 là ra mạch vữa giữa các viên đá.", "Distance to Edge measures how far you are from the cell border. Pull both stops close to 0 to get the mortar between stones.")
        : tr("F1 đo khoảng cách tới hạt giống gần nhất: tối ở tâm ô, sáng dần ra ngoài.", "F1 measures the distance to the nearest seed: dark in the middle of a cell, lighter toward the outside.");
  return (
    <Frame
      title={tr("Từ con số tới hoa văn", "From numbers to a pattern")}
      note={note}
      params={params}
      about={tr("Hoa văn tính theo tọa độ 3D nên không có đường nối. Kéo hình để xoay. Mô phỏng khái niệm, không phải Blender.", "The pattern is computed in 3D, so there are no seams. Drag the picture to turn it. A concept simulation, not Blender.")}
      tasks={[
        { id: "rust", label: tr("Làm vết gỉ: mảng loang có mép lởm chởm và ranh giới rõ", "Make rust: patches with ragged edges and a clear border"), now: noise && p.detail >= 4 && sharp && p.high >= 0.3 && p.low <= 0.7 },
        { id: "stone", label: tr("Làm tường đá: viên đá sáng, mạch tối mảnh ở giữa", "Make a stone wall: light stones with thin dark joints"), now: edge && p.random >= 0.5 && p.high <= 0.15 },
        { id: "grid", label: tr("Biến các viên đá thành gạch vuông đều nhau", "Turn the stones into even square tiles"), now: edge && p.random === 0 && p.high <= 0.15 },
      ]}
    >
      <ShadeView shader={SHADER} frames={8} pitch={0.3} yaw={0.45} label={tr("Quả cầu và khối hộp phủ texture", "A ball and a cube with the texture")} uniforms={{ ty: noise ? 0 : 1, ft: p.feature === "edge" ? 1 : 0, sc: p.scale, de: p.detail, ro: p.rough, rn: p.random, lo: Math.min(p.low, p.high), hi: p.high, co: p.constant ? 1 : 0 }} />
      <Controls>
        <div className="space-y-2">
          <Seg label="Texture" value={p.texture} onChange={(v) => set({ texture: v as Texture })} options={[["noise", "Noise Texture"], ["voronoi", "Voronoi Texture"]]} />
          <Range label="Scale" value={p.scale} min={0.5} max={12} step={0.5} onChange={(scale) => set({ scale })} />
          {noise ? <><Range label="Detail" value={p.detail} min={0} max={8} step={0.5} onChange={(detail) => set({ detail })} /><Range label="Roughness" value={p.rough} min={0} max={1} step={0.05} onChange={(rough) => set({ rough })} /></>
            : <><Seg label="Feature" value={p.feature} onChange={(v) => set({ feature: v as Feature })} options={[["f1", "F1"], ["edge", "Distance to Edge"]]} /><Range label="Randomness" value={p.random} min={0} max={1} step={0.05} onChange={(random) => set({ random })} /></>}
        </div>
        <div className="space-y-2">
          <div className="text-sm font-semibold">Color Ramp</div>
          <div aria-hidden className="h-6 rounded-hub border border-hub-line" style={{ background: p.constant ? `linear-gradient(90deg,#24262e ${p.high * 100}%,#e8b271 ${p.high * 100}%)` : `linear-gradient(90deg,#24262e ${Math.min(p.low, p.high) * 100}%,#e8b271 ${p.high * 100}%)` }} />
          <Range label={tr("Điểm tối", "Dark stop")} value={p.low} min={0} max={1} step={0.02} onChange={(low) => set({ low, high: Math.max(low, p.high) })} />
          <Range label={tr("Điểm sáng", "Light stop")} value={p.high} min={0} max={1} step={0.02} onChange={(high) => set({ high, low: Math.min(high, p.low) })} />
          <Seg label="Interpolation" value={p.constant ? "constant" : "linear"} onChange={(v) => set({ constant: v === "constant" })} options={[["linear", "Linear"], ["constant", "Constant"]]} />
        </div>
      </Controls>
    </Frame>
  );
}
