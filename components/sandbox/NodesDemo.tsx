"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useHub } from "@/hub/context";
import { CannotDraw, Interactive, useTasks } from "@/hub/sandbox";
import { FILM, STUDIO, useShade } from "@/hub/shade";

/** Wire three image textures into a Principled BSDF, the way the Shader Editor does it. */
type Out = "color" | "rough" | "height" | "bump";
type In = "base" | "roughness" | "normal" | "bumpHeight";
type Image = Exclude<Out, "bump">;

const FILES: Record<Image, string> = { color: "brick_color.jpg", rough: "brick_roughness.png", height: "brick_height.png" };
const NUMBER: Record<Out, number> = { color: 1, rough: 2, height: 3, bump: 0 };
/** Blender's socket colors: color, value, vector, shader. */
const SOCKET = { color: "#c7c729", value: "#a1a1a1", vector: "#6363c7", shader: "#63c763" };

// `cs`, `rs`, `bs`: which image (1 to 3) feeds color, roughness and bump, 0 for none. `k1..k3`: image read as sRGB.
const SHADER = `uniform float cs,rs,bs,k1,k2,k3;${STUDIO}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
vec4 brick(vec2 u){u*=vec2(4.,8.);float row=floor(u.y);u.x+=mod(row,2.)*.5;vec2 c=floor(u),f=fract(u),e=min(f,1.-f)*vec2(.5,.25);float m=smoothstep(.012,.034,min(e.x,e.y)+.008*(ns(u*9.)-.5));return vec4(m,hash(c),ns(u*7.),ns(u*22.));}
vec3 image(float i,vec2 u){vec4 b=brick(u);vec3 a=mix(vec3(.72,.69,.64),mix(vec3(.62,.27,.18),vec3(.78,.42,.28),b.y)*(.8+.35*b.z),b.x);float r=mix(.92,.34+.22*b.z,b.x),h=b.x*(.8+.12*b.z+.08*b.w);
 vec3 c=i<1.5?a:i<2.5?vec3(r):vec3(h);float k=i<1.5?k1:i<2.5?k2:k3;return k>.5?pow(c,vec3(2.2)):c;}
void main(){vec2 q=(gl_FragCoord.xy-.5*R)/min(R.x,R.y)*2.25;float rn=fract(h1(vec3(gl_FragCoord.xy,7.13))+fr*.61803399),r2=dot(q,q);vec3 col=mix(vec3(.05,.056,.072),vec3(.115,.125,.15),smoothstep(-1.6,1.6,q.y));
 if(r2<1.){vec3 n=vec3(q,sqrt(1.-r2)),v=vec3(0.,0.,1.);vec2 u=vec2(atan(n.x,n.z)/PI+.5,asin(n.y)/PI+.5);
  if(bs>.5){float e=.0016,h0=image(bs,u).r,hx=image(bs,u+vec2(e,0.)).r,hy=image(bs,u+vec2(0.,e)).r;vec3 t=normalize(vec3(n.z,0.,-n.x)),b=cross(n,t);n=normalize(n-(t*(hx-h0)+b*(hy-h0))/e*.045*smoothstep(.05,.45,n.z));n=normalize(vec3(n.xy,max(n.z,.06)));}
  vec3 C=cs>.5?image(cs,u):vec3(.8);float ro=rs>.5?clamp(image(rs,u).r,.03,1.):.5;mat3 B=basis(n);vec3 d=vec3(0.);for(int i=0;i<16;i++){vec2 w=seq(float(i)+.5,rn);float s=sqrt(w.y);d+=env(B*vec3(s*cos(2.*PI*w.x),s*sin(2.*PI*w.x),sqrt(1.-w.y)));}d/=16.;vec3 F;vec3 s=spec(n,v,ro,vec3(.04),rn,F);col=s+d*C*(1.-F);}
 gl_FragColor=vec4(POST(col),1.);}`;

type Links = Partial<Record<In, Out>>;
const SRGB = { color: true, rough: true, height: true };

