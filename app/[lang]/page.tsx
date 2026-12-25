import type { Metadata } from "next";
import Dashboard from "@/components/Dashboard";
import { getLessons, modules, tracks } from "@/lib/content";
import { groupStats, refGroups } from "@/lib/manual";
import { getTopics } from "@/lib/topics";
import { catalogByPage, typeStats } from "@/lib/catalog";
import type { Lang, NewsItem } from "@/lib/types";
import newsJson from "@/content/whats-new.json";
import shortcutsJson from "@/content/shortcuts.json";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  return { title: { absolute: lang === "vi" ? "TabTab – Tự học Blender từ số 0" : "TabTab – Learn Blender from zero" } };
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const lang = (await params).lang as Lang;
  // Catalog entries explain their manual page too, so the totals here match the Coverage page.
  return <Dashboard lang={lang} lessons={getLessons(lang)} modules={modules} tracks={tracks} groups={refGroups} stats={groupStats([...getTopics(), { group: "", manualRefs: Object.keys(catalogByPage()) }])} catalog={typeStats().map(({ id, icon, title, count }) => ({ id, icon, title, count }))} news={newsJson as NewsItem[]} shortcutCount={shortcutsJson.length} />;
}
