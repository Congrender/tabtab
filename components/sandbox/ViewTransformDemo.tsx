"use client";
import { useState } from "react";
import { useHub } from "@/hub/context";
import { CannotDraw, Interactive, Range, Seg, useTasks } from "@/hub/sandbox";
import { TOOLS, useShade } from "@/hub/shade";

/**
 * One picture shown through two View Transforms side by side.
 * The AgX and Khronos PBR Neutral formulas follow the ones in three.js (MIT); that AgX is itself based on Blender's.
 */
const VIEWS = [["agx", "AgX"], ["neutral", "Khronos PBR Neutral"], ["false", "False Color"]] as const;
const START = { exposure: 0, view: "agx" };

const SHADER = `uniform float ev,vw;${TOOLS}
vec3 env(vec3 d){vec3 c=mix(vec3(.05,.055,.07),vec3(.2,.22,.27),smoothstep(-.2,.9,d.y));return c+vec3(1.,.95,.88)*9.*box(d,vec3(-2.4,2.6,2.),vec2(.9,.7),.05)+vec3(.7,.85,1.)*2.5*box(d,vec3(3.4,.9,.8),vec2(.3,1.5),.05);}
vec3 ball(vec3 n,vec3 al,float ro,float rn){vec3 v=vec3(0.,0.,1.),df=vec3(0.),F;mat3 b=basis(n);for(int i=0;i<16;i++){vec2 u=seq(float(i)+.5,rn);float k=sqrt(u.y);df+=env(b*vec3(k*cos(2.*PI*u.x),k*sin(2.*PI*u.x),sqrt(1.-u.y)));}vec3 s=spec(n,v,ro,vec3(.04),rn,F);return df/16.*al*(1.-F)+s;}
vec3 srgb(vec3 c){c=clamp(c,0.,1.);return mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}
vec3 curve(vec3 x){vec3 a=x*x,b=a*a;return 15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232;}
vec3 agx(vec3 c){c=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956)*c;c=mat3(.856627153,.137318973,.111898213,.0951212405,.761241991,.0767994186,.0482516061,.101439036,.811302368)*c;
 c=curve(clamp((log2(max(c,1e-10))+12.47393)/16.499999,0.,1.));c=mat3(1.12710058,-.141329763,-.141329763,-.110606643,1.15782370,-.110606643,-.0164939387,-.0164939387,1.25193641)*c;
 c=pow(max(c,0.),vec3(2.2));return mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187)*c;}
vec3 neutral(vec3 c){float x=min(c.r,min(c.g,c.b));c-=x<.08?x-6.25*x*x:.04;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float q=1.-.0576/(p-.52);return mix(c*q/p,vec3(q),1.-1./(.15*(p-q)+1.));}
// Bands from the table in the manual.
vec3 heat(vec3 c){float l=dot(c,vec3(.2126,.7152,.0722));return l<1e-6?vec3(0.):l<5e-4?vec3(.08,.12,.6):l<5e-3?vec3(.1,.4,.8):l<.05?vec3(.1,.7,.8):l<.16?vec3(.1,.65,.45):l<.22?vec3(.5):l<.35?vec3(.6,.8,.2):l<.55?vec3(.95,.88,.15):l<.8?vec3(.95,.55,.1):l<.97?vec3(.85,.1,.08):vec3(1.);}
void main(){float rn=fract(h1(vec3(gl_FragCoord.xy,7.1))+fr*.61803399),wide=step(R.y*1.3,R.x);vec2 H=mix(vec2(R.x,R.y*.5),vec2(R.x*.5,R.y),wide),p=gl_FragCoord.xy;
 bool right=wide>.5?p.x>H.x:p.y<H.y;if(wide>.5){if(right)p.x-=H.x;}else if(!right)p.y-=H.y;
 vec2 q=(p+vec2(rn,fract(rn*51.))-.5*H)/min(H.y/2.5,H.x/4.5);q.x+=.02;vec3 c=mix(vec3(.05,.055,.07),vec3(.11,.12,.15),smoothstep(-1.4,1.4,q.y));
 vec2 a=q-vec2(-1.1,0.);float r=dot(a,a);if(r<1.){vec3 n=vec3(a,sqrt(1.-r));c=ball(n,vec3(.62,.05,.035),.35,rn);}
 vec3 e=vec3(.03,.10,1.);a=q-vec2(.72,.42);r=length(a);c+=e*.18*exp(-r*2.2);if(r<.52)c=e*(.5+1.6*sqrt(1.-r*r/.2704));
 e=vec3(1.,.30,.03);a=q-vec2(1.55,-.42);r=length(a);c+=e*.18*exp(-r*2.2);if(r<.52)c=e*(.5+1.6*sqrt(1.-r*r/.2704));
 c*=ev;c=!right?srgb(c):vw<.5?srgb(agx(c)):vw<1.5?srgb(neutral(c)):heat(c);
 float seam=wide>.5?abs(gl_FragCoord.x-H.x):abs(gl_FragCoord.y-H.y);gl_FragColor=vec4(POST(seam<1.?vec3(0.):c),1.);}`;

