"use client";
import { useHub } from "@/hub/context";
import { CannotDraw, Range } from "@/hub/sandbox";
import { useShade } from "@/hub/shade";
import { Button, Check, Controls, Frame, Nodes, Row, useParams } from "./kit";

/** Chroma Key over a night street, Glare and Vignette, in an order the learner picks. */
type Node = "key" | "glare" | "vignette";
const START = { order: ["vignette", "glare", "key"] as Node[], key: false, glare: false, vignette: false, amount: 0.3, threshold: 0.2, factor: 1 };
// `foot` is the filmed lamp in front of a green screen, `street` the new background. Glare averages random samples over `frames` passes.
const SHADER = `uniform float n1,n2,n3,am,th,fa;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float sd(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
vec3 street(vec2 p){vec3 c=mix(vec3(.05,.045,.09),vec3(.012,.016,.045),smoothstep(-.3,.9,p.y));float id=floor(p.x*3.3),x=fract(p.x*3.3);float t=.05+.5*h(vec2(id,3.));if(p.y<t&&x>.06){c=vec3(.016,.019,.034);vec2 g=vec2(x*5.,p.y*13.),i=floor(g),f=fract(g);if(f.x>.25&&f.x<.8&&f.y>.25&&f.y<.75&&h(i+id*7.)>.55)c=vec3(.42,.27,.1)*(.4+.6*h(i.yx+id));}if(p.y<-.62)c=vec3(.022,.024,.032)*(1.+.4*h(floor(p*60.)));return c;}
vec3 foot(vec2 p){vec3 c=vec3(.03,.5,.07)*(.92+.08*sin(p.x*2.));
 float pole=sd(p-vec2(-.28,-.42),vec2(.035,.62));if(pole<0.)c=vec3(.09,.1,.13)*(1.+1.2*smoothstep(.03,-.03,p.x+.28));
 if(sd(p-vec2(-.28,-.98),vec2(.17,.06))<0.)c=vec3(.07,.075,.095);
 float g=length(p-vec2(-.28,.42));if(g<.2)c=vec3(3.4,2.3,1.05)*(1.-.35*g/.2);if(sd(p-vec2(-.28,.215),vec2(.1,.03))<0.||sd(p-vec2(-.28,.635),vec2(.075,.025))<0.)c=vec3(.08,.085,.11);
 float b=sd(p-vec2(.46,-.6),vec2(.26,.028)),s=sd(p-vec2(.46,-.38),vec2(.26,.055)),l=min(sd(p-vec2(.27,-.82),vec2(.022,.2)),sd(p-vec2(.65,-.82),vec2(.022,.2)));if(min(b,min(s,l))<0.)c=vec3(.34,.16,.07);
 return c;}
float mask(vec3 c){float s=dot(c,vec3(1.));vec3 q=c/max(s,1e-4);return smoothstep(am*.55,am*.55+.05,distance(q,vec3(.05,.83,.12)));}
vec3 key(vec3 c,vec2 p){float a=mask(c);return mix(street(p),c,a);}
float vig(vec2 p){return mix(1.,1.-smoothstep(.45,1.55,length(p*vec2(.72,1.))),fa);}
vec3 s0(vec2 p){return foot(p);}
vec3 lift(float n,vec3 c,vec2 p){return n>2.5?c*vig(p):n>.5&&n<1.5?key(c,p):c;}
vec3 s1(vec2 p){return lift(n1,s0(p),p);}
vec3 bright(vec3 c){float m=max(c.r,max(c.g,c.b));return c*max(0.,m-th)/max(m,1e-4);}
vec2 off(vec2 q,float k){float a=6.2832*h(q+k*1.7+fr*.913),r=pow(h(q.yx+k*2.3+fr*.371),1.8)*.95;return r*vec2(cos(a),sin(a));}
vec3 glow1(vec2 p,vec2 q){vec3 s=vec3(0.);for(int i=0;i<20;i++)s+=bright(s0(p+off(q,float(i))));return s0(p)+s/20.*.9;}
vec3 s1g(vec2 p,vec2 q){return n1>1.5&&n1<2.5?glow1(p,q):s1(p);}
vec3 glow2(vec2 p,vec2 q){vec3 s=vec3(0.);for(int i=0;i<20;i++)s+=bright(s1(p+off(q,float(i))));return s1(p)+s/20.*.9;}
vec3 s2(vec2 p){return lift(n2,s1(p),p);}
vec3 glow3(vec2 p,vec2 q){vec3 s=vec3(0.);for(int i=0;i<20;i++)s+=bright(s2(p+off(q,float(i))));return s2(p)+s/20.*.9;}
void main(){vec2 p=(gl_FragCoord.xy*2.-R)/R.y,q=gl_FragCoord.xy*.013;vec3 c;
 if(n1>1.5&&n1<2.5)c=lift(n3,lift(n2,glow1(p,q),p),p);else if(n2>1.5&&n2<2.5)c=lift(n3,glow2(p,q),p);else if(n3>1.5&&n3<2.5)c=glow3(p,q);else c=lift(n3,s2(p),p);
 gl_FragColor=vec4(POST(c),1.);}`;
const TONE = "return pow(clamp(c,0.,1.),vec3(1./2.2));";

