import icons from "@/content/icons.json";

type Tone = keyof typeof icons.tones;
const own = new Set(icons.own);
const FILE = `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/icons/catalog-${icons.v}.svg`;

/** true when the entry has its own drawing (scripts/build-icons.py) */
export const hasIcon = (key: string) => own.has(key);

/**
 * Tile with the drawing of a catalog type ("modifiers") or of one entry ("modifiers/generate-bevel"), in the colours
 * Blender 5.3 uses for that kind of thing. An entry without its own drawing gets no tile, because nodes of one type
 * can have different header colours.
 */
export default function ItemIcon({ id, size = 32, className = "" }: { id: string; size?: number; className?: string }) {
  const [type, entry] = id.split("/");
  if (entry && !own.has(id)) return null;
  const tone = ((icons.tone as Record<string, string>)[id] ?? (icons.type as Record<string, string>)[type]) as Tone;
  const [tile, ink] = icons.tones[tone];
  const node = tile !== icons.tones.modifier[0];
  const style = {
    width: size,
    height: size,
    background: tile,
    borderRadius: Math.round(size * 0.22),
    "--c": ink,
    "--n": node ? "rgb(255 255 255 / 0.62)" : "#e5e5e5",
    "--t": `color-mix(in srgb, ${ink} 50%, ${tile})`,
  } as React.CSSProperties;
  return (
    <span className={`inline-grid shrink-0 place-items-center ring-1 ring-black/10 dark:ring-white/10 ${className}`} style={style} aria-hidden>
      <svg width={Math.round(size * 0.72)} height={Math.round(size * 0.72)} viewBox="0 0 24 24">
        <use href={`${FILE}#${entry ? `${type}--${entry}` : `type-${type}`}`} />
      </svg>
    </span>
  );
}
