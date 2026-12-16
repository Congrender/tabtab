"use client";
import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import { chapterOf, readerHash } from "@/lib/manual-shared";
import { DEEP_LABELS, loadChapterSettings, loadDeepCards } from "@/lib/settings-data";
import { useManual } from "@/lib/manual-data";
import stats from "@/content/settings/stats.json";

const hasVi = new Set(stats.filter((c) => c.vi > 0).map((c) => c.chapter));
const hasDeep = new Set(stats.filter((c) => c.deep > 0).map((c) => c.chapter));

/** A collapsed "Hiểu sâu" card built with DOM nodes (text only, no HTML). */
function deepCard(card: { what: string; when: string; tip?: string }) {
  const box = document.createElement("details");
  box.className = "tt-deep";
  box.lang = "vi";
  const sum = document.createElement("summary");
  sum.textContent = DEEP_LABELS.title;
  box.appendChild(sum);
  for (const k of ["what", "when", "tip"] as const) {
    if (!card[k]) continue;
    const p = document.createElement("p");
    const b = document.createElement("strong");
    b.textContent = DEEP_LABELS[k] + ": ";
    p.append(b, card[k]!);
    box.appendChild(p);
  }
  return box;
}

/** An anchor of this page: a section id, or "dt-<n>" = the n-th <dt> (numbered like scripts/build-settings.py). */
export function findAnchor(root: HTMLElement, hash: string): HTMLElement | null {
  const id = decodeURIComponent(hash);
  const m = /^dt-(\d+)$/.exec(id);
  if (m) return (root.querySelectorAll("dt")[+m[1]] as HTMLElement | undefined) ?? null;
  return document.getElementById(id);
}

/** Scroll to an anchor and flash it (and the text right after a <dt>) so the reader sees which line was meant. */
export function jumpTo(root: HTMLElement, hash: string, smooth = false) {
  const el = findAnchor(root, hash);
  if (!el) return;
  el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: el.tagName === "DT" ? "center" : "start" });
  const marks = [el.tagName === "SECTION" ? (el.querySelector("h1,h2,h3,h4,h5,h6") as HTMLElement | null) ?? el : el];
  if (el.tagName === "DT" && el.nextElementSibling?.tagName === "DD") marks.push(el.nextElementSibling as HTMLElement);
  root.querySelectorAll(".tt-target").forEach((x) => x.classList.remove("tt-target"));
  marks.forEach((x) => {
    x.classList.remove("tt-target");
    void x.offsetWidth; // restart the animation
    x.classList.add("tt-target");
  });
}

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
  const pages = useManual(lang === "vi" && hasVi.has(chapterOf(path)));

  // Ctrl K picked another line of the page that is already open: no reload happens, so jump here.
  useEffect(() => {
    const on = (e: Event) => {
      const u = new URL((e as CustomEvent<string>).detail, window.location.origin);
      if (box.current && u.hash && u.searchParams.get("p") === path) jumpTo(box.current, u.hash.slice(1), true);
    };
    window.addEventListener(readerHash, on);
    return () => window.removeEventListener(readerHash, on);
  }, [path]);

  // Vietnamese one-liners (Settings index, tier 2) shown under each explained setting of the page.
  useEffect(() => {
    const el = box.current;
    if (!el || !html || !pages || lang !== "vi") return;
    const pi = pages.findIndex((r) => r[0] === path);
    if (pi < 0) return;
    let live = true;
    const ch = chapterOf(path);
    Promise.all([loadChapterSettings(ch), hasDeep.has(ch) ? loadDeepCards(ch) : Promise.resolve({} as Record<string, never>)]).then(([rows, deep]) => {
      if (!live) return;
      el.querySelectorAll(".tt-vi, .tt-vi-btn").forEach((x) => x.remove());
      for (const r of rows) {
        if (r[0] !== pi || !r[7]) continue;
        const target = findAnchor(el, r[3]);
        const at = target?.tagName === "SECTION" ? target.querySelector("h2,h3,h4") : target;
        if (!at) continue;
        // A small "VI" button next to the name opens/closes the Vietnamese note (hover shows it as a tooltip).
        // Under a <dt> the note sits at the END of its <dd>; under a heading, right after it.
        const dd = at.tagName === "DT" && at.nextElementSibling?.tagName === "DD" ? at.nextElementSibling : null;
        const note = document.createElement("div");
        note.className = "tt-vi";
        note.lang = "vi";
        note.hidden = true;
        note.textContent = r[7];
        const card = deep[`${path}#${r[3]}`];
        if (card) note.appendChild(deepCard(card));
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tt-vi-btn";
        btn.textContent = "VI";
        btn.title = r[7];
        btn.setAttribute("aria-expanded", "false");
        btn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          note.hidden = !note.hidden;
          btn.setAttribute("aria-expanded", String(!note.hidden));
        };
        at.appendChild(btn);
        if (dd) dd.appendChild(note);
        else at.after(note);
      }
    });
    return () => {
      live = false;
    };
  }, [html, pages, path, lang]);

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
    if (hash) jumpTo(el, hash);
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
          jumpTo(e.currentTarget, id, true);
          history.replaceState(null, "", `#${id}`);
        }
      }}
      // Text is the verbatim Blender Manual; markup is cleaned at build time (no scripts or handlers).
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
