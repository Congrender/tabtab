"use client";
import { useEffect, useState } from "react";
import { MANUAL_BASE } from "./manual-shared";

/** [path, title, depth, parentIndex] as written by scripts/build-manual-index.py */
export type ManualRow = [string, string, number, number];

let cache: Promise<ManualRow[]> | null = null;

export function loadManual(): Promise<ManualRow[]> {
  if (!cache) {
    const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
    cache = fetch(`${base}/data/manual-pages.json`)
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => {
        cache = null;
        return [];
      });
  }
  return cache;
}

export function useManual(enabled = true): ManualRow[] | null {
  const [rows, setRows] = useState<ManualRow[] | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    loadManual().then((r) => live && setRows(r));
    return () => {
      live = false;
    };
  }, [enabled]);
  return rows;
}

/** Where a manual page opens. Step E switches this to the in-app reader. */
export const manualHref = (path: string) => MANUAL_BASE + path;
