"use client";
import { CheckCircle2, Circle } from "lucide-react";
import { useHydrated, useStore } from "@/lib/store";

/** Small done/not-done mark next to a lesson link. */
export default function LessonDoneMark({ id }: { id: string }) {
  const hydrated = useHydrated();
  const done = useStore((s) => s.completed.includes(id));
  return hydrated && done ? (
    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-success" aria-label="✓" />
  ) : (
    <Circle size={16} className="mt-0.5 shrink-0 text-muted" aria-hidden />
  );
}
