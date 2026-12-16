import shortcutsJson from "@/content/shortcuts.json";
import newsJson from "@/content/whats-new.json";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import modulesJson from "@/content/modules.json";
import lessonsJson from "@/content/lessons.json";
import tracksJson from "@/content/tracks.json";
import modesJson from "@/content/modes.json";
import troubleJson from "@/content/troubleshooting.json";
import type { Lang, LessonMeta, Module, NewsItem, SearchDoc, Shortcut, Track, Trouble } from "./types";
import { t } from "./i18n";
import { getTopics } from "./topics";
import { glossary, softwareTerms } from "./glossary";

/** The Mode & Editor map now lives inside this Topics page. */
export const MODES_TOPIC = "che-do-editor";

export { MANUAL_BASE } from "./manual-shared";
const LESSON_DIR = path.join(process.cwd(), "content", "lessons");

export const modules = modulesJson as Module[];
export const tracks = tracksJson as Track[];
export const modes = modesJson;
export const troubles = troubleJson as Trouble[];

const lessonFile = (id: string, lang: Lang) => path.join(LESSON_DIR, `${id}.${lang}.mdx`);
export const hasLessonContent = (id: string, lang: Lang) => fs.existsSync(lessonFile(id, lang));

export function getLessons(lang: Lang): LessonMeta[] {
  return (lessonsJson as LessonMeta[]).map((l) => ({ ...l, hasContent: hasLessonContent(l.id, lang) }));
}

export interface LessonFrontmatter {
  title: string;
  duration?: string;
  prerequisites?: string[];
  shortcuts?: { keys: string; action: string }[];
  manualRefs?: string[];
  credits?: string;
}

export function readLesson(id: string, lang: Lang): { fm: LessonFrontmatter; body: string } | null {
  const f = lessonFile(id, lang);
  if (!fs.existsSync(f)) return null;
  const { data, content } = matter(fs.readFileSync(f, "utf8"));
  return { fm: data as LessonFrontmatter, body: content };
}

export function searchDocs(lang: Lang): SearchDoc[] {
  const other: Lang = lang === "vi" ? "en" : "vi";
  const docs: SearchDoc[] = [];
  for (const l of getLessons(lang)) {
    const fm = readLesson(l.id, lang)?.fm;
    const keys = fm?.shortcuts?.map((s) => `${s.keys} ${s.action}`).join(" · ") ?? "";
    docs.push({
      kind: "lesson",
      id: l.id,
      title: `${l.id} · ${l.title[lang]}`,
      sub: [l.title[other], keys, l.sources.map((s) => s.title).join(", ")].filter(Boolean).join(" · "),
      href: `/${lang}/lessons/${l.id}/`,
    });
  }
  for (const m of modules)
    docs.push({ kind: "module", id: m.id, title: `${m.id} · ${m.title[lang]}`, sub: `${m.blurb[lang]} · ${m.title[other]}`, href: `/${lang}/path/#${m.id}` });
  for (const m of modes.modes)
    docs.push({ kind: "mode", id: m.id, title: m.name, sub: `${m.what[lang]} ${m.keys.join(" ")}`, href: `/${lang}/topics/${MODES_TOPIC}/` });
  for (const g of modes.editorGroups)
    for (const e of g.editors)
      docs.push({ kind: "mode", id: e.name, title: e.name, sub: e.what[lang], href: `/${lang}/topics/${MODES_TOPIC}/` });
  for (const x of getTopics())
    docs.push({
      kind: "topic",
      id: x.id,
      title: x.title[lang],
      sub: [x.summary[lang], x.title[other], x.concepts.map((c) => c.t[lang]).join(", "), (x.keys ?? []).map((k) => k.keys).join(" ")].join(" · "),
      href: `/${lang}/topics/${x.id}/`,
    });
  for (const s of shortcutsJson as Shortcut[])
    docs.push({ kind: "shortcut", id: s.id, title: `${s.keys} · ${s.title[lang]}`, sub: [s.title[other], s.desc?.[lang]].filter(Boolean).join(" · "), href: `/${lang}/shortcuts/` });
  for (const g of glossary)
    docs.push({ kind: "term", id: g.id, title: [g.term, ...g.aliases].join(" · "), sub: (lang === "vi" ? g.vi : g.def) ?? g.def, href: `/${lang}/glossary/#t-${g.id}` });
  softwareTerms.forEach((r, i) =>
    docs.push({ kind: "term", id: `sw-${i}`, title: `${r.concept[lang]}: ${r.blender}`, sub: `Houdini ${r.houdini} · C4D ${r.c4d} · Maya ${r.maya}`, href: `/${lang}/glossary/#convert` })
  );
  (newsJson as NewsItem[]).forEach((n, i) =>
    docs.push({ kind: "news", id: `n${i}`, title: n.title[lang], sub: `${n.desc[lang]} · ${n.title[other]}`, href: `/${lang}/whats-new/#n${i}` })
  );
  for (const h of troubles)
    docs.push({ kind: "help", id: h.id, title: h.q[lang], sub: `${h.a[lang]} ${h.keys.join(" ")} · ${h.q[other]}`, href: `/${lang}/help/#${h.id}` });
  return docs;
}

export const kindLabel = (lang: Lang) => ({
  lesson: lang === "vi" ? "Bài" : "Lesson",
  module: t(lang, "module"),
  mode: lang === "vi" ? "Mode/Editor" : "Mode/Editor",
  help: t(lang, "nav_help"),
  manual: "Manual",
  topic: t(lang, "topics_eyebrow"),
  catalog: t(lang, "cat_eyebrow"),
  shortcut: t(lang, "sc_eyebrow"),
  term: t(lang, "gl_eyebrow"),
  news: "5.3",
  setting: lang === "vi" ? "Thiết lập" : "Setting",
  fulltext: "Manual",
});
