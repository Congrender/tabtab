"use client";
import { useHub } from "@/hub/context";
import { Facts, Range, Seg } from "@/hub/sandbox";
import { box, join, place, type V3 } from "@/lib/sandbox/mesh";
import { Controls, Frame, Nodes, Timeline, View3D, useParams, usePlayhead } from "./kit";

/** The same group of nodes, repeated within one frame or once per frame. */
const START = { zone: "repeat" as "repeat" | "simulation", times: 1, scale: 0.95, turn: 0 };
const LAST = 23, H = 0.22;
const BLOCK = box([-0.8, -0.8, 0], [0.8, 0.8, H]);

export default function ZonesDemo() {
  const { tr } = useHub();
  const params = useParams(START);
  const { p, set } = params;
  const head = usePlayhead(LAST, 12);
  const frame = Math.floor(head.frame) + 1;
  const repeat = p.zone === "repeat";
  const rounds = repeat ? p.times : frame - 1;
  const blocks = Array.from({ length: rounds + 1 }, (_, i) => { const s = p.scale ** i; const a = (i * p.turn * Math.PI) / 180; const z = p.scale === 1 ? i * H : (H * (1 - s)) / (1 - p.scale); return place(BLOCK, ([x, y, h]): V3 => [(x * Math.cos(a) - y * Math.sin(a)) * s, (x * Math.sin(a) + y * Math.cos(a)) * s, h * s + z]); });
  const twist = rounds * p.turn;
  const note = repeat
    ? rounds < 3 ? tr("Mỗi vòng thu nhỏ và xoay chồng khối cũ, đặt một khối mới dưới chân rồi Join. Mới lặp ít vòng nên tháp thấp.", "Each round shrinks and turns the old stack, puts a new block under it and joins them. With so few rounds the tower is low.")
      : tr(`Repeat Zone chạy hết ${rounds} vòng ngay trong một khung hình. Kéo Timeline cũng không đổi gì.`, `The Repeat Zone runs all ${rounds} rounds within a single frame. Moving the Timeline changes nothing.`)
    : frame === 1 ? tr("Simulation Zone ở khung 1 mới có hình ban đầu. Bấm phát: mỗi khung chạy đúng một vòng, tiếp từ kết quả khung trước.", "On frame 1 the Simulation Zone only has its starting shape. Press play: each frame runs one round and continues from the frame before.")
      : tr(`Khung ${frame}: kết quả của ${rounds} khung trước cộng dồn lại. Vì phụ thuộc quá khứ nên Blender phải lưu cache.`, `Frame ${frame}: the result of the ${rounds} frames before it, added up. Because it depends on the past, Blender has to cache it.`);
  return (
    <Frame
      title={tr("Lặp trong một khung hay qua nhiều khung", "Repeat within a frame or across frames")}
      note={note}
      params={params}
      onReset={head.reset}
      tasks={[
        { id: "tower", label: tr("Dựng tháp ít nhất 12 khối ngay trong một khung hình", "Build a tower of at least 12 blocks within a single frame"), now: repeat && rounds >= 11 },
        { id: "twist", label: tr("Vặn tháp để khối trên cùng quay đủ nửa vòng", "Twist the tower so that the top block has turned half way around"), now: rounds >= 5 && Math.abs(twist) >= 180 },
        { id: "grow", label: tr("Cho tháp tự mọc lên theo thời gian", "Let the tower grow by itself over time"), now: !repeat && rounds >= 12 },
      ]}
    >
      <View3D label={tr("Tháp xếp từ các khối", "A tower of blocks")} camera={[3.4, -6, 3.6]} target={[0, 0, 1.3]} tall parts={[{ mesh: join(...blocks), color: (f) => (Math.floor(f / 6) === rounds ? 0xffa040 : 0x8fa6cc) }]} />
      <Timeline head={head} />
      <Nodes items={[[repeat ? "Repeat Input" : "Simulation Input", true], ["Transform Geometry"], ["Join Geometry"], [repeat ? "Repeat Output" : "Simulation Output", true]]} />
      <Facts items={[[tr("Khung hiện tại", "Current frame"), String(frame)], [tr("Số vòng đã chạy", "Rounds run"), String(rounds)], [tr("Đã xoay", "Turned"), `${twist}°`]]} />
      <Controls>
        <div className="space-y-3">
          <Seg label="Zone" value={p.zone} onChange={(v) => { set({ zone: v as "repeat" }); head.reset(); }} options={[["repeat", "Repeat Zone"], ["simulation", "Simulation Zone"]]} />
          {repeat && <Range label="Iterations" value={p.times} min={0} max={24} onChange={(times) => set({ times })} />}
        </div>
        <div>
          <Range label="Scale" hint="Transform Geometry" value={p.scale} min={0.8} max={1} step={0.01} onChange={(scale) => set({ scale })} />
          <Range label="Rotation Z" hint="Transform Geometry" value={p.turn} min={0} max={45} step={3} unit="°" onChange={(turn) => set({ turn })} />
        </div>
      </Controls>
    </Frame>
  );
}
