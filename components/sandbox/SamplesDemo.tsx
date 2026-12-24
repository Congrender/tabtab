"use client";
import { useState } from "react";
import { useHub } from "@/hub/context";
import { CannotDraw, Facts, Interactive, Seg, useTasks } from "@/hub/sandbox";
import { FILM, STUDIO, useShade } from "@/hub/shade";

/** A tiny path tracer: each pass is one sample per pixel. Denoising is a filter that can also look at albedo and normal. */
const SAMPLES = [1, 4, 16, 64, 256];
const START = { samples: 1, denoise: "off" };

const SCENE = `uniform float dn;${STUDIO}
// A room open at the front: 4 m wide and deep, 3 m high, with a matte ball and a mirror ball.
const vec3 M1=vec3(-.85,.65,-.2),M2=vec3(.85,.6,.45);
float sph(vec3 o,vec3 d,vec3 c,float r){vec3 q=o-c;float b=dot(q,d),h=b*b-dot(q,q)+r*r;if(h<0.)return 1e9;float t=-b-sqrt(h);return t>1e-3?t:1e9;}
// Nearest surface: distance, normal, albedo, kind (0 matte, 1 mirror, 2 lamp, -1 nothing).
float hit(vec3 o,vec3 d,out vec3 n,out vec3 al,out float kind){float t=1e9;kind=-1.;n=vec3(0.);al=vec3(1.);float s;vec3 p;
 if(d.y<0.){s=-o.y/d.y;p=o+d*s;if(abs(p.x)<2.&&abs(p.z)<2.){t=s;n=vec3(0.,1.,0.);kind=0.;vec2 q=p.xz*vec2(3.,1.2);q.y+=mod(floor(q.x),2.)*.5;vec2 f=fract(q);float line=step(.05,f.x)*step(.02,f.y);al=mix(vec3(.12,.07,.04),mix(vec3(.42,.25,.13),vec3(.60,.40,.22),h1(vec3(floor(q),2.)))*(.8+.2*sin(p.z*40.+h1(vec3(floor(q),5.))*9.)),line);}}
 else{s=(3.-o.y)/d.y;p=o+d*s;if(s<t&&abs(p.x)<2.&&abs(p.z)<2.){t=s;n=vec3(0.,-1.,0.);al=vec3(.75);kind=abs(p.x)<.3&&abs(p.z)<.3?2.:0.;}}
 if(d.z<0.){s=(-2.-o.z)/d.z;p=o+d*s;if(s>0.&&s<t&&abs(p.x)<2.&&p.y>0.&&p.y<3.){t=s;n=vec3(0.,0.,1.);kind=0.;al=vec3(.72);vec2 q=p.xy-vec2(0.,1.75);if(abs(q.x)<.85&&abs(q.y)<.5){float w=step(.5,fract(q.y*8.))*step(abs(q.x),.7-.35*h1(vec3(floor(q.y*8.),1.,1.)))*step(.25,fract(q.x*9.+h1(vec3(floor(q.y*8.),3.,1.))));al=mix(vec3(.85,.82,.72),vec3(.08,.1,.2),w);}}}
 s=(sign(d.x)*2.-o.x)/d.x;p=o+d*s;if(s>1e-3&&s<t&&abs(p.z)<2.&&p.y>0.&&p.y<3.){t=s;n=vec3(-sign(d.x),0.,0.);kind=0.;al=d.x<0.?vec3(.62,.12,.10):vec3(.12,.36,.42);}
 s=sph(o,d,M1,.65);if(s<t){t=s;n=normalize(o+d*s-M1);kind=0.;al=vec3(.80,.62,.25);}
 s=sph(o,d,M2,.6);if(s<t){t=s;n=normalize(o+d*s-M2);kind=1.;al=vec3(.92);}
 return t;}
void view(vec2 px,out vec3 o,out vec3 d){vec2 q=(px-.5*R)/R.y;q*=max(1.,1.3*R.y/R.x);o=vec3(0.,1.45,7.);d=normalize(vec3(q*3.05,-5.2));}`;

const TRACE = `${SCENE}
float sd=0.;float rnd(){sd+=1.;return h1(vec3(gl_FragCoord.x+sd*37.13,gl_FragCoord.y+sd*17.31+fr*53.7,fr*31.7+sd*7.93));}
void main(){vec3 o,d,n,al,c=vec3(0.),T=vec3(1.);float kind;bool seen=true;view(gl_FragCoord.xy+vec2(rnd(),rnd())-.5,o,d);const vec3 E=vec3(1.,.9,.76)*34.;
 for(int i=0;i<5;i++){float t=hit(o,d,n,al,kind);if(kind<0.)break;if(kind>1.5){if(seen)c+=T*E;break;}
  o+=d*t+n*2e-3;if(kind>.5){T*=al;d=reflect(d,n);seen=true;continue;}
  T*=al;vec3 l=vec3((rnd()-.5)*.6,2.999,(rnd()-.5)*.6)-o,m,a2;float r=length(l),k2;l/=r;float nl=dot(n,l);
  if(nl>0.&&l.y>0.&&hit(o,l,m,a2,k2)>r-.01)c+=T*E*nl*l.y*.36/(PI*r*r);
  float u=rnd(),f=2.*PI*rnd(),s=sqrt(u);d=basis(n)*vec3(s*cos(f),s*sin(f),sqrt(1.-u));seen=false;}
 gl_FragColor=vec4(POST(min(c,vec3(12.))),1.);}`;

