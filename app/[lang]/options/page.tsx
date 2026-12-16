import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/Icon";
import OptionsSearch from "@/components/OptionsSearch";
import { optionChapters } from "@/lib/options";
import { refGroups } from "@/lib/manual";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/options">): Promise<Metadata> {
  return { title: t((await params).lang as Lang, "opt_eyebrow") };
}

export default async function OptionsPage({ params }: PageProps<"/[lang]/options">) {
  const lang = (await params).lang as Lang;
  const chapters = optionChapters();
  const fmt = (n: number) => n.toLocaleString(lang === "vi" ? "vi-VN" : "en-US");
  const total = chapters.reduce((n, c) => n + c.total, 0);
  const settings = chapters.reduce((n, c) => n + c.settings, 0);
  const vi = chapters.reduce((n, c) => n + c.viSettings, 0);
  const pages = chapters.reduce((n, c) => n + c.pages, 0);
  const deep = chapters.reduce((n, c) => n + c.deep, 0);
  return (
    <div>
      <Link href={`/${lang}/catalog/`} className="text-sm font-semibold text-accent-ink hover:underline">
        {t(lang, "cat_eyebrow")}
      </Link>
      <h1 className="mt-1 text-[28px] font-extrabold leading-9 tracking-tight">{t(lang, "opt_title")}</h1>
      <p className="mt-2 max-w-3xl text-muted">{t(lang, "opt_sub", { n: fmt(total), p: fmt(pages) })}</p>
      <OptionsSearch lang={lang} />
      <div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
        <span className="font-semibold">{t(lang, "opt_coverage")}:</span>
        <Bar value={vi} max={settings} />
        <span className="font-mono text-muted">{t(lang, "opt_vi_n", { a: fmt(vi), b: fmt(settings) })}</span>
        {deep > 0 && <span className="text-muted">· {t(lang, "opt_deep", { n: fmt(deep) })}</span>}
      </div>
      {refGroups.map((g) => {
        const mine = chapters.filter((c) => c.group === g.id);
        if (!mine.length) return null;
        return (
          <section key={g.id} className="mt-8">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Icon name={g.icon} size={18} className="text-accent-ink" /> {g.title[lang]}
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {mine.map((c) => (
                <Link key={c.chapter} href={`/${lang}/options/${c.chapter}/`} className="group rounded-lg border border-line bg-raised p-4 hover:border-line-strong">
                  <span className="block font-semibold group-hover:text-accent-ink">{c.title[lang]}</span>
                  <span className="mt-1 block text-[12px] text-muted">
                    {t(lang, "opt_settings", { n: fmt(c.settings) })} · {t(lang, "opt_pages", { n: fmt(c.pages) })}
                    {c.deep > 0 && ` · ${t(lang, "opt_deep", { n: fmt(c.deep) })}`}
                  </span>
                  <span className="mt-3 flex items-center gap-2 text-[12px] text-muted">
                    <Bar value={c.viSettings} max={c.settings} />
                    <span className="font-mono">{c.settings ? Math.round((c.viSettings / c.settings) * 100) : 0}% VI</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
      <p className="mt-10 max-w-3xl text-[12px] leading-[18px] text-muted">{t(lang, "cat_credit")}</p>
    </div>
  );
}

function Bar({ value, max }: { value: number; max: number }) {
  const pct = max ? (value / max) * 100 : 0;
  return (
    <span className="inline-block h-2 w-32 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <span className="block h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
    </span>
  );
}
