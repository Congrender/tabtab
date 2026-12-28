import conf from "@/content/coverage.json";
import verifiedJson from "@/content/verified.json";
import type { Bar, Chapter, CoverageData, CoverageRow } from "@/hub/Coverage";
import type { VerifiedEntry } from "@/hub/ui";
import type { L10n } from "./types";
import { catalogTypes } from "./catalog-shared";
import { catalogByPage, getEntries } from "./catalog";
import { levelOf } from "./guide";
import { getLessons, readLesson } from "./content";
import { HUB_MAIN, HUB_PROJECT, HUB_SUPPORT } from "./hub";
import { lessonsByPage, manualRows, refGroups } from "./manual";
import { chapterOf } from "./manual-shared";
import { optionStats } from "./options";
import { topicsByPage } from "./topics";

/** Lessons redone in the real Blender. Everything else has only been checked against the manual. */
export const verified = verifiedJson as Record<string, VerifiedEntry>;

/** Every page of a manual chapter, with the in-app explanation and the lessons based on it. */
export function coverageRows(chapter: string): CoverageRow[] {
  const lessons = lessonsByPage();
  const topics = topicsByPage();
  const catalog = catalogByPage();
  return manualRows().filter((r) => chapterOf(r[0]) === chapter).map(([page, title]) => {
    const topic = topics[page]?.[0];
    const entry = catalog[page];
    return {
      title,
      href: `/manual/read/?p=${page}`,
      explained: topic ? `/topics/${topic}/` : entry ? `/catalog/${entry[0]}/${entry[1]}/` : undefined,
      lessons: (lessons[page] ?? []).map((id) => ({ id, path: `/lessons/${id}/` })),
    };
  });
}

export const coverageChapters = () => [...new Set(manualRows().map((r) => chapterOf(r[0])))];

/** Recounted on every build. Only content/coverage.json and content/verified.json are written by hand. */
export function coverage(): CoverageData {
  const names = new Map(refGroups.flatMap((g) => g.chapters.map((c) => [c.id, c.title] as const)));
  const skip = conf.skip as Record<string, L10n>;
  const chapters = coverageChapters().map((id): Chapter => {
    const rows = coverageRows(id);
    return {
      id,
      name: names.get(id) ?? { vi: id, en: id },
      total: rows.length,
      explained: rows.filter((r) => r.explained).length,
      lessons: rows.filter((r) => r.lessons.length).length,
      used: rows.filter((r) => r.explained || r.lessons.length).length,
      skip: skip[id],
    };
  });

  const lessons = getLessons("vi");
  const written = lessons.filter((l) => l.hasContent);
  const tested = lessons.filter((l) => verified[l.id]).length;
  const tag = new RegExp(`<(${conf.interactive.tags.join("|")})\\b`);
  const interactive = written.filter((l) => tag.test(readLesson(l.id, "vi")!.body)).map((l) => l.id);
  const goal = new Set([...interactive, ...conf.interactive.planned]);
  const missing = conf.interactive.planned.filter((id) => !interactive.includes(id));
  const entries = catalogTypes.flatMap((x) => getEntries(x.id));
  const atLevel = (n: number) => catalogTypes.reduce((s, x) => s + getEntries(x.id).filter((e) => levelOf(x.id, e.id) >= n).length, 0);
  const nav = [...HUB_MAIN, ...HUB_PROJECT, ...HUB_SUPPORT];
  const pages = manualRows().length;
  const sum = (k: "settings" | "viSettings") => optionStats.reduce((s, c) => s + c[k], 0);

  const bar = {
    lessons: { id: "lessons", label: { vi: "Bài học", en: "Lessons" }, done: written.length, total: lessons.length },
    interactive: {
      id: "interactive",
      label: { vi: "Bài có phần tương tác", en: "Lessons with an interactive part" },
      done: interactive.length,
      total: goal.size,
      note: missing.length ? { vi: `Mục tiêu đợt này là ${goal.size} bài. Còn: ${missing.join(", ")}.`, en: `The goal for now is ${goal.size} lessons. Still to do: ${missing.join(", ")}.` } : undefined,
    },
    catalog: { id: "catalog", label: { vi: "Mục Danh mục có tóm tắt", en: "Catalog entries summarized" }, done: entries.filter((e) => e.vi).length, total: entries.length },
    explained: { id: "explained", label: { vi: "Mục Danh mục có giải thích", en: "Catalog entries explained" }, done: atLevel(2), total: conf.catalog.explained },
    deep: { id: "deep", label: { vi: "Mục Danh mục có Đào sâu", en: "Catalog entries with a deep dive" }, done: atLevel(3), total: conf.catalog.deep },
    tested: {
      id: "tested",
      label: { vi: "Bài đã thử trong Blender", en: "Lessons tried in Blender" },
      done: tested,
      total: lessons.length,
      note: { vi: "Các bài còn lại mới đối chiếu với tài liệu gốc.", en: "The others have only been checked against the manual." },
    },
  } satisfies Record<string, Bar>;

  const first = Object.keys(conf.testFirst);
  const rank = (id: string) => (first.includes(id) ? first.indexOf(id) : first.length);
  return {
    stages: [
      { id: "frame", label: { vi: "Khung app", en: "App pages" }, done: nav.filter((n) => n.ready).length, total: nav.length },
      { ...bar.lessons, label: { vi: "Viết bài học", en: "Write the lessons" } },
      { ...bar.catalog, label: { vi: "Tóm tắt danh mục", en: "Summarize the catalog" } },
      { ...bar.interactive, label: { vi: "Thêm phần tương tác", en: "Add interactive parts" } },
      { ...bar.tested, label: { vi: "Thử trong Blender", en: "Try in Blender" } },
    ],
    bars: [
      { id: "manual", label: { vi: "Trang tài liệu gốc đọc được trong app", en: "Manual pages readable in the app" }, done: pages, total: pages },
      bar.lessons,
      bar.interactive,
      bar.catalog,
      bar.explained,
      bar.deep,
      { id: "settings", label: { vi: "Thiết lập có giải thích tiếng Việt", en: "Settings explained in Vietnamese" }, done: sum("viSettings"), total: sum("settings") },
      bar.tested,
    ],
    queue: written.filter((l) => !verified[l.id]).sort((a, b) => rank(a.id) - rank(b.id)).map((l) => ({
      id: l.id,
      title: { vi: `${l.id} ${l.title.vi}`, en: `${l.id} ${l.title.en}` },
      path: `/lessons/${l.id}/`,
      why: (conf.testFirst as Record<string, L10n>)[l.id],
    })),
    books: [{ id: "manual", name: { vi: "Blender Manual 5.3", en: "Blender Manual 5.3" }, unit: { vi: "trang", en: "pages" }, chapters }],
  };
}
