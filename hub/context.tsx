"use client";
import { createContext, useContext, type ComponentType, type ReactNode } from "react";

/** Shared Hub kit. This folder is identical in every Hub app: see README.md before editing. */
export type Lang = "vi" | "en";
export type L10n = { vi: string; en: string };

export interface HubApp {
  /** storage prefix and the "app" field of exported feedback files; never change it once live */
  id: string;
  name: string;
  /** GitHub "owner/repo" that receives feedback */
  repo: string;
  /** date and commit of the running build */
  build: string;
  /** example shown in the "software version" field */
  software: string;
}

export interface HubConfig {
  lang: Lang;
  app: HubApp;
  /** the app's own link component; receives paths as stored in feedback and coverage data */
  Link: ComponentType<{ href: string; className?: string; children?: ReactNode }>;
  /** path of the page being viewed */
  path: string;
}

const Ctx = createContext<HubConfig | null>(null);
export const HubProvider = Ctx.Provider;

export function useHub() {
  const hub = useContext(Ctx);
  if (!hub) throw new Error("HubProvider is missing");
  return { ...hub, tr: (vi: string, en: string) => (hub.lang === "en" ? en : vi), num: (n: number) => n.toLocaleString(hub.lang === "en" ? "en-US" : "vi-VN") };
}
