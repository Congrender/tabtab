import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import ItemIcon from "@/components/ItemIcon";
import CatalogList from "@/components/CatalogList";
import { getEntries } from "@/lib/catalog";
import { levelOf } from "@/lib/guide";
import { catalogType, catalogTypes, catLabel } from "@/lib/catalog-shared";
import { LANGS, type Lang } from "@/lib/types";
import { t } from "@/lib/i18n";

export const dynamicParams = false;
export function generateStaticParams() {
  return LANGS.flatMap((lang) => catalogTypes.map((x) => ({ lang, type: x.id })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/catalog/[type]">): Promise<Metadata> {
  const { lang, type } = await params;
  return { title: catalogType(type)?.title[lang as Lang] ?? type };
}

export default async function CatalogTypePage({ params }: PageProps<"/[lang]/catalog/[type]">) {
  const { lang: raw, type } = await params;
  const lang = raw as Lang;
  const x = catalogType(type);
  if (!x) notFound();
  const entries = getEntries(type);
  const cats = [...new Set(entries.map((e) => e.cat))].map((c) => ({ id: c, label: catLabel(c, lang), n: entries.filter((e) => e.cat === c).length }));
  return (
    <div>
      <Link href={`/${lang}/catalog/`} className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={14} aria-hidden /> {t(lang, "cat_eyebrow")}
      </Link>
      <h1 className="mt-2 flex items-center gap-3 text-[28px] font-extrabold leading-9 tracking-tight">
        <ItemIcon id={type} size={40} />
        {x.title[lang]}
      </h1>
      <p className="mt-2 max-w-3xl text-muted">{x.blurb[lang]}</p>
      <CatalogList
        lang={lang}
        type={type}
        cats={cats}
        entries={entries.map((e) => ({ id: e.id, name: e.name, cat: e.cat, line: lang === "vi" && e.vi ? e.vi : e.desc, shortcut: e.shortcut, level: levelOf(type, e.id) }))}
      />
      <p className="mt-8 max-w-3xl text-[12px] leading-[18px] text-muted">{t(lang, "cat_credit")}</p>
    </div>
  );
}
