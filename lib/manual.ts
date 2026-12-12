import fs from "node:fs";
import path from "node:path";
import groupsJson from "@/content/reference-groups.json";
import lessonsJson from "@/content/lessons.json";
import type { LessonMeta } from "./types";
import type { ManualRow } from "./manual-data";
import { chapterOf } from "./manual-shared";

export interface RefGroup {
  id: string;
  icon: string;
  title: { vi: string; en: string };
  blurb: { vi: string; en: string };
  chapters: { id: string; title: { vi: string; en: string } }[];
}

export const refGroups = groupsJson as RefGroup[];

export function manualRows(): ManualRow[] {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", "data", "manual-pages.json"), "utf8"));
}

/** manual page path -> ids of lessons that teach it (the shared learn <-> reference key) */
export function lessonsByPage(): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const l of lessonsJson as LessonMeta[]) for (const s of l.sources) (map[s.path] ??= []).push(l.id);
  return map;
}

export interface GroupStats {
  id: string;
  pages: number;
  /** pages that at least one lesson uses as a source */
  taught: number;
  lessons: number;
  chapters: Record<string, number>;
}

export function groupStats(): GroupStats[] {
  const rows = manualRows();
  const byPage = lessonsByPage();
  return refGroups.map((g) => {
    const chapterIds = new Set(g.chapters.map((c) => c.id));
    const mine = rows.filter((r) => chapterIds.has(chapterOf(r[0])));
    const lessons = new Set(mine.flatMap((r) => byPage[r[0]] ?? []));
    const chapters: Record<string, number> = {};
    for (const r of mine) chapters[chapterOf(r[0])] = (chapters[chapterOf(r[0])] ?? 0) + 1;
    return { id: g.id, pages: mine.length, taught: mine.filter((r) => byPage[r[0]]).length, lessons: lessons.size, chapters };
  });
}
