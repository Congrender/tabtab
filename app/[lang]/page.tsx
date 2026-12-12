import type { Metadata } from "next";
import Dashboard from "@/components/Dashboard";
import { getLessons, modules, tracks } from "@/lib/content";
import { groupStats, refGroups } from "@/lib/manual";
import { getTopics } from "@/lib/topics";
import type { Lang } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  return { title: { absolute: lang === "vi" ? "TabTab – Tự học Blender từ số 0" : "TabTab – Learn Blender from zero" } };
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const lang = (await params).lang as Lang;
  return <Dashboard lang={lang} lessons={getLessons(lang)} modules={modules} tracks={tracks} groups={refGroups} stats={groupStats(getTopics())} />;
}
