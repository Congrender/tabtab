"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import type { Level } from "@/lib/catalog-shared";
import ItemIcon from "./ItemIcon";
import KeyPhrase from "./KeyPhrase";
import LevelBadge from "./LevelBadge";

interface Row {
  id: string;
  name: string;
  cat: string;
  line: string;
  shortcut?: string;
  level: Level;
}

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").toLowerCase();

export default function CatalogList({ lang, type, cats, entries }: { lang: Lang; type: string; cats: { id: string; label: string; n: number }[]; entries: Row[] }) {
  const [cat, setCat] = useState<string | null>(null);
  const [level, setLevel] = useState<Level | null>(null);
  const [q, setQ] = useState("");
  const levels = ([3, 2] as const).map((v) => ({ v, n: entries.filter((e) => e.level === v).length })).filter((x) => x.n);
  const shown = useMemo(() => {
    const k = fold(q.trim());
    return entries.filter((e) => (!cat || e.cat === cat) && (!level || e.level === level) && (!k || fold(`${e.name} ${e.line}`).includes(k)));
  }, [entries, cat, level, q]);
  const groups = cats.filter((c) => !cat || c.id === cat).map((c) => ({ ...c, rows: shown.filter((e) => e.cat === c.id) })).filter((c) => c.rows.length);
  const chip = (on: boolean) => `inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm ${on ? "border-accent bg-accent-soft text-accent-ink" : "border-line text-muted hover:border-line-strong hover:text-ink"}`;

  return (
    <div className="mt-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t(lang, "cat_filter")}
          aria-label={t(lang, "cat_filter")}
          className="h-10 w-full rounded-md border border-line bg-sunken px-3 text-sm outline-none focus:border-accent sm:max-w-xs"
        />
        <span className="text-sm text-muted">{t(lang, "cat_entries", { n: shown.length })}</span>
      </div>
      {levels.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label={t(lang, "cat_level")}>
          <span className="text-sm text-muted">{t(lang, "cat_level")}</span>
          {levels.map(({ v, n }) => (
            <button key={v} type="button" className={chip(level === v)} aria-pressed={level === v} onClick={() => setLevel(level === v ? null : v)}>
              {t(lang, v === 3 ? "lv_3" : "lv_2")} <span className="text-[12px] opacity-70">{n}</span>
            </button>
          ))}
        </div>
      )}
      {cats.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t(lang, "cat_eyebrow")}>
          <button type="button" className={chip(!cat)} aria-pressed={!cat} onClick={() => setCat(null)}>
            {t(lang, "cat_all")}
          </button>
          {cats.map((c) => (
            <button key={c.id} type="button" className={chip(cat === c.id)} aria-pressed={cat === c.id} onClick={() => setCat(cat === c.id ? null : c.id)}>
              {c.label} <span className="text-[12px] opacity-70">{c.n}</span>
            </button>
          ))}
        </div>
      )}
      {groups.length === 0 && <p className="mt-8 text-center text-muted">{t(lang, "cat_none")}</p>}
      <div className="mt-6 space-y-8">
        {groups.map((g) => (
          <section key={g.id} aria-labelledby={`c-${g.id}`}>
            {cats.length > 1 && (
              <h2 id={`c-${g.id}`} className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-muted">
                {g.label} · {g.rows.length}
              </h2>
            )}
            <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-raised">
              {g.rows.map((e) => (
                <li key={e.id}>
                  <Link href={`/${lang}/catalog/${type}/${e.id}/`} className="flex items-start gap-3 px-4 py-3 hover:bg-sunken">
                    <ItemIcon id={`${type}/${e.id}`} size={36} className="mt-0.5" />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2 font-semibold">
                        {e.name} <LevelBadge level={e.level} lang={lang} />
                      </span>
                      <span className="mt-0.5 line-clamp-2 text-sm leading-[22px] text-muted">{e.line}</span>
                    </span>
                    {e.shortcut && e.shortcut.length <= 18 && (
                      <span className="hidden shrink-0 sm:block">
                        <KeyPhrase text={e.shortcut} />
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
