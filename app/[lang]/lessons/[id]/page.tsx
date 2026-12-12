import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { compileMDX } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import { ArrowLeft, ArrowRight, Clock, ExternalLink } from "lucide-react";
import { getLessons, MANUAL_BASE, modules, readLesson, type LessonFrontmatter } from "@/lib/content";
import { LANGS, type Lang } from "@/lib/types";
import { t, levelKey } from "@/lib/i18n";
import Kbd, { ShortcutText } from "@/components/Kbd";
import Figure from "@/components/mdx/Figure";
import BeforeAfter from "@/components/mdx/BeforeAfter";
import Callout from "@/components/mdx/Callout";
import Demo from "@/components/mdx/Demo";
import { Quiz, Question, Option } from "@/components/mdx/Quiz";
import LessonActions from "@/components/LessonActions";
import TrackVisit from "@/components/TrackVisit";
import { topicsOfLesson } from "@/lib/topics";

export const dynamicParams = false;
export function generateStaticParams() {
  return LANGS.flatMap((lang) => getLessons(lang).map((l) => ({ lang, id: l.id })));
}

const slug = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const text = (n: ReactNode): string => (typeof n === "string" || typeof n === "number" ? String(n) : Array.isArray(n) ? n.map(text).join("") : "");

export async function generateMetadata({ params }: PageProps<"/[lang]/lessons/[id]">): Promise<Metadata> {
  const { lang, id } = await params;
  const l = getLessons(lang as Lang).find((x) => x.id === id);
  return { title: l ? `${l.id} ${l.title[lang as Lang]}` : id };
}

