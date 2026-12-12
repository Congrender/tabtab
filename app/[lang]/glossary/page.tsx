import type { Metadata } from "next";
import GlossaryView from "@/components/GlossaryView";
import { glossary, softwareTerms } from "@/lib/glossary";
import { getTopics } from "@/lib/topics";
import { getEntries } from "@/lib/catalog";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/glossary">): Promise<Metadata> {
  return { title: t((await params).lang as Lang, "gl_title") };
}

export default async function GlossaryPage({ params }: PageProps<"/[lang]/glossary">) {
  const lang = (await params).lang as Lang;
  const topics = Object.fromEntries(getTopics().map((x) => [x.id, x.title[lang]]));
  const labels: Record<string, string> = {};
  for (const r of softwareTerms) {
    if (!r.link) continue;
    const [kind, v] = r.link.split(":");
    if (kind === "topic") labels[r.link] = topics[v];
    else {
      const [type, id] = v.split("/");
      labels[r.link] = getEntries(type).find((e) => e.id === id)?.name ?? id;
    }
  }
  return (
    <div>
      <p className="text-sm font-semibold text-accent-ink">{t(lang, "gl_eyebrow")}</p>
      <h1 className="mt-1 text-[28px] font-extrabold leading-9 tracking-tight">{t(lang, "gl_title")}</h1>
      <p className="mt-2 max-w-3xl text-muted">{t(lang, "gl_sub", { n: glossary.length })}</p>
      <GlossaryView lang={lang} terms={glossary} rows={softwareTerms} labels={labels} />
      <p className="mt-8 max-w-3xl text-[12px] leading-[18px] text-muted">{t(lang, "cat_credit")}</p>
    </div>
  );
}
