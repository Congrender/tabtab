import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, BookOpenText, ExternalLink, GraduationCap, Play, Quote, SlidersHorizontal } from "lucide-react";
import Icon from "@/components/Icon";
import ItemIcon from "@/components/ItemIcon";
import LevelBadge from "@/components/LevelBadge";
import { GuideDeep, GuideIntro, GuideKeys, GuidePitfalls, GuideRecipes } from "@/components/GuideView";
import SettingsTable from "@/components/SettingsTable";
import ManualDrawer from "@/components/ManualDrawer";
import KeyPhrase from "@/components/KeyPhrase";
import { SectionTitle } from "@/components/ui";
import TrackVisit from "@/components/TrackVisit";
import LessonDoneMark from "@/components/LessonDoneMark";
import { entryOf, getEntries, lessonsForEntry, topicsForEntry } from "@/lib/catalog";
import { catalogType, catalogTypes, catLabel } from "@/lib/catalog-shared";
import { getLessons } from "@/lib/content";
import { guideOf, hasDemo, levelOf, settingsOf } from "@/lib/guide";
import { MANUAL_BASE, readerHref } from "@/lib/manual-shared";
import { LANGS, type Lang } from "@/lib/types";
import { t, type DictKey } from "@/lib/i18n";

export const dynamicParams = false;
export function generateStaticParams() {
  return LANGS.flatMap((lang) => catalogTypes.flatMap((x) => getEntries(x.id).map((e) => ({ lang, type: x.id, id: e.id }))));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/catalog/[type]/[id]">): Promise<Metadata> {
  const { type, id } = await params;
  return { title: entryOf(type, id)?.name ?? id };
}

const FACTS = [
  ["mode", "cat_mode"],
  ["editor", "cat_editor"],
  ["menu", "cat_menu"],
  ["panel", "cat_panel"],
] as const;

