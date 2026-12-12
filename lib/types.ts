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
  kind: "lesson" | "module" | "mode" | "help" | "manual";
  id: string;
  title: string;
  /** secondary text, includes the other language for cross-language search */
  sub: string;
  href: string;
}

export const isLang = (x: string): x is Lang => (LANGS as readonly string[]).includes(x);
