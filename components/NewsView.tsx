"use client";
import { useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import type { Lang, NewsItem } from "@/lib/types";
import { t, type DictKey } from "@/lib/i18n";
import { MANUAL_BASE } from "@/lib/manual-shared";

const NOTES = "https://developer.blender.org/docs/release_notes/5.3/";

export default function NewsView({ lang, items, labels }: { lang: Lang; items: NewsItem[]; labels: Record<string, string> }) {
  const areas = [...new Set(items.map((n) => n.area))];
  const [area, setArea] = useState<string | null>(null);
  const label = (a: string) => t(lang, `nw_area_${a}` as DictKey);
  const chip = (on: boolean) => `inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm ${on ? "border-accent bg-accent-soft text-accent-ink" : "border-line text-muted hover:border-line-strong hover:text-ink"}`;
  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={chip(!area)} aria-pressed={!area} onClick={() => setArea(null)}>
          {t(lang, "nw_all")}
        </button>
        {areas.map((a) => (
          <button key={a} type="button" className={chip(area === a)} aria-pressed={area === a} onClick={() => setArea(area === a ? null : a)}>
            {label(a)} <span className="text-[12px] opacity-70">{items.filter((n) => n.area === a).length}</span>
          </button>
        ))}
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((n, i) =>
          area && n.area !== area ? null : (
            <article key={i} id={`n${i}`} className="flex scroll-mt-24 flex-col rounded-lg border border-line bg-raised p-4 target:border-accent">
              <p className="text-[12px] font-semibold uppercase tracking-wide text-accent-ink">{label(n.area)}</p>
              <h2 className="mt-1 font-semibold">{n.title[lang]}</h2>
              <p className="mt-1.5 flex-1 text-sm leading-[22px] text-muted">{n.desc[lang]}</p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
                {n.link && (
                  <Link href={`/${lang}/${n.link.startsWith("topic:") ? "topics/" + n.link.slice(6) : "catalog/" + n.link.slice(8)}/`} className="text-link hover:underline">
                    {labels[n.link]} →
                  </Link>
                )}
                <a href={MANUAL_BASE + n.doc} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-muted hover:text-ink">
                  {t(lang, "nw_page")} <ExternalLink size={12} aria-hidden />
                </a>
              </div>
            </article>
          )
        )}
      </div>
      <p className="mt-6 text-sm">
        <a href={NOTES} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-link hover:underline">
          {t(lang, "nw_notes")} (developer.blender.org) <ExternalLink size={14} aria-hidden />
        </a>
      </p>
    </div>
  );
}
