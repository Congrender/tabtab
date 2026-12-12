"use client";
import { useEffect, useState } from "react";

/** Theme preference: dark, light, or follow the system (default, like Buddini). Saved apart from progress so it applies before paint. */
export type ThemePref = "dark" | "light" | "system";
const KEY = "tabtab-theme";
const EVT = "tabtab:theme";

export function getPref(): ThemePref {
  try {
    const v = localStorage.getItem(KEY);
    return v === "dark" || v === "light" ? v : "system";
  } catch {
    return "system";
  }
}
const systemDark = () => !window.matchMedia?.("(prefers-color-scheme: light)").matches;
const resolve = (p: ThemePref) => (p === "system" ? systemDark() : p === "dark");

export function setPref(p: ThemePref) {
  try {
    if (p === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, p);
  } catch {}
  document.documentElement.classList.toggle("dark", resolve(p));
  window.dispatchEvent(new Event(EVT));
}

export function useTheme() {
  const [pref, setP] = useState<ThemePref>("system");
  const [dark, setDark] = useState(true);
  useEffect(() => {
    const sync = () => {
      setP(getPref());
      setDark(document.documentElement.classList.contains("dark"));
    };
    sync();
    const mq = window.matchMedia?.("(prefers-color-scheme: light)");
    const onSys = () => getPref() === "system" && setPref("system");
    window.addEventListener(EVT, sync);
    mq?.addEventListener?.("change", onSys);
    return () => {
      window.removeEventListener(EVT, sync);
      mq?.removeEventListener?.("change", onSys);
    };
  }, []);
  return { pref, dark, set: setPref, toggle: () => setPref(dark ? "light" : "dark") };
}
