const MODS = ["Ctrl", "Alt", "Shift"] as const;
const ALIASES: Record<string, string> = {
  ESCAPE: "ESC",
  "NUMPAD.": "NUMPADPERIOD",
  NUMPADDECIMAL: "NUMPADPERIOD",
  " ": "SPACE",
  CONTROL: "CTRL",
  CMD: "CTRL",
  META: "CTRL",
  OPTION: "ALT",
};

/** Canonical form of one chord such as "shift+mmb" → "SHIFT+MMB". */
export function normChord(chord: string): string {
  const parts = chord.split("+").map((p) => p.trim().toUpperCase()).filter(Boolean).map((p) => ALIASES[p] ?? p);
  const mods = MODS.map((m) => m.toUpperCase()).filter((m) => parts.includes(m));
  const keys = parts.filter((p) => !mods.includes(p));
  return [...mods, ...keys].join("+");
}

export const normSeq = (answer: string) => answer.trim().split(/\s+/).map(normChord);

const prefix = (e: KeyboardEvent | MouseEvent | WheelEvent) =>
  `${e.ctrlKey || e.metaKey ? "Ctrl+" : ""}${e.altKey ? "Alt+" : ""}${e.shiftKey ? "Shift+" : ""}`;

/** Readable chord from a key event, or null for a bare modifier press. */
export function chordFromKey(e: KeyboardEvent): string | null {
  if (["Shift", "Control", "Alt", "Meta", "AltGraph", "CapsLock"].includes(e.key)) return null;
  let k: string;
  if (e.code.startsWith("Numpad")) k = e.code === "NumpadDecimal" ? "NumpadPeriod" : e.code;
  else if (e.code.startsWith("Key")) k = e.code.slice(3);
  else if (e.code.startsWith("Digit")) k = e.code.slice(5);
  else if (e.key === "Escape") k = "Esc";
  else if (e.key === " ") k = "Space";
  else if (e.key.length === 1) k = e.key.toUpperCase();
  else k = e.key;
  return prefix(e) + k;
}

export function chordFromMouse(e: MouseEvent): string {
  return prefix(e) + (["LMB", "MMB", "RMB"][e.button] ?? `Mouse${e.button}`);
}

export const chordFromWheel = (e: WheelEvent) => prefix(e) + "Wheel";

export const usesMouse = (answer: string) => /\b(LMB|MMB|RMB|Wheel)\b/i.test(answer);
