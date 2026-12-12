import fs from "node:fs";
import path from "node:path";
import { catalogTypes, type CatalogType } from "./catalog-shared";
import { getTopics } from "./topics";
import { lessonsByPage } from "./manual";
import type { Topic } from "./types";

export interface CatalogEntry {
  id: string;
  name: string;
  cat: string;
  path: string;
  /** first paragraph of the manual page, verbatim English (CC BY-SA 4.0) */
  desc: string;
  mode?: string;
  menu?: string;
  shortcut?: string;
  editor?: string;
  panel?: string;
  options?: string[];
  /** one-line Vietnamese explanation written for TabTab */
  vi?: string;
}

const DIR = path.join(process.cwd(), "content", "catalog");
const cache: Record<string, CatalogEntry[]> = {};

export function getEntries(type: string): CatalogEntry[] {
  if (cache[type]) return cache[type];
  const list = JSON.parse(fs.readFileSync(path.join(DIR, `${type}.json`), "utf8")) as CatalogEntry[];
  const viFile = path.join(DIR, "vi", `${type}.json`);
  const vi: Record<string, string> = fs.existsSync(viFile) ? JSON.parse(fs.readFileSync(viFile, "utf8")) : {};
  cache[type] = list.map((e) => (vi[e.id] ? { ...e, vi: vi[e.id] } : e));
  return cache[type];
}

export const entryOf = (type: string, id: string) => getEntries(type).find((e) => e.id === id);

export interface TypeStats extends CatalogType {
  count: number;
  described: number;
  cats: string[];
}
export function typeStats(): TypeStats[] {
  return catalogTypes.map((t) => {
    const list = getEntries(t.id);
    return { ...t, count: list.length, described: list.filter((e) => e.vi).length, cats: [...new Set(list.map((e) => e.cat))] };
  });
}

/** Topics that cite this exact page; otherwise topics that cite the type's index page. */
export function topicsForEntry(t: CatalogType, e: CatalogEntry): Topic[] {
  const all = getTopics();
  const exact = all.filter((x) => x.manualRefs.includes(e.path));
  return exact.length ? exact : all.filter((x) => x.manualRefs.includes(t.index));
}

export const lessonsForEntry = (e: CatalogEntry) => lessonsByPage()[e.path] ?? [];

/** manual page path -> [typeId, entryId], so manual and topic pages can link to the catalog */
export function catalogByPage(): Record<string, [string, string]> {
  const map: Record<string, [string, string]> = {};
  for (const t of catalogTypes) for (const e of getEntries(t.id)) map[e.path] ??= [t.id, e.id];
  return map;
}
