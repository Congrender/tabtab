"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { GlossaryTerm, Lang, SoftwareTerm } from "@/lib/types";
import { t } from "@/lib/i18n";

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").toLowerCase();
const hrefOf = (lang: Lang, link: string) => `/${lang}/${link.startsWith("topic:") ? "topics/" + link.slice(6) : "catalog/" + link.slice(8)}/`;

export default function GlossaryView({ lang, terms, rows, labels }: { lang: Lang; terms: GlossaryTerm[]; rows: SoftwareTerm[]; labels: Record<string, string> }) {
  const [tab, setTab] = useState<"terms" | "convert">("terms");
  const [q, setQ] = useState("");
  const [cq, setCq] = useState("");
  const [letter, setLetter] = useState<string | null>(null);
  // Deep links from search: #t-<id> opens the term, #convert opens the table.
  useEffect(() => {
    const h = decodeURIComponent(window.location.hash.slice(1));
    if (h === "convert") setTab("convert");
    else if (h.startsWith("t-")) requestAnimationFrame(() => document.getElementById(h)?.scrollIntoView({ block: "center" }));
  }, []);
  const k = fold(q.trim());
  const matched = useMemo(() => (k ? terms.filter((x) => fold(`${x.term} ${x.aliases.join(" ")} ${x.vi ?? ""}`).includes(k)) : terms), [terms, k]);
  const letters = [...new Set(matched.map((x) => fold(x.term)[0].toUpperCase()))];
  const active = letter && letters.includes(letter) ? letter : null;
  const shown = useMemo(() => (active ? matched.filter((x) => fold(x.term)[0].toUpperCase() === active) : matched), [matched, active]);
  const ck = fold(cq.trim());
  const crows = ck ? rows.filter((r) => fold(`${r.concept.vi} ${r.concept.en} ${r.blender} ${r.houdini} ${r.c4d} ${r.maya}`).includes(ck)) : rows;
  const tabCls = (on: boolean) => `h-10 border-b-2 px-1 text-sm font-semibold ${on ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"}`;
  const input = "h-10 w-full rounded-md border border-line bg-sunken px-3 text-sm outline-none focus:border-accent sm:max-w-sm";

  return (
    <div className="mt-6">
      <div role="tablist" className="flex gap-6 border-b border-line">
        <button role="tab" type="button" aria-selected={tab === "terms"} className={tabCls(tab === "terms")} onClick={() => setTab("terms")}>
          {t(lang, "gl_terms")} <span className="font-normal text-muted">{terms.length}</span>
        </button>
        <button role="tab" type="button" id="convert" aria-selected={tab === "convert"} className={tabCls(tab === "convert")} onClick={() => setTab("convert")}>
          {t(lang, "gl_convert")} <span className="font-normal text-muted">{rows.length}</span>
        </button>
      </div>

      {tab === "terms" ? (
        <div role="tabpanel" className="mt-5">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(lang, "gl_filter")} aria-label={t(lang, "gl_filter")} className={input} />
          <nav className="mt-3 flex flex-wrap gap-1" aria-label="A–Z">
            <button type="button" aria-pressed={!active} onClick={() => setLetter(null)} className={`grid h-8 min-w-8 place-items-center rounded-md border px-2 text-sm ${!active ? "border-accent bg-accent-soft text-accent-ink" : "border-line text-muted hover:border-line-strong hover:text-ink"}`}>
              {t(lang, "cat_all")}
            </button>
            {letters.map((l) => (
              <button key={l} type="button" aria-pressed={active === l} onClick={() => setLetter(active === l ? null : l)} className={`grid h-8 w-8 place-items-center rounded-md border text-sm ${active === l ? "border-accent bg-accent-soft text-accent-ink" : "border-line text-muted hover:border-line-strong hover:text-ink"}`}>
                {l}
              </button>
            ))}
          </nav>
          {shown.length === 0 && <p className="mt-8 text-center text-muted">{t(lang, "gl_none")}</p>}
          <dl className="mt-5 grid gap-3 md:grid-cols-2">
            {shown.map((x, i) => {
              const l = fold(x.term)[0].toUpperCase();
              const first = !k && !active && (i === 0 || fold(shown[i - 1].term)[0].toUpperCase() !== l);
              return (
                <div key={x.id} id={`t-${x.id}`} className="relative scroll-mt-24 rounded-lg border border-line bg-raised p-4 target:border-accent">
                  {first && <span id={`l-${l}`} className="absolute -top-24" aria-hidden />}
                  <dt className="font-semibold">
                    {x.term}
                    {x.aliases.length > 0 && <span className="font-normal text-muted"> · {x.aliases.join(" · ")}</span>}
                  </dt>
                  {lang === "vi" && x.vi && <dd className="mt-1 leading-[24px]">{x.vi}</dd>}
                  <dd lang="en" className={`mt-2 text-sm leading-[22px] text-muted ${lang === "vi" ? "border-l-2 border-line pl-3" : ""}`}>
                    {x.def}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      ) : (
        <div role="tabpanel" className="mt-5">
          <input value={cq} onChange={(e) => setCq(e.target.value)} placeholder={t(lang, "gl_conv_filter")} aria-label={t(lang, "gl_conv_filter")} className={input} />
          <div className="mt-4 overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-sunken text-[12px] uppercase tracking-wide text-muted">
                <tr>
                  <th scope="col" className="px-3 py-2 font-semibold">{t(lang, "gl_concept")}</th>
                  <th scope="col" className="px-3 py-2 font-semibold text-accent-ink">Blender</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Houdini</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Cinema 4D</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Maya</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line bg-raised">
                {crows.map((r) => (
                  <tr key={r.concept.en} className="align-top">
                    <th scope="row" className="px-3 py-2.5 font-medium">
                      {r.concept[lang]}
                      {r.link && (
                        <Link href={hrefOf(lang, r.link)} className="block text-[12px] font-normal text-link hover:underline">
                          {labels[r.link]} →
                        </Link>
                      )}
                    </th>
                    <td className="px-3 py-2.5 font-semibold text-accent-ink">{r.blender}</td>
                    <td className="px-3 py-2.5">{r.houdini}</td>
                    <td className="px-3 py-2.5">{r.c4d}</td>
                    <td className="px-3 py-2.5">{r.maya}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {crows.length === 0 && <p className="p-6 text-center text-muted">{t(lang, "gl_none")}</p>}
          </div>
          <p className="mt-3 max-w-3xl text-[12px] leading-[18px] text-muted">{t(lang, "gl_conv_note")}</p>
        </div>
      )}
    </div>
  );
}
