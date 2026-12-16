"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import { manualHref } from "@/lib/manual-data";
import { DEEP_LABELS, fold, loadChapterSettings, loadDeepCards, pageLabel, type ChapterRow, type DeepCard } from "@/lib/settings-data";

/** Pages of one manual chapter; each opens to list its settings with the manual's definition and the VI line. */
export default function OptionsChapter({ lang, chapter, pages, hasDeep }: { lang: Lang; chapter: string; pages: [number, string, string, number, number][]; hasDeep: boolean }) {
  const [rows, setRows] = useState<ChapterRow[] | null>(null);
  const [deep, setDeep] = useState<Record<string, DeepCard>>({});
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [q, setQ] = useState("");
  const k = fold(q.trim());
  useEffect(() => {
    if (!open.size && !k) return;
    let live = true;
    loadChapterSettings(chapter).then((r) => live && setRows(r));
    if (hasDeep && lang === "vi") loadDeepCards(chapter).then((d) => live && setDeep(d));
    return () => {
      live = false;
    };
  }, [chapter, open.size, k, hasDeep, lang]);
  const byPage = useMemo(() => {
    const m = new Map<number, ChapterRow[]>();
    for (const r of rows ?? []) if (!k || fold(r[2]).includes(k) || fold(r[7]).includes(k)) m.set(r[0], [...(m.get(r[0]) ?? []), r]);
    return m;
  }, [rows, k]);
  const shown = k ? pages.filter(([pi, , title]) => byPage.get(pi)?.some((r) => r[1] !== 0) || fold(title).includes(k)) : pages;
  const toggle = (pi: number) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(pi)) n.delete(pi);
      else n.add(pi);
      return n;
    });
  return (
    <div className="mt-6">
      <label className="flex h-11 max-w-xl items-center gap-3 rounded-lg border border-line bg-raised px-4 focus-within:border-accent">
        <Search size={16} className="shrink-0 text-muted" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(lang, "opt_filter_ch")} aria-label={t(lang, "opt_filter_ch")} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted" />
      </label>
      {k && !rows && <p className="mt-3 text-sm text-muted">{t(lang, "opt_loading")}</p>}
      {k && rows && shown.length === 0 && <p className="mt-3 text-sm text-muted">{t(lang, "opt_none")}</p>}
      <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-raised">
        {shown.map(([pi, path, title, n, vi]) => {
          const isOpen = open.has(pi) || (!!k && !!byPage.get(pi)?.length);
          const list = (byPage.get(pi) ?? []).filter((r) => r[1] !== 0 || !k);
          return (
            <li key={pi}>
              <button type="button" onClick={() => toggle(pi)} aria-expanded={isOpen} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-accent-soft">
                <ChevronRight size={16} className={`shrink-0 text-muted transition-transform ${isOpen ? "rotate-90" : ""}`} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{pageLabel(path, title)}</span>
                  <span className="block truncate text-[12px] text-muted">{path}</span>
                </span>
                <span className="shrink-0 font-mono text-[12px] text-muted">
                  {n}
                  {vi > 0 && <span className="text-accent-ink"> · {vi} VI</span>}
                </span>
              </button>
              {isOpen && (
                <div className="border-t border-line px-4 pb-4 pl-11">
                  {!rows && <p className="py-3 text-sm text-muted">{t(lang, "opt_loading")}</p>}
                  <dl>
                    {list.map((r) =>
                      r[1] === 0 ? (
                        <dt key={r[3]} className="mt-4 text-[12px] font-bold uppercase tracking-wide text-muted">
                          <Link href={`${manualHref(lang, path)}#${r[3]}`} className="hover:text-ink">{r[2]}</Link>
                          {lang === "vi" && r[7] && <span className="block font-normal normal-case tracking-normal text-accent-ink">{r[7]}</span>}
                        </dt>
                      ) : (
                        <div key={r[3]} className={`mt-2 ${r[1] === 2 ? "ml-5" : ""}`}>
                          <dt>
                            <Link href={`${manualHref(lang, path)}#${r[3]}`} className="text-sm font-semibold hover:text-accent-ink">{r[2]}</Link>
                            {r[1] === 2 && r[5] && <span className="ml-2 text-[12px] text-muted">{t(lang, "opt_option_of", { p: r[5] })}</span>}
                          </dt>
                          {lang === "vi" && r[7] && <dd className="text-sm text-accent-ink" lang="vi">{r[7]}</dd>}
                          {lang === "vi" && deep[`${path}#${r[3]}`] && <DeepBox card={deep[`${path}#${r[3]}`]} />}
                          {r[6] && <dd className="text-[13px] leading-5 text-muted" lang="en">{r[6]}</dd>}
                        </div>
                      )
                    )}
                  </dl>
                  <Link href={manualHref(lang, path)} className="mt-3 inline-block text-[12px] font-semibold text-accent-ink hover:underline">{t(lang, "cat_open_manual")} →</Link>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function DeepBox({ card }: { card: DeepCard }) {
  return (
    <dd className="tt-deep my-1" lang="vi">
      <details>
        <summary>{DEEP_LABELS.title}</summary>
        {(["what", "when", "tip"] as const).map((k) =>
          card[k] ? (
            <p key={k}>
              <strong>{DEEP_LABELS[k]}:</strong> {card[k]}
            </p>
          ) : null
        )}
      </details>
    </dd>
  );
}
