import Kbd from "./Kbd";

/** Renders manual shortcut phrases such as "Shift + Ctrl + B (Bevel Vertices), Ctrl + B" or "G twice or Shift + V". */
const WORDS = new Set(["or", "twice", "then", "and", "hold", "drag", "click"]);

export default function KeyPhrase({ text }: { text: string }) {
  const parts = text.replace(/Numpad\s+/g, "Numpad\u00a0").match(/\([^)]*\)|,|\+|[^\s,+()]+(?:\s+[^\s,+()]+)*/g) ?? [];
  // Split word runs ("G twice", "X or Delete") into key tokens and connector words.
  const tokens = parts.flatMap((p) => (p.startsWith("(") || p === "," || p === "+" ? [p] : p.split(/ +/)));
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {tokens.map((tok, i) =>
        tok === "+" || tok === "/" ? (
          <span key={i} className="text-xs text-muted">{tok}</span>
        ) : tok === "," ? (
          <span key={i} className="mr-1 text-muted">,</span>
        ) : tok.startsWith("(") || WORDS.has(tok.toLowerCase()) ? (
          <span key={i} className="text-xs text-muted">{tok}</span>
        ) : (
          <Kbd key={i}>{tok}</Kbd>
        )
      )}
    </span>
  );
}
