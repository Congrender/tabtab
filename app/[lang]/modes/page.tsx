import type { Metadata } from "next";
import ModesView from "@/components/ModesView";
import { getLessons, modes, modules } from "@/lib/content";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/modes">): Promise<Metadata> {
  return { title: t((await params).lang as Lang, "modes_title") };
}

export default async function ModesPage({ params }: PageProps<"/[lang]/modes">) {
  const lang = (await params).lang as Lang;
  return <ModesView lang={lang} data={modes} modules={modules} lessonsWithPage={getLessons(lang).map((l) => l.id)} />;
}
