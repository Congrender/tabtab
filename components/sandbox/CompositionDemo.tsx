"use client";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { Check, Controls, Frame, useParams } from "./kit";

/** A coast with a lighthouse seen through a camera frame of any shape, with composition guides. */
type Guide = "none" | "thirds" | "center" | "diagonal";
const FORMATS: Record<string, [number, number]> = { wide: [1920, 1080], square: [1080, 1080], tall: [1080, 1920], cover: [2000, 1000] };
const START = { format: "wide", percent: 100, x: 0, y: 0, zoom: 1, guide: "none" as Guide, dim: true };
/** World units of the drawing: 1200 x 800, horizon at 470, lamp of the lighthouse at (760, 250). */
const LAMP: [number, number] = [760, 250];
const HORIZON = 470;

export default function CompositionDemo() {
  const { tr, num } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const [w, h] = FORMATS[p.format];
  // Blender's camera keeps the longer side fixed when the format changes.
  const long = 900 / p.zoom;
  const [fw, fh] = w >= h ? [long, (long * h) / w] : [(long * w) / h, long];
  const [cx, cy] = [600 + p.x, 400 + p.y];
  const [left, top] = [cx - fw / 2, cy - fh / 2];
  const lamp: [number, number] = [(LAMP[0] - left) / fw, (LAMP[1] - top) / fh];
  const sky = (HORIZON - top) / fh;
  const near = (v: number, t: number, d = 0.05) => Math.abs(v - t) <= d;
  const third = (v: number) => near(v, 1 / 3) || near(v, 2 / 3);
  const onPoint = third(lamp[0]) && third(lamp[1]);
  const inFrame = lamp.every((v) => v > 0.04 && v < 0.96);
  const pixels = Math.round((w * p.percent) / 100) * Math.round((h * p.percent) / 100);
  const pad = 1.18;
  const [vw, vh] = [Math.max(fw * pad, fh * pad * 1.75), Math.max(fh * pad, (fw * pad) / 1.75)];
  const line = { stroke: "#ffd166", strokeWidth: vw / 520, fill: "none", opacity: 0.9 };
  const [r, b] = [left + fw, top + fh];
  const note = !inFrame ? tr("Ngọn đèn đã ra khỏi khung hoặc sát mép. Phần ngoài khung không có trong ảnh render.", "The lamp is outside the frame or right at its edge. Nothing outside the frame is rendered.")
    : p.percent < 100 ? tr(`${p.percent}%: bố cục y hệt nhưng chỉ ${num(pixels)} điểm ảnh, tức ${Math.round((p.percent / 100) ** 2 * 100)}% công việc. Nhớ trả về 100% khi render cuối.`, `${p.percent}%: the same composition with only ${num(pixels)} pixels, ${Math.round((p.percent / 100) ** 2 * 100)}% of the work. Set it back to 100% for the final render.`)
      : onPoint ? tr("Ngọn đèn nằm đúng một giao điểm của đường một phần ba. Khoảng trống phía còn lại cho mắt có chỗ đi.", "The lamp sits on a crossing of the thirds. The empty space on the other side gives the eye room to travel.")
        : near(lamp[0], 0.5) ? tr("Ngọn đèn nằm chính giữa theo chiều ngang: cân, nhưng hơi tĩnh.", "The lamp is centered horizontally: balanced, but a little static.")
          : near(sky, 0.5) ? tr("Đường chân trời cắt đôi ảnh. Đẩy nó lên hoặc xuống một phần ba để chọn trời hay biển làm chính.", "The horizon cuts the image in half. Move it to a third to decide whether the sky or the sea leads.")
            : tr("Bật Thirds rồi dời camera để ngọn đèn rơi vào một giao điểm.", "Turn on Thirds and move the camera until the lamp falls on a crossing.");
  return (
    <Frame
      title={tr("Khung hình và quy tắc một phần ba", "The frame and the rule of thirds")}
      note={note}
      params={params}
      about={tr("Tranh vẽ minh họa Camera View. Đường gióng không có trong ảnh render. Mô phỏng khái niệm, không phải Blender.", "A drawing that stands in for Camera View. Guides are not part of the render. A concept simulation, not Blender.")}
      tasks={[
        { id: "thirds", label: tr("Đặt ngọn đèn hải đăng vào một giao điểm của Thirds trong khung ngang", "Put the lighthouse lamp on a Thirds crossing in a wide frame"), now: w > h && onPoint },
        { id: "story", label: tr("Đổi sang khung dọc 1080 × 1920 mà vẫn giữ ngọn đèn trên giao điểm", "Switch to an upright 1080 × 1920 frame and keep the lamp on a crossing"), now: p.format === "tall" && onPoint },
        { id: "draft", label: tr("Render thử với chỉ một phần tư số điểm ảnh mà không đổi bố cục", "Do a test render with a quarter of the pixels and the same composition"), now: p.percent === 50 },
      ]}
    >
      <svg viewBox={`${cx - vw / 2} ${cy - vh / 2} ${vw} ${vh}`} className="block h-[230px] w-full bg-[#12151c] sm:h-[400px]" role="img" aria-label={tr("Cảnh biển trong khung camera", "A seascape in the camera frame")}>
        <defs><linearGradient id="cd-sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#35507f" /><stop offset="1" stopColor="#f2b88a" /></linearGradient><linearGradient id="cd-sea" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#5f8296" /><stop offset="1" stopColor="#1c3346" /></linearGradient></defs>
        <rect x={-900} y={-900} width={3000} height={HORIZON + 900} fill="#35507f" />
        <rect x={-900} y={-60} width={3000} height={HORIZON + 60} fill="url(#cd-sky)" />
        <circle cx={330} cy={400} r={44} fill="#ffe3b0" />
        <rect x={-900} y={HORIZON} width={3000} height={1300} fill="url(#cd-sea)" />
        <path d="M-900 470 L-300 440 L60 455 L230 470Z" fill="#54688a" />
        {[0, 1, 2, 3].map((i) => <rect key={i} x={300 - i * 14} y={490 + i * 34} width={60 + i * 28} height={5} rx={2} fill="#ffe3b0" opacity={0.7 - i * 0.13} />)}
        <path d="M560 800 C600 640 650 560 720 520 L820 512 C900 540 1040 600 2100 640 L2100 1800 L520 1800Z" fill="#33413a" />
        <path d="M728 520 L742 290 L778 290 L794 520Z" fill="#f3efe6" />
        <path d="M734 420 L737 372 L783 372 L787 420Z M731 480 L733 452 L789 452 L791 480Z" fill="#c8473c" />
        <rect x={734} y={278} width={52} height={12} fill="#333" />
        <rect x={744} y={234} width={32} height={44} fill="#ffe9a8" />
        <path d="M738 234 L760 208 L782 234Z" fill="#c8473c" />
        {p.dim && <path fillRule="evenodd" d={`M-2000 -2000H4000V4000H-2000Z M${left} ${top}V${b}H${r}V${top}Z`} fill="#0b0d12" opacity={0.72} />}
        <rect x={left} y={top} width={fw} height={fh} fill="none" stroke="#fff" strokeWidth={vw / 420} />
        {p.guide === "thirds" && [1 / 3, 2 / 3].map((t) => <g key={t} {...line}><line x1={left + fw * t} x2={left + fw * t} y1={top} y2={b} /><line y1={top + fh * t} y2={top + fh * t} x1={left} x2={r} /></g>)}
        {p.guide === "center" && <g {...line}><line x1={cx} x2={cx} y1={top} y2={b} /><line y1={cy} y2={cy} x1={left} x2={r} /></g>}
        {p.guide === "diagonal" && <g {...line}><line x1={left} y1={top} x2={r} y2={b} /><line x1={r} y1={top} x2={left} y2={b} /></g>}
      </svg>
      <Facts items={[["Resolution", `${Math.round((w * p.percent) / 100)} × ${Math.round((h * p.percent) / 100)}`], [tr("Điểm ảnh", "Pixels"), num(pixels)], [tr("Đèn trong khung", "Lamp in frame"), inFrame ? `${Math.round(lamp[0] * 100)}%, ${Math.round(lamp[1] * 100)}%` : "-"]]} />
      <Controls>
        <div className="space-y-3">
          <Seg label="Resolution X, Y" value={p.format} onChange={(format) => set({ format })} options={Object.entries(FORMATS).map(([k, [a, b]]) => [k, `${a} × ${b}`] as const)} />
          <Seg label="Composition Guides" value={p.guide} onChange={(v) => set({ guide: v as Guide })} options={[["none", tr("Tắt", "Off")], ["thirds", "Thirds"], ["center", "Center"], ["diagonal", "Diagonal"]]} />
          <Check label="Passepartout" value={p.dim} onChange={(dim) => set({ dim })} />
        </div>
        <div>
          <Range label="%" hint="Resolution" value={p.percent} min={10} max={100} step={10} unit="%" onChange={(percent) => set({ percent })} />
          <Range label={tr("Dời camera ngang", "Move the camera sideways")} value={p.x} min={-400} max={500} step={10} onChange={(x) => set({ x })} />
          <Range label={tr("Dời camera lên xuống", "Move the camera up and down")} value={p.y} min={-300} max={300} step={10} onChange={(y) => set({ y })} />
          <Range label={tr("Tiến lại gần", "Move closer")} value={p.zoom} min={0.7} max={2} step={0.1} unit="×" onChange={(zoom) => set({ zoom })} />
        </div>
      </Controls>
    </Frame>
  );
}
