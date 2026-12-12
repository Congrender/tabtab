"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import type { Lang } from "@/lib/types";
import { HUB_MAIN, HUB_SUPPORT, type HubItem } from "@/lib/hub";
import { t } from "@/lib/i18n";
import { useHydrated, useStore } from "@/lib/store";
import Icon from "./Icon";
import ProgressBar from "./ProgressBar";
import Logo from "./Logo";

/** Hub sidebar: six fixed sections + Support. `collapsed` shows icons only (desktop). */
export default function Sidebar({ lang, lessonIds, collapsed, onNav }: { lang: Lang; lessonIds: string[]; collapsed: boolean; onNav?: () => void }) {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const completed = useStore((s) => s.completed);
  const toggleNav = useStore((s) => s.toggleNav);
  const done = hydrated ? completed.filter((id) => lessonIds.includes(id)).length : 0;
  const total = lessonIds.length;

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
        <p className={`mb-1 mt-5 text-[11px] font-semibold uppercase tracking-wide text-muted ${collapsed ? "sr-only" : "px-3"}`}>{t(lang, "nav_support")}</p>
        {collapsed && <hr className="mx-2 my-3 border-line" />}
        <ul className="space-y-0.5">{HUB_SUPPORT.map(item)}</ul>
      </nav>
      <div className={`space-y-2 border-t border-line ${collapsed ? "p-2" : "p-3"}`}>
        {!collapsed && (
          <Link href={`/${lang}/path/`} onClick={onNav} className="block rounded-md border border-line bg-raised p-3 hover:border-accent">
            <span className="flex justify-between text-[12px] text-muted">
              <span>{t(lang, "progress")}</span>
              <span className="font-mono text-ink">{done}/{total}</span>
            </span>
            <ProgressBar className="mt-1.5" value={done} max={total} label={t(lang, "progress")} />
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
