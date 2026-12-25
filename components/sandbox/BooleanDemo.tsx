"use client";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { Check, Controls, Frame, RAY, ShadeView, useParams } from "./kit";

/** Box and cutter combined with Difference, Union or Intersect, drawn from distance functions. */
type Operation = "difference" | "union" | "intersect";
const START = { op: "union" as Operation, cutter: "cylinder" as "cylinder" | "sphere", size: 0.4, x: 0.4, z: 1.3, ghost: true };
const SHADER = `uniform float op,cy,sz,cx,cz,gh;${RAY}
float A(vec3 p){vec3 q=abs(p-vec3(0.,.6,0.))-vec3(.9,.6,.6);return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float B(vec3 p){p-=vec3(cx,cz,0.);if(cy<.5)return length(p)-sz;vec2 d=vec2(length(p.xz)-sz,abs(p.y)-.7);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float M(vec3 p){float a=A(p),b=B(p);return op<.5?max(a,-b):op<1.5?min(a,b):max(a,b);}
float march(vec3 o,vec3 d,int k){float t=0.;for(int i=0;i<110;i++){vec3 p=o+d*t;float h=k==0?M(p):B(p);if(h<.0008)return t;t+=h*.9;if(t>16.)break;}return -1.;}
vec3 N(vec3 p,int k){vec2 e=vec2(.0012,0.);
 #define F(q) (k==0?M(q):B(q))
 return normalize(vec3(F(p+e.xyy)-F(p-e.xyy),F(p+e.yxy)-F(p-e.yxy),F(p+e.yyx)-F(p-e.yyx)));}
float h2(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
vec3 light(vec3 n,vec3 c){return c*(.28+.9*max(dot(n,normalize(vec3(.5,.9,.45))),0.)+.18*max(n.y,0.));}
void main(){vec2 j=vec2(h2(gl_FragCoord.xy+fr),h2(gl_FragCoord.yx+fr*1.7))-.5;vec3 o,d;ray(gl_FragCoord.xy+j,7.,2.3,vec3(0.,.65,0.),o,d);
 vec3 c=vec3(.0055,.0075,.0115);if(d.y<0.){vec3 p=o-d*o.y/d.y;vec2 g=abs(fract(p.xz*2.-.5)-.5);if(length(p.xz)<6.&&min(g.x,g.y)<.02)c=vec3(.022,.028,.04);}
 float t=march(o,d,0);if(t>0.){vec3 p=o+d*t,n=N(p,0);bool cut=abs(B(p))<abs(A(p));c=light(n,cut?vec3(.85,.4,.1):vec3(.42,.47,.56));}
 if(gh>.5){float g=march(o,d,1);if(g>0.&&(t<0.||g<t-.002)){float rim=pow(1.-abs(dot(N(o+d*g,1),d)),2.);c=mix(c,vec3(.25,.55,1.),.12+.55*rim);}}
 gl_FragColor=vec4(POST(c),1.);}`;

