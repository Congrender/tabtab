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
  /** Shortcut spaced repetition (Leitner boxes): shortcut id -> box 0..5 and due day number */
  srs: Record<string, { box: number; due: number }>;
  reviewShortcut: (id: string, ok: boolean) => void;
  setProfile: (p: Profile) => void;
  skipOnboarding: (refFirst?: boolean) => void;
  resetProfile: () => void;
  toggleDone: (id: string) => void;
  setQuiz: (id: string, score: number) => void;
  setLang: (l: Lang) => void;
  toggleNav: () => void;
  visit: (v: Visit) => void;
  /** change one answer of the profile (creates a default profile if the learner skipped onboarding) */
  updateProfile: (patch: Partial<Profile>) => void;
  importProgress: (data: { completed?: string[]; quiz?: Record<string, number> }) => void;
  clearProgress: () => void;
}

/** days until the next review for each Leitner box */
export const SRS_DAYS = [0, 1, 3, 7, 14, 30];
export const today = () => Math.floor(Date.now() / 86400000);

export const DEFAULT_PROFILE: Profile = { experience: "none", track: "modeling", minutesPerDay: 20, device: "mouse" };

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
      srs: {},
      reviewShortcut: (id, ok) =>
        set((s) => {
          const box = ok ? Math.min((s.srs[id]?.box ?? 0) + 1, SRS_DAYS.length - 1) : 0;
          return { srs: { ...s.srs, [id]: { box, due: today() + SRS_DAYS[box] } } };
        }),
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
      updateProfile: (patch) => set((s) => ({ profile: { ...(s.profile ?? DEFAULT_PROFILE), ...patch }, skippedOnboarding: false, refFirst: false })),
      importProgress: ({ completed, quiz }) => set((s) => ({ completed: Array.isArray(completed) ? completed.filter((x) => typeof x === "string") : s.completed, quiz: quiz && typeof quiz === "object" ? quiz : s.quiz })),
      clearProgress: () => set({ completed: [], quiz: {}, recent: [], srs: {} }),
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
