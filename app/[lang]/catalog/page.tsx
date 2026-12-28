import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/Icon";
import ItemIcon from "@/components/ItemIcon";
import { getEntries, typeStats } from "@/lib/catalog";
import { levelOf } from "@/lib/guide";
import { refGroups } from "@/lib/manual";
import { optionStats } from "@/lib/options";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/catalog">): Promise<Metadata> {
  return { title: t((await params).lang as Lang, "cat_eyebrow") };
}

export default async function CatalogPage({ params }: PageProps<"/[lang]/catalog">) {
  const lang = (await params).lang as Lang;
  const types = typeStats();
  const total = types.reduce((n, x) => n + x.count, 0);
  const fmt = (n: number) => n.toLocaleString(lang === "vi" ? "vi-VN" : "en-US");
  return (
    <div>
      <p className="text-sm font-semibold text-accent-ink">{t(lang, "cat_eyebrow")}</p>
      <h1 className="mt-1 text-[28px] font-extrabold leading-9 tracking-tight">{t(lang, "cat_title")}</h1>
      <p className="mt-2 max-w-3xl text-muted">{t(lang, "cat_sub", { n: fmt(total) })}</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link href={`/${lang}/options/`} className="group flex flex-col rounded-lg border border-accent/40 bg-raised p-5 hover:border-accent sm:col-span-2 lg:col-span-3">
          <span className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-md bg-accent-soft text-accent-ink">
              <Icon name="SlidersHorizontal" size={20} />
            </span>
            <span>
              <span className="block text-lg font-semibold group-hover:text-accent-ink">{t(lang, "opt_eyebrow")}</span>
              <span className="block text-[12px] text-muted">{t(lang, "opt_settings", { n: fmt(optionStats.reduce((n, c) => n + c.settings, 0)) })}</span>
            </span>
          </span>
          <span className="mt-3 text-sm leading-[22px] text-muted">{t(lang, "opt_card", { n: fmt(optionStats.reduce((n, c) => n + c.total, 0)) })}</span>
        </Link>
        {types.map((x) => {
          const g = refGroups.find((r) => r.id === x.group);
          const deep = getEntries(x.id).filter((e) => levelOf(x.id, e.id) === 3).length;
          return (
            <Link key={x.id} href={`/${lang}/catalog/${x.id}/`} className="group flex flex-col rounded-lg border border-line bg-raised p-5 hover:border-line-strong">
              <span className="flex items-center gap-3">
                <ItemIcon id={x.id} size={40} />
                <span>
                  <span className="block text-lg font-semibold group-hover:text-accent-ink">{x.title[lang]}</span>
                  <span className="block text-[12px] text-muted">
                    {g?.title[lang]} · {t(lang, "cat_entries", { n: fmt(x.count) })}
                  </span>
                </span>
              </span>
              <span className="mt-3 flex-1 text-sm leading-[22px] text-muted">{x.blurb[lang]}</span>
              {(lang === "vi" || deep > 0) && (
                <span className={`mt-4 text-[12px] font-semibold ${x.described ? "text-accent-ink" : "text-muted"}`}>
                  {[lang === "vi" && (x.described ? t(lang, "cat_vi_done", { n: fmt(x.described) }) : t(lang, "cat_vi_pending")), deep > 0 && t(lang, "lv_done", { n: deep })].filter(Boolean).join(" · ")}
                </span>
              )}
            </Link>
          );
        })}
      </div>
      <p className="mt-8 max-w-3xl text-[12px] leading-[18px] text-muted">{t(lang, "cat_credit")}</p>
    </div>
  );
}
