"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import type { Lang } from "@/lib/types";
import type { GroupStats, RefGroup } from "@/lib/manual";
import { t } from "@/lib/i18n";
import { manualHref, useManual } from "@/lib/manual-data";
import { chapterOf } from "@/lib/manual-shared";
import { useStore } from "@/lib/store";
import Icon from "./Icon";

const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
const STEP = 200;

/** Manual index: every page of the Blender 5.3 Manual, in manual order, filtered by the 9 reference groups. */
export default function ManualIndex({ lang, groups, stats, byPage, lessonTitles, topicsByPage, topicTitles, catalogByPage }: {
  lang: Lang;
  groups: RefGroup[];
  stats: GroupStats[];
  byPage: Record<string, string[]>;
  lessonTitles: Record<string, string>;
  topicsByPage: Record<string, string[]>;
  topicTitles: Record<string, string>;
  /** manual path -> "type/id" of its catalog entry */
  catalogByPage: Record<string, string>;
}) {
  const rows = useManual();
  const visit = useStore((s) => s.visit);
  const [sel, setSel] = useState<string>("all"); // "all" | group id | chapter id
  const [q, setQ] = useState("");
  const [taughtOnly, setTaughtOnly] = useState(false);
  const [limit, setLimit] = useState(STEP);

  useEffect(() => {
    const fromHash = () => {
      const h = decodeURIComponent(location.hash.slice(1));
      if (h && (groups.some((g) => g.id === h) || groups.some((g) => g.chapters.some((c) => c.id === h)))) setSel(h);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [groups]);
  useEffect(() => setLimit(STEP), [sel, q, taughtOnly]);

  const choose = (id: string) => {
    setSel(id);
    history.replaceState(null, "", id === "all" ? location.pathname : `#${id}`);
  };

  const chapterSet = useMemo(() => {
    if (sel === "all") return null;
    const g = groups.find((x) => x.id === sel);
    return new Set(g ? g.chapters.map((c) => c.id) : [sel]);
  }, [sel, groups]);

  const list = useMemo(() => {
    if (!rows) return [];
    const words = fold(q.trim()).split(/\s+/).filter(Boolean);
    return rows
      .map((r, i) => ({ r, i }))
      .filter(({ r }) => (!chapterSet || chapterSet.has(chapterOf(r[0]))) && (!taughtOnly || byPage[r[0]]))
      .filter(({ r }) => !words.length || words.every((w) => fold(`${r[1]} ${r[0]}`).includes(w)));
  }, [rows, chapterSet, q, taughtOnly, byPage]);

  const total = stats.reduce((s, x) => s + x.pages, 0);
  const statOf = (id: string) => stats.find((s) => s.id === id)!;
  const filtering = q.trim() !== "" || taughtOnly;

  const btn = (id: string, label: React.ReactNode, count: number, sub = false) => (
    <button
      key={id}
      type="button"
      onClick={() => choose(id)}
      aria-pressed={sel === id}
      className={`flex w-full items-center justify-between gap-2 rounded-md py-1.5 text-left text-sm ${sub ? "pl-9 pr-3" : "px-3 font-medium"} ${sel === id ? "bg-accent-soft text-ink" : "text-muted hover:bg-hover hover:text-ink"}`}
    >
      <span className="flex min-w-0 items-center gap-2 truncate">{label}</span>
      <span className="font-mono text-[12px]">{count}</span>
    </button>
  );

  return (
    <div>
      <p className="text-sm font-semibold text-accent-ink">{t(lang, "manual_eyebrow")}</p>
      <h1 className="mt-1 text-[28px] font-bold leading-9">{t(lang, "manual_title")}</h1>
      <p className="mt-2 max-w-3xl text-muted">{t(lang, "manual_sub", { n: total.toLocaleString(lang === "vi" ? "vi-VN" : "en-US") })}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <nav aria-label={t(lang, "manual_groups")} className="space-y-1 self-start rounded-lg border border-line bg-raised p-2 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto">
          {btn("all", t(lang, "manual_all"), total)}
          {groups.map((g) => (
            <div key={g.id} className="pt-1">
              {btn(g.id, <><Icon name={g.icon} size={16} className="shrink-0 text-accent-ink" /><span className="truncate">{g.title[lang]}</span></>, statOf(g.id).pages)}
              {g.chapters.length > 1 && g.chapters.map((c) => btn(c.id, <span className="truncate">{c.title[lang]}</span>, statOf(g.id).chapters[c.id] ?? 0, true))}
            </div>
          ))}
        </nav>

        <div className="min-w-0">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="relative flex-1">
              <span className="sr-only">{t(lang, "manual_filter")}</span>
              <Search size={16} className="absolute left-3 top-3 text-muted" aria-hidden />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t(lang, "manual_filter")}
                className="h-10 w-full rounded-md border border-line bg-raised pl-9 pr-3 outline-none focus:border-accent"
              />
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={taughtOnly} onChange={(e) => setTaughtOnly(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
              {t(lang, "manual_taught_only")}
            </label>
          </div>
          <p className="my-3 text-sm text-muted" aria-live="polite">
            {rows ? t(lang, "manual_count", { n: list.length.toLocaleString(lang === "vi" ? "vi-VN" : "en-US") }) : t(lang, "loading")}
          </p>
          <ul className="space-y-1">
            {list.slice(0, limit).map(({ r: [path, title, depth] }) => {
              const ls = byPage[path] ?? [];
              const tp = topicsByPage[path] ?? [];
              const cat = catalogByPage[path];
              const indent = filtering ? 0 : Math.min(depth, 4) * 16;
              return (
                <li key={path} style={{ marginLeft: indent }} className={`rounded-md border bg-raised ${depth === 0 && !filtering ? "border-line-strong" : "border-line"}`}>
                  <div className="flex items-start gap-3 px-3 py-2">
                    <a
                      href={manualHref(path)}
                      target="_blank"
                      rel="noopener"
                      onClick={() => visit({ kind: "manual", id: path, title, href: manualHref(path) })}
                      className="min-w-0 flex-1 hover:text-accent-ink"
                    >
                      <span className={`block break-words ${depth <= 1 && !filtering ? "font-semibold" : ""}`}>{title}</span>
                      <span className="block truncate font-mono text-[12px] text-muted">{path.replace(/\.html$/, "").replace(/\/index$/, "/")}</span>
                    </a>
                    <ExternalLink size={14} className="mt-1.5 shrink-0 text-muted" aria-hidden />
                  </div>
                  {(ls.length > 0 || tp.length > 0 || cat) && (
                    <div className="flex flex-wrap gap-1.5 border-t border-line px-3 py-1.5">
                      {cat && (
                        <Link href={`/${lang}/catalog/${cat}/`} className="rounded-sm bg-sunken px-1.5 text-[12px] font-semibold leading-[20px] text-ink hover:underline">
                          {t(lang, "cat_in_catalog")}
                        </Link>
                      )}
                      {tp.map((id) => (
                        <Link key={id} href={`/${lang}/topics/${id}/`} className="rounded-sm bg-info-soft px-1.5 text-[12px] font-semibold leading-[20px] text-link hover:underline">
                          {topicTitles[id]}
                        </Link>
                      ))}
                      {ls.map((id) => (
                        <Link key={id} href={`/${lang}/lessons/${id}/`} className="rounded-sm bg-accent-soft px-1.5 text-[12px] font-semibold leading-[20px] text-accent-ink hover:underline">
                          {id} · {lessonTitles[id]}
                        </Link>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {list.length > limit && (
            <button type="button" onClick={() => setLimit((l) => l + STEP * 2)} className="mt-3 h-10 w-full rounded-md border border-line text-sm font-semibold text-accent-ink hover:border-line-strong">
              {t(lang, "show_more")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