export default function BooleanDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const cylinder = p.cutter === "cylinder";
  const reach = cylinder ? 0.7 : p.size;
  const [low, high] = [p.z - reach, p.z + reach];
  const touches = low < 1.2 && high > 0 && Math.abs(p.x) - p.size < 0.9;
  const inside = Math.abs(p.x) + p.size < 0.9 && p.size < 0.6;
  const through = cylinder && low < -0.001 && high > 1.201 && inside;
  const blind = low > 0.05 && low < 1.1 && high > 1.2 && inside;
  const flush = cylinder && (Math.abs(high - 1.2) < 0.001 || Math.abs(low) < 0.001);
  const dice = p.op === "intersect" && !cylinder && Math.abs(p.x) <= 0.1 && Math.abs(p.z - 0.6) <= 0.1 && p.size > 0.62 && p.size < 1.15;
  const note = !touches ? tr("Hai khối không chạm nhau. Difference không khoét được gì, Intersect thì không còn gì cả.", "The two shapes do not touch. Difference has nothing to cut, and Intersect leaves nothing at all.")
    : flush ? tr("Mặt vật cắt trùng khít với mặt hộp. Trong Blender đây là chỗ solver Float dễ lỗi; hãy cho vật cắt thò ra một chút, hoặc dùng Exact.", "The cutter's face lies exactly on the box's face. In Blender this is where the Float solver tends to fail; let the cutter stick out a little, or use Exact.")
      : p.op === "union" ? tr("Union: hai khối nhập làm một, phần nằm trong lòng nhau bị xóa.", "Union: both shapes become one, and the parts buried inside each other are removed.")
        : p.op === "intersect" ? tr("Intersect: chỉ giữ phần chung của hộp và vật cắt.", "Intersect: only the part shared by the box and the cutter remains.")
          : through ? tr("Vật cắt thò ra cả trên lẫn dưới nên lỗ xuyên suốt.", "The cutter sticks out at the top and the bottom, so the hole goes all the way through.")
            : blind ? tr(`Vật cắt dừng cách đáy ${low.toFixed(1)} m nên thành lỗ cụt. Mặt cam là hình của vật cắt để lại.`, `The cutter stops ${low.toFixed(1)} m above the bottom, so the hole is blind. The orange faces are the print the cutter leaves.`)
              : tr("Difference: phần hộp nằm trong vật cắt bị khoét đi.", "Difference: the part of the box inside the cutter is carved away.");
  return (
    <Frame
      title={tr("Khoét, gộp, lấy phần chung", "Carve, join, keep the overlap")}
      note={note}
      params={params}
      about={tr("Mặt cam đến từ vật cắt. Kéo hình để xoay. Mô phỏng khái niệm, không phải Blender.", "Orange faces come from the cutter. Drag the picture to turn it. A concept simulation, not Blender.")}
      tasks={[
        { id: "blind", label: tr("Khoét một lỗ cụt: lõm từ trên xuống nhưng không thủng đáy", "Carve a blind hole: sunk from the top without breaking the bottom"), now: p.op === "difference" && blind && !flush },
        { id: "through", label: tr("Khoét một lỗ tròn xuyên từ trên xuống dưới", "Carve a round hole all the way from top to bottom"), now: p.op === "difference" && through },
        { id: "dice", label: tr("Tạo khối bo góc như con xúc xắc", "Make a block with rounded corners, like a die"), now: dice },
      ]}
    >
      <ShadeView shader={SHADER} frames={8} pitch={0.55} label={tr("Hộp sau modifier Boolean", "The box after the Boolean modifier")} uniforms={{ op: { difference: 0, union: 1, intersect: 2 }[p.op], cy: cylinder ? 1 : 0, sz: p.size, cx: p.x, cz: p.z, gh: p.ghost ? 1 : 0 }} />
      <Facts items={[[tr("Hộp", "Box"), "1.8 × 1.2 × 1.2 m"], [tr("Đáy vật cắt", "Cutter bottom"), `Z ${low.toFixed(1)} m`], [tr("Đỉnh vật cắt", "Cutter top"), `Z ${high.toFixed(1)} m`]]} />
      <Controls>
        <div className="space-y-3">
          <Seg label="Operation" value={p.op} onChange={(v) => set({ op: v as Operation })} options={[["difference", "Difference"], ["union", "Union"], ["intersect", "Intersect"]]} />
          <Seg label={tr("Vật cắt", "Cutter")} value={p.cutter} onChange={(v) => set({ cutter: v as "cylinder" | "sphere" })} options={[["cylinder", tr("Trụ cao 1.4 m", "Cylinder, 1.4 m tall")], ["sphere", tr("Cầu", "Sphere")]]} />
          <Check label={tr("Hiện vật cắt", "Show the cutter")} value={p.ghost} onChange={(ghost) => set({ ghost })} />
        </div>
        <div>
          <Range label={tr("Vật cắt: Location X", "Cutter: Location X")} value={p.x} min={-1.2} max={1.2} step={0.1} unit=" m" onChange={(x) => set({ x })} />
          <Range label={tr("Vật cắt: Location Z", "Cutter: Location Z")} value={p.z} min={-0.2} max={2} step={0.1} unit=" m" onChange={(z) => set({ z })} />
          <Range label={tr("Vật cắt: bán kính", "Cutter: radius")} value={p.size} min={0.1} max={1.3} step={0.05} unit=" m" onChange={(size) => set({ size })} />
        </div>
      </Controls>
    </Frame>
  );
}
