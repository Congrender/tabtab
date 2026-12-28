import Link from "next/link";
import type { SettingRow } from "@/lib/guide";
import { t } from "@/lib/i18n";
import { readerHref } from "@/lib/manual-shared";
import type { Lang } from "@/lib/types";

/** Vietnamese note when there is one, otherwise the manual's own English sentence. */
const Line = ({ row, lang }: { row: SettingRow; lang: Lang }) => (lang === "vi" && row.vi ? <>{row.vi}</> : <span lang="en">{row.def}</span>);

/** Every setting on the entry's manual page; each name opens that line of the manual. */
export default function SettingsTable({ lang, path, sections }: { lang: Lang; path: string; sections: { section: string; rows: SettingRow[] }[] }) {
  return (
    <div className="space-y-5">
      {sections.map((s, i) => (
        <div key={i}>
          {s.section && sections.length > 1 && (
            <h3 className="mb-2 text-sm font-semibold text-muted" lang="en">
              {s.section}
            </h3>
          )}
          <dl className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-raised">
            {s.rows.map((r) => (
              <div key={r.anchor} className="grid gap-x-6 gap-y-0.5 px-4 py-3 sm:grid-cols-[180px_minmax(0,1fr)]">
                <dt className="min-w-0 break-words font-semibold" lang="en">
                  <Link href={`${readerHref(lang, path)}#${r.anchor}`} prefetch={false} className="hover:text-accent-ink hover:underline">
                    {r.name}
                  </Link>
                </dt>
                <dd className="min-w-0 text-sm leading-[24px]">
                  <Line row={r} lang={lang} />
                  {r.options.length > 0 && (
                    <details className="mt-1">
                      <summary className="cursor-pointer text-muted hover:text-ink">{t(lang, "cat_choices", { n: r.options.length })}</summary>
                      <dl className="mt-1 space-y-1.5 border-l-2 border-line pl-3">
                        {r.options.map((o) => (
                          <div key={o.anchor}>
                            <dt className="inline font-semibold" lang="en">
                              {o.name}
                            </dt>{" "}
                            <dd className="inline">
                              <Line row={o} lang={lang} />
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </details>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}
