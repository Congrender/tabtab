import type { Metadata } from "next";
import SettingsView from "@/components/SettingsView";
import { getLessons, tracks } from "@/lib/content";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/settings">): Promise<Metadata> {
  return { title: t((await params).lang as Lang, "set_eyebrow") };
}

export default async function SettingsPage({ params }: PageProps<"/[lang]/settings">) {
  const lang = (await params).lang as Lang;
  return <SettingsView lang={lang} tracks={tracks} lessons={getLessons(lang).map((l) => ({ id: l.id, module: l.module }))} />;
}
