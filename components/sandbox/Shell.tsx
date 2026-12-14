"use client";

import { forwardRef, useState, type ReactNode } from "react";
import { Check, Circle, MousePointerClick, RotateCcw } from "lucide-react";
import type { Lang, L10n } from "@/lib/types";

export interface Task {
  id: string;
  label: L10n;
}

const T = {
  click: { vi: "Bấm vào khung để điều khiển bằng bàn phím", en: "Click the view to use the keyboard" },
  reset: { vi: "Làm lại", en: "Reset" },
  tasks: { vi: "Nhiệm vụ", en: "Tasks" },
  allDone: { vi: "Xong hết! Bạn đã sẵn sàng làm trong Blender thật.", en: "All done! You are ready to try it in real Blender." },
  sandbox: { vi: "Sandbox 3D", en: "3D sandbox" },
} satisfies Record<string, L10n>;

interface Props {
  lang: Lang;
  title: L10n;
  intro: ReactNode;
  tasks: Task[];
  done: Set<string>;
  hud?: ReactNode;
  status?: ReactNode;
  controls?: ReactNode;
  onReset: () => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLDivElement>) => void;
  height?: number;
}

/** Common frame for lesson sandboxes: header, focusable viewport area, HUD, task list. */
const Shell = forwardRef<HTMLDivElement, Props>(function Shell(
  { lang, title, intro, tasks, done, hud, status, controls, onReset, onKeyDown, height = 360 },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const finished = tasks.length > 0 && tasks.every((t) => done.has(t.id));
  return (
    <section className="not-prose my-6 overflow-hidden rounded-lg border border-line bg-raised" aria-label={`${T.sandbox[lang]}: ${title[lang]}`}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-accent-ink">{T.sandbox[lang]}</p>
          <h3 className="text-base font-bold">{title[lang]}</h3>
        </div>
        <button type="button" onClick={onReset} className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 text-sm hover:bg-hover">
          <RotateCcw size={14} aria-hidden /> {T.reset[lang]}
        </button>
      </header>
      <div className="px-4 py-3 text-sm text-muted">{intro}</div>
      <div
        ref={ref}
        tabIndex={0}
        role="application"
        aria-label={title[lang]}
        onKeyDown={onKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onPointerDown={(e) => (e.currentTarget as HTMLDivElement).focus({ preventScroll: true })}
        className="relative select-none outline-none focus-visible:ring-2 focus-visible:ring-accent"
        style={{ height }}
      >
        {hud && <div className="pointer-events-none absolute left-3 top-2 z-10 rounded bg-black/55 px-2 py-1 font-mono text-xs text-white">{hud}</div>}
        {!focused && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
              <MousePointerClick size={14} aria-hidden /> {T.click[lang]}
            </span>
          </div>
        )}
      </div>
      {(status || controls) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 text-sm">
          <div className="min-h-5 font-mono text-xs text-muted" aria-live="polite">{status}</div>
          <div className="flex flex-wrap gap-1.5">{controls}</div>
        </div>
      )}
      {tasks.length > 0 && (
        <div className="border-t border-line bg-sunken px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            {T.tasks[lang]} · {tasks.filter((t) => done.has(t.id)).length}/{tasks.length}
          </p>
          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {tasks.map((t) => {
              const ok = done.has(t.id);
              return (
                <li key={t.id} className={`flex items-start gap-2 text-sm ${ok ? "text-ink" : "text-muted"}`}>
                  {ok ? <Check size={16} className="mt-0.5 shrink-0 text-accent-ink" aria-label="✓" /> : <Circle size={16} className="mt-0.5 shrink-0" aria-hidden />}
                  <span>{t.label[lang]}</span>
                </li>
              );
            })}
          </ul>
          {finished && <p className="mt-2 text-sm font-semibold text-accent-ink" role="status">{T.allDone[lang]}</p>}
        </div>
      )}
    </section>
  );
});

export default Shell;

export function SmallButton({ onClick, children, pressed }: { onClick: () => void; children: ReactNode; pressed?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className={`rounded-md border px-2 py-1 text-xs ${pressed ? "border-accent bg-accent-soft text-accent-ink" : "border-line hover:bg-hover"}`}
    >
      {children}
    </button>
  );
}
