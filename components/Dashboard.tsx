"use client";
import Link from "next/link";
import { ArrowRight, Compass, LifeBuoy, Map } from "lucide-react";
import type { Lang, LessonMeta, Module, Track } from "@/lib/types";
import { t, levelKey } from "@/lib/i18n";
import { useHydrated, useStore } from "@/lib/store";
import { etaDays, nextLesson, trackLessons } from "@/lib/path";
import Onboarding from "./Onboarding";
import ProgressBar from "./ProgressBar";
import LessonCard from "./LessonCard";

export default function Dashboard({ lang, lessons, modules, tracks }: { lang: Lang; lessons: LessonMeta[]; modules: Module[]; tracks: Track[] }) {
  const hydrated = useHydrated();
  const { profile, skippedOnboarding, completed, resetProfile } = useStore();

  if (!hydrated) return <div className="h-96" aria-busy="true" />;
  if (!profile && !skippedOnboarding) return <Onboarding lang={lang} tracks={tracks} />;

  const track = tracks.find((tr) => tr.id === profile?.track);
  const mine = trackLessons(lessons, track);
  const next = nextLesson(mine, completed, profile);
  const doneMine = mine.filter((l) => completed.includes(l.id)).length;
  const minutes = profile?.minutesPerDay ?? 20;
  const upcoming = next ? mine.slice(mine.indexOf(next) + 1, mine.indexOf(next) + 4) : [];

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-accent-ink">{t(lang, "tagline")}</p>
        <h1 className="mt-1 text-[28px] font-bold leading-9 sm:text-[40px] sm:leading-[48px]">{t(lang, "db_hello")}</h1>

        {next ? (
          <section aria-labelledby="next-h" className="mt-6 rounded-lg border border-line bg-raised p-5">
            <h2 id="next-h" className="text-[12px] font-semibold uppercase leading-[18px] tracking-wide text-muted">
              {t(lang, "db_next")}
            </h2>
            <p className="mt-2 text-sm text-muted">
              {next.id} · {modules.find((m) => m.id === next.module)?.title[lang]}
            </p>
            <p className="mt-1 text-[22px] font-bold leading-[30px]">{next.title[lang]}</p>
            <Link
              href={`/${lang}/lessons/${next.id}/`}
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-md bg-accent px-5 font-semibold text-on-accent"
            >
              {t(lang, doneMine ? "continue" : "start")} <ArrowRight size={18} aria-hidden />
            </Link>
            <p className="mt-4 text-sm leading-[22px] text-muted">{t(lang, "db_eta", { m: minutes, d: etaDays(mine, completed, minutes) })}</p>
          </section>
        ) : (
          <p className="mt-6 rounded-lg border border-success bg-success-soft p-5">{t(lang, "db_all_done")}</p>
        )}

        {profile?.device === "laptop" && <p className="mt-4 rounded-md bg-info-soft p-3 text-sm leading-[22px]">{t(lang, "db_device_tip")}</p>}
        {profile?.device === "mac" && <p className="mt-4 rounded-md bg-info-soft p-3 text-sm leading-[22px]">{t(lang, "db_mac_tip")}</p>}

        {upcoming.length > 0 && (
          <section className="mt-8">
            <h2 className="text-[18px] font-semibold leading-[26px]">{t(lang, "next_lesson")}</h2>
            <div className="mt-3 grid gap-2">
              {upcoming.map((l) => (
                <LessonCard key={l.id} lesson={l} lang={lang} done={completed.includes(l.id)} />
              ))}
            </div>
          </section>
        )}

        <section className="mt-8">
          <h2 className="text-[18px] font-semibold leading-[26px]">{t(lang, "db_modules")}</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {modules
              .filter((m) => !track || track.modules.includes(m.id))
              .map((m) => {
                const ls = lessons.filter((l) => l.module === m.id);
                const d = ls.filter((l) => completed.includes(l.id)).length;
                return (
                  <Link key={m.id} href={`/${lang}/path/#${m.id}`} className="rounded-lg border border-line bg-raised p-4 hover:border-line-strong">
                    <span className="text-[12px] font-semibold leading-[18px] text-muted">
                      {m.id} · {t(lang, levelKey(m.level))}
                    </span>
                    <span className="mt-1 block font-semibold">{m.title[lang]}</span>
                    {ls.length ? (
                      <>
                        <ProgressBar className="mt-3" value={d} max={ls.length} label={m.title[lang]} />
                        <span className="mt-1 block text-[12px] leading-[18px] text-muted">
                          {d}/{ls.length} {t(lang, "lessons")}
                        </span>
                      </>
                    ) : (
                      <span className="mt-2 inline-block rounded-sm bg-sunken px-1.5 text-[12px] font-semibold leading-[18px] text-muted">{t(lang, "coming_soon")}</span>
                    )}
                  </Link>
                );
              })}
          </div>
        </section>
      </div>

      <aside className="space-y-4">
        <div className="rounded-lg border border-line bg-raised p-4">
          <p className="text-[12px] font-semibold uppercase leading-[18px] tracking-wide text-muted">{t(lang, "db_track")}</p>
          <p className="mt-1 font-semibold">{track ? track.title[lang] : "—"}</p>
          <ProgressBar className="mt-3" value={doneMine} max={mine.length} label={t(lang, "progress")} />
          <p className="mt-1 text-[12px] leading-[18px] text-muted">
            {doneMine}/{mine.length} {t(lang, "lessons_done")}
          </p>
          <button onClick={resetProfile} className="mt-3 text-sm text-link underline">
            {t(lang, "db_edit_profile")}
          </button>
        </div>
        <nav aria-label={t(lang, "db_quick")} className="grid gap-2">
          {[
            { href: `/${lang}/path/`, icon: Map, label: t(lang, "nav_path") },
            { href: `/${lang}/modes/`, icon: Compass, label: t(lang, "nav_modes") },
            { href: `/${lang}/help/`, icon: LifeBuoy, label: t(lang, "nav_help") },
          ].map(({ href, icon: Icon, label }) => (
            <Link key={href} href={href} className="flex items-center gap-3 rounded-md border border-line bg-raised p-3 font-medium hover:border-line-strong">
              <Icon size={18} className="text-accent-ink" aria-hidden /> {label}
            </Link>
          ))}
        </nav>
      </aside>
    </div>
  );
}
