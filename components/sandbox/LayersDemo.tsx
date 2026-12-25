"use client";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useHub } from "@/hub/context";
import { Range, Seg } from "@/hub/sandbox";
import { Check, Controls, Frame, useParams } from "./kit";

/** A drawing on four layers: order, Opacity, Blend Mode and masks. */
type Id = "line" | "shade" | "fill" | "back";
type Layer = { opacity: number; multiply: boolean; mask: boolean };
const PLAIN: Layer = { opacity: 1, multiply: false, mask: false };
const START = { order: ["shade", "fill", "line", "back"] as Id[], active: "fill" as Id, layers: { line: PLAIN, shade: PLAIN, fill: PLAIN, back: PLAIN } as Record<Id, Layer> };
const BODY = "M150 190C150 95 235 60 330 80C425 60 500 110 498 185C496 262 420 292 322 290C222 292 150 268 150 190Z";
const FINS = "M480 170L570 110L556 190L574 262L482 212ZM290 84C300 40 350 26 384 40C378 62 376 74 372 84Z";

/** The fins as open lines, so no stroke crosses the body. */
const FIN_LINES = "M491 152L570 110L556 190L574 262L490 220M284 80C300 40 350 26 384 40C378 62 376 68 374 77";

export default function LayersDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const names: Record<Id, string> = { line: tr("Nét", "Lines"), shade: tr("Bóng", "Shadow"), fill: tr("Màu", "Color"), back: tr("Nền", "Background") };
  const art: Record<Id, React.ReactNode> = {
    back: <><rect width={640} height={340} fill="#bfe3ea" /><path d="M0 270C120 240 220 300 340 276S560 250 640 280V340H0Z" fill="#e7d3a1" /></>,
    fill: <><path d={BODY + FINS} fill="#ff9d3c" /><path d="M262 78C300 130 300 240 262 288H318C352 240 352 130 318 78ZM400 74C430 130 430 240 402 284H436C462 240 462 130 436 84Z" fill="#fff3dc" /></>,
    shade: <path d="M120 330C130 210 210 230 330 236S520 210 610 150L620 330Z" fill="#7d6aa8" />,
    line: <g fill="none" stroke="#1b1d26" strokeWidth={7} strokeLinejoin="round" strokeLinecap="round"><path d={BODY + FIN_LINES} /><circle cx={214} cy={160} r={9} fill="#1b1d26" /><path d="M168 214C186 226 204 226 216 214M330 180C352 190 352 216 328 226" /></g>,
  };
  const at = (id: Id) => p.order.indexOf(id);
  const l = p.layers[p.active];
  const edit = (x: Partial<Layer>) => set((o) => ({ layers: { ...o.layers, [o.active]: { ...o.layers[o.active], ...x } } }));
  const swap = (i: number, d: number) => set((o) => { const order = [...o.order]; [order[i], order[i + d]] = [order[i + d], order[i]]; return { order }; });
  const lined = at("line") < at("fill");
  const tidy = p.layers.shade.mask && at("shade") < at("fill") && at("fill") < at("back") && p.layers.shade.opacity > 0.2;
  const soft = p.layers.shade.multiply && at("shade") < at("fill") && p.layers.shade.opacity > 0.2;
  const seen = at("back") === 3;
  const note = !seen ? tr("Layer Nền đang nằm trên nên che mất những gì ở dưới nó.", "The Background layer is on top, so it hides everything below it.")
    : !lined ? tr("Layer Màu nằm trên layer Nét nên nét viền bị che gần hết.", "The Color layer is above the Lines layer, so most of the outline is hidden.")
      : !tidy ? tr("Mảng bóng tràn ra cả nền. Chọn layer Bóng rồi bật Use Masks để nó chỉ hiện trong thân cá.", "The shadow spills over the background. Select the Shadow layer and turn on Use Masks to keep it inside the fish.")
        : !soft ? tr("Bóng đã gọn trong thân, nhưng che luôn sọc trắng. Thử Blend Mode Multiply.", "The shadow is neat now, but it covers the white stripes. Try the Multiply Blend Mode.")
          : tr("Multiply làm tối màu phía dưới nên sọc vẫn thấy qua bóng. Mỗi thứ ở một layer, sửa cái này không đụng cái kia.", "Multiply darkens what is below, so the stripes show through. With one thing per layer, you can change each without touching the others.");
  return (
    <Frame
      title={tr("Xếp các tờ giấy bóng", "Stack the transparent sheets")}
      note={note}
      params={params}
      about={tr("Layer trên cùng danh sách nằm trên cùng bản vẽ. Mask ở đây là layer Màu. Mô phỏng khái niệm, không phải Blender.", "The top layer of the list is on top of the drawing. The mask here is the Color layer. A concept simulation, not Blender.")}
      tasks={[
        { id: "line", label: tr("Đưa nét viền lên trên màu tô", "Bring the outline above the color"), now: lined && seen },
        { id: "mask", label: tr("Giữ bóng nằm gọn trong thân cá", "Keep the shadow inside the fish"), now: tidy },
        { id: "multiply", label: tr("Cho sọc trắng vẫn thấy được dưới bóng", "Let the white stripes show under the shadow"), now: soft },
      ]}
    >
      <svg viewBox="0 0 640 340" className="block h-auto w-full bg-white" style={{ isolation: "isolate" }} role="img" aria-label={tr("Tranh con cá gồm bốn layer", "A fish drawn on four layers")}>
        <clipPath id="layers-body"><path d={BODY + FINS} /></clipPath>
        {[...p.order].reverse().map((id) => { const x = p.layers[id]; return <g key={id} opacity={x.opacity} clipPath={x.mask ? "url(#layers-body)" : undefined} style={{ mixBlendMode: x.multiply ? "multiply" : "normal" }}>{art[id]}</g>; })}
      </svg>
      <Controls>
        <div className="space-y-1" role="group" aria-label="Layers">
          {p.order.map((id, i) => (
            <div key={id} className={`flex items-center gap-1 rounded-hub border ${p.active === id ? "border-hub-accent" : "border-hub-line"}`}>
              <button type="button" aria-pressed={p.active === id} onClick={() => set({ active: id })} className="min-h-11 flex-1 px-3 text-left font-semibold">{names[id]}</button>
              <button type="button" disabled={i === 0} onClick={() => swap(i, -1)} aria-label={`${names[id]}: ${tr("lên trên", "move up")}`} className="grid size-11 place-items-center disabled:opacity-30"><ArrowUp size={17} /></button>
              <button type="button" disabled={i === 3} onClick={() => swap(i, 1)} aria-label={`${names[id]}: ${tr("xuống dưới", "move down")}`} className="grid size-11 place-items-center disabled:opacity-30"><ArrowDown size={17} /></button>
            </div>
          ))}
        </div>
        <div className="space-y-3">
          <div className="font-semibold">{tr("Layer đang chọn", "Active layer")}: {names[p.active]}</div>
          <Seg label="Blend Mode" value={l.multiply ? "m" : "r"} onChange={(v) => edit({ multiply: v === "m" })} options={[["r", "Regular"], ["m", "Multiply"]]} />
          <Range label="Opacity" value={l.opacity} min={0} max={1} step={0.05} onChange={(opacity) => edit({ opacity })} />
          {p.active !== "fill" && <Check label="Use Masks" hint={tr("mask: layer Màu", "mask: the Color layer")} value={l.mask} onChange={(mask) => edit({ mask })} />}
        </div>
      </Controls>
    </Frame>
  );
}
