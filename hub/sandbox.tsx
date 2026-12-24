"use client";
import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { CircleCheck, MessageSquarePlus, RotateCcw } from "lucide-react";
import { useHub } from "./context";
import { askFeedback } from "./feedback";

/** Building blocks for lesson interactives. The rules every interactive must follow are in README.md. */

export function Range({ label, hint, value, min, max, step = 1, unit = "", onChange }: { label: string; hint?: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (n: number) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="flex items-baseline justify-between gap-2 text-sm">
        <span><b className="font-semibold">{label}</b> {hint && <span className="text-hub-muted">{hint}</span>}</span>
        <span className="whitespace-nowrap font-mono text-[13px]">{value}{unit}</span>
      </label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} className="h-8 w-full accent-hub-accent" />
    </div>
  );
}

/** A row of choices. `value` may match none of them (custom settings). */
export function Seg({ label, options, value, onChange }: { label: string; options: readonly (readonly [string, string])[]; value: string; onChange: (v: string) => void }) {
  return (
    <div role="group" aria-label={label}>
      <div className="text-sm font-semibold">{label}</div>
      <div className="mt-1 flex flex-wrap gap-1">
        {options.map(([id, name]) => (
          <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className={`min-h-10 rounded-hub border px-3 text-[13px] ${value === id ? "border-hub-accent bg-hub-accent-soft font-semibold" : "border-hub-line hover:border-hub-line2"}`}>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A row of measurements under the view. */
export function Facts({ items }: { items: (readonly [string, string])[] }) {
  return (
    <div role="list" className="grid grid-cols-3 gap-px border-y border-hub-line bg-hub-line">
      {items.map(([k, v]) => (
        <div role="listitem" key={k} className="bg-hub-card px-3 py-2">
          <div className="text-[12px] leading-4 text-hub-muted">{k}</div>
          <div className="font-mono text-[13px] leading-5">{v}</div>
        </div>
      ))}
    </div>
  );
}

/** Things to try. `now` is whether the current settings satisfy the task; once reached, it stays ticked. */
export interface Task {
  id: string;
  label: string;
  now: boolean;
}

export function useTasks(tasks: Task[]) {
  const [done, setDone] = useState<string[]>([]);
  const reached = tasks.filter((t) => t.now && !done.includes(t.id)).map((t) => t.id).join();
  useEffect(() => {
    if (reached) setDone((d) => [...d, ...reached.split(",").filter((x) => !d.includes(x))]);
  }, [reached]);
  return { items: tasks.map((t) => ({ ...t, done: done.includes(t.id) })), reset: () => setDone([]) };
}

/** True while the element is on screen, so animations can stop when nobody sees them. */
export function useOnScreen(ref: RefObject<Element | null>) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting));
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref]);
  return on;
}

/**
 * Frame shared by every interactive: view, controls, a live comment on the current state, self-checked tasks,
 * and a footer with the "this is a simulation" line, feedback and reset.
 */
export function Interactive({ title, children, note, tasks, state, about, onReset }: { title: string; children: ReactNode; note: string; tasks: (Task & { done: boolean })[]; state: string; about: string; onReset: () => void }) {
  const { tr } = useHub();
  const left = useRef(tasks.length);
  const open = tasks.filter((t) => !t.done).length;
  const finished = open === 0 && left.current > 0;
  left.current = open || left.current;
  const small = "inline-flex min-h-10 items-center gap-1.5 rounded-hub px-2 hover:bg-hub-sunken hover:text-hub-fg";
  return (
    <figure aria-label={title} data-interactive className="my-6 overflow-hidden rounded-hub-lg border border-hub-line bg-hub-card text-hub-fg">
      {children}
      <div role="status" className="border-t border-hub-line bg-hub-accent-soft px-4 py-3 text-sm leading-6">{note}</div>
      <div className="border-t border-hub-line p-4">
        <div className="text-sm font-semibold">{tr("Thử làm", "Try this")}</div>
        <div role="list" className="mt-1">
          {tasks.map((t) => (
            <div role="listitem" key={t.id} data-done={t.done} className="flex items-start gap-2 py-0.5 text-[15px] leading-6">
              <CircleCheck size={18} aria-hidden className={`mt-[3px] shrink-0 ${t.done ? "text-hub-ok" : "text-hub-muted opacity-50"}`} />
              <span>{t.label}{t.done && <b className="ml-2 text-[13px] font-semibold text-hub-ok">{tr("Xong", "Done")}</b>}</span>
            </div>
          ))}
        </div>
        {finished && <div role="status" className="mt-2 text-sm font-semibold text-hub-ok">{tr("Xong hết. Giờ làm lại trong phần mềm thật nhé.", "All done. Now do it in the real software.")}</div>}
      </div>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-hub-line px-4 py-2 text-[13px] leading-5 text-hub-muted">
        <span className="min-w-0 flex-1 basis-60">{about}</span>
        <span className="flex flex-wrap">
          <button type="button" onClick={() => askFeedback({ part: title, state })} className={small}><MessageSquarePlus size={14} aria-hidden />{tr("Góp ý phần này", "Feedback on this")}</button>
          <button type="button" onClick={onReset} className={small}><RotateCcw size={14} aria-hidden />{tr("Đặt lại", "Reset")}</button>
        </span>
      </figcaption>
    </figure>
  );
}

/** Shown over the view when the browser cannot draw it. */
export function CannotDraw({ show }: { show: boolean }) {
  const { tr } = useHub();
  if (!show) return null;
  return <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white/80">{tr("Trình duyệt này không vẽ được hình. Phần giải thích bên dưới vẫn đủ để học.", "This browser cannot draw the picture. The explanation below is enough to learn from.")}</div>;
}
