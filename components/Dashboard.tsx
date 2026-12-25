"use client";
import Link from "next/link";
import { ArrowRight, BookOpen, ChevronRight, Clock, ExternalLink, Play, Search, Settings2 } from "lucide-react";
import type { Lang, LessonMeta, Module, NewsItem, Track } from "@/lib/types";
import type { GroupStats, RefGroup } from "@/lib/manual";
import { t, type DictKey } from "@/lib/i18n";
import { HUB_MAIN } from "@/lib/hub";
import { useHydrated, useStore } from "@/lib/store";
import { etaDays, nextLesson, trackLessons } from "@/lib/path";
import Onboarding from "./Onboarding";
import ProgressBar from "./ProgressBar";
import Icon from "./Icon";
import { Ring, SectionTitle } from "./ui";
import { openSearch } from "./SearchDialog";

interface Props {
  lang: Lang;
  lessons: LessonMeta[];
  modules: Module[];
  tracks: Track[];
  groups: RefGroup[];
  stats: GroupStats[];
  catalog: { id: string; icon: string; title: { vi: string; en: string }; count: number }[];
  news: NewsItem[];
  shortcutCount: number;
}

const card = "rounded-lg border border-line bg-raised";
const eyebrow = "text-[12px] font-semibold uppercase leading-[18px] tracking-wide text-muted";

