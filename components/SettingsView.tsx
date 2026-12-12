"use client";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Compass, Copy, Laptop, Monitor, Moon, Mouse, RotateCcw, Sun } from "lucide-react";
import type { Lang, Track } from "@/lib/types";
import { t, type DictKey } from "@/lib/i18n";
import { DEFAULT_PROFILE, useHydrated, useStore, type Device, type Experience } from "@/lib/store";
import { useTheme, type ThemePref } from "@/lib/theme";
import { trackLessons } from "@/lib/path";
import Icon from "./Icon";

const TIMES = [10, 20, 30, 60];
const pick = (on: boolean) => `rounded-lg border text-left transition-colors ${on ? "border-accent bg-accent-soft" : "border-line bg-raised hover:border-line-strong"}`;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

/** Settings: the same personalisation page as Buddini (language, theme, who you are, path, progress). */
export default function SettingsView({ lang, tracks, lessons }: { lang: Lang; tracks: Track[]; lessons: { id: string; module: string }[] }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const pathname = usePathname();
  const { profile, completed, quiz, updateProfile, importProgress, clearProgress, resetProfile, setLang } = useStore();
  const theme = useTheme();
  const [msg, setMsg] = useState("");
  const [imp, setImp] = useState("");
  if (!hydrated) return <div className="h-96" aria-busy="true" />;
  const p = profile ?? DEFAULT_PROFILE;
  const done = completed.filter((id) => lessons.some((l) => l.id === id)).length;

  const goLang = (l: Lang) => {
    if (l === lang) return;
    setLang(l);
    router.push(pathname.replace(/^\/(vi|en)(?=\/|$)/, `/${l}`));
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify({ completed, quiz }));
      setMsg(t(lang, "set_copied"));
    } catch {
      setMsg(t(lang, "set_copy_fail"));
    }
  };
  const doImport = () => {
    try {
      const o = JSON.parse(imp);
      if (!o || typeof o !== "object") throw new Error();
      importProgress(o);
      setImp("");
      setMsg(t(lang, "set_imported"));
    } catch {
      setMsg(t(lang, "set_bad"));
    }
  };
  const btn = "inline-flex min-h-11 items-center gap-2 rounded-md border border-line px-4 text-sm hover:border-line-strong";

  return (
    <div className="max-w-3xl space-y-8">
      <header>
        <p className="text-sm font-semibold text-accent-ink">{t(lang, "set_eyebrow")}</p>
        <h1 className="mt-1 text-[28px] font-extrabold leading-9 tracking-tight sm:text-[36px] sm:leading-[44px]">{t(lang, "set_title")}</h1>
      </header>

      <Section title={t(lang, "set_lang")}>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ["vi", "Tiếng Việt"],
              ["en", "English"],
            ] as const
          ).map(([v, l]) => (
            <button key={v} lang={v} type="button" aria-pressed={lang === v} onClick={() => goLang(v)} className={`${pick(lang === v)} min-h-[52px] p-3 text-sm font-medium`}>
              {l}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[12px] text-muted">{t(lang, "set_lang_note")}</p>
      </Section>

      <Section title={t(lang, "set_theme")}>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ["dark", Moon, "set_dark"],
              ["light", Sun, "set_light"],
              ["system", Monitor, "set_system"],
            ] as [ThemePref, typeof Moon, DictKey][]
          ).map(([v, I, l]) => {
            const on = theme.pref === v;
            return (
              <button key={v} type="button" aria-pressed={on} onClick={() => theme.set(v)} className={`${pick(on)} flex flex-col items-center gap-2 p-4`}>
                <I size={24} className={on ? "text-accent-ink" : "text-muted"} aria-hidden />
                <span className="text-sm font-medium">{t(lang, l)}</span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section title={t(lang, "set_who")}>
        <div className="grid gap-2" role="radiogroup" aria-label={t(lang, "set_who")}>
          {(
            [
              ["none", "Sprout", "ov_who_none", "set_who_none"],
              ["some", "Repeat", "ov_who_some", "set_who_some"],
              ["other3d", "Shapes", "ov_who_other", "set_who_other"],
            ] as [Experience, string, DictKey, DictKey][]
          ).map(([v, icon, l, d]) => {
            const on = !!profile && p.experience === v;
            return (
              <button key={v} type="button" role="radio" aria-checked={on} onClick={() => updateProfile({ experience: v })} className={`${pick(on)} flex min-h-[60px] items-center gap-3 p-3`}>
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-md ${on ? "bg-accent text-on-accent" : "bg-sunken text-muted"}`}>
                  <Icon name={icon} size={20} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{t(lang, l)}</span>
                  <span className="block text-[12px] leading-[18px] text-muted">{t(lang, d)}</span>
                </span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section title={t(lang, "set_track")}>
        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={t(lang, "set_track")}>
          {tracks.map((tr) => {
            const on = !!profile && p.track === tr.id;
            const n = trackLessons(lessons, tr).length;
            return (
              <button key={tr.id} type="button" role="radio" aria-checked={on} onClick={() => updateProfile({ track: tr.id })} className={`${pick(on)} flex items-start gap-3 p-3`}>
                <Icon name="Route" size={20} className={`mt-0.5 shrink-0 ${on ? "text-accent-ink" : "text-muted"}`} />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{tr.title[lang]}</span>
                  <span className="block text-[12px] leading-[18px] text-muted">{tr.desc[lang]}</span>
                  <span className="mt-1 block font-mono text-[11px] text-muted">{n} {t(lang, "ov_lessons")}</span>
                </span>
              </button>
            );
          })}
        </div>
      </Section>

      <div className="grid gap-8 sm:grid-cols-2">
        <Section title={t(lang, "set_time")}>
          <div className="grid grid-cols-4 gap-2">
            {TIMES.map((m) => {
              const on = !!profile && p.minutesPerDay === m;
              return (
                <button key={m} type="button" aria-pressed={on} onClick={() => updateProfile({ minutesPerDay: m })} className={`${pick(on)} min-h-[52px] p-2 !text-center text-sm font-medium`}>
                  {t(lang, "ov_min", { n: m })}
                </button>
              );
            })}
          </div>
        </Section>
        <Section title={t(lang, "set_device")}>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ["mouse", Mouse, "ob_dev_mouse"],
                ["laptop", Laptop, "ob_dev_laptop"],
                ["mac", Monitor, "ob_dev_mac"],
              ] as [Device, typeof Mouse, DictKey][]
            ).map(([v, I, l]) => {
              const on = !!profile && p.device === v;
              return (
                <button key={v} type="button" aria-pressed={on} title={t(lang, l)} onClick={() => updateProfile({ device: v })} className={`${pick(on)} flex min-h-[52px] flex-col items-center justify-center gap-1 p-2 text-center`}>
                  <I size={18} className={on ? "text-accent-ink" : "text-muted"} aria-hidden />
                  <span className="text-[12px] leading-4">{v === "mouse" ? t(lang, "set_dev_mouse") : v === "laptop" ? "Laptop" : "Mac"}</span>
                </button>
              );
            })}
          </div>
        </Section>
      </div>

      <Section title={t(lang, "set_progress")}>
        <div className="space-y-4 rounded-lg border border-line bg-raised p-5">
          <p className="text-sm text-muted">{t(lang, "set_progress_sub", { d: done, n: lessons.length })}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={copy} className={btn}>
              <Copy size={16} aria-hidden /> {t(lang, "set_copy")}
            </button>
            <button
              type="button"
              onClick={() => {
                resetProfile();
                router.push(`/${lang}/`);
              }}
              className={btn}
            >
              <Compass size={16} aria-hidden /> {t(lang, "set_reopen")}
            </button>
            <button
              type="button"
              onClick={() => {
                clearProgress();
                setMsg(t(lang, "set_cleared"));
              }}
              className={`${btn} border-danger/50 text-danger hover:border-danger`}
            >
              <RotateCcw size={16} aria-hidden /> {t(lang, "set_clear")}
            </button>
          </div>
          <div className="flex gap-2">
            <input
              value={imp}
              onChange={(e) => setImp(e.target.value)}
              placeholder={t(lang, "set_import_ph")}
              aria-label={t(lang, "set_import_ph")}
              className="h-11 min-w-0 flex-1 rounded-md border border-line bg-sunken px-3 text-sm outline-none focus:border-accent"
            />
            <button type="button" onClick={doImport} disabled={!imp} className="min-h-11 rounded-md bg-accent px-4 text-sm font-semibold text-on-accent disabled:opacity-40">
              {t(lang, "set_import")}
            </button>
          </div>
          {msg && (
            <p className="text-sm text-accent-ink" role="status">
              {msg}
            </p>
          )}
        </div>
      </Section>
    </div>
  );
}
