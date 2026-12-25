"use client";
import { useHub } from "@/hub/context";
import { Button, Controls, Frame, Row, useParams } from "./kit";

/** One chair in a library file, brought into a scene file by Link and by Append. */
interface Chair { color: string; tall: boolean }
const RED = "#d9604c", BLUE = "#4b9dff", GREEN = "#6fbf5a";
const START = {
  source: { color: RED, tall: false } as Chair,
  /** what the scene last read from the library */
  loaded: null as Chair | null,
  override: null as string | null,
  copy: null as Chair | null,
  refused: false,
  last: "" as "" | "source" | "reload" | "edit",
};

function Seat({ x, y, chair }: { x: number; y: number; chair: Chair }) {
  const h = chair.tall ? 74 : 44;
  return <g transform={`translate(${x} ${y})`}><path d="M-22 -30V0M22 -30V0" stroke="#8b6a4d" strokeWidth={6} strokeLinecap="round" /><rect x={-28} y={-40} width={56} height={13} rx={4} fill={chair.color} /><rect x={-28} y={-40 - h} width={12} height={h + 4} rx={4} fill={chair.color} /></g>;
}

export default function LinkDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const linked = p.loaded && { ...p.loaded, color: p.override ?? p.loaded.color };
  const stale = p.loaded && (p.loaded.color !== p.source.color || p.loaded.tall !== p.source.tall);
  const edit = (x: Partial<Chair>) => set((o) => ({ source: { ...o.source, ...x }, last: "source", refused: false }));
  const paint = () => set((o) => (o.loaded && o.override === null ? { refused: true, last: "edit" } : { override: o.loaded ? GREEN : null, refused: false, last: "edit" }));
  const differs = p.copy && linked && (p.copy.color !== linked.color || p.copy.tall !== linked.tall);
  const note = p.refused ? tr("Ghế Link không sửa được ở đây: dữ liệu thật nằm trong file thư viện. Dùng Library Override, hoặc sửa ở file nguồn.", "The linked chair cannot be edited here: its data lives in the library file. Use a Library Override, or edit the source.")
    : !p.loaded && !p.copy ? tr("File canh.blend đang trống. Lấy cái ghế sang bằng Link và Append để so sánh.", "scene.blend is empty. Bring the chair in with both Link and Append to compare them.")
      : stale && p.loaded ? tr("Bạn vừa sửa file thư viện. File cảnh đang mở vẫn giữ bản đã đọc; bấm Reload (hoặc mở lại file) để cập nhật.", "You edited the library file. The open scene still shows what it read earlier; press Reload, or reopen the file, to update it.")
        : p.last === "reload" ? tr(`Ghế Link đã đổi theo nguồn${p.override ? ", chỉ riêng màu giữ theo Override" : ""}. Ghế Append là bản sao riêng nên không đổi.`, `The linked chair now matches the source${p.override ? ", except for the overridden color" : ""}. The appended chair is a separate copy and did not change.`)
          : p.override ? tr("Override chỉ ghi đè màu. Mọi thứ khác vẫn đi theo file nguồn.", "The override replaces only the color. Everything else still follows the source file.")
            : p.loaded ? tr("Link: cảnh chỉ giữ một tham chiếu tới ghế trong thư viện. Thử sửa file thư viện.", "Link: the scene only keeps a reference to the chair in the library. Try editing the library file.")
              : tr("Append: ghế được chép hẳn vào cảnh, từ nay không còn liên quan tới thư viện.", "Append: the chair is copied into the scene and no longer has anything to do with the library.");
  const file = { fill: "#1b202b", stroke: "#3a4252", strokeWidth: 1.5 };
  return (
    <Frame
      title={tr("Một cái ghế, hai file", "One chair, two files")}
      note={note}
      params={params}
      about={tr("Mô phỏng khái niệm, không phải Blender.", "A concept simulation, not Blender.")}
      tasks={[
        { id: "follow", label: tr("Sửa ghế ở thư viện và làm ghế trong cảnh đổi theo", "Edit the chair in the library and make the one in the scene follow"), now: !!p.loaded && !stale && p.last === "reload" },
        { id: "keep", label: tr("Có một ghế trong cảnh đứng yên khi thư viện thay đổi", "Have a chair in the scene that stays the same when the library changes"), now: !!differs && p.last === "reload" },
        { id: "own", label: tr("Đổi màu ghế Link ngay trong cảnh, mà kiểu dáng vẫn đi theo thư viện", "Recolor the linked chair in the scene while its shape still follows the library"), now: p.override === GREEN },
      ]}
    >
      <svg viewBox="0 0 640 260" className="block h-auto w-full bg-[#12151c]" role="img" aria-label={tr("File thư viện và file cảnh", "The library file and the scene file")}>
        <rect x={14} y={14} width={200} height={232} rx={10} {...file} /><text x={28} y={38} fill="#c5cbd8" fontSize={14} fontWeight={600}>{tr("thu-vien.blend", "library.blend")}</text>
        <Seat x={114} y={206} chair={p.source} />
        <rect x={290} y={14} width={336} height={232} rx={10} {...file} /><text x={304} y={38} fill="#c5cbd8" fontSize={14} fontWeight={600}>{tr("canh.blend", "scene.blend")}</text>
        {linked && <><path d="M160 150H345" stroke={stale ? "#8d96a8" : "#ffa040"} strokeWidth={2.5} strokeDasharray="7 6" fill="none" /><Seat x={380} y={206} chair={linked} /><text x={380} y={230} fill="#ffb870" fontSize={13} textAnchor="middle">{p.override ? "Link + Override" : "Link"}</text></>}
        {p.copy && <><Seat x={535} y={206} chair={p.copy} /><text x={535} y={230} fill="#c5cbd8" fontSize={13} textAnchor="middle">Append</text></>}
        {!linked && !p.copy && <text x={458} y={140} fill="#8d96a8" fontSize={14} textAnchor="middle">{tr("Cảnh trống", "Empty scene")}</text>}
      </svg>
      <Controls>
        <div className="space-y-3">
          <Row label={tr("Trong file thư viện", "In the library file")}><Button onClick={() => edit({ color: p.source.color === RED ? BLUE : RED })}>{tr("Đổi màu ghế", "Recolor the chair")}</Button><Button onClick={() => edit({ tall: !p.source.tall })}>{tr("Đổi độ cao lưng ghế", "Change the height of the back")}</Button></Row>
          <Row label={tr("File ‣ lấy sang cảnh", "File ‣ bring into the scene")}><Button on={!!p.loaded} disabled={!!p.loaded} onClick={() => set((o) => ({ loaded: o.source, last: "" }))}>Link</Button><Button on={!!p.copy} disabled={!!p.copy} onClick={() => set((o) => ({ copy: o.source, last: "" }))}>Append</Button></Row>
        </div>
        <Row label={tr("Trong file cảnh", "In the scene file")}>
          <Button disabled={!p.loaded} onClick={() => set((o) => ({ loaded: o.source, last: stale ? "reload" : o.last, refused: false }))}>Reload</Button>
          <Button disabled={!p.loaded} onClick={paint}>{tr("Sơn ghế Link màu xanh lá", "Paint the linked chair green")}</Button>
          <Button disabled={!p.loaded || p.override !== null} onClick={() => set((o) => ({ override: o.loaded!.color, refused: false, last: "" }))}>Library Override ‣ Make</Button>
          <Button disabled={!p.copy} onClick={() => set((o) => ({ copy: { ...o.copy!, color: GREEN }, refused: false }))}>{tr("Sơn ghế Append màu xanh lá", "Paint the appended chair green")}</Button>
        </Row>
      </Controls>
    </Frame>
  );
}