export default function PostDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const code = { key: 1, glare: 2, vignette: 3 };
  const [n1, n2, n3] = p.order.map((n) => (p[n] ? code[n] : 0));
  const { canvas, failed } = useShade(SHADER, { n1, n2, n3, am: p.amount, th: p.threshold, fa: p.factor }, TONE, 40);
  const names = { key: "Chroma Key", glare: "Glare", vignette: "Vignette" };
  const at = (n: Node) => p.order.indexOf(n);
  const swap = (i: number) => set((o) => { const order = [...o.order]; [order[i], order[i + 1]] = [order[i + 1], order[i]]; return { order }; });
  const clean = p.key && p.amount >= 0.2 && p.amount <= 0.75;
  const late = p.key && ((p.glare && at("glare") < at("key")) || (p.vignette && at("vignette") < at("key")));
  const night = p.glare && p.threshold >= 0.8;
  const last = p.vignette && at("vignette") === 2;
  const note = !p.key && !p.glare && !p.vignette ? tr("Đây là cảnh quay trước phông xanh. Bật Chroma Key để thay phông bằng phố đêm.", "This is the footage in front of a green screen. Turn on Chroma Key to replace it with a street at night.")
    : late && p.glare && at("glare") < at("key") ? tr("Glare chạy trước nên phông xanh cũng tỏa sáng và màu bị trộn: Chroma Key không còn nhận ra phông nữa. Tách phông trước.", "Glare ran first, so the green screen glowed as well and the colors mixed: Chroma Key no longer finds a clean green. Key first.")
      : late ? tr("Vignette chạy trước nên chỉ làm tối phông xanh sắp bị bỏ đi; nền phố mới không được làm tối ở góc.", "Vignette ran first and only darkened the green that is about to be removed; the new street stays bright in the corners.")
        : p.key && p.amount > 0.75 ? tr("Ngưỡng quá rộng: cả những màu không phải xanh cũng bị xóa.", "The range is too wide: colors that are not green disappear too.")
          : p.key && p.amount < 0.2 ? tr("Ngưỡng quá hẹp: phần phông xanh hơi khác màu vẫn còn sót.", "The range is too narrow: parts of the screen with a slightly different green remain.")
            : p.glare && !night ? tr("Threshold thấp nên cả ghế và cửa sổ cũng tỏa sáng, ảnh mờ đục. Tăng Threshold để chỉ còn bóng đèn.", "Threshold is low, so the bench and the windows glow too and the image looks foggy. Raise it until only the lamp is left.")
              : p.vignette && !last ? tr("Glare chạy sau Vignette nên quầng sáng không bị làm tối theo. Thường Vignette đứng cuối.", "Glare runs after Vignette, so its glow is not darkened. Vignette usually comes last.")
                : p.vignette ? tr("Thứ tự gọn gàng: tách phông, tỏa sáng, rồi mới làm tối góc.", "A tidy order: key first, then glow, then darken the corners.")
                  : tr("Mỗi node nhận ảnh từ node trước. Đổi thứ tự là đổi kết quả.", "Every node receives the image from the one before. A different order gives a different result.");
  return (
    <Frame
      title={tr("Hậu kỳ một cảnh phông xanh", "Finish a green screen shot")}
      note={note}
      params={params}
      about={tr("Nền phố được ghép bằng Alpha Over ngay sau Chroma Key. Mô phỏng khái niệm, không phải Blender.", "The street is added with Alpha Over right after Chroma Key. A concept simulation, not Blender.")}
      tasks={[
        { id: "key", label: tr("Thay sạch phông xanh bằng phố đêm", "Replace the green screen cleanly with the night street"), now: clean && !(p.glare && at("glare") < at("key")) },
        { id: "glow", label: tr("Cho chỉ mình bóng đèn tỏa sáng, sau khi đã tách phông", "Make only the lamp glow, after the key"), now: clean && night && at("glare") > at("key") },
        { id: "order", label: tr("Dùng cả ba node, với Vignette làm tối toàn bộ ảnh cuối cùng", "Use all three nodes, with Vignette darkening the finished image"), now: clean && night && last && at("key") === 0 },
      ]}
    >
      <div className="relative h-[270px] bg-[#12151c] sm:h-[380px]"><canvas ref={canvas} role="img" aria-label={tr("Ảnh sau khi xử lý", "The processed image")} className="absolute inset-0 h-full w-full" /><CannotDraw show={failed} /></div>
      <Nodes items={[["Movie Clip"], ...p.order.map((n) => [names[n], p[n]] as const), ["Output"]]} />
      <Controls>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-x-5">{(["key", "glare", "vignette"] as Node[]).map((n) => <Check key={n} label={names[n]} value={p[n]} onChange={(v) => set({ [n]: v })} />)}</div>
          <Row label={tr("Đổi thứ tự", "Change the order")}>{[0, 1].map((i) => <Button key={i} onClick={() => swap(i)}>{names[p.order[i]]} ⇄ {names[p.order[i + 1]]}</Button>)}</Row>
        </div>
        <div>
          <Range label="Maximum" hint="Chroma Key" value={p.amount} min={0.05} max={1} step={0.05} onChange={(amount) => set({ amount })} />
          <Range label="Threshold" hint="Glare" value={p.threshold} min={0} max={2} step={0.1} onChange={(threshold) => set({ threshold })} />
          <Range label="Factor" hint="Vignette" value={p.factor} min={0} max={1} step={0.05} onChange={(factor) => set({ factor })} />
        </div>
      </Controls>
    </Frame>
  );
}
