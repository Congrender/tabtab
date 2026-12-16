import fs from "node:fs";
import path from "node:path";
import statsJson from "@/content/settings/stats.json";
import type { ChapterRow } from "./settings-data";
import { manualRows, refGroups } from "./manual";

export interface ChapterStats {
  chapter: string;
  total: number;
  settings: number;
  vi: number;
  viSettings: number;
  pages: number;
  deep: number;
}
export const optionStats = statsJson as ChapterStats[];

/** Chapters in Hub reference-group order, with their titles; chapters missing from the groups go last. */
export function optionChapters() {
  const known = refGroups.flatMap((g) => g.chapters.map((c) => ({ ...c, group: g.id })));
  const out = known.flatMap((c) => {
    const s = optionStats.find((x) => x.chapter === c.id);
    return s ? [{ ...s, title: c.title, group: c.group }] : [];
  });
  for (const s of optionStats) if (!out.some((c) => c.chapter === s.chapter)) out.push({ ...s, title: { vi: s.chapter, en: s.chapter }, group: "" });
  return out;
}

/** Manual pages of one chapter that have settings: [pageIndex, path, title, settings, withVi] */
export function chapterPages(chapter: string): [number, string, string, number, number][] {
  const rows: ChapterRow[] = JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", "data", "settings", `${chapter}.json`), "utf8"));
  const pages = manualRows();
  const by = new Map<number, [number, number]>();
  for (const r of rows) {
    if (r[1] === 0) continue;
    const c = by.get(r[0]) ?? [0, 0];
    c[0]++;
    if (r[7]) c[1]++;
    by.set(r[0], c);
  }
  return [...by.entries()].sort((a, b) => a[0] - b[0]).map(([pi, [n, v]]) => [pi, pages[pi][0], pages[pi][1], n, v]);
}
