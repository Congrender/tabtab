"use client";
import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";

const cache = new Map<string, Promise<string | null>>();
/** Verbatim article body written by scripts/build-manual-pages.py */
export function loadPage(path: string): Promise<string | null> {
  if (!cache.has(path)) {
    const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
    cache.set(
      path,
      fetch(`${base}/manual-html/${path}`)
        .then((r) => (r.ok ? r.text() : null))
        .catch(() => {
          cache.delete(path);
          return null;
        })
    );
  }
  return cache.get(path)!;
}

export interface Heading {
  id: string;
  text: string;
  level: number;
}

/**
 * Renders one manual page. Links to other manual pages call onNavigate instead of reloading;
 * in-page anchors scroll; everything else keeps its own target.
 */
export default function ManualArticle({ lang, path, hash, onNavigate, onHeadings }: { lang: Lang; path: string; hash?: string; onNavigate: (path: string, hash?: string) => void; onHeadings?: (h: Heading[]) => void }) {
  const [html, setHtml] = useState<string | null | undefined>(undefined);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    setHtml(undefined);
    loadPage(path).then((h) => live && setHtml(h));
    return () => {
      live = false;
    };
  }, [path]);

  useEffect(() => {
    const el = box.current;
    if (!el || !html) return;
    onHeadings?.(
      [...el.querySelectorAll("section > h2, section > h3")].map((h) => ({ id: h.parentElement!.id, text: h.textContent ?? "", level: h.tagName === "H2" ? 2 : 3 })).filter((h) => h.id)
    );
    if (hash) document.getElementById(decodeURIComponent(hash))?.scrollIntoView();
  }, [html, hash, onHeadings]);

  if (html === undefined) return <p className="py-10 text-muted" aria-busy="true">{t(lang, "rd_loading")}</p>;
  if (html === null) return <p className="py-10 text-muted">{t(lang, "rd_missing")}</p>;
  return (
    <div
      ref={box}
      lang="en"
      className="manual-body"
      onClick={(e) => {
        const a = (e.target as HTMLElement).closest("a");
        if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
        const mp = a.getAttribute("data-mp");
        if (mp) {
          e.preventDefault();
          onNavigate(mp, a.getAttribute("href")!.split("#")[1]);
        } else if (a.getAttribute("href")?.startsWith("#")) {
          e.preventDefault();
          const id = decodeURIComponent(a.getAttribute("href")!.slice(1));
          document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
          history.replaceState(null, "", `#${id}`);
        }
      }}
      // Text is the verbatim Blender Manual; markup is cleaned at build time (no scripts or handlers).
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