export default async function CatalogEntryPage({ params }: PageProps<"/[lang]/catalog/[type]/[id]">) {
  const { lang: raw, type, id } = await params;
  const lang = raw as Lang;
  const x = catalogType(type);
  const e = x && entryOf(type, id);
  if (!x || !e) notFound();
  const lessons = getLessons(lang);
  const lessonIds = lessonsForEntry(e);
  const topics = topicsForEntry(x, e);
  const guide = guideOf(type, id);
  const settings = settingsOf(e);
  const related = (guide?.related ?? []).flatMap((key) => {
    const [ty, i] = key.split("/");
    const o = entryOf(ty, i);
    return o ? [{ key, name: o.name }] : [];
  });
  const same = getEntries(type).filter((o) => o.cat === e.cat && o.id !== e.id);
  const href = MANUAL_BASE + e.path;

  return (
    <article className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_280px]">
      <TrackVisit kind="page" id={`catalog:${type}/${id}`} title={e.name} href={`/catalog/${type}/${id}/`} />
      <div className="min-w-0 space-y-8">
        <header>
          <Link href={`/${lang}/catalog/${type}/`} className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
            <ArrowLeft size={14} aria-hidden /> {x.title[lang]} · {catLabel(e.cat, lang)}
          </Link>
          <div className="mt-3 flex items-center gap-4">
            <ItemIcon id={`${type}/${id}`} size={56} />
            <div className="min-w-0">
              <h1 className="[overflow-wrap:anywhere] text-[28px] font-extrabold leading-9 tracking-tight sm:text-[34px] sm:leading-[42px]">{e.name}</h1>
              <LevelBadge level={levelOf(type, id)} lang={lang} />
            </div>
          </div>
          {lang === "vi" && e.vi && <p className="mt-3 text-lg leading-[28px]">{e.vi}</p>}
        </header>

        {guide && <GuideIntro guide={guide} lang={lang} />}

        {(e.shortcut || FACTS.some(([k]) => e[k])) && (
          <dl className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 sm:[&>*:last-child:nth-child(odd)]:col-span-2">
            {e.shortcut && (
              <div className="bg-raised p-4">
                <dt className="text-[12px] font-semibold uppercase tracking-wide text-muted">{t(lang, "cat_shortcut")}</dt>
                <dd className="mt-1.5">
                  <KeyPhrase text={e.shortcut} />
                </dd>
              </div>
            )}
            {FACTS.filter(([k]) => e[k]).map(([k, label]) => (
              <div key={k} className="bg-raised p-4">
                <dt className="text-[12px] font-semibold uppercase tracking-wide text-muted">{t(lang, label as DictKey)}</dt>
                <dd className="mt-1.5 text-sm leading-[22px]">{e[k]}</dd>
              </div>
            ))}
          </dl>
        )}

        {guide && (
          <>
            <GuideKeys guide={guide} lang={lang} />
            <GuideDeep guide={guide} lang={lang} />
            <GuideRecipes guide={guide} lang={lang} />
            <GuidePitfalls guide={guide} lang={lang} />
          </>
        )}

        {e.desc && (
          <figure className="rounded-lg border-l-4 border-line-strong bg-sunken p-4">
            <figcaption className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-muted">
              <Quote size={13} aria-hidden /> {t(lang, "cat_quote")}
            </figcaption>
            <blockquote lang="en" className="leading-[26px]">
              {e.desc}
            </blockquote>
          </figure>
        )}

        {settings.length > 0 && (
          <section>
            <SectionTitle icon="SlidersHorizontal">{t(lang, "cat_settings")}</SectionTitle>
            <SettingsTable lang={lang} path={e.path} sections={settings} />
          </section>
        )}

        {settings.length === 0 && e.options && e.options.length > 0 && (
          <section>
            <h2 className="mb-3 flex items-center gap-2 text-[20px] font-bold leading-[28px]">
              <SlidersHorizontal size={20} className="text-accent-ink" aria-hidden />
              {t(lang, "cat_options")}
            </h2>
            <ul className="flex flex-wrap gap-2" lang="en">
              {e.options.map((o) => (
                <li key={o} className="rounded-md border border-line bg-raised px-2.5 py-1 text-sm">
                  {o}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <Link href={readerHref(lang, e.path)} className="inline-flex h-10 items-center gap-2 rounded-md bg-accent px-4 font-semibold text-on-accent hover:opacity-90">
            <BookOpenText size={16} aria-hidden /> {t(lang, "cat_open_manual")}
          </Link>
          <a href={href} target="_blank" rel="noopener" className="mt-2 inline-flex max-w-full items-center gap-1 font-mono text-[11px] text-muted hover:text-ink">
            <span className="min-w-0 [overflow-wrap:anywhere]">{e.path.replace(/\.html$/, "")}</span>
            <ExternalLink size={11} className="shrink-0" aria-hidden />
          </a>
          <p className="mt-4 text-[12px] leading-[18px] text-muted">{t(lang, "cat_credit")}</p>
        </section>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
        <ManualDrawer lang={lang} sources={[{ path: e.path, title: e.name }]} variant="button" sub={t(lang, "cat_drawer_sub")} />
        {lessonIds.length > 0 && (
          <section className="rounded-lg border border-accent bg-raised p-4">
            <h2 className="flex items-center gap-2 text-[12px] font-semibold uppercase leading-[18px] tracking-wide text-accent-ink">
              <BookOpen size={14} aria-hidden /> {t(lang, "topic_learn")}
            </h2>
            <ul className="mt-3 space-y-2">
              {lessonIds.map((lid) => {
                const l = lessons.find((y) => y.id === lid);
                if (!l) return null;
                return (
                  <li key={lid}>
                    <Link href={`/${lang}/lessons/${lid}/`} className="flex items-start gap-2 text-sm hover:text-accent-ink">
                      <LessonDoneMark id={lid} />
                      <span>
                        <span className="font-mono text-muted">{lid}</span> {l.title[lang]}
                        {hasDemo(lid) && (
                          <span className="mt-0.5 flex items-center gap-1 text-[12px] text-muted">
                            <Play size={11} aria-hidden /> {t(lang, "cat_demo")}
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {related.length > 0 && (
          <section className="rounded-lg border border-line bg-raised p-4">
            <h2 className="text-[12px] font-semibold uppercase leading-[18px] tracking-wide text-muted">{t(lang, "cat_related")}</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {related.map((o) => (
                <li key={o.key}>
                  <Link href={`/${lang}/catalog/${o.key}/`} className="flex min-h-6 items-center gap-2 text-link hover:underline">
                    <ItemIcon id={o.key} size={24} />
                    {o.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {topics.length > 0 && (
          <section className="rounded-lg border border-line bg-raised p-4">
            <h2 className="flex items-center gap-2 text-[12px] font-semibold uppercase leading-[18px] tracking-wide text-muted">
              <GraduationCap size={14} aria-hidden /> {t(lang, "lesson_topics")}
            </h2>
            <ul className="mt-3 space-y-1.5 text-sm">
              {topics.map((o) => (
                <li key={o.id}>
                  <Link href={`/${lang}/topics/${o.id}/`} className="text-link hover:underline">
                    {o.title[lang]}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {same.length > 0 && (
          <section className="rounded-lg border border-line bg-raised p-4">
            <h2 className="flex items-center gap-2 text-[12px] font-semibold uppercase leading-[18px] tracking-wide text-muted">
              <Icon name={x.icon} size={14} /> {t(lang, "cat_same")} · {catLabel(e.cat, lang)}
            </h2>
            <ul className="mt-3 max-h-80 space-y-1.5 overflow-y-auto text-sm">
              {same.map((o) => (
                <li key={o.id}>
                  <Link href={`/${lang}/catalog/${type}/${o.id}/`} className="flex min-h-6 items-center gap-2 text-link hover:underline">
                    <ItemIcon id={`${type}/${o.id}`} size={24} />
                    {o.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>
    </article>
  );
}
