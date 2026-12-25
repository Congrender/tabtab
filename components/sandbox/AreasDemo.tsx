"use client";
import { useState } from "react";
import { Box, MousePointer2 } from "lucide-react";
import { useHub } from "@/hub/context";
import { Seg } from "@/hub/sandbox";
import { Button, Controls, Frame, Row, useParams } from "./kit";

/** A window made of Areas. Any Area can hold any Editor, and keys go to the Area under the mouse. */
type Editor = "3D Viewport" | "Outliner" | "Properties" | "Shader Editor";
interface Area { id: number; editor: Editor; x: number; y: number; w: number; h: number; sidebar?: boolean }
const EDITORS: Editor[] = ["3D Viewport", "Outliner", "Properties", "Shader Editor"];
const START = {
  areas: [{ id: 1, editor: "3D Viewport", x: 0, y: 0, w: 70, h: 100 }, { id: 2, editor: "Outliner", x: 70, y: 0, w: 30, h: 40 }, { id: 3, editor: "Properties", x: 70, y: 40, w: 30, h: 60 }] as Area[],
  mouse: 2,
  full: false,
  last: "" as string,
};
/** Two Areas can join when they share a whole border. */
const joinable = (a: Area, b: Area) => (a.x === b.x && a.w === b.w && (a.y + a.h === b.y || b.y + b.h === a.y)) || (a.y === b.y && a.h === b.h && (a.x + a.w === b.x || b.x + b.w === a.x));

