"use client";
import { useState } from "react";
import type { Lang, LessonMeta, Module, Track } from "@/lib/types";
import { t, levelKey } from "@/lib/i18n";
import { useHydrated, useStore } from "@/lib/store";
import { nextLesson, skippable, trackLessons } from "@/lib/path";
import LessonCard from "./LessonCard";

export default function PathView({ lang, lessons, modules, tracks }: { lang: Lang; lessons: LessonMeta[]; modules: Module[]; tracks: Track[] }) {
  const hydrated = useHydrated();
  const { profile, completed } = useStore();
  const track = hydrated ? tracks.find((tr) => tr.id === profile?.track) : undefined;
  const [onlyMine, setOnlyMine] = useState(false);
  const done = hydrated ? completed : [];
  const next = hydrated ? nextLesson(trackLessons(lessons, track), done, profile) : undefined;
  const skip = hydrated ? skippable(profile) : new Set<string>();

  return (
    <div>
      <h1 className="text-[28px] font-extrabold leading-9 tracking-tight">{t(lang, "path_title")}</h1>
      <p className="mt-2 max-w-2xl text-muted">{t(lang, "path_sub")}</p>
      {track && (
        <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
          {t(lang, "path_filter_track")} ({track.title[lang]})
        </label>
      )}
      <ol className="mt-8 space-y-10">
        {modules
          .filter((m) => !onlyMine || !track || track.modules.includes(m.id))
          .map((m) => {
            const ls = lessons.filter((l) => l.module === m.id);
            const inTrack = !track || track.modules.includes(m.id);
            return (
              <li key={m.id} id={m.id} className="scroll-mt-24">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="kbd">{m.id}</span>
                  <h2 className="text-[22px] font-bold leading-[30px]">{m.title[lang]}</h2>
                  <span className="text-[12px] font-semibold leading-[18px] text-muted">{t(lang, levelKey(m.level))}</span>
                  {track && (
                    <span className={`rounded-sm px-1.5 text-[12px] font-semibold leading-[18px] ${inTrack ? "bg-accent-soft text-accent-ink" : "bg-sunken text-muted"}`}>
                      {t(lang, inTrack ? "in_your_track" : "not_in_track")}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-muted">{m.blurb[lang]}</p>
                {ls.length ? (
                  <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {ls.map((l) => (
                      <LessonCard key={l.id} lesson={l} lang={lang} done={done.includes(l.id)} highlight={next?.id === l.id} dim={skip.has(l.id) && !done.includes(l.id)} />
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 inline-block rounded-md border border-dashed border-line-strong px-3 py-2 text-sm text-muted">{t(lang, "coming_soon")}</p>
                )}
              </li>
            );
          })}
      </ol>
    </div>
  );
}
