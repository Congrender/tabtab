import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { compileMDX } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import { ArrowLeft, ArrowRight, Clock } from "lucide-react";
import ManualDrawer from "@/components/ManualDrawer";
import { getLessons, modules, readLesson, type LessonFrontmatter } from "@/lib/content";
import { LANGS, type Lang } from "@/lib/types";
import { t, levelKey } from "@/lib/i18n";
import Kbd, { ShortcutText } from "@/components/Kbd";
import Figure from "@/components/mdx/Figure";
import BeforeAfter from "@/components/mdx/BeforeAfter";
import Callout from "@/components/mdx/Callout";
import Sandbox from "@/components/sandbox/Sandbox";
import { Quiz, Question, Option } from "@/components/mdx/Quiz";
import LessonActions from "@/components/LessonActions";
import PracticeFiles from "@/components/PracticeFiles";
import TrackVisit from "@/components/TrackVisit";
import { topicsOfLesson } from "@/lib/topics";
import { Verified } from "@/hub/ui";
import { verified } from "@/lib/coverage";
import Icon from "@/components/Icon";
import { sectionOf } from "@/lib/lesson-sections";

const TONE = {
  accent: "bg-accent-soft text-accent-ink",
  info: "bg-info-soft text-link",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  neutral: "bg-sunken text-muted",
} as const;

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
        h2: ({ children }: { children?: ReactNode }) => {
          const id = slug(text(children));
          const sec = sectionOf(id);
          return (
            <h2 id={id} className="lesson-h2">
              {sec && (
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-md ${TONE[sec.tone]}`}>
                  <Icon name={sec.icon} size={20} />
                </span>
              )}
              <span className="min-w-0">{children}</span>
            </h2>
          );
        },
        Kbd,
        Figure,
        Callout,
        BeforeAfter: (p: { before: string; after: string; caption?: string }) => <BeforeAfter {...p} lang={lang} />,
        Quiz: (p: { children?: ReactNode }) => <Quiz {...p} lang={lang} lessonId={id} />,
        Question,
        Option,
        NavDemo: () => <Sandbox lang={lang} name="NavDemo" />,
        GRSDemo: () => <Sandbox lang={lang} name="GRSDemo" />,
        MaterialDemo: () => <Sandbox lang={lang} name="MaterialDemo" />,
        ScrewDemo: () => <Sandbox lang={lang} name="ScrewDemo" />,
        NodesDemo: () => <Sandbox lang={lang} name="NodesDemo" />,
        SeamDemo: () => <Sandbox lang={lang} name="SeamDemo" />,
        GlassDemo: () => <Sandbox lang={lang} name="GlassDemo" />,
        LampDemo: () => <Sandbox lang={lang} name="LampDemo" />,
        ThreePointDemo: () => <Sandbox lang={lang} name="ThreePointDemo" />,
        WorldDemo: () => <Sandbox lang={lang} name="WorldDemo" />,
        LensDemo: () => <Sandbox lang={lang} name="LensDemo" />,
        SamplesDemo: () => <Sandbox lang={lang} name="SamplesDemo" />,
        ViewTransformDemo: () => <Sandbox lang={lang} name="ViewTransformDemo" />,
        InterpolationDemo: () => <Sandbox lang={lang} name="InterpolationDemo" />,
        StackDemo: () => <Sandbox lang={lang} name="StackDemo" />,
        IKDemo: () => <Sandbox lang={lang} name="IKDemo" />,
        FieldDemo: () => <Sandbox lang={lang} name="FieldDemo" />,
        InstanceDemo: () => <Sandbox lang={lang} name="InstanceDemo" />,
        SubdivDemo: () => <Sandbox lang={lang} name="SubdivDemo" />,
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
        <h1 className="mt-2 text-[28px] font-extrabold leading-9 tracking-tight sm:text-[32px] sm:leading-10">
          <span className="mr-2 text-accent-ink">{lesson.id}</span>{" "}
          {fm?.title ?? lesson.title[lang]}
        </h1>
        <p className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted">
          <span className="inline-flex items-center gap-1">
            <Clock size={14} aria-hidden /> {lesson.minutes} {t(lang, "minutes")}
          </span>
          <span>{t(lang, levelKey(mod.level))}</span>
          <span>Blender 5.3</span>
          {file && <Verified entry={verified[id]} />}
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
          <ManualDrawer lang={lang} sources={lesson.sources} />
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
        {lesson.sources.length > 0 && <ManualDrawer lang={lang} sources={lesson.sources} variant="button" />}
        <PracticeFiles lesson={id} lang={lang} />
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
                  <a href={`#${x.id}`} className="-ml-px flex items-center gap-2 border-l-2 border-transparent py-1 pl-3 text-muted hover:border-accent hover:text-ink">
                    {sectionOf(x.id) && <Icon name={sectionOf(x.id)!.icon} size={14} className="shrink-0" />}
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
