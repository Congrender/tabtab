"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen, Settings } from "lucide-react";
import type { Lang, Track } from "@/lib/types";
import { HUB_MAIN, HUB_PROJECT, HUB_SUPPORT, type HubItem } from "@/lib/hub";
import { t } from "@/lib/i18n";
import { useHydrated, useStore } from "@/lib/store";
import { trackLessons } from "@/lib/path";
import Icon from "./Icon";
import ProgressBar from "./ProgressBar";
import Logo from "./Logo";

/** Hub sidebar: six fixed sections + Support. `collapsed` shows icons only (desktop). */
export type SidebarLesson = { id: string; module: string };
const WHO = { none: ["Sprout", "ov_who_none"], some: ["Repeat", "ov_who_some"], other3d: ["Shapes", "ov_who_other"] } as const;

export default function Sidebar({ lang, lessons, tracks, collapsed, onNav }: { lang: Lang; lessons: SidebarLesson[]; tracks: Track[]; collapsed: boolean; onNav?: () => void }) {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const completed = useStore((s) => s.completed);
  const profile = useStore((s) => s.profile);
  const toggleNav = useStore((s) => s.toggleNav);
  const track = hydrated ? tracks.find((x) => x.id === profile?.track) : undefined;
  const mine = trackLessons(lessons, track);
  const done = hydrated ? mine.filter((l) => completed.includes(l.id)).length : 0;
  const pct = mine.length ? Math.round((done / mine.length) * 100) : 0;
  const who = hydrated && profile ? WHO[profile.experience] : null;
  const onSettings = /^\/(vi|en)\/settings/.test(pathname);

  const item = (n: HubItem) => {
    const href = `/${lang}${n.path}`;
    const rest = pathname.replace(/^\/(vi|en)/, "") || "/";
    const active = n.path === "/" ? rest === "/" : rest.startsWith(n.path) || (n.match ?? []).some((m) => rest.startsWith(m));
    const label = n.label[lang];
    const base = `flex min-h-11 items-center gap-3 rounded-md text-[15px] transition-colors ${collapsed ? "justify-center px-0" : "px-3"}`;
    if (!n.ready)
      return (
        <li key={n.id}>
          <span className={`${base} cursor-default text-muted opacity-70`} title={collapsed ? `${label} · ${t(lang, "coming_soon")}` : undefined} aria-disabled="true">
            <Icon name={n.icon} size={20} className="shrink-0" />
            {collapsed ? <span className="sr-only">{label}</span> : (
              <>
                <span className="flex-1 truncate">{label}</span>
                <span className="rounded-sm bg-sunken px-1.5 text-[11px] font-semibold leading-[18px]">{t(lang, "coming_soon")}</span>
              </>
            )}
          </span>
        </li>
      );
    return (
      <li key={n.id}>
        <Link
          href={href}
          onClick={onNav}
          aria-current={active ? "page" : undefined}
          title={collapsed ? label : undefined}
          className={`${base} ${active ? "bg-accent-soft font-semibold text-ink" : "text-ink/80 hover:bg-hover hover:text-ink"}`}
        >
          <Icon name={n.icon} size={20} className={`shrink-0 ${active ? "text-accent-ink" : "text-muted"}`} />
          {collapsed ? <span className="sr-only">{label}</span> : <span className="truncate">{label}</span>}
        </Link>
      </li>
    );
  };

  return (
    <div className="flex h-full flex-col">
      <Link href={`/${lang}/`} onClick={onNav} className={`flex h-16 shrink-0 items-center gap-2.5 border-b border-line ${collapsed ? "justify-center" : "px-4"}`} aria-label="TabTab">
        <Logo size={40} />
        {!collapsed && (
          <span className="leading-tight">
            <span className="block text-[17px] font-extrabold tracking-tight">TabTab</span>
            <span className="block text-[11px] font-medium leading-snug text-muted">{t(lang, "tagline")}</span>
          </span>
        )}
      </Link>
      <nav aria-label="Main" className={`thin flex-1 overflow-y-auto ${collapsed ? "p-2" : "p-3"}`}>
        <ul className="space-y-0.5">{HUB_MAIN.map(item)}</ul>
        {([["nav_project", HUB_PROJECT], ["nav_support", HUB_SUPPORT]] as const).map(([title, items]) => (
          <div key={title}>
            <p className={`mb-1 mt-5 text-[11px] font-semibold uppercase tracking-wide text-muted ${collapsed ? "sr-only" : "px-3"}`}>{t(lang, title)}</p>
            {collapsed && <hr className="mx-2 my-3 border-line" />}
            <ul className="space-y-0.5">{items.map(item)}</ul>
          </div>
        ))}
      </nav>
      <div className={`space-y-2 border-t border-line ${collapsed ? "p-2" : "p-3"}`}>
        {collapsed ? (
          <Link
            href={`/${lang}/settings/`}
            onClick={onNav}
            title={`${t(lang, "set_eyebrow")} · ${track ? track.title[lang] : t(lang, "set_all_lessons")} ${pct}%`}
            aria-current={onSettings ? "page" : undefined}
            className={`flex min-h-11 items-center justify-center rounded-md ${onSettings ? "bg-accent-soft text-accent-ink" : "text-muted hover:bg-hover hover:text-ink"}`}
          >
            <Settings size={20} aria-hidden />
            <span className="sr-only">{t(lang, "set_eyebrow")}</span>
          </Link>
        ) : (
          <Link
            href={`/${lang}/settings/`}
            onClick={onNav}
            aria-current={onSettings ? "page" : undefined}
            className={`block rounded-md border bg-raised p-3 hover:border-accent ${onSettings ? "border-accent" : "border-line"}`}
          >
            <span className="mb-1.5 flex items-center justify-between gap-2 text-[12px] text-muted">
              <span className="truncate">
                {t(lang, "db_track")}: <b className="text-ink">{track ? track.title[lang] : t(lang, "set_all_lessons")}</b>
              </span>
              <span className="font-mono text-ink">{pct}%</span>
            </span>
            <ProgressBar value={done} max={mine.length} label={t(lang, "progress")} />
            <span className="mt-2.5 flex items-center gap-2 text-[12px] text-muted">
              <Icon name={who ? who[0] : "Compass"} size={14} className="shrink-0 text-accent-ink" />
              <span className="truncate">{who ? t(lang, who[1]) : t(lang, "set_personalise")}</span>
              <Settings size={14} className="ml-auto shrink-0" aria-hidden />
            </span>
          </Link>
        )}
        {!onNav && (
          <button
            type="button"
            onClick={toggleNav}
            className={`flex min-h-10 w-full items-center gap-3 rounded-md text-sm text-muted hover:bg-hover hover:text-ink ${collapsed ? "justify-center" : "px-3"}`}
            aria-label={t(lang, collapsed ? "nav_expand" : "nav_collapse")}
            title={collapsed ? t(lang, "nav_expand") : undefined}
          >
            {collapsed ? <PanelLeftOpen size={20} aria-hidden /> : <PanelLeftClose size={20} aria-hidden />}
            {!collapsed && t(lang, "nav_collapse")}
          </button>
        )}
      </div>
    </div>
  );
}
