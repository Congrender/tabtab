import type { Metadata } from "next";
import PathView from "@/components/PathView";
import { getLessons, modules, tracks } from "@/lib/content";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/path">): Promise<Metadata> {
  return { title: t((await params).lang as Lang, "path_title") };
}

export default async function PathPage({ params }: PageProps<"/[lang]/path">) {
  const lang = (await params).lang as Lang;
  return <PathView lang={lang} lessons={getLessons(lang)} modules={modules} tracks={tracks} />;
}
