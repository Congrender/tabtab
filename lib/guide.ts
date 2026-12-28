import fs from "node:fs";
import path from "node:path";
import conf from "@/content/coverage.json";
import { getEntries, type CatalogEntry } from "./catalog";
import { catalogTypes, type Level } from "./catalog-shared";
import { readLesson } from "./content";
import { manualRows } from "./manual";
import { chapterOf } from "./manual-shared";
import type { ChapterRow } from "./settings-data";
import { LANGS, type L10n } from "./types";

export interface GuideItem {
  /** label in Blender, never translated */
  name: string;
  /** Blender property (or node input) the default was compared with; empty when the item is not a setting */
  prop: string;
  def: string | L10n;
  text: L10n;
  /** suggested values: general experience, not from the manual */
  try?: L10n;
  /** public/images/deep/<fig>-<i>.webp, one per caption */
  fig?: string;
  caps?: L10n[];
}
/** content/catalog/guides/<type>/<id>.json. Without "groups" the entry is explained; with them it is a deep dive. */
export interface Guide {
  /** Blender type, operator or node group used by scripts/blender/check-guides.py; needed only with "groups" */
  rna?: string;
  when: L10n[];
  start?: L10n;
  /** the few settings to learn first, for entries without a deep dive */
  keys?: { name: string; text: L10n }[];
  groups?: { title: L10n; items: GuideItem[] }[];
  recipes?: { title: L10n; rows: [string | L10n, L10n][]; note?: L10n }[];
  pitfalls: { q: L10n; a: L10n }[];
  /** "type/id" of other catalog entries */
  related?: string[];
}

const DIR = path.join(process.cwd(), "content", "catalog", "guides");
const cache = new Map<string, Guide | undefined>();

export const figSrc = (fig: string, i: number) => `/images/deep/${fig}-${i}.webp`;

/** A missing translation, picture or related entry stops the build instead of showing a hole on the page. */
function check(key: string, g: Guide) {
  const fail = (what: string) => {
    throw new Error(`content/catalog/guides/${key}.json: ${what}`);
  };
  const walk = (v: unknown) => {
    if (!v || typeof v !== "object") return;
    if ("vi" in v || "en" in v) for (const l of LANGS) if (!(v as L10n)[l]) fail(`missing ${l} in ${JSON.stringify(v)}`);
    Object.values(v).forEach(walk);
  };
  walk(g);
  if (!g.pitfalls?.length) fail("no pitfalls");
  for (const it of g.groups?.flatMap((x) => x.items) ?? [])
    (it.caps ?? []).forEach((_, i) => {
      if (!it.fig || !fs.existsSync(path.join(process.cwd(), "public", figSrc(it.fig, i)))) fail(`no picture ${i} for ${it.name}`);
    });
  for (const r of g.related ?? []) {
    const [type, id] = r.split("/");
    if (!catalogTypes.some((x) => x.id === type) || !getEntries(type).some((e) => e.id === id)) fail(`unknown related entry ${r}`);
  }
}

export function guideOf(type: string, id: string): Guide | undefined {
  const key = `${type}/${id}`;
  if (!cache.has(key)) {
    const file = path.join(DIR, `${key}.json`);
    const g = fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")) as Guide) : undefined;
    if (g) check(key, g);
    cache.set(key, g);
  }
  return cache.get(key);
}

/** 1 = one-line summary, 2 = explained, 3 = deep dive */
export function levelOf(type: string, id: string): Level {
  const g = guideOf(type, id);
  return g ? (g.groups ? 3 : 2) : 1;
}

export interface SettingRow {
  name: string;
  anchor: string;
  def: string;
  vi: string;
  options: SettingRow[];
}

/** The manual's inline formulas as plain text: \(\frac{\mathrm{A}}{\mathrm{B}}\) -> A / B */
const TEX: [RegExp, string][] = [
  [/\\(?:mathrm|text)\{([^{}]*)\}/g, "$1"],
  [/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "$1 / $2"],
  [/([\w]+)\\over\{([^{}]*)\}/g, "$1 / $2"],
  [/\\begin\{pmatrix\}\s*(.*?)\s*\\end\{pmatrix\}/g, "($1)"],
  [/\s*\\\\\s*/g, ", "],
  [/\\times/g, "×"],
  [/\\cdot/g, "·"],
  [/\\pi/g, "π"],
  [/\\alpha/g, "α"],
  [/\\([ %])/g, "$1"],
];
const plain = (s: string) => s.replace(/\\\((.*?)\\\)/g, (_, m: string) => TEX.reduce((v, [from, to]) => v.replace(from, to), m)).replace(/ ,/g, ",");

const chapters: Record<string, ChapterRow[]> = {};
let pageIndex: Map<string, number> | undefined;

/** Settings listed on the entry's manual page, grouped by section, with the options of each setting nested in it. */
export function settingsOf(e: CatalogEntry): { section: string; rows: SettingRow[] }[] {
  const chapter = chapterOf(e.path);
  const file = path.join(process.cwd(), "public", "data", "settings", `${chapter}.json`);
  chapters[chapter] ??= fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : [];
  pageIndex ??= new Map(manualRows().map((r, i) => [r[0], i]));
  const page = pageIndex.get(e.path);
  const out: { section: string; rows: SettingRow[] }[] = [];
  let open: SettingRow | undefined;
  for (const [pi, kind, name, anchor, section, parent, def, vi] of chapters[chapter]) {
    if (pi !== page || kind === 0) continue;
    const row: SettingRow = { name, anchor, def: plain(def), vi, options: [] };
    if (kind === 2 && open?.name === parent) {
      open.options.push(row);
      continue;
    }
    const last = out[out.length - 1];
    if (last?.section === section) last.rows.push(row);
    else out.push({ section, rows: [row] });
    open = row;
  }
  return out;
}

const tag = new RegExp(`<(${conf.interactive.tags.join("|")})\\b`);
const demos: Record<string, boolean> = {};
/** true when the lesson has an interactive part */
export const hasDemo = (lessonId: string) => (demos[lessonId] ??= tag.test(readLesson(lessonId, "vi")?.body ?? ""));
