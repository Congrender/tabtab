"use client";
import { CheckCircle2, Circle } from "lucide-react";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import { useHydrated, useStore } from "@/lib/store";

export default function LessonActions({ id, lang }: { id: string; lang: Lang }) {
  const hydrated = useHydrated();
  const done = useStore((s) => s.completed.includes(id));
  const toggle = useStore((s) => s.toggleDone);
  const isDone = hydrated && done;
  return (
    <button
      type="button"
      onClick={() => toggle(id)}
      aria-pressed={isDone}
      className={`inline-flex h-10 items-center gap-2 rounded-md px-4 font-semibold ${isDone ? "border border-success bg-success-soft text-success" : "bg-accent text-on-accent"}`}
    >
      {isDone ? <CheckCircle2 size={18} aria-hidden /> : <Circle size={18} aria-hidden />}
      <span className={isDone ? "text-ink" : ""}>{t(lang, isDone ? "done" : "mark_done")}</span>
    </button>
  );
}
