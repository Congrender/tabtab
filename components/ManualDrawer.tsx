"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowLeft, BookOpenText, Maximize2, X } from "lucide-react";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import { readerHref } from "@/lib/manual-shared";
import ManualArticle from "./ManualArticle";

/**
 * Lesson sources that open in a side drawer, so the learner can read the manual
 * next to the lesson without leaving it. Links inside the drawer stay in the drawer.
 */
export default function ManualDrawer({ lang, sources, variant = "list", sub }: { lang: Lang; sources: { path: string; title: string }[]; variant?: "list" | "button"; sub?: string }) {
  const [stack, setStack] = useState<{ path: string; hash?: string }[]>([]);
  const cur = stack[stack.length - 1];
  const close = useRef<HTMLButtonElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const open = (path: string) => setStack([{ path }]);
  const nav = useCallback((path: string, hash?: string) => setStack((s) => [...s, { path, hash }]), []);

  useEffect(() => {
    if (!cur) return;
    close.current?.focus();
    const h = (e: KeyboardEvent) => e.key === "Escape" && setStack([]);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [cur]);
  useEffect(() => {
    if (!cur?.hash) scroller.current?.scrollTo(0, 0);
  }, [cur]);

  return (
    <>
      {variant === "button" ? (
        <button
          type="button"
          onClick={() => open(sources[0].path)}
          className="flex w-full items-center gap-3 rounded-lg border border-line bg-raised p-4 text-left hover:border-line-strong"
        >
          <BookOpenText size={20} aria-hidden className="shrink-0 text-accent-ink" />
          <span>
            <span className="block font-semibold">{t(lang, "rd_drawer")}</span>
            <span className="block text-sm text-muted">{sub ?? t(lang, "rd_drawer_sub", { n: sources.length })}</span>
          </span>
        </button>
      ) : (
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {sources.map((s) => (
          <li key={s.path}>
            <button
              type="button"
              onClick={() => open(s.path)}
              className="flex w-full items-center justify-between gap-2 rounded-md border border-line bg-raised px-3 py-2 text-left text-sm hover:border-line-strong"
            >
              <span className="truncate">{s.title}</span>
              <BookOpenText size={15} aria-hidden className="shrink-0 text-accent-ink" />
            </button>
          </li>
        ))}
      </ul>
      )}
      {cur &&
        createPortal(
        <div className="fixed inset-0 z-[60] flex justify-end" role="dialog" aria-modal="true" aria-label={t(lang, "rd_drawer")}>
          <button type="button" aria-label={t(lang, "rd_close")} className="hidden flex-1 bg-black/40 md:block" onClick={() => setStack([])} />
          <div className="flex h-full w-full max-w-2xl flex-col border-l border-line bg-surface shadow-overlay">
            <div className="flex items-center gap-2 border-b border-line px-3 py-2">
              {stack.length > 1 && (
                <button type="button" onClick={() => setStack((s) => s.slice(0, -1))} className="grid h-9 w-9 place-items-center rounded-md hover:bg-hover" aria-label={t(lang, "rd_prev")}>
                  <ArrowLeft size={18} aria-hidden />
                </button>
              )}
              <select
                value={sources.some((s) => s.path === cur.path) ? cur.path : ""}
                onChange={(e) => e.target.value && open(e.target.value)}
                aria-label={t(lang, "sources")}
                className="h-9 min-w-0 flex-1 rounded-md border border-line bg-sunken px-2 text-sm"
              >
                {!sources.some((s) => s.path === cur.path) && <option value="">{cur.path.replace(/\.html$/, "")}</option>}
                {sources.map((s) => (
                  <option key={s.path} value={s.path}>
                    {s.title}
                  </option>
                ))}
              </select>
              <Link href={`${readerHref(lang, cur.path)}${cur.hash ? "#" + cur.hash : ""}`} className="grid h-9 w-9 place-items-center rounded-md hover:bg-hover" aria-label={t(lang, "manual_eyebrow")} title={t(lang, "manual_eyebrow")}>
                <Maximize2 size={16} aria-hidden />
              </Link>
              <button ref={close} type="button" onClick={() => setStack([])} className="grid h-9 w-9 place-items-center rounded-md hover:bg-hover" aria-label={t(lang, "rd_close")}>
                <X size={18} aria-hidden />
              </button>
            </div>
            <div ref={scroller} className="flex-1 overflow-y-auto px-5 py-5">
              <ManualArticle lang={lang} path={cur.path} hash={cur.hash} onNavigate={nav} />
              <p className="mt-8 text-[12px] leading-[18px] text-muted">{t(lang, "rd_credit")}</p>
            </div>
          </div>
        </div>,
          document.body
        )}
    </>
  );
}
