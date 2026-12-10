"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Moon, Search, Sun, Languages } from "lucide-react";
import type { Lang, SearchDoc } from "@/lib/types";
import { t } from "@/lib/i18n";
import { useHydrated, useStore } from "@/lib/store";
import SearchDialog from "./SearchDialog";
import ProgressBar from "./ProgressBar";

interface Props {
  lang: Lang;
  docs: SearchDoc[];
  kinds: Record<SearchDoc["kind"], string>;
  totalLessons: number;
  lessonIds: string[];
}

export default function Header({ lang, docs, kinds, totalLessons, lessonIds }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useHydrated();
  const completed = useStore((s) => s.completed);
  const setLang = useStore((s) => s.setLang);
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(true);

  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("tabtab-theme", next ? "dark" : "light");
    } catch {}
    setDark(next);
  };

  const other: Lang = lang === "vi" ? "en" : "vi";
  const switchLang = () => {
    setLang(other);
    router.push(pathname.replace(/^\/(vi|en)(?=\/|$)/, `/${other}`) + (typeof window !== "undefined" ? window.location.hash : ""));
  };

  const done = hydrated ? completed.filter((id) => lessonIds.includes(id)).length : 0;
  const nav = [
    { href: `/${lang}/`, label: t(lang, "nav_home") },
    { href: `/${lang}/path/`, label: t(lang, "nav_path") },
    { href: `/${lang}/modes/`, label: t(lang, "nav_modes") },
    { href: `/${lang}/help/`, label: t(lang, "nav_help") },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link href={`/${lang}/`} className="flex shrink-0 items-center gap-2 font-bold" aria-label="TabTab">
          <span className="kbd kbd-accent !h-7 !text-[13px]">Tab</span>
          <span className="hidden text-lg sm:inline">TabTab</span>
        </Link>
        <nav aria-label="Main" className="ml-2 hidden items-center gap-1 md:flex">
          {nav.map((n) => {
            const active = n.href === `/${lang}/` ? pathname === n.href || pathname === `/${lang}` : pathname.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${active ? "bg-accent-soft text-accent-ink" : "text-muted hover:bg-hover hover:text-ink"}`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => setOpen(true)}
            className="flex h-9 items-center gap-2 rounded-md border border-line bg-raised px-3 text-sm text-muted hover:border-line-strong"
            aria-label={t(lang, "search")}
          >
            <Search size={16} aria-hidden />
            <span className="hidden lg:inline">{t(lang, "search")}</span>
            <span className="hidden font-mono text-xs sm:inline">Ctrl K</span>
          </button>
          <div className="hidden w-28 flex-col gap-1 sm:flex" title={`${done}/${totalLessons} ${t(lang, "lessons_done")}`}>
            <span className="text-[12px] font-semibold leading-[18px] text-muted">
              {done}/{totalLessons} {t(lang, "lessons_done")}
            </span>
            <ProgressBar value={done} max={totalLessons} label={t(lang, "progress")} />
          </div>
          <button onClick={switchLang} className="flex h-9 items-center gap-1 rounded-md px-2 text-sm font-semibold text-muted hover:bg-hover hover:text-ink" aria-label={t(lang, "lang_switch")}>
            <Languages size={16} aria-hidden />
            {other.toUpperCase()}
          </button>
          <button onClick={toggleTheme} className="grid h-9 w-9 place-items-center rounded-md text-muted hover:bg-hover hover:text-ink" aria-label={t(lang, dark ? "theme_dark" : "theme_light")}>
            {dark ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
          </button>
        </div>
      </div>
      <nav aria-label="Main mobile" className="flex gap-1 overflow-x-auto border-t border-line px-4 py-1 md:hidden">
        {nav.map((n) => (
          <Link key={n.href} href={n.href} className="shrink-0 rounded-md px-3 py-1 text-sm text-muted hover:bg-hover">
            {n.label}
          </Link>
        ))}
      </nav>
      {open && <SearchDialog lang={lang} docs={docs} kinds={kinds} onClose={() => setOpen(false)} />}
    </header>
  );
}
