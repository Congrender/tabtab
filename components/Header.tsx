"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Languages, Menu, Moon, Search, Sun, X } from "lucide-react";
import type { Lang, SearchDoc, Track } from "@/lib/types";
import { t } from "@/lib/i18n";
import { useHydrated, useStore } from "@/lib/store";
import { useTheme } from "@/lib/theme";
import { FeedbackDialog, FeedbackFooterButton, FeedbackIconButton } from "@/hub/Feedback";
import HubFrame from "./HubFrame";
import SearchDialog, { openSearch } from "./SearchDialog";
import Sidebar, { type SidebarLesson } from "./Sidebar";

interface Props {
  lang: Lang;
  kinds: Record<SearchDoc["kind"], string>;
  lessons: SidebarLesson[];
  tracks: Track[];
  children: React.ReactNode;
  footer: React.ReactNode;
}

/** Hub shell: left sidebar (collapsible to icons), top bar with search, language and theme. */
export default function Header({ lang, kinds, lessons, tracks, children, footer }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useHydrated();
  const storedCollapsed = useStore((s) => s.navCollapsed);
  const setLang = useStore((s) => s.setLang);
  const collapsed = hydrated && storedCollapsed;
  const [open, setOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const { dark, toggle: toggleTheme } = useTheme();

  useEffect(() => setDrawer(false), [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(openSearch, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(openSearch, onOpen);
    };
  }, []);

  const other: Lang = lang === "vi" ? "en" : "vi";
  const switchLang = () => {
    setLang(other);
    router.push(pathname.replace(/^\/(vi|en)(?=\/|$)/, `/${other}`) + (typeof window !== "undefined" ? window.location.hash : ""));
  };

  return (
    <HubFrame lang={lang}>
      <div className={`min-h-dvh lg:grid ${collapsed ? "lg:grid-cols-[72px_minmax(0,1fr)]" : "lg:grid-cols-[264px_minmax(0,1fr)]"}`}>
        <div className="hidden border-r border-line bg-side lg:block">
          <aside className="sticky top-0 h-dvh">
            <Sidebar lang={lang} lessons={lessons} tracks={tracks} collapsed={collapsed} />
          </aside>
        </div>
        {drawer && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="fade-in h-full w-[280px] max-w-[85vw] border-r border-line bg-side">
              <Sidebar lang={lang} lessons={lessons} tracks={tracks} collapsed={false} onNav={() => setDrawer(false)} />
            </div>
            <button className="flex-1 bg-black/60" aria-label={t(lang, "nav_close")} onClick={() => setDrawer(false)}>
              <X className="ml-auto mr-4 mt-4 text-white" aria-hidden />
            </button>
          </div>
        )}
        <div className="flex min-w-0 flex-col">
          <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur">
            <div className="mx-auto flex h-16 max-w-[1180px] items-center gap-2 px-4 sm:gap-3 sm:px-6">
              <button className="-ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-md hover:bg-raised lg:hidden" onClick={() => setDrawer(true)} aria-label={t(lang, "nav_open")}>
                <Menu size={20} aria-hidden />
              </button>
              <button
                onClick={() => setOpen(true)}
                className="flex h-11 min-w-0 max-w-xl flex-1 items-center gap-3 rounded-md border border-line bg-raised px-4 text-sm text-muted hover:border-line-strong"
                aria-label={t(lang, "search")}
              >
                <Search size={16} aria-hidden />
                <span className="flex-1 truncate text-left">{t(lang, "search")}</span>
                <span className="hidden sm:inline-flex"><span className="kbd !text-[12px]">Ctrl K</span></span>
              </button>
              <div className="ml-auto flex shrink-0 items-center gap-2">
                <FeedbackIconButton />
                <button onClick={switchLang} className="flex h-11 items-center gap-1.5 rounded-md border border-line bg-raised px-3 text-sm font-semibold hover:border-accent" aria-label={t(lang, "lang_switch")}>
                  <Languages size={16} className="hidden text-accent-ink sm:block" aria-hidden />
                  {other.toUpperCase()}
                </button>
                <button onClick={toggleTheme} className="grid h-11 w-11 place-items-center rounded-md border border-line bg-raised text-accent-ink hover:border-accent" aria-label={t(lang, dark ? "theme_dark" : "theme_light")}>
                  {dark ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
                </button>
              </div>
            </div>
          </header>
          <main id="main" key={pathname} className="fade-in mx-auto w-full max-w-[1180px] flex-1 px-4 pb-16 pt-8 sm:px-6">
            {children}
            <div className="mt-16 border-t border-line pt-6"><FeedbackFooterButton /></div>
          </main>
          {footer}
        </div>
        {open && <SearchDialog lang={lang} kinds={kinds} onClose={() => setOpen(false)} />}
        <FeedbackDialog />
      </div>
    </HubFrame>
  );
}
