import fs from "node:fs";
import path from "node:path";
import type { Topic } from "./types";
import { refGroups } from "./manual";

const DIR = path.join(process.cwd(), "content", "topics");

let cache: Topic[] | null = null;
/** All topics, ordered by reference group then by file order. */
export function getTopics(): Topic[] {
  if (cache) return cache;
  const all: Topic[] = [];
  for (const g of refGroups) {
    const f = path.join(DIR, `${g.id}.json`);
    if (fs.existsSync(f)) all.push(...(JSON.parse(fs.readFileSync(f, "utf8")) as Topic[]).map((x) => ({ ...x, group: g.id })));
  }
  cache = all;
  return all;
}

export const topicById = (id: string) => getTopics().find((x) => x.id === id);
export const topicsOfLesson = (lessonId: string) => getTopics().filter((x) => x.lessons.includes(lessonId));
export const topicsOfGroup = (groupId: string) => getTopics().filter((x) => x.group === groupId);

/** manual page path -> topic ids that summarise it */
export function topicsByPage(): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const x of getTopics()) for (const p of x.manualRefs) (map[p] ??= []).push(x.id);
  return map;
}
