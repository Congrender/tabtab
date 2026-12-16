export const LANGS = ["vi", "en"] as const;
export type Lang = (typeof LANGS)[number];
export type L10n = Record<Lang, string>;

export type Level = "intro" | "basic" | "intermediate" | "advanced";

export interface Module {
  id: string;
  level: Level;
  title: L10n;
  blurb: L10n;
}

export interface LessonMeta {
  id: string;
  module: string;
  title: L10n;
  minutes: number;
  tags: string[];
  sources: { path: string; title: string }[];
  /** true when an MDX lesson exists for this language */
  hasContent?: boolean;
}

export interface Track {
  id: string;
  title: L10n;
  desc: L10n;
  modules: string[];
}

export interface Trouble {
  id: string;
  keys: string[];
  lesson: string;
  q: L10n;
  a: L10n;
}

export interface SearchDoc {
  kind: "lesson" | "module" | "mode" | "help" | "manual" | "topic" | "catalog" | "shortcut" | "term" | "news" | "setting" | "fulltext";
  id: string;
  title: string;
  /** secondary text, includes the other language for cross-language search */
  sub: string;
  href: string;
}

export const isLang = (x: string): x is Lang => (LANGS as readonly string[]).includes(x);

/** Topic page ("Kiến thức"): the bridge between lessons and reference. Same shape in every Hub app. */
export interface Topic {
  id: string;
  /** reference group id (content/reference-groups.json) */
  group: string;
  title: L10n;
  summary: L10n;
  intro: Record<Lang, string[]>;
  concepts: { t: L10n; d: L10n }[];
  workflow: { t: L10n; d: L10n }[];
  keys?: { keys: string; action: L10n }[];
  pitfalls: { q: L10n; a: L10n }[];
  /** lessons that teach this topic, in learning order */
  lessons: string[];
  /** manual pages this topic summarises (the shared link key) */
  manualRefs: string[];
  related?: string[];
  /** special embedded view rendered after the concepts */
  embed?: "modes";
}

export type ShortcutCtx = "general" | "viewport" | "object" | "edit" | "sculpt" | "anim" | "node";
export interface Shortcut {
  id: string;
  /** "Shift + Ctrl + B"; several combos separated by " / " */
  keys: string;
  ctx: ShortcutCtx;
  title: L10n;
  desc?: L10n;
  /** manual page that documents the key */
  src: string;
  /** "topic:<id>" or "catalog:<type>/<id>" */
  link?: string;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  aliases: string[];
  /** manual definition, verbatim (CC BY-SA 4.0) */
  def: string;
  vi?: string;
}
export interface SoftwareTerm {
  concept: L10n;
  blender: string;
  houdini: string;
  c4d: string;
  maya: string;
  link?: string;
}

export interface NewsItem {
  area: string;
  title: L10n;
  desc: L10n;
  /** manual page describing the feature */
  doc: string;
  link?: string;
}
