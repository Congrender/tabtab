"use client";
import { useEffect, useState } from "react";
import { MANUAL_BASE } from "./manual-shared";
import type { Lang, SearchDoc } from "./types";

/** [path, title, depth, parentIndex] as written by scripts/build-manual-index.py */
export type ManualRow = [string, string, number, number];

const cache: Record<string, Promise<unknown[]> | undefined> = {};

/** Fetch a JSON array from public/data once per session. */
export function loadData<T>(file: string): Promise<T[]> {
  if (!cache[file]) {
    const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
    cache[file] = fetch(`${base}/data/${file}`)
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => {
        delete cache[file];
        return [];
      });
  }
  return cache[file] as Promise<T[]>;
}

export const loadManual = () => loadData<ManualRow>("manual-pages.json");

/** [typeId, id, name, viLine] rows from scripts/build-catalog-index.py */
export const loadCatalogIndex = () => loadData<[string, string, string, string]>("catalog-index.json");

function useData<T>(load: () => Promise<T[]>, enabled: boolean): T[] | null {
  const [rows, setRows] = useState<T[] | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    load().then((r) => live && setRows(r));
    return () => {
      live = false;
    };
  }, [enabled, load]);
  return rows;
}

const searchLoaders: Record<string, () => Promise<SearchDoc[]>> = {};
/** App search docs (lessons, topics, help…) written by app/data/search-<lang>.json at build time. */
export function useSearchDocs(lang: Lang) {
  searchLoaders[lang] ??= () => loadData<SearchDoc>(`search-${lang}.json`);
  return useData(searchLoaders[lang], true);
}

export const useManual = (enabled = true) => useData(loadManual, enabled);
export const useCatalogIndex = (enabled = true) => useData(loadCatalogIndex, enabled);

/** Where a manual page opens. Step E switches this to the in-app reader. */
export const manualHref = (path: string) => MANUAL_BASE + path;