/** Overview: a Buddini-style dashboard covering learning (path, progress) and reference (manual groups, coverage, recent). */
export default function Dashboard({ lang, lessons, modules, tracks, groups, stats, catalog, news, shortcutCount }: Props) {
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
  const upcoming = next ? mine.slice(mine.indexOf(next) + 1, mine.indexOf(next) + 5) : [];
  const statOf = (id: string) => stats.find((s) => s.id === id)!;
  const totalPages = stats.reduce((s, x) => s + x.pages, 0);
  const totalTaught = stats.reduce((s, x) => s + x.taught + x.explained, 0);
  const totalTopics = stats.reduce((s, x) => s + x.topics, 0);
  const totalCatalog = catalog.reduce((n, c) => n + c.count, 0);
  const moduleOf = (id: string) => modules.find((m) => m.id === id);
  const search = () => window.dispatchEvent(new Event(openSearch));

  const headline: DictKey = !profile ? "ov_h_free" : !next ? "ov_h_done" : doneMine === 0 ? "ov_h_welcome" : "ov_h_keep";
  const expKey = profile?.experience === "other3d" ? "other" : profile?.experience === "some" ? "some" : "none";
  const tip = {
    icon: expKey === "other" ? "Repeat" : expKey === "some" ? "Keyboard" : "Sprout",
    title: t(lang, `ov_tip_${expKey}_t` as DictKey),
    text: t(lang, `ov_tip_${expKey}` as DictKey),
    link: [expKey === "some" ? "/shortcuts/" : "/glossary/", t(lang, `ov_tip_${expKey}_l` as DictKey)] as const,
  };
  const expLabel = profile ? t(lang, `ov_who_${expKey}` as DictKey) : null;

  const Hello = refFirst ? "h2" : "h1";

  /* ---------- Hero: continue learning + progress ---------- */
  const hero = (
    <section aria-labelledby="ov-hello" className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className={`${card} relative overflow-hidden p-5 sm:p-6`}>
        <div aria-hidden className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-accent-glow blur-2xl" />
        <p className="relative flex items-center gap-2 text-sm font-semibold text-accent-ink">
          <Icon name="Sprout" size={16} />
          <span className="truncate">{profile ? `${expLabel} · ${track?.title[lang] ?? ""}` : t(lang, "tagline")}</span>
        </p>
        <Hello id="ov-hello" className="relative mt-2 text-[28px] font-extrabold leading-[1.12] tracking-tight sm:text-[36px]" style={{ textWrap: "balance" }}>
          {t(lang, headline)}
        </Hello>
        {next ? (
          <Link href={`/${lang}/lessons/${next.id}/`} className="group relative mt-5 flex items-center gap-4 rounded-lg border border-line bg-surface p-4 hover:border-accent">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-md bg-accent text-on-accent">
              <Play size={20} aria-hidden className="ml-0.5" fill="currentColor" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px] leading-[18px] text-muted">
                {t(lang, doneMine ? "continue" : "ov_next_label")} · {next.id} · {moduleOf(next.module)?.title[lang]} · {t(lang, "ov_min", { n: next.minutes })}
              </span>
              <span className="block font-semibold leading-6 group-hover:text-accent-ink">{next.title[lang]}</span>
            </span>
            <ArrowRight size={20} aria-hidden className="shrink-0 text-muted group-hover:text-accent-ink" />
          </Link>
        ) : (
          <p className="relative mt-5 rounded-lg border border-success bg-success-soft p-4">{t(lang, "db_all_done")}</p>
        )}
        <div className="relative mt-4 flex flex-wrap items-center gap-2 text-[13px]">
          {profile ? (
            <>
              <span className="text-muted">{t(lang, "db_eta", { m: minutes, d: etaDays(mine, completed, minutes) })}</span>
              <Link href={`/${lang}/settings/`} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-3 text-muted hover:border-line-strong hover:text-ink">
                <Settings2 size={14} aria-hidden /> {t(lang, "db_edit_profile")}
              </Link>
            </>
          ) : (
            <button type="button" onClick={resetProfile} className="inline-flex min-h-8 items-center rounded-md border border-line px-3 py-1 text-left text-muted hover:border-line-strong hover:text-ink">
              {t(lang, "ov_learn_start")}
            </button>
          )}
        </div>
      </div>

      <div className={`${card} p-5 sm:p-6`}>
        <div className="flex items-center gap-5">
          <Ring value={doneMine} max={mine.length} label={t(lang, "progress")} />
          <div className="min-w-0">
            <p className="truncate text-sm text-muted">{t(lang, "db_track")} {track ? track.title[lang] : ""}</p>
            <p className="text-2xl font-bold">{t(lang, "ov_lessons_n", { d: doneMine, n: mine.length })}</p>
            <p className="mt-1 flex items-center gap-1 text-[12px] text-muted">
              <Clock size={12} aria-hidden /> {t(lang, "ov_min", { n: mine.filter((l) => !completed.includes(l.id)).reduce((s, l) => s + l.minutes, 0) })}
            </p>
          </div>
        </div>
        <ul className="mt-5 space-y-3">
          {modules
            .filter((m) => (!track || track.modules.includes(m.id)) && lessons.some((l) => l.module === m.id))
            .map((m) => {
              const ls = lessons.filter((l) => l.module === m.id);
              const d = ls.filter((l) => completed.includes(l.id)).length;
              return (
                <li key={m.id}>
                  <Link href={`/${lang}/path/#${m.id}`} className="group block">
                    <span className="mb-1 flex justify-between gap-3 text-[12px]">
                      <span className="truncate text-muted">
                        {m.id}: <span className="text-ink group-hover:text-accent-ink">{m.title[lang]}</span>
                      </span>
                      <span className="font-mono">{d}/{ls.length}</span>
                    </span>
                    <ProgressBar value={d} max={ls.length} label={m.title[lang]} />
                  </Link>
                </li>
              );
            })}
        </ul>
      </div>
    </section>
  );

  /* ---------- Up next + personal tip ---------- */
  const suggest = (
    <section className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <SectionTitle icon="Target" right={<Link href={`/${lang}/path/`} className="shrink-0 text-sm text-accent-ink">{t(lang, "ov_full_path")}</Link>}>
          {t(lang, "ov_upnext")}
        </SectionTitle>
        {upcoming.length ? (
          <ol className="grid gap-2">
            {upcoming.map((l, i) => (
              <li key={l.id}>
                <Link href={`/${lang}/lessons/${l.id}/`} className={`${card} group flex items-center gap-3 p-3 hover:border-accent`}>
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-sunken font-mono text-sm text-accent-ink">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium group-hover:text-accent-ink">{l.title[lang]}</span>
                    <span className="block truncate text-[12px] text-muted">
                      {l.id} · {moduleOf(l.module)?.title[lang]} · {t(lang, "ov_min", { n: l.minutes })}
                    </span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className={`${card} p-4 text-sm text-muted`}>{t(lang, "db_all_done")}</p>
        )}
      </div>
      <div className={`${card} self-start border-accent/40 p-5`}>
        <p className="mb-2 flex items-center gap-2 font-semibold">
          <Icon name={tip.icon} size={20} className="text-accent-ink" /> {tip.title}
        </p>
        <p className="text-sm leading-[22px] text-ink/85">{tip.text}</p>
        {profile?.device === "laptop" && <p className="mt-3 rounded-md bg-info-soft p-3 text-[13px] leading-5">{t(lang, "db_device_tip")}</p>}
        {profile?.device === "mac" && <p className="mt-3 rounded-md bg-info-soft p-3 text-[13px] leading-5">{t(lang, "db_mac_tip")}</p>}
        <Link href={`/${lang}${tip.link[0]}`} className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-accent-ink">
          {tip.link[1]} <ArrowRight size={14} aria-hidden />
        </Link>
      </div>
    </section>
  );

  /* ---------- Explore: the four Hub sections ---------- */
  const explore = (
    <section>
      <SectionTitle icon="Compass">{t(lang, "ov_explore")}</SectionTitle>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {(
          [
            ["path", t(lang, "ov_ex_path", { n: lessons.length })],
            ["topics", t(lang, "ov_ex_topics", { n: totalTopics })],
            ["catalog", t(lang, "ov_ex_catalog", { n: nf(totalCatalog) })],
            ["shortcuts", t(lang, "ov_ex_keys", { n: shortcutCount })],
          ] as const
        ).map(([id, desc]) => {
          const h = HUB_MAIN.find((x) => x.id === id)!;
          return (
          <Link key={h.id} href={`/${lang}${h.path}`} className={`${card} group p-4 hover:border-accent`}>
            <span className="mb-3 grid h-10 w-10 place-items-center rounded-md bg-accent-soft">
              <Icon name={h.icon} size={22} className="text-accent-ink" />
            </span>
            <span className="block font-semibold group-hover:text-accent-ink">{h.label[lang]}</span>
            <span className="mt-1 block text-[12px] leading-[18px] text-muted">{desc}</span>
          </Link>
          );
        })}
      </div>
    </section>
  );

  /* ---------- Reference: search + 9 manual groups + catalog ---------- */
  const reference = (
    <section aria-labelledby="ov-ref">
      <SectionTitle id="ov-ref" icon="Library" right={<Link href={`/${lang}/manual/`} className="shrink-0 text-sm text-accent-ink">{t(lang, "manual_title")} →</Link>}>
        {t(lang, "ov_ref")}
      </SectionTitle>
      <p className="-mt-1 mb-3 text-sm text-muted">{t(lang, "ov_ref_sub")}</p>
      <button type="button" onClick={search} className="mb-4 flex h-12 w-full items-center gap-3 rounded-lg border border-line bg-raised px-4 text-left text-muted hover:border-accent">
        <Search size={18} className="shrink-0 text-accent-ink" aria-hidden />
        <span className="flex-1 truncate">{t(lang, "ov_search")}</span>
        <span className="hidden sm:inline-flex"><span className="kbd !text-[12px]">Ctrl K</span></span>
      </button>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((g) => {
          const s = statOf(g.id);
          return (
            <Link key={g.id} href={s.topics ? `/${lang}/topics/#${g.id}` : `/${lang}/manual/#${g.id}`} className={`${card} group flex gap-3 p-4 hover:border-accent`}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-sunken">
                <Icon name={g.icon} size={20} className="text-accent-ink" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-semibold group-hover:text-accent-ink">{g.title[lang]}</span>
                <span className="mt-0.5 flex-1 text-[13px] leading-5 text-muted">{g.blurb[lang]}</span>
                <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-muted">
                  {s.topics > 0 && <span className="text-link">{s.topics} {t(lang, "ov_topics")}</span>}
                  <span>{nf(s.pages)} {t(lang, "ov_pages")}</span>
                  {s.lessons > 0 && (
                    <span className="flex items-center gap-1 text-accent-ink">
                      <BookOpen size={13} aria-hidden /> {s.lessons} {t(lang, "ov_lessons")}
                    </span>
                  )}
                </span>
              </span>
            </Link>
          );
        })}
      </div>
      <div className={`${card} mt-4 p-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href={`/${lang}/catalog/`} className="flex items-center gap-2 font-semibold hover:text-accent-ink">
            <Icon name="Boxes" size={18} className="text-accent-ink" />
            {t(lang, "cat_title")}
          </Link>
          <span className="text-[12px] text-muted">{t(lang, "cat_entries", { n: nf(totalCatalog) })}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {catalog.map((c) => (
            <Link key={c.id} href={`/${lang}/catalog/${c.id}/`} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-sm hover:border-accent">
              <Icon name={c.icon} size={14} className="text-accent-ink" />
              {c.title[lang]} <span className="font-mono text-[11px] text-muted">{nf(c.count)}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );

  /* ---------- Coverage ---------- */
  const coverage = (
    <section aria-labelledby="ov-cover" className={`${card} p-5 sm:p-6`}>
      <SectionTitle id="ov-cover" icon="Layers" right={<span className="shrink-0 font-mono text-sm text-muted">{nf(totalTaught)}/{nf(totalPages)}</span>}>
        {t(lang, "ov_cover")}
      </SectionTitle>
      <p className="-mt-1 mb-4 max-w-3xl text-sm text-muted">{t(lang, "ov_cover_sub")}</p>
      <ul className="space-y-2.5">
        {groups.map((g) => {
          const s = statOf(g.id);
          const pct = s.pages ? (s.taught / s.pages) * 100 : 0;
          const pctX = s.pages ? (s.explained / s.pages) * 100 : 0;
          return (
            <li key={g.id}>
              <Link href={`/${lang}/manual/#${g.id}`} className="grid grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)_auto] items-center gap-3 text-sm hover:text-accent-ink sm:grid-cols-[12rem_minmax(0,1fr)_6rem]">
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
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-sunken ring-1 ring-line-strong" />{t(lang, "ov_cover_manual")}</span>
        <Link href={`/${lang}/coverage/`} className="ml-auto text-[13px] font-semibold text-accent-ink hover:underline">{t(lang, "ov_cover_link")}</Link>
      </p>
    </section>
  );

  /* ---------- Recent + what's new ---------- */
  const kindLabel = (k: string) => (k === "lesson" ? t(lang, "ov_lessons") : k === "page" ? t(lang, "topics_eyebrow") : "Manual");
  const kindIcon = (k: string) => (k === "lesson" ? "BookOpen" : k === "page" ? "GraduationCap" : "Library");
  const more = (
    <section className="grid gap-6 lg:grid-cols-2">
      {/* min-w-0 keeps long titles truncating inside their column instead of spilling over the next one */}
      <div className="min-w-0">
        <SectionTitle icon="History">{t(lang, "ov_recent")}</SectionTitle>
        {recent.length ? (
          <ul className="grid gap-1.5">
            {recent.slice(0, 6).map((v) => {
              // Manual pages used to open on docs.blender.org; they now open in the in-app reader.
              const r = v.kind === "manual" && v.href.startsWith("http") ? { ...v, href: `/manual/read/?p=${v.id}` } : v;
              const external = r.href.startsWith("http");
              const cls = `${card} flex min-w-0 items-center gap-3 px-3 py-2.5 text-sm hover:border-accent`;
              const body = (
                <>
                  <Icon name={kindIcon(r.kind)} size={16} className="shrink-0 text-muted" />
                  <span className="min-w-0 flex-1 truncate">{r.title}</span>
                  <span className="shrink-0 rounded-sm bg-sunken px-1.5 text-[11px] font-semibold leading-[18px] text-muted">{kindLabel(r.kind)}</span>
                  {external && <ExternalLink size={14} className="shrink-0 text-muted" aria-hidden />}
                </>
              );
              return (
                <li key={r.kind + r.id} className="min-w-0">
                  {external ? <a href={r.href} target="_blank" rel="noopener" className={cls}>{body}</a> : <Link href={`/${lang}${r.href}`} className={cls}>{body}</Link>}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className={`${card} p-4 text-sm text-muted`}>{t(lang, "ov_recent_empty")}</p>
        )}
      </div>
      <div className="min-w-0">
        <SectionTitle icon="Sparkles" right={<Link href={`/${lang}/whats-new/`} className="shrink-0 text-sm text-accent-ink">{t(lang, "ov_all")}</Link>}>
          {t(lang, "ov_new")}
        </SectionTitle>
        <ul className="grid gap-1.5">
          {news.slice(0, 4).map((n, i) => (
            <li key={i}>
              <Link href={`/${lang}/whats-new/`} className={`${card} block px-3 py-2.5 hover:border-accent`}>
                <span className="block text-[12px] text-accent-ink">{t(lang, `nw_area_${n.area}` as DictKey)}</span>
                <span className="block truncate text-sm font-medium">{n.title[lang]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );

  return (
    <div className="space-y-10">
      {refFirst ? (
        <>
          <header>
            <p className="text-sm font-semibold text-accent-ink">{t(lang, "tagline")}</p>
            <h1 className="mt-1 text-[28px] font-extrabold leading-9 tracking-tight sm:text-[36px] sm:leading-[44px]">{t(lang, "ov_hello_ref")}</h1>
          </header>
          {reference}
          {hero}
          {explore}
        </>
      ) : (
        <>
          {hero}
          {suggest}
          {explore}
          {reference}
        </>
      )}
      {coverage}
      {more}
    </div>
  );
}
