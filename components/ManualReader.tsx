"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Boxes, ChevronRight, ExternalLink, GraduationCap, Library } from "lucide-react";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import { useManual } from "@/lib/manual-data";
import { MANUAL_BASE, readerHref } from "@/lib/manual-shared";
import { useStore } from "@/lib/store";
import ManualArticle, { type Heading } from "./ManualArticle";

interface Props {
  lang: Lang;
  lessons: Record<string, string[]>;
  lessonTitles: Record<string, string>;
  topics: Record<string, string[]>;
  topicTitles: Record<string, string>;
  /** manual path -> "type/id" */
  catalog: Record<string, string>;
}

/** /[lang]/manual/read/?p=<path>: one verbatim manual page with breadcrumbs, prev/next and links back into TabTab. */
export default function ManualReader({ lang, lessons, lessonTitles, topics, topicTitles, catalog }: Props) {
  const params = useSearchParams();
  const router = useRouter();
  const path = params.get("p") || "index.html";
  const rows = useManual();
  const visit = useStore((s) => s.visit);
  const [hash, setHash] = useState<string | undefined>();
  const [heads, setHeads] = useState<Heading[]>([]);

  const i = useMemo(() => (rows ?? []).findIndex((r) => r[0] === path), [rows, path]);
  const row = rows && i >= 0 ? rows[i] : null;
  const crumbs = useMemo(() => {
    const out: [string, string][] = [];
    for (let k = row ? row[3] : -1; rows && k >= 0; k = rows[k][3]) out.unshift([rows[k][0], rows[k][1]]);
    return out;
  }, [rows, row]);
  const prev = rows && i > 0 ? rows[i - 1] : null;
  const next = rows && i >= 0 && i < rows.length - 1 ? rows[i + 1] : null;
  const title = row?.[1] ?? path;

  useEffect(() => {
    setHash(window.location.hash.slice(1) || undefined);
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [path]);
  useEffect(() => {
    if (!row) return;
    document.title = `${row[1]} · TabTab`;
    visit({ kind: "manual", id: path, title: row[1], href: `/manual/read/?p=${path}` });
  }, [row, path, visit]);

  const go = useCallback((p: string, h?: string) => router.push(`${readerHref(lang, p)}${h ? "#" + h : ""}`), [router, lang]);
  const ls = lessons[path] ?? [];
  const tp = topics[path] ?? [];
  const cat = catalog[path];

  return (
    <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_260px]">
      <article className="min-w-0 max-w-[820px]">
        <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1 text-sm text-muted">
          <Link href={`/${lang}/manual/`} className="inline-flex items-center gap-1 hover:text-ink">
            <Library size={14} aria-hidden /> {t(lang, "manual_eyebrow")}
          </Link>
          {crumbs.map(([p, ti]) => (
            <span key={p} className="inline-flex items-center gap-1">
              <ChevronRight size={14} aria-hidden />
              <Link href={readerHref(lang, p)} className="hover:text-ink">
                {ti}
              </Link>
            </span>
          ))}
        </nav>
        {lang === "vi" && <p className="mb-4 rounded-md bg-info-soft px-3 py-2 text-sm">{t(lang, "rd_lang_note")}</p>}
        <ManualArticle lang={lang} path={path} hash={hash} onNavigate={go} onHeadings={setHeads} />
        <nav className="mt-10 grid gap-3 border-t border-line pt-6 sm:grid-cols-2" aria-label={`${t(lang, "rd_prev")} / ${t(lang, "rd_next")}`}>
          {prev ? (
            <Link href={readerHref(lang, prev[0])} className="rounded-lg border border-line bg-raised p-3 hover:border-line-strong">
              <span className="flex items-center gap-1 text-[12px] text-muted">
                <ArrowLeft size={13} aria-hidden /> {t(lang, "rd_prev")}
              </span>
              <span className="mt-0.5 block font-semibold">{prev[1]}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={readerHref(lang, next[0])} className="rounded-lg border border-line bg-raised p-3 text-right hover:border-line-strong">
              <span className="flex items-center justify-end gap-1 text-[12px] text-muted">
                {t(lang, "rd_next")} <ArrowRight size={13} aria-hidden />
              </span>
              <span className="mt-0.5 block font-semibold">{next[1]}</span>
            </Link>
          )}
        </nav>
        <p className="mt-6 text-[12px] leading-[18px] text-muted">{t(lang, "rd_credit")}</p>
      </article>

      <aside className="space-y-5 xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:self-start xl:overflow-y-auto">
        {(ls.length > 0 || tp.length > 0 || cat) && (
          <section className="rounded-lg border border-accent bg-raised p-4">
            <h2 className="text-[12px] font-semibold uppercase tracking-wide text-accent-ink">{t(lang, "rd_in_app")}</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {ls.map((id) => (
                <li key={id}>
                  <Link href={`/${lang}/lessons/${id}/`} className="flex gap-2 hover:text-accent-ink">
                    <BookOpen size={15} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden />
                    <span>
                      <span className="font-mono text-muted">{id}</span> {lessonTitles[id]}
                    </span>
                  </Link>
                </li>
              ))}
              {tp.map((id) => (
                <li key={id}>
                  <Link href={`/${lang}/topics/${id}/`} className="flex gap-2 hover:text-accent-ink">
                    <GraduationCap size={15} className="mt-0.5 shrink-0 text-link" aria-hidden />
                    {topicTitles[id]}
                  </Link>
                </li>
              ))}
              {cat && (
                <li>
                  <Link href={`/${lang}/catalog/${cat}/`} className="flex gap-2 hover:text-accent-ink">
                    <Boxes size={15} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden />
                    {t(lang, "cat_in_catalog")}: {title}
                  </Link>
                </li>
              )}
            </ul>
          </section>
        )}
        {heads.length > 1 && (
          <section className="rounded-lg border border-line bg-raised p-4">
            <h2 className="text-[12px] font-semibold uppercase tracking-wide text-muted">{t(lang, "rd_toc")}</h2>
            <ul className="mt-3 space-y-1.5 text-sm" lang="en">
              {heads.map((h) => (
                <li key={h.id} className={h.level === 3 ? "pl-3" : ""}>
                  <a href={`#${h.id}`} className="text-muted hover:text-ink">
                    {h.text}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        <a href={MANUAL_BASE + path} target="_blank" rel="noopener" className="flex items-center gap-2 text-sm text-link hover:underline">
          <ExternalLink size={14} aria-hidden /> {t(lang, "rd_open")}
        </a>
      </aside>
    </div>
  );
}
