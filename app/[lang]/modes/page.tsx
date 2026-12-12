import type { Metadata } from "next";
import Redirect from "@/components/Redirect";
import { MODES_TOPIC } from "@/lib/content";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";

// The Mode & Editor map moved into Topics (Interface group). Old links land here and move on.
export async function generateMetadata({ params }: PageProps<"/[lang]/modes">): Promise<Metadata> {
  return { title: t((await params).lang as Lang, "modes_title"), robots: { index: false } };
}

export default async function ModesPage({ params }: PageProps<"/[lang]/modes">) {
  const lang = (await params).lang as Lang;
  return <Redirect to={`/${lang}/topics/${MODES_TOPIC}/`} label={t(lang, "modes_title")} />;
}