export default function ViewTransformDemo() {
  const { tr } = useHub();
  const [p, setP] = useState(START);
  const set = (x: Partial<typeof START>) => setP((o) => ({ ...o, ...x }));
  const { exposure, view } = p;
  // The shader already outputs screen colors, because the two halves use different transforms.
  const { canvas, failed } = useShade(SHADER, { ev: 2 ** exposure, vw: VIEWS.findIndex(([id]) => id === view) }, "return c;", 24);
  const { items, reset } = useTasks([
    { id: "clip", label: tr("Tăng Exposure tới khi đèn lam bên Standard ngả sang xanh ngọc, trong khi AgX nhạt dần về trắng", "Raise Exposure until the blue lamp turns cyan in Standard, while AgX fades it toward white"), now: view === "agx" && exposure >= 3 },
    { id: "false", label: tr("Dùng False Color, chỉnh Exposure tới khi phần sáng của quả cầu đỏ có màu xám hoặc xanh lá", "With False Color, set Exposure so the lit side of the red ball reads gray or green"), now: view === "false" && exposure >= 2 && exposure <= 2.5 },
    { id: "brand", label: tr("Chọn View giữ màu đỏ của quả cầu sát màu gốc nhất, ở Exposure 0", "Pick the View that keeps the ball's red closest to the original, at Exposure 0"), now: view === "neutral" && exposure === 0 },
  ]);
  const note =
    view === "false" ? tr("Bản đồ độ sáng, không phải màu thật. Xám là vừa, vàng tới đỏ là quá sáng, trắng là cháy, xanh dương là rất tối.", "A map of brightness, not real color. Gray is well exposed, yellow to red is too bright, white is clipped, blue is very dark.")
      : exposure >= 3 ? tr("Standard cắt từng kênh màu ở mức tối đa: đèn lam thành xanh ngọc, đèn cam thành vàng. Bên phải nén vùng sáng nên màu nhạt dần về trắng, giống phim chụp.", "Standard cuts each color channel at its maximum: the blue lamp turns cyan, the orange one yellow. The right side compresses highlights, so colors fade to white like film.")
        : view === "neutral" ? tr("Khronos PBR Neutral gần như không động vào các màu vừa sáng, chỉ nén phần rất chói. Hợp với ảnh sản phẩm cần đúng màu.", "Khronos PBR Neutral barely touches mid-bright colors and only compresses strong glare. Good for product shots that need exact color.")
          : exposure <= -2 ? tr("Ảnh tối đi đều. Mỗi −1 là giảm một nửa ánh sáng của cả ảnh, không cần sửa từng đèn.", "The whole picture gets darker. Each −1 halves the light, without touching any lamp.")
            : tr("Cùng một ảnh render, chỉ khác cách hiển thị. AgX dịu và nhạt hơn một chút ngay cả ở vùng sáng vừa.", "The same render, only shown differently. AgX is softer and a little paler even in the midtones.");
  const tag = "pointer-events-none absolute rounded-hub bg-black/60 px-2 py-1 text-[12px] text-white";
  return (
    <Interactive
      title={tr("Một ảnh, hai cách hiển thị", "One picture, two ways to show it")}
      note={note}
      tasks={items}
      state={`${VIEWS.find(([id]) => id === view)![1]}, Exposure ${exposure}`}
      about={tr("Công thức AgX ở đây là bản xấp xỉ, nên có thể lệch nhẹ so với Blender. Mô phỏng khái niệm, không phải ảnh render của Blender.", "The AgX formula here is an approximation and may differ slightly from Blender's. A concept simulation, not a Blender render.")}
      onReset={() => { setP(START); reset(); }}
    >
      <div className="relative h-[400px] bg-[#0f1218] sm:h-[250px]">
        <canvas ref={canvas} role="img" aria-label={tr("Cùng một cảnh, một bên Standard, một bên là View đang chọn", "The same scene, Standard on one side, the chosen View on the other")} className="absolute inset-0 h-full w-full" />
        <CannotDraw show={failed} />
        <span className={`${tag} left-3 top-3`}>Standard</span>
        <span className={`${tag} left-3 top-[calc(50%+12px)] sm:left-[calc(50%+12px)] sm:top-3`}>{VIEWS.find(([id]) => id === view)![1]}</span>
      </div>
      <div className="grid gap-x-8 gap-y-3 p-4 sm:grid-cols-2">
        <Range label="Exposure" hint={tr("độ sáng cả ảnh, tính theo stop", "whole picture, in stops")} value={exposure} min={-3} max={5} step={0.5} onChange={(v) => set({ exposure: v })} />
        <Seg label={tr("View của nửa bên kia", "View on the other half")} options={VIEWS} value={view} onChange={(v) => set({ view: v })} />
      </div>
    </Interactive>
  );
}
