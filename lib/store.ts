"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useEffect, useState } from "react";
import type { Lang } from "./types";

export type Experience = "none" | "some" | "other3d";
export type Device = "mouse" | "laptop" | "mac";

export interface Profile {
  experience: Experience;
  track: string;
  minutesPerDay: number;
  device: Device;
}

export interface Visit {
  kind: "lesson" | "manual" | "page";
  id: string;
  title: string;
  href: string;
}

interface State {
  profile: Profile | null;
  skippedOnboarding: boolean;
  /** learner chose "just look things up": Overview puts reference first */
  refFirst: boolean;
  completed: string[];
  quiz: Record<string, number>; // lessonId -> best correct count
  lang: Lang | null;
  /** Hub sidebar: icons only when true */
  navCollapsed: boolean;
  /** Recently opened lessons and manual pages, newest first */
  recent: Visit[];
  setProfile: (p: Profile) => void;
  skipOnboarding: (refFirst?: boolean) => void;
  resetProfile: () => void;
  toggleDone: (id: string) => void;
  setQuiz: (id: string, score: number) => void;
  setLang: (l: Lang) => void;
  toggleNav: () => void;
  visit: (v: Visit) => void;
}

export const useStore = create<State>()(
  persist(
    (set) => ({
      profile: null,
      skippedOnboarding: false,
      refFirst: false,
      completed: [],
      quiz: {},
      lang: null,
      navCollapsed: false,
      recent: [],
      setProfile: (profile) => set({ profile, skippedOnboarding: false, refFirst: false }),
      skipOnboarding: (refFirst = false) => set({ skippedOnboarding: true, refFirst }),
      resetProfile: () => set({ profile: null, skippedOnboarding: false, refFirst: false }),
      toggleDone: (id) =>
        set((s) => ({
          completed: s.completed.includes(id) ? s.completed.filter((x) => x !== id) : [...s.completed, id],
        })),
      setQuiz: (id, score) => set((s) => ({ quiz: { ...s.quiz, [id]: Math.max(score, s.quiz[id] ?? 0) } })),
      setLang: (lang) => set({ lang }),
      toggleNav: () => set((s) => ({ navCollapsed: !s.navCollapsed })),
      visit: (v) => set((s) => ({ recent: [v, ...s.recent.filter((r) => !(r.kind === v.kind && r.id === v.id))].slice(0, 12) })),
    }),
    { name: "tabtab-progress", version: 1 }
  )
);

/** Avoid hydration mismatches: localStorage state is only trusted after mount. */
export function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => setH(true), []);
  return h;
}
