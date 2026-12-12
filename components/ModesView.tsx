"use client";
import Link from "next/link";
import { useState } from "react";
import type { L10n, Lang, Module } from "@/lib/types";
import { t } from "@/lib/i18n";
import { Keys } from "./Kbd";

interface Mode { id: string; name: string; objects: string[]; keys: string[]; lesson?: string; module: string; what: L10n }
interface Editor { name: string; module: string; what: L10n }
interface Data { modes: Mode[]; objectTypes: Record<string, L10n>; editorGroups: { id: string; title: L10n; editors: Editor[] }[] }

export default function ModesView({ lang, data, modules, lessonsWithPage, embedded }: { lang: Lang; data: Data; modules: Module[]; lessonsWithPage: string[]; embedded?: boolean }) {
  const [filter, setFilter] = useState<string>("any");
  const types = Object.keys(data.objectTypes).filter((k) => k !== "all");
  const shown = data.modes.filter((m) => filter === "any" || m.objects.includes(filter) || m.objects.includes("all"));
  const modName = (id: string) => modules.find((m) => m.id === id)?.title[lang] ?? id;
  const chip = (k: string, label: string) => (
    <button
      key={k}
      type="button"
      aria-pressed={filter === k}
      onClick={() => setFilter(k)}
      className={`h-8 rounded-full border px-3 text-sm ${filter === k ? "border-accent bg-accent-soft text-accent-ink" : "border-line text-muted hover:border-line-strong"}`}
    >
      {label}
    </button>
  );

  return (
    <div>
      {embedded ? (
        <h2 className="text-[22px] font-bold leading-[30px]">{t(lang, "modes_title")}</h2>
      ) : (
        <h1 className="text-[28px] font-extrabold leading-9 tracking-tight">{t(lang, "modes_title")}</h1>
      )}
      <p className="mt-2 max-w-2xl text-muted">{t(lang, "modes_sub")}</p>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
        <Keys combo="Tab" /> Edit Mode · <Keys combo="Ctrl+Tab" /> Pie menu
      </p>

      <section className="mt-8" aria-labelledby="modes-h">
        <h2 id="modes-h" className="text-[22px] font-bold leading-[30px]">{t(lang, "modes_modes")}</h2>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t(lang, "modes_filter")}>
          {chip("any", t(lang, "modes_all"))}
          {types.map((k) => chip(k, data.objectTypes[k][lang]))}
        </div>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((m) => (
            <li key={m.id} id={m.id} className="scroll-mt-24 rounded-lg border border-line bg-raised p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">{m.name}</h3>
                {m.keys.length > 0 && <Keys combo={m.keys[0]} />}
              </div>
              <p className="mt-1 text-sm leading-[22px]">{m.what[lang]}</p>
              <p className="mt-2 text-[12px] leading-[18px] text-muted">
                {t(lang, "modes_for")}: {m.objects.map((o) => data.objectTypes[o]?.[lang] ?? o).join(", ")}
              </p>
              <p className="mt-2 text-sm">
                {m.lesson && lessonsWithPage.includes(m.lesson) ? (
                  <Link className="text-link underline" href={`/${lang}/lessons/${m.lesson}/`}>
                    {t(lang, "go_lesson")} {m.lesson}
                  </Link>
                ) : (
                  <Link className="text-link underline" href={`/${lang}/path/#${m.module}`}>
                    {m.module} · {modName(m.module)}
                  </Link>
                )}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section id="editors" className="mt-12 scroll-mt-24" aria-labelledby="ed-h">
        <h2 id="ed-h" className="text-[22px] font-bold leading-[30px]">{t(lang, "modes_editors")}</h2>
        <p className="mt-1 max-w-2xl text-muted">{t(lang, "modes_editors_sub")}</p>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          {data.editorGroups.map((g) => (
            <div key={g.id}>
              <h3 className="text-[12px] font-semibold uppercase leading-[18px] tracking-wide text-muted">{g.title[lang]}</h3>
              <ul className="mt-2 divide-y divide-line rounded-lg border border-line bg-raised">
                {g.editors.map((e) => (
                  <li key={e.name} className="flex items-start justify-between gap-3 px-4 py-3">
                    <div>
                      <p className="font-medium">{e.name}</p>
                      <p className="text-sm leading-[22px] text-muted">{e.what[lang]}</p>
                    </div>
                    <Link href={`/${lang}/path/#${e.module}`} className="kbd shrink-0 !no-underline hover:border-accent" title={modName(e.module)}>
                      {e.module}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
