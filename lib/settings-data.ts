"use client";
import { loadData } from "./manual-data";

/** [name, pageIndex, anchor, section, parent, vi] rows from scripts/build-settings.py */
export type SettingRow = [string, number, string, string, string, string];
/** [pageIndex, kind 0=heading 1=setting 2=option, name, anchor, section, parent, def, vi] */
export type ChapterRow = [number, 0 | 1 | 2, string, string, string, string, string, string];

export const loadSettingsIndex = () => loadData<SettingRow>("settings-index.json");

/** "Hiểu sâu" card: what it really does, when to change it (with values), a tip or common mistake. */
export interface DeepCard {
  what: string;
  when: string;
  tip?: string;
}
const deepCache: Record<string, Promise<Record<string, DeepCard>>> = {};
/** "<page>#<anchor>" -> card, from public/data/settings-deep/<chapter>.json (only chapters that have cards). */
export function loadDeepCards(chapter: string): Promise<Record<string, DeepCard>> {
  deepCache[chapter] ??= fetch(`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/data/settings-deep/${chapter}.json`)
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => {
      delete deepCache[chapter];
      return {};
    });
  return deepCache[chapter];
}
export const DEEP_LABELS = { title: "Hiểu sâu", what: "Thực chất là gì", when: "Khi nào chỉnh", tip: "Mẹo & lỗi hay gặp" } as const;
export const loadChapterSettings = (chapter: string) => loadData<ChapterRow>(`settings/${chapter}.json`);

// Lets "dieu huong" match "điều hướng".
export const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

export interface SettingIndex {
  rows: SettingRow[];
  names: string[];
  vis: string[];
}
export const makeSettingIndex = (rows: SettingRow[]): SettingIndex => ({ rows, names: rows.map((r) => fold(r[0])), vis: rows.map((r) => fold(r[5])) });

/**
 * Plain substring ranking over ~25k short names (fuzzy search over this many rows is too slow per keystroke):
 * exact name, then name prefix, then a word of the name, then anywhere in the name, then the VI line.
 */
export function searchSettings(ix: SettingIndex, query: string, limit = 6): SettingRow[] {
  const k = fold(query.trim());
  if (k.length < 2) return [];
  const words = k.split(/\s+/);
  const hits: [number, number][] = [];
  for (let i = 0; i < ix.rows.length; i++) {
    const n = ix.names[i];
    let s = -1;
    if (n === k) s = 0;
    else if (n.startsWith(k)) s = 1;
    else if (n.includes(" " + k)) s = 2;
    else if (n.includes(k)) s = 3;
    else if (words.length > 1 && words.every((w) => n.includes(w))) s = 4;
    else if (k.length >= 3 && ix.vis[i] && words.every((w) => ix.vis[i].includes(w))) s = 5;
    // Within a tier: real settings before enum options, then shorter names first.
    if (s >= 0) hits.push([s * 1000 + (ix.rows[i][4] ? 500 : 0) + Math.min(n.length, 499), i]);
  }
  hits.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const out: SettingRow[] = [];
  const seen = new Set<string>();
  for (const [, i] of hits) {
    const r = ix.rows[i];
    const key = `${r[0]}|${r[1]}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
    if (out.length >= limit) break;
  }
  return out;
}

const ENGINE: Record<string, string> = { cycles: "Cycles", eevee: "EEVEE", workbench: "Workbench" };
/** Page title, prefixed with the render engine when the path has one (Cycles and EEVEE both have a "Performance" page). */
export function pageLabel(path: string, title: string) {
  const e = path.split("/").find((s) => ENGINE[s]);
  return e && !title.includes(ENGINE[e]) ? `${ENGINE[e]} › ${title}` : title;
}
