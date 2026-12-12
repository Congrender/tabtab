import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, BookOpen, Boxes, ExternalLink, Lightbulb, ListChecks } from "lucide-react";
import Icon from "@/components/Icon";
import ModesView from "@/components/ModesView";
import TrackVisit from "@/components/TrackVisit";
import LessonDoneMark from "@/components/LessonDoneMark";
import { ShortcutText } from "@/components/Kbd";
import { getLessons, modes, modules } from "@/lib/content";
import { manualRows, refGroups } from "@/lib/manual";
import { MANUAL_BASE } from "@/lib/manual-shared";
import { getTopics, topicById } from "@/lib/topics";
import { catalogByPage } from "@/lib/catalog";
import { catalogTypes } from "@/lib/catalog-shared";
import { LANGS, type Lang } from "@/lib/types";
import { t } from "@/lib/i18n";

export const dynamicParams = false;
export function generateStaticParams() {
  return LANGS.flatMap((lang) => getTopics().map((x) => ({ lang, id: x.id })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/topics/[id]">): Promise<Metadata> {
  const { lang, id } = await params;
  const x = topicById(id);
  return { title: x ? x.title[lang as Lang] : id };
}

const H2 = ({ icon: I, children }: { icon: typeof Lightbulb; children: React.ReactNode }) => (
  <h2 className="mb-3 flex items-center gap-2 text-[20px] font-bold leading-[28px]">
    <I size={20} className="text-accent-ink" aria-hidden />
    {children}
  </h2>
);

export default async function TopicPage({ params }: PageProps<"/[lang]/topics/[id]">) {
  const { lang: raw, id } = await params;
  const lang = raw as Lang;
  const x = topicById(id);
  if (!x) notFound();
  const group = refGroups.find((g) => g.id === x.group)!;
  const lessons = getLessons(lang);
  const titles = Object.fromEntries(manualRows().map((r) => [r[0], r[1]]));
  const same = getTopics().filter((o) => o.group === x.group && o.id !== x.id);
  const inCatalog = catalogByPage();
  const types = catalogTypes.filter((c) => x.manualRefs.includes(c.index));
  const related = (x.related ?? []).map((r) => topicById(r)).filter((r) => r !== undefined);

  return (
    <article className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_280px]">
      <TrackVisit kind="page" id={`topic:${x.id}`} title={x.title[lang]} href={`/topics/${x.id}/`} />
      <div className="min-w-0 space-y-10">
        <header>
          <Link href={`/${lang}/topics/#${group.id}`} className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
            <ArrowLeft size={14} aria-hidden /> {t(lang, "topics_eyebrow")} · {group.title[lang]}
          </Link>
          <h1 className="mt-2 text-[28px] font-bold leading-9 sm:text-[34px] sm:leading-[42px]">{x.title[lang]}</h1>
          <p className="mt-2 text-lg text-muted">{x.summary[lang]}</p>
        </header>

        <section className="space-y-3 text-[16px] leading-[26px]">
          {x.intro[lang].map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </section>

        <section>
          <H2 icon={Lightbulb}>{t(lang, "topic_concepts")}</H2>
          <div className="grid gap-3 md:grid-cols-2">
            {x.concepts.map((c) => (
              <div key={c.t.en} className="rounded-lg border border-line bg-raised p-4">
                <p className="font-semibold">{c.t[lang]}</p>
                <p className="mt-1 text-sm leading-[22px] text-muted">{c.d[lang]}</p>
              </div>
            ))}
          </div>
        </section>

        {x.embed === "modes" && (
          <section className="rounded-lg border border-line p-4 sm:p-6">
            <ModesView lang={lang} data={modes} modules={modules} lessonsWithPage={lessons.map((l) => l.id)} embedded />
          </section>
        )}

        {x.workflow.length > 0 && (
          <section>
            <H2 icon={ListChecks}>{t(lang, "topic_workflow")}</H2>
            <ol className="ml-3 space-y-4 border-l-2 border-line">
              {x.workflow.map((w, i) => (
                <li key={i} className="relative pl-6">
                  <span className="absolute -left-[13px] top-0 grid h-6 w-6 place-items-center rounded-full bg-accent font-mono text-xs text-on-accent">{i + 1}</span>
                  <p className="font-semibold">{w.t[lang]}</p>
                  <p className="mt-0.5 leading-[24px] text-muted">{w.d[lang]}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {x.pitfalls.length > 0 && (
          <section>
            <H2 icon={AlertTriangle}>{t(lang, "topic_pitfalls")}</H2>
            <div className="space-y-2">
              {x.pitfalls.map((p, i) => (
                <details key={i} className="group rounded-lg border border-line bg-raised open:border-line-strong">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-semibold">
                    {p.q[lang]}
                    <span aria-hidden className="text-muted transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="px-4 pb-4 leading-[24px]">{p.a[lang]}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        <section>
          <H2 icon={ExternalLink}>{t(lang, "topic_manual")}</H2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {x.manualRefs.map((p) => (
              <li key={p} className="flex items-stretch gap-1">
                <a href={MANUAL_BASE + p} target="_blank" rel="noopener" className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-md border border-line bg-raised px-3 py-2 text-sm hover:border-line-strong">
                  <span className="min-w-0">
                    <span className="block truncate">{titles[p] ?? p}</span>
                    <span className="block truncate font-mono text-[11px] text-muted">{p.replace(/\.html$/, "")}</span>
                  </span>
                  <ExternalLink size={14} aria-hidden className="shrink-0 text-muted" />
                </a>
                {inCatalog[p] && (
                  <Link
                    href={`/${lang}/catalog/${inCatalog[p].join("/")}/`}
                    title={t(lang, "cat_in_catalog")}
                    aria-label={`${titles[p] ?? p}: ${t(lang, "cat_in_catalog")}`}
                    className="grid w-10 shrink-0 place-items-center rounded-md border border-line bg-raised text-accent-ink hover:border-line-strong"
                  >
                    <Boxes size={16} aria-hidden />
                  </Link>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12px] leading-[18px] text-muted">{t(lang, "topic_credit")}</p>
        </section>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
        {x.lessons.length > 0 && (
          <section className="rounded-lg border border-accent bg-raised p-4">
            <h2 className="flex items-center gap-2 text-[12px] font-semibold uppercase leading-[18px] tracking-wide text-accent-ink">
              <BookOpen size={14} aria-hidden /> {t(lang, "topic_learn")}
            </h2>
            <ul className="mt-3 space-y-2">
              {x.lessons.map((lid) => {
                const l = lessons.find((y) => y.id === lid);
                if (!l) return null;
                return (
                  <li key={lid}>
                    <Link href={`/${lang}/lessons/${lid}/`} className="flex items-start gap-2 text-sm hover:text-accent-ink">
                      <LessonDoneMark id={lid} />
                      <span>
                        <span className="font-mono text-muted">{lid}</span> {l.title[lang]}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {x.keys && x.keys.length > 0 && (
          <section className="rounded-lg border border-line bg-raised p-4">
            <h2 className="text-[12px] font-semibold uppercase leading-[18px] tracking-wide text-muted">{t(lang, "topic_keys")}</h2>
            <dl className="mt-3 space-y-3">
              {x.keys.map((k) => (
                <div key={k.keys}>
                  <dt>
                    <ShortcutText text={k.keys} />
                  </dt>
                  <dd className="mt-1 text-sm leading-[22px] text-muted">{k.action[lang]}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        {types.length > 0 && (
          <section className="rounded-lg border border-line bg-raised p-4">
            <h2 className="flex items-center gap-2 text-[12px] font-semibold uppercase leading-[18px] tracking-wide text-muted">
              <Boxes size={14} aria-hidden /> {t(lang, "cat_in_catalog")}
            </h2>
            <ul className="mt-3 space-y-1.5 text-sm">
              {types.map((c) => (
                <li key={c.id}>
                  <Link href={`/${lang}/catalog/${c.id}/`} className="flex items-center gap-2 text-link hover:underline">
                    <Icon name={c.icon} size={14} className="text-accent-ink" /> {c.title[lang]}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {(related.length > 0 || same.length > 0) && (
          <section className="rounded-lg border border-line bg-raised p-4">
            <h2 className="flex items-center gap-2 text-[12px] font-semibold uppercase leading-[18px] tracking-wide text-muted">
              <Icon name={group.icon} size={14} /> {t(lang, "topic_more")}
            </h2>
            <ul className="mt-3 space-y-1.5 text-sm">
              {[...related, ...same.filter((s) => !related.some((r) => r!.id === s.id))].slice(0, 8).map((o) => (
                <li key={o!.id}>
                  <Link href={`/${lang}/topics/${o!.id}/`} className="text-link hover:underline">
                    {o!.title[lang]}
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
