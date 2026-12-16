"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import { useManual, manualHref } from "@/lib/manual-data";
import { loadSettingsIndex, makeSettingIndex, pageLabel, searchSettings, type SettingIndex } from "@/lib/settings-data";

const LIMIT = 40;

/** Search box over every setting of the manual (same index and ranking as Ctrl K, more results). */
export default function OptionsSearch({ lang }: { lang: Lang }) {
  const [q, setQ] = useState("");
  const [ix, setIx] = useState<SettingIndex | null>(null);
  const pages = useManual(q.trim().length >= 2);
  useEffect(() => {
    if (q.trim().length < 2 || ix) return;
    let live = true;
    loadSettingsIndex().then((r) => live && setIx(makeSettingIndex(r)));
    return () => {
      live = false;
    };
  }, [q, ix]);
  const hits = useMemo(() => (ix ? searchSettings(ix, q, LIMIT) : []), [ix, q]);
  const busy = q.trim().length >= 2 && (!ix || !pages);
  return (
    <div className="mt-6 max-w-3xl">
      <label className="flex h-12 items-center gap-3 rounded-lg border border-line bg-raised px-4 focus-within:border-accent">
        <Search size={18} className="shrink-0 text-muted" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(lang, "opt_filter")} aria-label={t(lang, "opt_filter")} className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted" />
      </label>
      {busy && <p className="mt-3 text-sm text-muted">{t(lang, "opt_loading")}</p>}
      {!busy && q.trim().length >= 2 && (
        <div className="mt-3 rounded-lg border border-line bg-raised">
          {hits.length === 0 && <p className="p-4 text-sm text-muted">{t(lang, "opt_none")}</p>}
          <ul className="divide-y divide-line">
            {hits.map(([name, pi, anchor, section, parent, vi]) => {
              const page = pages![pi];
              return (
                <li key={`${pi}#${anchor}`}>
                  <Link href={`${manualHref(lang, page[0])}#${anchor}`} className="block px-4 py-2.5 hover:bg-accent-soft">
                    <span className="block text-sm font-semibold">{name}</span>
                    {lang === "vi" && vi && <span className="block text-[13px] text-accent-ink">{vi}</span>}
                    <span className="block text-[12px] text-muted">
                      {[pageLabel(page[0], page[1]), section].filter(Boolean).join(" › ")}
                      {parent && ` · ${t(lang, "opt_option_of", { p: parent })}`}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {hits.length === LIMIT && <p className="border-t border-line px-4 py-2 text-[12px] text-muted">{t(lang, "opt_more", { n: LIMIT })}</p>}
        </div>
      )}
    </div>
  );
}