export default function AreasDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const [step, setStep] = useState(4);
  const at = p.areas.find((a) => a.id === p.mouse)!;
  const change = (x: Partial<Area>, last: string) => set({ areas: p.areas.map((a) => (a.id === at.id ? { ...a, ...x } : a)), last });
  const split = (vertical: boolean) => {
    const half = vertical ? { w: at.w / 2 } : { h: at.h / 2 };
    set({ areas: [...p.areas.map((a) => (a.id === at.id ? { ...a, ...half } : a)), { ...at, ...half, id: step, x: at.x + (vertical ? at.w / 2 : 0), y: at.y + (vertical ? 0 : at.h / 2) }], last: "split" });
    setStep(step + 1);
  };
  const mate = p.areas.find((a) => a.id !== at.id && joinable(a, at));
  const join = () => mate && set({ areas: p.areas.filter((a) => a.id !== mate.id).map((a) => (a.id === at.id ? { ...a, x: Math.min(a.x, mate.x), y: Math.min(a.y, mate.y), w: a.x === mate.x ? a.w : a.w + mate.w, h: a.y === mate.y ? a.h : a.h + mate.h } : a)), last: "join" });
  const views = p.areas.filter((a) => a.editor === "3D Viewport").length;
  const small = at.w < 26 || at.h < 26;
  const note = p.last === "n"
    ? at.editor === "3D Viewport" || at.editor === "Shader Editor"
      ? tr(`Phím N tới ${at.editor}, vì chuột đang ở đó: Sidebar ${at.sidebar ? "mở ra" : "đóng lại"}.`, `The N key went to the ${at.editor} because the mouse is there: its Sidebar ${at.sidebar ? "opened" : "closed"}.`)
      : tr(`Không có gì xảy ra. Phím N tới ${at.editor}, nơi này không có Sidebar. Đưa chuột vào 3D Viewport rồi bấm lại.`, `Nothing happened. The N key went to the ${at.editor}, which has no Sidebar. Move the mouse into the 3D Viewport and press again.`)
    : p.full ? tr(`${at.editor} chiếm cả cửa sổ. Các Area khác chỉ tạm ẩn, bấm Ctrl Space lần nữa là trở về.`, `The ${at.editor} fills the window. The other Areas are only hidden; press Ctrl Space again to return.`)
      : p.last === "split" ? tr("Chia đôi tạo thêm một Area cùng loại Editor. Giờ có thể đổi loại cho một bên.", "Splitting makes another Area with the same Editor. Now you can change the type of one side.")
        : p.last === "join" ? tr("Hai Area gộp làm một. Editor của ô có chuột được giữ lại.", "Two Areas became one. The Editor under the mouse stays.")
          : tr(`Chuột đang ở ${at.editor}. Bấm vào ô khác để đưa chuột sang.`, `The mouse is over the ${at.editor}. Click another Area to move the mouse there.`);
  return (
    <Frame
      title={tr("Chia cửa sổ thành Area", "Divide the window into Areas")}
      note={note}
      params={params}
      onReset={() => setStep(4)}
      about={tr("Sơ đồ cửa sổ, không phải Blender. Trong Blender bạn kéo góc Area thay cho nút bấm.", "A sketch of the window, not Blender. In Blender you drag the corner of an Area instead of pressing a button.")}
      tasks={[
        { id: "two", label: tr("Có hai 3D Viewport nằm cạnh nhau và vẫn còn Properties", "Have two 3D Viewports side by side and still keep Properties"), now: views >= 2 && p.areas.some((a) => a.editor === "Properties") },
        { id: "n", label: tr("Bấm N sao cho Sidebar thật sự mở ra", "Press N so that a Sidebar really opens"), now: p.areas.some((a) => a.sidebar) },
        { id: "clean", label: tr("Gộp cột bên phải thành một ô Outliner duy nhất", "Join the right column into a single Outliner"), now: p.last === "join" && at.editor === "Outliner" && at.x >= 70 && at.h === 100 },
      ]}
    >
      <div className="bg-[#0b0d12] p-2">
        <div className="mb-1 flex gap-3 px-1 text-[12px] text-white/60"><span>File</span><span>Edit</span><span>Render</span><span className="ml-2 rounded bg-white/10 px-2 text-white/90">Layout</span></div>
        <div className="relative h-[250px] sm:h-[330px]">
          {p.areas.filter((a) => !p.full || a.id === at.id).map((a) => {
            const over = a.id === at.id;
            return (
              <button key={a.id} type="button" aria-pressed={over} aria-label={tr(`Đưa chuột vào ${a.editor}`, `Move the mouse to the ${a.editor}`)} onClick={() => set({ mouse: a.id, last: "" })} className="absolute p-[2px] text-left" style={p.full ? { inset: 0 } : { left: `${a.x}%`, top: `${a.y}%`, width: `${a.w}%`, height: `${a.h}%` }}>
                <span className={`relative flex h-full flex-col overflow-hidden rounded-md border-2 bg-[#2b2f3a] ${over ? "border-[#ffa040]" : "border-transparent"}`}>
                  <span className="truncate bg-[#363b48] px-2 py-1 text-[11px] font-semibold text-white">{a.editor}</span>
                  <span aria-hidden className="relative grow">
                    {a.editor === "3D Viewport" && <span className="absolute inset-0 grid place-items-center"><Box size={38} strokeWidth={1.2} className="text-[#b9bfca]" /></span>}
                    {a.editor === "Outliner" && ["Scene Collection", "Camera", "Cube", "Light"].map((t, i) => <span key={t} className="block truncate px-2 text-[11px] leading-5 text-white/70" style={{ paddingLeft: i ? 18 : 8 }}>{t}</span>)}
                    {a.editor === "Properties" && ["Location", "Rotation", "Scale"].map((t) => <span key={t} className="mx-2 mt-1.5 block truncate rounded bg-white/10 px-1.5 text-[11px] leading-5 text-white/70">{t}</span>)}
                    {a.editor === "Shader Editor" && <span className="absolute inset-0 flex items-center justify-center gap-3"><span className="h-10 w-9 rounded border border-white/40 bg-white/10" /><span className="h-7 w-9 rounded border border-white/40 bg-white/10" /></span>}
                    {a.sidebar && <span className="absolute inset-y-1 right-1 w-1/3 max-w-24 rounded bg-black/50 p-1 text-[10px] text-white/80">Sidebar</span>}
                  </span>
                  {over && <MousePointer2 aria-hidden size={20} fill="#ffa040" className="absolute bottom-2 left-1/3 text-[#ffa040]" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <Controls>
        <Seg label={tr("Loại Editor của ô có chuột", "Editor type under the mouse")} value={at.editor} onChange={(v) => change({ editor: v as Editor, sidebar: false }, "type")} options={EDITORS.map((e) => [e, e] as const)} />
        <div className="space-y-3">
          <Row label={tr("Chia và gộp ô có chuột", "Split and join the Area under the mouse")}>
            <Button disabled={small || p.full || p.areas.length > 7} onClick={() => split(true)}>Vertical Split</Button>
            <Button disabled={small || p.full || p.areas.length > 7} onClick={() => split(false)}>Horizontal Split</Button>
            <Button disabled={!mate || p.full} onClick={join}>Join</Button>
          </Row>
          <Row label={tr("Bấm phím", "Press a key")}>
            <Button on={p.full} onClick={() => set({ full: !p.full, last: "" })}>Ctrl Space</Button>
            <Button onClick={() => change(at.editor === "3D Viewport" || at.editor === "Shader Editor" ? { sidebar: !at.sidebar } : {}, "n")}>N</Button>
          </Row>
        </div>
      </Controls>
    </Frame>
  );
}
