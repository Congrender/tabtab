"use client";
import Link from "next/link";
import { ArrowRight, BookOpen, ExternalLink, History, Search } from "lucide-react";
import type { Lang, LessonMeta, Module, Track } from "@/lib/types";
import type { GroupStats, RefGroup } from "@/lib/manual";
import { HUB_SUPPORT } from "@/lib/hub";
import { t } from "@/lib/i18n";
import { useHydrated, useStore } from "@/lib/store";
import { etaDays, nextLesson, trackLessons } from "@/lib/path";
import Onboarding from "./Onboarding";
import ProgressBar from "./ProgressBar";
import LessonCard from "./LessonCard";
import Icon from "./Icon";
import { openSearch } from "./SearchDialog";

interface Props {
  lang: Lang;
  lessons: LessonMeta[];
  modules: Module[];
  tracks: Track[];
  groups: RefGroup[];
  stats: GroupStats[];
  catalog: { id: string; icon: string; title: { vi: string; en: string }; count: number }[];
}

const H2 = ({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) => (
  <div className="mb-3 flex items-end justify-between gap-3">
    <h2 className="text-[18px] font-semibold leading-[26px]">{children}</h2>
    {right}
  </div>
);

/** Overview: one page that covers both learning (path, progress) and reference (manual groups, coverage, recent). */
export default function Dashboard({ lang, lessons, modules, tracks, groups, stats, catalog }: Props) {
  const hydrated = useHydrated();
  const { profile, skippedOnboarding, refFirst, completed, recent, resetProfile } = useStore();

  if (!hydrated) return <div className="h-96" aria-busy="true" />;
  if (!profile && !skippedOnboarding) return <Onboarding lang={lang} tracks={tracks} />;

  const nf = (n: number) => n.toLocaleString(lang === "vi" ? "vi-VN" : "en-US");
  const track = tracks.find((tr) => tr.id === profile?.track);
  const mine = trackLessons(lessons, track);
  const next = nextLesson(mine, completed, profile);
  const doneMine = mine.filter((l) => completed.includes(l.id)).length;
  const minutes = profile?.minutesPerDay ?? 20;
  const upcoming = next ? mine.slice(mine.indexOf(next) + 1, mine.indexOf(next) + 3) : [];
  const statOf = (id: string) => stats.find((s) => s.id === id)!;
  const totalPages = stats.reduce((s, x) => s + x.pages, 0);
  const totalTaught = stats.reduce((s, x) => s + x.taught + x.explained, 0);

  const learn = (
    <section aria-labelledby="ov-learn" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">
        <h2 id="ov-learn" className="sr-only">{t(lang, "ov_learn")}</h2>
        {next ? (
          <div className="rounded-lg border border-line bg-raised p-5">
            <p className="text-[12px] font-semibold uppercase leading-[18px] tracking-wide text-muted">{t(lang, "db_next")}</p>
            <p className="mt-2 text-sm text-muted">
              {next.id} · {modules.find((m) => m.id === next.module)?.title[lang]}
            </p>
            <p className="mt-1 text-[22px] font-bold leading-[30px]">{next.title[lang]}</p>
            <Link href={`/${lang}/lessons/${next.id}/`} className="mt-4 inline-flex h-10 items-center gap-2 rounded-md bg-accent px-5 font-semibold text-on-accent">
              {t(lang, doneMine ? "continue" : "start")} <ArrowRight size={18} aria-hidden />
            </Link>
            <p className="mt-4 text-sm leading-[22px] text-muted">{t(lang, "db_eta", { m: minutes, d: etaDays(mine, completed, minutes) })}</p>
          </div>
        ) : (
          <p className="rounded-lg border border-success bg-success-soft p-5">{t(lang, "db_all_done")}</p>
        )}
        {!profile && (
          <button type="button" onClick={resetProfile} className="mt-3 text-sm text-link underline">
            {t(lang, "ov_learn_start")}
          </button>
        )}
        {profile?.device === "laptop" && <p className="mt-4 rounded-md bg-info-soft p-3 text-sm leading-[22px]">{t(lang, "db_device_tip")}</p>}
        {profile?.device === "mac" && <p className="mt-4 rounded-md bg-info-soft p-3 text-sm leading-[22px]">{t(lang, "db_mac_tip")}</p>}
        {upcoming.length > 0 && (
          <div className="mt-4 grid gap-2">
            {upcoming.map((l) => (
              <LessonCard key={l.id} lesson={l} lang={lang} done={completed.includes(l.id)} />
            ))}
          </div>
        )}
      </div>

      <div className="rounded-lg border border-line bg-raised p-4">
        <p className="text-[12px] font-semibold uppercase leading-[18px] tracking-wide text-muted">{t(lang, "db_track")}</p>
        <p className="mt-1 font-semibold">{track ? track.title[lang] : "—"}</p>
        <ProgressBar className="mt-3" value={doneMine} max={mine.length} label={t(lang, "progress")} />
        <p className="mt-1 text-[12px] leading-[18px] text-muted">
          {doneMine}/{mine.length} {t(lang, "lessons_done")}
        </p>
        <p className="mt-4 text-[12px] font-semibold uppercase leading-[18px] tracking-wide text-muted">{t(lang, "ov_modules")}</p>
        <ul className="mt-2 space-y-2">
          {modules
            .filter((m) => (!track || track.modules.includes(m.id)) && lessons.some((l) => l.module === m.id))
            .map((m) => {
              const ls = lessons.filter((l) => l.module === m.id);
              const d = ls.filter((l) => completed.includes(l.id)).length;
              return (
                <li key={m.id}>
                  <Link href={`/${lang}/path/#${m.id}`} className="block hover:text-accent-ink">
                    <span className="flex justify-between text-[13px]">
                      <span className="truncate">{m.id} · {m.title[lang]}</span>
                      <span className="font-mono text-muted">{d}/{ls.length}</span>
                    </span>
                    <ProgressBar className="mt-1" value={d} max={ls.length} label={m.title[lang]} />
                  </Link>
                </li>
              );
            })}
        </ul>
        {profile && (
          <button onClick={resetProfile} className="mt-4 text-sm text-link underline">
            {t(lang, "db_edit_profile")}
          </button>
        )}
      </div>
    </section>
  );

  const reference = (
    <section aria-labelledby="ov-ref">
      <H2 right={<Link href={`/${lang}/manual/`} className="text-sm text-link">{t(lang, "manual_title")} →</Link>}>
        <span id="ov-ref">{t(lang, "ov_ref")}</span>
      </H2>
      <p className="-mt-2 mb-3 text-sm text-muted">{t(lang, "ov_ref_sub")}</p>
      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event(openSearch))}
        className="mb-4 flex h-12 w-full items-center gap-3 rounded-lg border border-line bg-raised px-4 text-left text-muted hover:border-line-strong"
      >
        <Search size={18} aria-hidden />
        <span className="flex-1 truncate">{t(lang, "ov_search")}</span>
        <span className="hidden font-mono text-xs sm:inline">Ctrl K</span>
      </button>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((g) => {
          const s = statOf(g.id);
          return (
            <Link key={g.id} href={s.topics ? `/${lang}/topics/#${g.id}` : `/${lang}/manual/#${g.id}`} className="group flex flex-col rounded-lg border border-line bg-raised p-4 hover:border-line-strong">
              <span className="flex items-center gap-2 font-semibold group-hover:text-accent-ink">
                <Icon name={g.icon} size={18} className="shrink-0 text-accent-ink" />
                {g.title[lang]}
              </span>
              <span className="mt-1 flex-1 text-sm leading-[22px] text-muted">{g.blurb[lang]}</span>
              <span className="mt-3 flex flex-wrap gap-x-3 text-[12px] text-muted">
                {s.topics > 0 && <span className="text-link">{s.topics} {t(lang, "ov_topics")}</span>}
                <span>{nf(s.pages)} {t(lang, "ov_pages")}</span>
                {s.lessons > 0 && (
                  <span className="flex items-center gap-1 text-accent-ink">
                    <BookOpen size={13} aria-hidden /> {s.lessons} {t(lang, "ov_lessons")}
                  </span>
                )}
              </span>
            </Link>
          );
        })}
      </div>
      <div className="mt-4 rounded-lg border border-line bg-raised p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href={`/${lang}/catalog/`} className="flex items-center gap-2 font-semibold hover:text-accent-ink">
            <Icon name="Boxes" size={18} className="text-accent-ink" />
            {t(lang, "cat_title")}
          </Link>
          <span className="text-[12px] text-muted">{t(lang, "cat_entries", { n: nf(catalog.reduce((n, c) => n + c.count, 0)) })}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {catalog.map((c) => (
            <Link key={c.id} href={`/${lang}/catalog/${c.id}/`} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line px-3 text-sm text-muted hover:border-line-strong hover:text-ink">
              <Icon name={c.icon} size={14} className="text-accent-ink" />
              {c.title[lang]} <span className="text-[12px] opacity-70">{nf(c.count)}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );

  const coverage = (
    <section aria-labelledby="ov-cover" className="rounded-lg border border-line bg-raised p-5">
      <H2 right={<span className="font-mono text-sm text-muted">{nf(totalTaught)}/{nf(totalPages)}</span>}>
        <span id="ov-cover">{t(lang, "ov_cover")}</span>
      </H2>
      <p className="-mt-2 mb-4 max-w-3xl text-sm text-muted">{t(lang, "ov_cover_sub")}</p>
      <ul className="space-y-2.5">
        {groups.map((g) => {
          const s = statOf(g.id);
          const pct = s.pages ? (s.taught / s.pages) * 100 : 0;
          const pctX = s.pages ? (s.explained / s.pages) * 100 : 0;
          return (
            <li key={g.id}>
              <Link href={`/${lang}/manual/#${g.id}`} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm hover:text-accent-ink sm:grid-cols-[12rem_1fr_6rem]">
                <span className="truncate">{g.title[lang]}</span>
                <span className="flex h-2.5 overflow-hidden rounded-full bg-sunken" role="img" aria-label={`${s.taught} + ${s.explained} / ${s.pages}`}>
                  <span className="block h-full bg-accent" style={{ width: `${Math.max(pct, s.taught ? 1.5 : 0)}%` }} />
                  <span className="block h-full bg-select" style={{ width: `${Math.max(pctX, s.explained ? 1.5 : 0)}%` }} />
                </span>
                <span className="text-right font-mono text-[12px] text-muted">
                  {nf(s.taught + s.explained)}/{nf(s.pages)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 flex flex-wrap gap-4 text-[12px] text-muted">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-accent" />{t(lang, "ov_cover_taught")}</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-select" />{t(lang, "ov_cover_explained")}</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-sunken ring-1 ring-line" />{t(lang, "ov_cover_manual")}</span>
      </p>
    </section>
  );

  const more = (
    <section className="grid gap-6 lg:grid-cols-2">
      <div>
        <H2>
          <span className="flex items-center gap-2"><History size={18} className="text-accent-ink" aria-hidden />{t(lang, "ov_recent")}</span>
        </H2>
        {recent.length ? (
          <ul className="grid gap-1.5">
            {recent.slice(0, 6).map((v) => {
              // Manual pages used to open on docs.blender.org; they now open in the in-app reader.
              const r = v.kind === "manual" && v.href.startsWith("http") ? { ...v, href: `/manual/read/?p=${v.id}` } : v;
              const external = r.href.startsWith("http");
              const cls = "flex items-center gap-3 rounded-md border border-line bg-raised px-3 py-2.5 text-sm hover:border-line-strong";
              const body = (
                <>
                  <span className="rounded-sm bg-sunken px-1.5 text-[11px] font-semibold leading-[18px] text-muted">{r.kind === "lesson" ? t(lang, "ov_lessons") : r.kind === "page" ? t(lang, "topics_eyebrow") : "Manual"}</span>
                  <span className="flex-1 truncate">{r.title}</span>
                  {external && <ExternalLink size={14} className="text-muted" aria-hidden />}
                </>
              );
              return (
                <li key={r.kind + r.id}>
                  {external ? <a href={r.href} target="_blank" rel="noopener" className={cls}>{body}</a> : <Link href={`/${lang}${r.href}`} className={cls}>{body}</Link>}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-md border border-line bg-raised p-4 text-sm text-muted">{t(lang, "ov_recent_empty")}</p>
        )}
      </div>
      <div>
        <H2>{t(lang, "ov_more")}</H2>
        <div className="grid gap-2">
          {HUB_SUPPORT.filter((n) => n.ready).map((n) => (
            <Link key={n.id} href={`/${lang}${n.path}`} className="flex items-center gap-3 rounded-md border border-line bg-raised p-3 font-medium hover:border-line-strong">
              <Icon name={n.icon} size={18} className="text-accent-ink" /> {n.label[lang]}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );

  return (
    <div className="space-y-10">
      <header>
        <p className="text-sm font-semibold text-accent-ink">{t(lang, "tagline")}</p>
        <h1 className="mt-1 text-[28px] font-bold leading-9 sm:text-[36px] sm:leading-[44px]">{t(lang, refFirst ? "ov_hello_ref" : "db_hello")}</h1>
      </header>
      {refFirst ? reference : learn}
      {refFirst ? learn : reference}
      {coverage}
      {more}
    </div>
  );
}
