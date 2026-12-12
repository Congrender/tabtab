import type { LessonMeta, Track } from "./types";
import type { Profile } from "./store";

/** Lessons on the learner's track, in course order. */
export function trackLessons<T extends { module: string }>(lessons: T[], track: Track | undefined): T[] {
  if (!track) return lessons;
  return lessons.filter((l) => track.modules.includes(l.module));
}

/** Lessons a learner with prior experience can skim. */
export function skippable(profile: Profile | null): Set<string> {
  if (!profile || profile.experience === "none") return new Set();
  if (profile.experience === "some") return new Set(["L0.1"]);
  return new Set(["L0.1", "L0.2"]);
}

export function nextLesson(lessons: LessonMeta[], completed: string[], profile: Profile | null): LessonMeta | undefined {
  const skip = skippable(profile);
  return lessons.find((l) => !completed.includes(l.id) && !skip.has(l.id)) ?? lessons.find((l) => !completed.includes(l.id));
}

export function etaDays(lessons: LessonMeta[], completed: string[], minutesPerDay: number): number {
  const left = lessons.filter((l) => !completed.includes(l.id)).reduce((s, l) => s + l.minutes, 0);
  // Reading + practising in Blender takes about twice the reading time.
  return Math.max(1, Math.ceil((left * 2) / Math.max(5, minutesPerDay)));
}
