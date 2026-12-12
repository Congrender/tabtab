import type { Metadata } from "next";
import ManualIndex from "@/components/ManualIndex";
import { getLessons } from "@/lib/content";
import { groupStats, lessonsByPage, refGroups } from "@/lib/manual";
import { getTopics, topicsByPage } from "@/lib/topics";
import { catalogByPage } from "@/lib/catalog";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/manual">): Promise<Metadata> {
  return { title: t((await params).lang as Lang, "manual_title") };
}

export default async function ManualPage({ params }: PageProps<"/[lang]/manual">) {
  const lang = (await params).lang as Lang;
  const lessonTitles = Object.fromEntries(getLessons(lang).map((l) => [l.id, l.title[lang]]));
  return <ManualIndex lang={lang} groups={refGroups} stats={groupStats()} byPage={lessonsByPage()} lessonTitles={lessonTitles} topicsByPage={topicsByPage()} topicTitles={Object.fromEntries(getTopics().map((x) => [x.id, x.title[lang]]))} catalogByPage={Object.fromEntries(Object.entries(catalogByPage()).map(([p, v]) => [p, v.join("/")]))} />;
}
