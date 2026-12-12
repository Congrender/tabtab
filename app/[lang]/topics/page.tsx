import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, FileText } from "lucide-react";
import Icon from "@/components/Icon";
import { getTopics } from "@/lib/topics";
import { groupStats, refGroups } from "@/lib/manual";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/topics">): Promise<Metadata> {
  return { title: t((await params).lang as Lang, "topics_title") };
}

export default async function TopicsPage({ params }: PageProps<"/[lang]/topics">) {
  const lang = (await params).lang as Lang;
  const topics = getTopics();
  const stats = groupStats(topics);
  return (
    <div>
      <p className="text-sm font-semibold text-accent-ink">{t(lang, "topics_eyebrow")}</p>
      <h1 className="mt-1 text-[28px] font-extrabold leading-9 tracking-tight">{t(lang, "topics_title")}</h1>
      <p className="mt-2 max-w-3xl text-muted">{t(lang, "topics_sub", { n: topics.length })}</p>
      <nav aria-label={t(lang, "manual_groups")} className="mt-5 flex flex-wrap gap-2">
        {refGroups.map((g) => (
          <a key={g.id} href={`#${g.id}`} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line px-3 text-sm text-muted hover:border-line-strong hover:text-ink">
            <Icon name={g.icon} size={14} className="text-accent-ink" />
            {g.title[lang]}
          </a>
        ))}
      </nav>
      <div className="mt-8 space-y-10">
        {refGroups.map((g) => {
          const list = topics.filter((x) => x.group === g.id);
          const st = stats.find((s) => s.id === g.id)!;
          return (
            <section key={g.id} id={g.id} aria-labelledby={`g-${g.id}`} className="scroll-mt-20">
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <h2 id={`g-${g.id}`} className="flex items-center gap-2 text-[22px] font-bold leading-[30px]">
                  <Icon name={g.icon} size={22} className="text-accent-ink" />
                  {g.title[lang]}
                </h2>
                <Link href={`/${lang}/manual/#${g.id}`} className="text-sm text-link">
                  {t(lang, "topics_manual_link", { n: st.pages.toLocaleString(lang === "vi" ? "vi-VN" : "en-US") })} →
                </Link>
              </div>
              {list.length ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {list.map((x) => (
                    <Link key={x.id} href={`/${lang}/topics/${x.id}/`} className="group flex flex-col rounded-lg border border-line bg-raised p-4 hover:border-line-strong">
                      <span className="font-semibold group-hover:text-accent-ink">{x.title[lang]}</span>
                      <span className="mt-1 flex-1 text-sm leading-[22px] text-muted">{x.summary[lang]}</span>
                      <span className="mt-3 flex gap-3 text-[12px] text-muted">
                        {x.lessons.length > 0 && (
                          <span className="flex items-center gap-1 text-accent-ink">
                            <BookOpen size={13} aria-hidden /> {x.lessons.length} {t(lang, "ov_lessons")}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <FileText size={13} aria-hidden /> {x.manualRefs.length} {t(lang, "ov_pages")}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="rounded-lg border border-dashed border-line-strong p-4 text-sm text-muted">{t(lang, "topics_soon")}</p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