export default async function LessonPage({ params }: PageProps<"/[lang]/lessons/[id]">) {
  const { lang: rawLang, id } = await params;
  const lang = rawLang as Lang;
  const lessons = getLessons(lang);
  const idx = lessons.findIndex((l) => l.id === id);
  if (idx < 0) notFound();
  const lesson = lessons[idx];
  const mod = modules.find((m) => m.id === lesson.module)!;
  const prev = lessons[idx - 1];
  const next = lessons[idx + 1];
  const file = readLesson(id, lang);

  let content: ReactNode = null;
  let fm: LessonFrontmatter | null = null;
  const toc: { id: string; label: string }[] = [];
  if (file) {
    fm = file.fm;
    for (const m of file.body.matchAll(/^##\s+(.+)$/gm)) toc.push({ id: slug(m[1].trim()), label: m[1].trim() });
    const compiled = await compileMDX({
      source: file.body,
      options: { mdxOptions: { remarkPlugins: [remarkGfm] } },
      components: {
        h2: ({ children }: { children?: ReactNode }) => <h2 id={slug(text(children))}>{children}</h2>,
        Kbd,
        Figure,
        Callout,
        BeforeAfter: (p: { before: string; after: string; caption?: string }) => <BeforeAfter {...p} lang={lang} />,
        Quiz: (p: { children?: ReactNode }) => <Quiz {...p} lang={lang} lessonId={id} />,
        Question,
        Option,
        NavDemo: () => <Demo lang={lang} name="NavDemo" />,
        GRSDemo: () => <Demo lang={lang} name="GRSDemo" />,
      },
    });
    content = compiled.content;
  }

  return (
    <article className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_260px]">
      <div className="min-w-0">
        <TrackVisit kind="lesson" id={lesson.id} title={`${lesson.id} · ${lesson.title[lang]}`} href={`/lessons/${lesson.id}/`} />
        <nav aria-label="Breadcrumb" className="text-sm text-muted">
          <Link className="hover:text-ink" href={`/${lang}/path/#${mod.id}`}>
            {mod.id} · {mod.title[lang]}
          </Link>
        </nav>
        <h1 className="mt-2 text-[28px] font-bold leading-9 sm:text-[32px] sm:leading-10">
          <span className="mr-2 text-accent-ink">{lesson.id}</span>
          {fm?.title ?? lesson.title[lang]}
        </h1>
        <p className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted">
          <span className="inline-flex items-center gap-1">
            <Clock size={14} aria-hidden /> {lesson.minutes} {t(lang, "minutes")}
          </span>
          <span>{t(lang, levelKey(mod.level))}</span>
          <span>Blender 5.3</span>
        </p>
        {fm?.prerequisites?.length ? (
          <p className="mt-3 text-sm">
            <span className="text-muted">{t(lang, "prerequisites")}: </span>
            {fm.prerequisites.map((p, i) => (
              <span key={p}>
                {i > 0 && ", "}
                <Link className="text-link underline" href={`/${lang}/lessons/${p}/`}>
                  {p}
                </Link>
              </span>
            ))}
          </p>
        ) : null}

        {file ? (
          <div className="prose-tt mt-4">{content}</div>
        ) : (
          <div className="mt-8 rounded-lg border border-dashed border-line-strong bg-raised p-6">
            <h2 className="text-[22px] font-bold leading-[30px]">{t(lang, "draft_title")}</h2>
            <p className="mt-2 text-muted">{t(lang, "draft_body")}</p>
          </div>
        )}

        <section aria-labelledby="src-h" className="mt-10">
          <h2 id="src-h" className="text-[18px] font-semibold leading-[26px]">
            {t(lang, "sources")}
          </h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {lesson.sources.map((s) => (
              <li key={s.path}>
                <a href={MANUAL_BASE + s.path} target="_blank" rel="noopener" className="flex items-center justify-between gap-2 rounded-md border border-line bg-raised px-3 py-2 text-sm hover:border-line-strong">
                  <span className="truncate">{s.title}</span>
                  <ExternalLink size={14} aria-hidden className="shrink-0 text-muted" />
                </a>
              </li>
            ))}
          </ul>
          {fm?.credits && <p className="mt-3 text-[12px] leading-[18px] text-muted">{fm.credits}</p>}
        </section>

        <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-line pt-6">
          <LessonActions id={id} lang={lang} />
          <div className="ml-auto flex gap-2">
            {prev && (
              <Link href={`/${lang}/lessons/${prev.id}/`} className="inline-flex h-10 items-center gap-1 rounded-md border border-line px-3 text-sm hover:bg-hover" aria-label={`${t(lang, "prev_lesson")}: ${prev.title[lang]}`}>
                <ArrowLeft size={16} aria-hidden /> {prev.id}
              </Link>
            )}
            {next && (
              <Link href={`/${lang}/lessons/${next.id}/`} className="inline-flex h-10 items-center gap-1 rounded-md border border-line px-3 text-sm hover:bg-hover" aria-label={`${t(lang, "next_lesson")}: ${next.title[lang]}`}>
                {next.id} <ArrowRight size={16} aria-hidden />
              </Link>
            )}
          </div>
        </div>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
        {topicsOfLesson(id).length > 0 && (
          <section className="rounded-lg border border-line bg-raised p-4">
            <h2 className="text-[12px] font-semibold uppercase leading-[18px] tracking-wide text-muted">{t(lang, "lesson_topics")}</h2>
            <ul className="mt-2 space-y-1.5 text-sm">
              {topicsOfLesson(id).map((x) => (
                <li key={x.id}>
                  <Link href={`/${lang}/topics/${x.id}/`} className="text-link hover:underline">
                    {x.title[lang]}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {toc.length > 0 && (
          <nav aria-label="On this page" className="hidden lg:block">
            <ul className="space-y-1 border-l border-line text-sm">
              {toc.map((x) => (
                <li key={x.id}>
                  <a href={`#${x.id}`} className="-ml-px block border-l-2 border-transparent py-1 pl-3 text-muted hover:border-accent hover:text-ink">
                    {x.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {fm?.shortcuts?.length ? (
          <section className="rounded-lg border border-line bg-raised p-4">
            <h2 className="text-[12px] font-semibold uppercase leading-[18px] tracking-wide text-muted">{t(lang, "shortcuts_in_lesson")}</h2>
            <dl className="mt-3 space-y-3">
              {fm.shortcuts.map((s) => (
                <div key={s.keys}>
                  <dt>
                    <ShortcutText text={s.keys} />
                  </dt>
                  <dd className="mt-1 text-sm leading-[22px] text-muted">{s.action}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}
      </aside>
    </article>
  );
}
