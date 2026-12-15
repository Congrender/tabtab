"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpenText, Keyboard, RotateCcw, Zap } from "lucide-react";
import type { Lang, Shortcut, ShortcutCtx } from "@/lib/types";
import { t, type DictKey } from "@/lib/i18n";
import { readerHref } from "@/lib/manual-shared";
import KeyPhrase from "./KeyPhrase";
import { today, useHydrated, useStore } from "@/lib/store";

const CTXS: ShortcutCtx[] = ["general", "viewport", "object", "edit", "sculpt", "anim", "node"];
const ctxLabel = (lang: Lang, c: ShortcutCtx) => t(lang, `sc_ctx_${c}` as DictKey);

/** Physical layout drawn on screen. Labels match the tokens used in content/shortcuts.json. */
const MAIN: string[][] = [
  ["Esc", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12"],
  ["`", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "=", "Backspace"],
  ["Tab", "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "[", "]"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L", ";", "'"],
  ["Shift", "Z", "X", "C", "V", "B", "N", "M", ",", ".", "/"],
  ["Ctrl", "Alt", "Space"],
];
const NAV: string[][] = [["Home", "PageUp"], ["Delete", "PageDown"], ["", "↑"], ["←", "↓", "→"]];
const PAD: string[][] = [["Numpad 7", "Numpad 8", "Numpad 9"], ["Numpad 4", "Numpad 5", "Numpad 6"], ["Numpad 1", "Numpad 2", "Numpad 3"], ["Numpad 0", "Numpad .", "Numpad +"]];
const MOUSE = ["LMB", "MMB", "RMB"];
const MODS = new Set(["Shift", "Ctrl", "Alt"]);

const combos = (s: Shortcut) => s.keys.split(" / ").map((c) => c.split(" + ").map((k) => k.trim()));
/** the key a combo "lands on": last non-modifier token, or the modifier itself for "Shift" alone */
const baseOf = (combo: string[]) => [...combo].reverse().find((k) => !MODS.has(k)) ?? combo[combo.length - 1];
const short = (k: string) => k.replace("Numpad ", "").replace("Backspace", "⌫").replace("PageUp", "PgUp").replace("PageDown", "PgDn").replace("Delete", "Del");

function Key({ k, on, has, onPick, wide }: { k: string; on: boolean; has: boolean; onPick: (k: string) => void; wide?: string }) {
  if (!k) return <span className="h-10 min-w-10" aria-hidden />;
  return (
    <button
      type="button"
      onMouseEnter={() => has && onPick(k)}
      onFocus={() => has && onPick(k)}
      onClick={() => has && onPick(k)}
      aria-disabled={!has}
      aria-pressed={on}
      aria-label={k}
      className={`h-10 shrink-0 rounded-md border-b-[3px] px-1.5 font-mono text-[12px] transition-colors ${wide ?? "min-w-10"} ${
        on ? "border-accent-ink bg-accent font-bold text-on-accent" : has ? "border-accent/70 bg-accent-soft font-semibold text-accent-ink ring-1 ring-inset ring-accent/40 hover:bg-accent hover:text-on-accent" : "cursor-default border-line bg-sunken text-muted/60"
      }`}
    >
      {short(k)}
    </button>
  );
}

/** Keyboard event -> the token names used in shortcuts.json */
function pressed(e: KeyboardEvent): string | null {
  const c = e.code;
  if (["ShiftLeft", "ShiftRight", "ControlLeft", "ControlRight", "AltLeft", "AltRight", "MetaLeft", "MetaRight"].includes(c)) return null;
  let k: string;
  if (c.startsWith("Numpad")) k = { NumpadDecimal: "Numpad .", NumpadAdd: "Numpad +" }[c] ?? `Numpad ${c.slice(6)}`;
  else if (c.startsWith("Key")) k = c.slice(3);
  else if (c.startsWith("Digit")) k = c.slice(5);
  else
    k =
      ({ Space: "Space", Backquote: "`", Period: ".", Comma: ",", ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓", Tab: "Tab", Delete: "Delete", Home: "Home", Backspace: "Backspace" } as Record<string, string>)[c] ??
      e.key;
  return [e.shiftKey && "Shift", e.ctrlKey && "Ctrl", e.altKey && "Alt", k].filter(Boolean).join(" + ");
}
const norm = (combo: string[]) => ["Shift", "Ctrl", "Alt"].filter((m) => combo.includes(m)).concat(combo.filter((k) => !MODS.has(k))).join(" + ");

// Browsers keep these for themselves, so the quiz never asks for them.
const BLOCKED = new Set(["Ctrl + N", "Ctrl + PageUp", "Ctrl + PageDown", "F11", "F12", "Ctrl + F12", "Ctrl + Tab", "F3", "Ctrl + O", "Ctrl + S"]);

function Quiz({ lang, list }: { lang: Lang; list: Shortcut[] }) {
  const pool = useMemo(
    () =>
      list.filter((s) => {
        const c = combos(s);
        return c.length === 1 && !c[0].some((k) => MOUSE.includes(k)) && !MODS.has(baseOf(c[0])) && !BLOCKED.has(norm(c[0]));
      }),
    [list]
  );
  const [order, setOrder] = useState<number[]>([]);
  const [qi, setQi] = useState(0);
  const [score, setScore] = useState({ ok: 0, total: 0 });
  const [fb, setFb] = useState<{ ok: boolean; got: string } | null>(null);
  const started = order.length > 0;
  const finished = started && qi >= order.length;
  const q = started && !finished ? pool[order[qi]] : null;

  const srs = useStore((st) => st.srs);
  const review = useStore((st) => st.reviewShortcut);
  const hydrated = useHydrated();
  const [extra, setExtra] = useState(false);
  const day = today();
  const dueIdx = pool.map((_, i) => i).filter((i) => !srs[pool[i].id] || srs[pool[i].id].due <= day);
  const known = pool.filter((x) => (srs[x.id]?.box ?? 0) >= 3).length;
  const fresh = pool.filter((x) => !srs[x.id]).length;

  const start = (more = false) => {
    const shuffle = (a: number[]) => {
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    // overdue/missed first (lowest box), then new keys, capped at 15 per round; "practice more" uses everything
    const base = more ? pool.map((_, i) => i) : dueIdx;
    const idx = shuffle(base).sort((a, b) => (srs[pool[a].id]?.box ?? -1) - (srs[pool[b].id]?.box ?? -1) || 0).slice(0, more ? 30 : 15);
    setExtra(more);
    setOrder(idx);
    setQi(0);
    setScore({ ok: 0, total: 0 });
    setFb(null);
  };

  useEffect(() => {
    if (!q || fb) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape" || (e.target as HTMLElement).tagName === "INPUT") return;
      const got = pressed(e);
      if (!got) return;
      e.preventDefault();
      const ok = got === norm(combos(q)[0]);
      setFb({ ok, got });
      review(q.id, ok);
      setScore((s) => ({ ok: s.ok + (ok ? 1 : 0), total: s.total + 1 }));
      setTimeout(() => {
        setFb(null);
        setQi((i) => i + 1);
      }, ok ? 900 : 1800);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [q, fb]);

  return (
    <div className="flex h-full flex-col">
      <h2 className="mb-3 flex items-center gap-2 font-semibold">
        <Zap size={18} className="text-accent-ink" aria-hidden /> {t(lang, "sc_quiz")}
      </h2>
      {started && !finished && (
        <div className="mb-2 flex justify-between text-sm text-muted">
          <span>{q && ctxLabel(lang, q.ctx)}</span>
          <span className="font-mono">
            {t(lang, "sc_quiz_score")}: <b className="text-accent-ink">{score.ok}</b>/{score.total}
          </span>
        </div>
      )}
      <div
        aria-live="polite"
        className={`grid min-h-[170px] flex-1 place-items-center rounded-lg border p-5 text-center ${
          fb ? (fb.ok ? "border-success bg-success-soft" : "border-danger bg-danger-soft") : "border-line bg-sunken"
        }`}
      >
        {!q ? (
          <div className="space-y-3">
            {finished && <p className="font-semibold">{t(lang, "sc_quiz_score")}: {score.ok}/{score.total}</p>}
            <p className="text-sm text-muted">{finished && dueIdx.length === 0 ? t(lang, "sc_srs_done") : t(lang, "sc_quiz_intro")}</p>
            {hydrated && (
              <p className="flex flex-wrap justify-center gap-x-4 gap-y-1 font-mono text-xs text-muted">
                <span>{t(lang, "sc_srs_due")}: <b className="text-accent-ink">{dueIdx.length}</b></span>
                <span>{t(lang, "sc_srs_new")}: {fresh}</span>
                <span>{t(lang, "sc_srs_known")}: {known}/{pool.length}</span>
              </p>
            )}
            <div className="flex flex-wrap justify-center gap-2">
              {(dueIdx.length > 0 || !hydrated) && (
                <button type="button" onClick={() => start()} className="h-10 rounded-md bg-accent px-5 font-semibold text-on-accent hover:opacity-90">
                  {t(lang, "sc_quiz_start")}
                </button>
              )}
              {hydrated && dueIdx.length === 0 && (
                <button type="button" onClick={() => start(true)} className="h-10 rounded-md border border-line px-5 font-semibold hover:bg-hover">
                  {t(lang, "sc_srs_more")}
                </button>
              )}
            </div>
            <p className="mx-auto max-w-sm text-[11px] text-muted">{t(lang, "sc_srs_hint")}</p>
          </div>
        ) : fb ? (
          <div>
            <p className="text-xl font-bold">{fb.ok ? t(lang, "sc_quiz_ok") : t(lang, "sc_quiz_no")}</p>
            <p className="mt-2 flex flex-wrap items-center justify-center gap-2 text-sm text-muted">
              {t(lang, "sc_quiz_you")} <KeyPhrase text={fb.got} />
              {!fb.ok && (
                <>
                  · {t(lang, "sc_quiz_want")} <KeyPhrase text={q.keys} />
                </>
              )}
            </p>
          </div>
        ) : (
          <div>
            <p className="text-lg font-semibold">{q.title[lang]}</p>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted">
              <Keyboard size={14} aria-hidden /> {t(lang, "sc_quiz_listen")}
            </p>
          </div>
        )}
      </div>
      {started && !finished && (
        <div className="mt-2 flex gap-4 text-sm">
          <button type="button" onClick={() => setQi((i) => i + 1)} className="text-muted hover:text-ink">
            {t(lang, "sc_quiz_skip")}
          </button>
          <button type="button" onClick={() => start(extra)} className="flex items-center gap-1 text-muted hover:text-ink">
            <RotateCcw size={14} aria-hidden /> {t(lang, "sc_quiz_reset")}
          </button>
        </div>
      )}
    </div>
  );
}

export default function ShortcutsView({ lang, list, labels }: { lang: Lang; list: Shortcut[]; labels: Record<string, string> }) {
  const [ctx, setCtx] = useState<ShortcutCtx>("viewport");
  const [active, setActive] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<ShortcutCtx | "all">("viewport");
  const inCtx = list.filter((s) => s.ctx === ctx);
  const byKey = useMemo(() => {
    const m: Record<string, Shortcut[]> = {};
    for (const s of inCtx) for (const c of combos(s)) {
      const b = baseOf(c);
      if (!(m[b] ??= []).includes(s)) m[b].push(s);
    }
    return m;
  }, [inCtx]);
  const cur = active ? byKey[active] ?? [] : [];
  const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").toLowerCase();
  const k = fold(q.trim());
  const shown = k ? list.filter((s) => fold(`${s.title.vi} ${s.title.en} ${s.keys} ${s.desc?.[lang] ?? ""}`).includes(k)) : list;
  const chip = (on: boolean) => `inline-flex h-8 items-center rounded-full border px-3 text-sm ${on ? "border-accent bg-accent-soft text-accent-ink" : "border-line text-muted hover:border-line-strong hover:text-ink"}`;
  const pick = (key: string) => setActive(key);
  // While filtering, an empty tab falls back to "all" so matches in other groups are never hidden.
  const tabEff = q.trim() && tab !== "all" && !shown.some((s) => s.ctx === tab) ? "all" : tab;

  return (
    <div className="mt-6 space-y-8">
      <div className="grid gap-4 2xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <section aria-label={t(lang, "sc_eyebrow")} className="min-w-0 rounded-lg border border-line bg-raised p-4">
          <div className="flex flex-wrap gap-2">
            {CTXS.map((c) => (
              <button
                key={c}
                type="button"
                className={chip(ctx === c)}
                aria-pressed={ctx === c}
                onClick={() => {
                  setCtx(c);
                  setTab(c);
                  setActive(null);
                }}
              >
                {ctxLabel(lang, c)}
              </button>
            ))}
          </div>
          <div className="mt-4 flex gap-4 overflow-x-auto pb-2">
            <div className="space-y-1.5">
              {MAIN.map((row, ri) => (
                <div key={ri} className={`flex gap-1.5 ${ri === 0 ? "mb-3" : ""}`} style={{ paddingLeft: ri >= 2 && ri <= 4 ? (ri - 1) * 10 : 0 }}>
                  {row.map((key) => (
                    <Key key={key} k={key} has={!!byKey[key]} on={active === key} onPick={pick} wide={key === "Space" ? "min-w-56" : key.length > 3 ? "min-w-16" : key.length > 1 ? "min-w-12" : undefined} />
                  ))}
                </div>
              ))}
            </div>
            <div className="mt-[54px] space-y-1.5">
              {NAV.map((row, ri) => (
                <div key={ri} className="flex gap-1.5">
                  {row.map((key, i) => (
                    <Key key={key || `e${i}`} k={key} has={!!byKey[key]} on={active === key} onPick={pick} wide={key.length > 1 ? "min-w-14" : undefined} />
                  ))}
                </div>
              ))}
              <div className="flex gap-1.5 pt-3">
                {MOUSE.map((key) => (
                  <Key key={key} k={key} has={!!byKey[key]} on={active === key} onPick={pick} wide="min-w-12" />
                ))}
              </div>
            </div>
            <div className="mt-[54px] space-y-1.5">
              {PAD.map((row, ri) => (
                <div key={ri} className="flex gap-1.5">
                  {row.map((key) => (
                    <Key key={key} k={key} has={!!byKey[key]} on={active === key} onPick={pick} />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 min-h-[88px] rounded-md border border-line bg-sunken p-3" aria-live="polite">
            {cur.length ? (
              <ul className="space-y-2">
                {cur.map((s) => (
                  <li key={s.id}>
                    <span className="flex flex-wrap items-center gap-2">
                      <KeyPhrase text={s.keys} />
                      <b>{s.title[lang]}</b>
                    </span>
                    {s.desc && <span className="mt-0.5 block text-sm text-muted">{s.desc[lang]}</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">{t(lang, "sc_hover", { ctx: ctxLabel(lang, ctx) })}</p>
            )}
          </div>
        </section>
        <section className="rounded-lg border border-line bg-raised p-4">
          <Quiz lang={lang} list={list} />
        </section>
      </div>

      <section aria-labelledby="sc-list" className="rounded-lg border border-line bg-raised">
        <h2 id="sc-list" className="sr-only">{t(lang, "sc_list")}</h2>
        <div className="flex flex-col gap-3 border-b border-line p-3 xl:flex-row xl:items-start">
          <div role="tablist" aria-label={t(lang, "sc_list")} className="thin -mb-1 flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
            {(["all", ...CTXS] as const).map((c) => {
              const n = c === "all" ? shown.length : shown.filter((s) => s.ctx === c).length;
              const on = tabEff === c;
              return (
                <button
                  key={c}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  disabled={!n}
                  onClick={() => {
                    setTab(c);
                    if (c !== "all") {
                      setCtx(c);
                      setActive(null);
                    }
                  }}
                  className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm transition-colors disabled:opacity-40 ${on ? "bg-accent-soft font-semibold text-accent-ink" : "text-muted hover:bg-hover hover:text-ink"}`}
                >
                  {c === "all" ? t(lang, "sc_all") : ctxLabel(lang, c)}
                  <span className={`rounded-sm px-1 font-mono text-[11px] ${on ? "bg-accent/15" : "bg-sunken"}`}>{n}</span>
                </button>
              );
            })}
          </div>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t(lang, "sc_filter")}
            aria-label={t(lang, "sc_filter")}
            className="h-10 w-full rounded-md border border-line bg-sunken px-3 text-sm outline-none focus:border-accent sm:max-w-sm xl:ml-auto xl:max-w-xs xl:shrink-0"
          />
        </div>
        {(() => {
          const rows = tabEff === "all" ? shown : shown.filter((s) => s.ctx === tabEff);
          if (!rows.length) return <p className="p-6 text-center text-sm text-muted">{t(lang, "sc_none")}</p>;
          return (
            <ul className="grid lg:grid-cols-2">
              {rows.map((s) => (
                <li key={s.id} className="flex items-start gap-3 border-b border-line px-4 py-2.5 lg:odd:border-r">
                  <span className="w-28 shrink-0 pt-0.5 sm:w-40">
                    <KeyPhrase text={s.keys} />
                  </span>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="font-medium">{s.title[lang]}</span>
                    {tabEff === "all" && <span className="ml-1.5 rounded-sm bg-sunken px-1.5 text-[11px] text-muted">{ctxLabel(lang, s.ctx)}</span>}
                    {s.desc && <span className="block text-muted">{s.desc[lang]}</span>}
                    {s.link && (
                      <Link href={`/${lang}/${s.link.startsWith("topic:") ? "topics/" + s.link.slice(6) : "catalog/" + s.link.slice(8)}/`} className="block text-[12px] text-link hover:underline">
                        {labels[s.link]} →
                      </Link>
                    )}
                  </span>
                  <Link href={readerHref(lang, s.src)} className="shrink-0 pt-1 text-muted hover:text-ink" aria-label={`${t(lang, "sc_source")}: ${s.src}`} title={s.src}>
                    <BookOpenText size={14} aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          );
        })()}
      </section>
      <div>
        <p className="mt-4 text-sm text-muted">{t(lang, "sc_mac")}</p>
      </div>
    </div>
  );
}
