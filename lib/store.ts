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

interface State {
  profile: Profile | null;
  skippedOnboarding: boolean;
  completed: string[];
  quiz: Record<string, number>; // lessonId -> best correct count
  lang: Lang | null;
  setProfile: (p: Profile) => void;
  skipOnboarding: () => void;
  resetProfile: () => void;
  toggleDone: (id: string) => void;
  setQuiz: (id: string, score: number) => void;
  setLang: (l: Lang) => void;
}

export const useStore = create<State>()(
  persist(
    (set) => ({
      profile: null,
      skippedOnboarding: false,
      completed: [],
      quiz: {},
      lang: null,
      setProfile: (profile) => set({ profile, skippedOnboarding: false }),
      skipOnboarding: () => set({ skippedOnboarding: true }),
      resetProfile: () => set({ profile: null, skippedOnboarding: false }),
      toggleDone: (id) =>
        set((s) => ({
          completed: s.completed.includes(id) ? s.completed.filter((x) => x !== id) : [...s.completed, id],
        })),
      setQuiz: (id, score) => set((s) => ({ quiz: { ...s.quiz, [id]: Math.max(score, s.quiz[id] ?? 0) } })),
      setLang: (lang) => set({ lang }),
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