// Averages neighbors, over a smaller area the more samples there are. With passes (dn 2) it skips neighbors on another
// surface and divides the albedo out first, so textures survive.
const DENOISE = `${SCENE}
vec3 at(vec2 p){return texture2D(T,p/R).rgb/fr;}
vec3 resolve(vec2 p){if(dn<.5)return at(p);vec3 o,d,n,al,n2,a2,sum=vec3(0.);float k,k2,w=0.,near=R.y/370.*clamp(2.6/sqrt(sqrt(fr)),.35,2.6);view(p,o,d);hit(o,d,n,al,k);if(k>1.5||k<0.)return at(p);
 for(int y=-4;y<=4;y++)for(int x=-4;x<=4;x++){vec2 e=vec2(float(x),float(y)),q=p+e*near;if(q.x<0.||q.y<0.||q.x>R.x||q.y>R.y)continue;float g=exp(-dot(e,e)/9.);vec3 c=at(q);
  if(dn>1.5){view(q,o,d);hit(o,d,n2,a2,k2);g*=k2==k?pow(max(dot(n,n2),0.),24.):0.;c/=max(a2,.02);}
  sum+=c*g;w+=g;}
 return w>0.?sum/w*(dn>1.5?al:vec3(1.)):at(p);}`;

export default function SamplesDemo() {
  const { tr, num } = useHub();
  const [p, setP] = useState(START);
  const set = (x: Partial<typeof START>) => setP((o) => ({ ...o, ...x }));
  const { samples, denoise } = p;
  const { canvas, failed } = useShade(TRACE, { dn: { off: 0, none: 1, full: 2 }[denoise]! }, FILM, samples, DENOISE);
  const { items, reset } = useTasks([
    { id: "clean", label: tr("Làm ảnh sạch mà không bật Denoise", "Get a clean picture without Denoise"), now: denoise === "off" && samples >= 256 },
    { id: "cheap", label: tr("Đạt độ mịn tương tự với số sample ít hơn hẳn", "Get similar smoothness with far fewer samples"), now: denoise === "full" && samples >= 16 && samples <= 64 },
    { id: "lost", label: tr("Làm mất chữ trên tấm bảng dù ảnh trông rất mịn", "Lose the writing on the board even though the picture looks smooth"), now: denoise === "none" && samples <= 4 },
  ]);
  const note =
    denoise === "none" ? (samples <= 4 ? tr("Ảnh mịn, nhưng chữ trên bảng và vân sàn nhòe hết. Chỉ nhìn màu thì bộ khử nhiễu không phân biệt được chi tiết với hạt nhiễu.", "Smooth, but the writing and the floor grain are gone. From color alone, the denoiser cannot tell detail from noise.")
      : tr("Nhiều sample hơn thì bộ khử nhiễu phải đoán ít hơn, nên chi tiết trở lại dần.", "With more samples the denoiser has less to guess, so detail comes back."))
      : denoise === "full" ? (samples <= 4 ? tr("Chữ và vân sàn còn rõ nhờ Albedo và Normal. Nhưng bóng và hình trong quả cầu gương vẫn loang lổ vì có quá ít sample.", "Albedo and Normal keep the writing and floor grain. Shadows and the mirror ball are still blotchy: too few samples.")
        : tr("Đây là cách làm thường dùng: số sample vừa phải, Denoise lo phần nhiễu còn lại.", "This is the usual way to work: a moderate number of samples, and Denoise handles the rest."))
        : samples === 1 ? tr("Mỗi điểm ảnh mới bắn một tia, may thì gặp đèn, rủi thì không. Đó là hạt nhiễu bạn thấy.", "Each pixel has fired one ray, which may or may not find the light. That is the grain you see.")
          : samples >= 256 ? tr("Đã sạch, nhưng tốn gấp 256 lần so với ảnh đầu. Càng về sau, mỗi lần gấp đôi thời gian càng ít thấy khác.", "Clean, but at 256 times the cost of the first picture. The further you go, the less each doubling shows.")
            : tr("Gấp 4 lần số sample thì nhiễu chỉ giảm một nửa.", "Four times the samples only halves the noise.");
  return (
    <Interactive
      title={tr("Số sample, nhiễu và Denoise", "Samples, noise and Denoise")}
      note={note}
      tasks={items}
      state={`Max Samples ${samples}, Denoise ${denoise}`}
      about={tr("Trình duyệt dò tia thật cho căn phòng này. Bộ khử nhiễu ở đây đơn giản hơn OpenImageDenoise nhiều, chỉ để thấy ý chính.", "Your browser really traces rays for this room. The denoiser here is far simpler than OpenImageDenoise and only shows the idea.")}
      onReset={() => { setP(START); reset(); }}
    >
      <div className="relative h-[290px] bg-black sm:h-[400px]">
        <canvas ref={canvas} role="img" aria-label={tr(`Căn phòng với ${samples} sample mỗi điểm ảnh`, `Room with ${samples} samples per pixel`)} className="absolute inset-0 h-full w-full" />
        <CannotDraw show={failed} />
      </div>
      <Facts items={[[tr("Thời gian so với 1 sample", "Time vs 1 sample"), `×${samples}`], [tr("Nhiễu trước Denoise", "Noise before Denoise"), `${num(+(100 / Math.sqrt(samples)).toFixed(1))}%`], ["Denoise", denoise === "off" ? tr("tắt", "off") : tr("bật", "on")]]} />
      <div className="grid gap-x-8 gap-y-3 p-4 sm:grid-cols-2">
        <Seg label="Max Samples" options={SAMPLES.map((n) => [String(n), String(n)] as const)} value={String(samples)} onChange={(v) => set({ samples: +v })} />
        <Seg label="Denoise ‣ Passes" options={[["off", tr("Tắt Denoise", "Denoise off")], ["none", "None"], ["full", "Albedo + Normal"]]} value={denoise} onChange={(v) => set({ denoise: v })} />
      </div>
    </Interactive>
  );
}
