import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import OptionsChapter from "@/components/OptionsChapter";
import { chapterPages, optionChapters } from "@/lib/options";
import { LANGS, type Lang } from "@/lib/types";
import { t } from "@/lib/i18n";

export const dynamicParams = false;
export function generateStaticParams() {
  return LANGS.flatMap((lang) => optionChapters().map((c) => ({ lang, chapter: c.chapter })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/options/[chapter]">): Promise<Metadata> {
  const { lang, chapter } = await params;
  const c = optionChapters().find((x) => x.chapter === chapter);
  return { title: `${c?.title[lang as Lang] ?? chapter} · ${t(lang as Lang, "opt_eyebrow")}` };
}

export default async function OptionsChapterPage({ params }: PageProps<"/[lang]/options/[chapter]">) {
  const { lang: raw, chapter } = await params;
  const lang = raw as Lang;
  const c = optionChapters().find((x) => x.chapter === chapter);
  if (!c) notFound();
  const fmt = (n: number) => n.toLocaleString(lang === "vi" ? "vi-VN" : "en-US");
  return (
    <div>
      <Link href={`/${lang}/options/`} className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={14} aria-hidden /> {t(lang, "opt_eyebrow")}
      </Link>
      <h1 className="mt-2 text-[28px] font-extrabold leading-9 tracking-tight">{c.title[lang]}</h1>
      <p className="mt-2 text-muted">
        {t(lang, "opt_settings", { n: fmt(c.settings) })} · {t(lang, "opt_pages", { n: fmt(c.pages) })} · {t(lang, "opt_vi_n", { a: fmt(c.viSettings), b: fmt(c.settings) })}
      </p>
      <OptionsChapter lang={lang} chapter={chapter} pages={chapterPages(chapter)} hasDeep={c.deep > 0} />
      <p className="mt-10 max-w-3xl text-[12px] leading-[18px] text-muted">{t(lang, "cat_credit")}</p>
    </div>
  );
}
