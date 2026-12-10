import Link from "next/link";
import { Check, Clock, FileText } from "lucide-react";
import type { Lang, LessonMeta } from "@/lib/types";
import { t } from "@/lib/i18n";

export default function LessonCard({ lesson, lang, done, highlight, dim }: { lesson: LessonMeta; lang: Lang; done?: boolean; highlight?: boolean; dim?: boolean }) {
  return (
    <Link
      href={`/${lang}/lessons/${lesson.id}/`}
      className={`group flex items-start gap-3 rounded-md border p-3 transition-colors hover:border-line-strong hover:bg-hover ${
        highlight ? "border-accent bg-accent-soft" : "border-line bg-raised"
      } ${dim ? "opacity-70" : ""}`}
    >
      <span
        className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[11px] font-semibold ${
          done ? "border-success bg-success text-surface" : "border-line-strong text-muted"
        }`}
        aria-label={done ? t(lang, "done") : undefined}
      >
        {done ? <Check size={14} aria-hidden /> : null}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-semibold leading-[18px] text-muted">{lesson.id}</span>
        <span className="block font-medium leading-6">{lesson.title[lang]}</span>
        <span className="mt-1 flex flex-wrap items-center gap-2 text-[12px] leading-[18px] text-muted">
          <span className="inline-flex items-center gap-1">
            <Clock size={12} aria-hidden /> {lesson.minutes} {t(lang, "minutes")}
          </span>
          {lesson.hasContent ? null : (
            <span className="inline-flex items-center gap-1">
              <FileText size={12} aria-hidden /> {t(lang, "draft_tag")}
            </span>
          )}
          {lesson.tags.map((tag) => (
            <span key={tag} className="rounded-sm bg-info-soft px-1.5 font-semibold text-ink">
              {t(lang, tag === "project" ? "tag_project" : "tag_new53")}
            </span>
          ))}
        </span>
      </span>
    </Link>
  );
}
