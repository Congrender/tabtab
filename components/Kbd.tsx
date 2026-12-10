import type { ReactNode } from "react";

/** A keycap. "Shift+Z" style strings render as separate caps joined by "+". */
export default function Kbd({ children, accent }: { children?: ReactNode; accent?: boolean }) {
  return <kbd className={accent ? "kbd kbd-accent" : "kbd"}>{children}</kbd>;
}

export function Keys({ combo }: { combo: string }) {
  const parts = combo.split(/\s+/);
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {parts.map((p, i) => (
        <span key={i} className="inline-flex items-center gap-0.5">
          {p.split("+").map((k, j) => (
            <span key={j} className="inline-flex items-center gap-0.5">
              {j > 0 && <span className="text-muted text-xs">+</span>}
              <Kbd>{k}</Kbd>
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}

/** Free-form shortcut text from lesson frontmatter, e.g. "Shift + MMB (drag)", "Wheel / Ctrl + MMB", "Numpad .". */
export function ShortcutText({ text }: { text: string }) {
  const note = text.match(/\(([^)]*)\)\s*$/)?.[1];
  const body = text.replace(/\([^)]*\)\s*$/, "").trim();
  // Keep multi-word key names such as "Numpad ." together.
  const tokens = body.replace(/Numpad\s+(\S)/g, "Numpad $1").split(/\s+/).filter(Boolean);
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {tokens.map((tok, i) =>
        tok === "+" || tok === "/" ? (
          <span key={i} className="text-xs text-muted">{tok}</span>
        ) : (
          <Kbd key={i}>{tok.replace(" ", " ")}</Kbd>
        )
      )}
      {note && <span className="text-xs text-muted">({note})</span>}
    </span>
  );
}