export default function NodesDemo() {
  const { tr } = useHub();
  const [links, setLinks] = useState<Links>({});
  const [srgb, setSrgb] = useState(SRGB);
  const [from, setFrom] = useState<Out | null>(null);
  const [refusal, setRefusal] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const [wires, setWires] = useState<string[]>([]);
  const [loose, setLoose] = useState<string | null>(null);

  // What really reaches each input: the Bump node passes on whatever is in its Height.
  const source = (i: In) => (links[i] === "bump" ? links.bumpHeight : links[i]);
  const base = source("base");
  const rough = source("roughness");
  const bump = links.normal === "bump" ? links.bumpHeight : undefined;
  const id = (o?: Out) => (o ? NUMBER[o] : 0);
  const { canvas, failed } = useShade(SHADER, { cs: id(base), rs: id(rough), bs: id(bump), k1: +srgb.color, k2: +srgb.rough, k3: +srgb.height }, FILM, 20);

  const at = (port: string) => {
    const a = root.current!.getBoundingClientRect();
    const b = root.current!.querySelector(`[data-port="${port}"]`)!.getBoundingClientRect();
    return [b.left + b.width / 2 - a.left, b.top + b.height / 2 - a.top];
  };
  const wire = (a: number[], b: number[]) => {
    const bend = Math.max(24, Math.abs(b[0] - a[0]) / 2);
    return `M${a}C${a[0] + bend},${a[1]} ${b[0] - bend},${b[1]} ${b}`;
  };
  const redraw = useCallback(() => setWires((Object.entries(links) as [In, Out][]).map(([i, o]) => wire(at(`out-${o}`), at(`in-${i}`)))), [links]);
  useLayoutEffect(redraw, [redraw]);
  useEffect(() => {
    const watch = new ResizeObserver(redraw);
    watch.observe(root.current!);
    return () => watch.disconnect();
  }, [redraw]);

  const join = (o: Out, i: In) => {
    setFrom(null);
    setLoose(null);
    if (o === "bump" && i === "bumpHeight") return setRefusal(tr("Một node không thể nối vào chính nó.", "A node cannot be linked to itself."));
    if (i === "normal" && o !== "bump") return setRefusal(tr("Blender vẫn cho nối dây này, nhưng kết quả sai: Normal cần hướng bề mặt, còn ảnh này là độ cao hoặc màu. Đưa ảnh độ cao qua node Bump trước.", "Blender lets you make this link, but the result is wrong: Normal expects a surface direction, and this image holds height or color. Send the height image through the Bump node first."));
    if (o === "bump" && i !== "normal") return setRefusal(tr("Đầu ra của Bump là hướng bề mặt (tím xanh), không phải màu hay độ nhám. Nối nó vào Normal.", "Bump outputs a surface direction (blue-violet), not a color or a roughness. Link it to Normal."));
    setRefusal("");
    setLinks((l) => ({ ...l, [i]: o }));
  };
  const clickIn = (i: In) => {
    if (from) return join(from, i);
    if (!links[i]) return setRefusal(tr("Chọn một đầu ra ở mép phải của node trước, rồi bấm đầu vào này.", "Pick an output on a node's right edge first, then click this input."));
    setRefusal("");
    setLinks(({ [i]: _gone, ...rest }) => rest);
  };
  const press = (o: Out) => (e: ReactPointerEvent) => {
    e.preventDefault();
    const began = [e.clientX, e.clientY];
    const again = from === o;
    let dragged = false;
    setFrom(o);
    setRefusal("");
    const stop = new AbortController();
    const listen = (name: "pointermove" | "pointerup" | "pointercancel", f: (v: PointerEvent) => void) => addEventListener(name, f, { signal: stop.signal });
    listen("pointermove", (v) => {
      if (Math.hypot(v.clientX - began[0], v.clientY - began[1]) > 6) dragged = true;
      if (!dragged || !root.current) return;
      const a = root.current.getBoundingClientRect();
      setLoose(wire(at(`out-${o}`), [v.clientX - a.left, v.clientY - a.top]));
    });
    listen("pointerup", (v) => {
      stop.abort();
      setLoose(null);
      const target = dragged && document.elementFromPoint(v.clientX, v.clientY)?.closest("[data-in]")?.getAttribute("data-in");
      if (target) join(o, target as In);
      else if (dragged || again) setFrom(null);
    });
    listen("pointercancel", () => { stop.abort(); setLoose(null); });
  };

  const wired = base === "color" && rough === "rough" && bump === "height";
  const spaces = srgb.color && !srgb.rough && !srgb.height;
  const { items, reset } = useTasks([
    { id: "wire", label: tr("Nối ba ảnh vào đúng chỗ: màu, độ nhám, và độ cao đi qua Bump", "Link the three images to the right places: color, roughness, and height through Bump"), now: wired },
    { id: "space", label: tr("Đặt đúng Color Space cho cả ba ảnh", "Set the right Color Space on all three images"), now: wired && spaces },
  ]);
  const note = refusal
    || (from ? tr("Giờ bấm vào một đầu vào để nối dây.", "Now click an input to make the link.")
      : !Object.keys(links).length ? tr("Kéo từ chấm ở mép phải của một ảnh sang đầu vào muốn nối. Bấm lần lượt hai chấm cũng được.", "Drag from the dot on an image's right edge to an input. Clicking the two dots in turn works too.")
        : base && base !== "color" ? tr("Ảnh đen trắng đang làm màu, nên viên gạch mất màu.", "A black and white image is being used as color, so the bricks lose theirs.")
          : rough === "color" ? tr("Ảnh màu đang điều khiển độ nhám. Blender tự đổi vàng sang xám nên vẫn chạy, nhưng chỗ bóng chỗ mờ sẽ sai.", "The color image is driving roughness. Blender converts yellow to gray so it runs, but shiny and dull end up in the wrong places.")
            : rough === "height" ? tr("Ảnh độ cao đang điều khiển độ nhám: mạch vữa thành bóng loáng.", "The height image is driving roughness: the mortar turns glossy.")
              : rough === "rough" && srgb.rough ? tr("Gạch bóng như tráng men. Ảnh độ nhám là số liệu, hãy đổi Color Space sang Non-Color.", "The bricks shine like glaze. A roughness image is data, so set its Color Space to Non-Color.")
                : base === "color" && !srgb.color ? tr("Màu gạch nhạt và bạc. Ảnh màu phải để sRGB.", "The bricks look pale and washed out. A color image must stay sRGB.")
                  : links.normal === "bump" && !bump ? tr("Bump chưa có ảnh ở Height nên chưa làm gì.", "Bump has nothing in Height yet, so it does nothing.")
                    : bump && srgb.height ? tr("Độ cao bị bẻ cong nên chi tiết yếu đi. Đổi Color Space sang Non-Color.", "The heights are bent, so detail gets weaker. Set Color Space to Non-Color.")
                      : wired ? tr("Đủ ba ảnh, đúng chỗ, đúng Color Space. Đây là khung của gần như mọi vật liệu dùng ảnh.", "All three images, in place, with the right Color Space. Nearly every image-based material looks like this.")
                        : tr("Tốt. Nối tiếp các ảnh còn lại.", "Good. Link the remaining images."));

  const output = (o: Out, name: string, color: string) => (
    <div className="relative flex min-h-9 items-center justify-end pr-4 text-[13px]">
      {name}
      <button
        type="button"
        aria-pressed={from === o}
        aria-label={tr(`Đầu ra ${name} của ${o === "bump" ? "Bump" : FILES[o]}`, `${name} output of ${o === "bump" ? "Bump" : FILES[o]}`)}
        onPointerDown={press(o)}
        onKeyDown={(e) => { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); setFrom(from === o ? null : o); }}
        className="absolute -right-[18px] top-0 z-20 grid h-9 w-9 touch-none place-items-center"
      >
        <span data-port={`out-${o}`} className={`h-4 w-4 rounded-full border-2 ${from === o ? "border-white" : "border-[#0d1118]"}`} style={{ background: color }} />
      </button>
    </div>
  );
  const input = (i: In, name: string, color: string) => (
    <button type="button" data-in={i} aria-label={tr(`Đầu vào ${name}`, `${name} input`) + (links[i] ? tr(", đã nối, bấm để gỡ", ", linked, click to remove") : "")} onClick={() => clickIn(i)} className="relative flex min-h-10 w-full items-center pl-4 text-left text-[13px] leading-4 hover:bg-white/5">
      <span data-port={`in-${i}`} className={`absolute -left-2 h-4 w-4 rounded-full border-2 ${links[i] ? "border-white" : "border-[#0d1118]"}`} style={{ background: color }} />
      {name}
    </button>
  );
  const card = "relative rounded-md border border-[#3a4356] bg-[#1c222d] text-white";
  const head = "rounded-t-[5px] px-3 py-1.5 text-[12px] font-semibold";

  return (
    <Interactive
      title={tr("Nối node vật liệu", "Wiring material nodes")}
      note={note}
      tasks={items}
      state={`${JSON.stringify(links)}, sRGB: ${Object.entries(srgb).filter(([, v]) => v).map(([k]) => k).join()}`}
      about={tr("Bấm một đầu vào đã nối để gỡ dây. Mô phỏng khái niệm, không phải Shader Editor thật.", "Click a linked input to remove the link. A concept simulation, not the real Shader Editor.")}
      onReset={() => { setLinks({}); setSrgb(SRGB); setFrom(null); setRefusal(""); reset(); }}
    >
      <div className="grid bg-[#12151c] md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div ref={root} className="relative grid select-none grid-cols-2 content-start gap-x-10 p-3 sm:gap-x-16 sm:p-5" style={{ background: "radial-gradient(#262d3a 1px, transparent 1px) 0 0 / 18px 18px" }}>
          <svg className="pointer-events-none absolute inset-0 z-10 h-full w-full" aria-hidden>
            {wires.map((d, i) => <path key={i} d={d} fill="none" stroke="#e6e6e6" strokeWidth="2.5" />)}
            {loose && <path d={loose} fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="5 4" />}
          </svg>
          <div className="space-y-3">
            {(Object.keys(FILES) as Image[]).map((k) => (
              <div key={k} className={card}>
                <div className={`bg-[#79461d] ${head}`}>Image Texture</div>
                {output(k, "Color", SOCKET.color)}
                <div className="px-3 pb-2">
                  <div className="break-all text-[13px] leading-4">{FILES[k]}</div>
                  <button type="button" aria-label={`Color Space, ${FILES[k]}`} onClick={() => { setRefusal(""); setSrgb((o) => ({ ...o, [k]: !o[k] })); }} className="mt-1.5 min-h-9 w-full rounded border border-white/20 px-2 text-left text-[12px] leading-4 hover:border-white/50">
                    <span className="text-white/60">Color Space</span> <b className="font-semibold">{srgb[k] ? "sRGB" : "Non-Color"}</b>
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-col justify-between gap-6">
            <div className={card}>
              <div className={`bg-[#2b652b] ${head}`}>Principled BSDF</div>
              <div className="py-1">
                {input("base", "Base Color", SOCKET.color)}
                {input("roughness", "Roughness", SOCKET.value)}
                {input("normal", "Normal", SOCKET.vector)}
              </div>
            </div>
            <div className={card}>
              <div className={`bg-[#4d3b7a] ${head}`}>Bump</div>
              {output("bump", "Normal", SOCKET.vector)}
              <div className="pb-1">{input("bumpHeight", "Height", SOCKET.value)}</div>
            </div>
          </div>
        </div>
        <div className="relative min-h-[260px] border-t border-[#2b3140] md:border-l md:border-t-0">
          <canvas ref={canvas} role="img" aria-label={tr("Quả cầu gạch xem trước", "Preview ball with bricks")} className="absolute inset-0 h-full w-full" />
          <CannotDraw show={failed} />
        </div>
      </div>
    </Interactive>
  );
}
