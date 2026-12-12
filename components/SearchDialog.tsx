"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Fuse from "fuse.js";
import type { Lang, SearchDoc } from "@/lib/types";
import { t } from "@/lib/i18n";
import { useManual, useCatalogIndex, useSearchDocs, manualHref } from "@/lib/manual-data";
import { catalogTypes } from "@/lib/catalog-shared";
import { useStore } from "@/lib/store";
import groups from "@/content/reference-groups.json";

/** window event that opens the search dialog (e.g. from the Overview search box) */
export const openSearch = "tabtab:search";

const CHAPTER: Record<string, { vi: string; en: string }> = Object.fromEntries(groups.flatMap((g) => g.chapters.map((c) => [c.id, c.title])));

// Lets "dieu huong" match "điều hướng".
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");

export default function SearchDialog({ lang, kinds, onClose }: { lang: Lang; kinds: Record<SearchDoc["kind"], string>; onClose: () => void }) {
  const loaded = useSearchDocs(lang);
  const docs = useMemo(() => loaded ?? [], [loaded]);
  const router = useRouter();
  const visit = useStore((s) => s.visit);
  const manual = useManual();
  const manualDocs = useMemo<SearchDoc[]>(
    () =>
      (manual ?? []).map(([path, title, , parent]) => {
        const ch = path.split("/")[0];
        const crumbs = [CHAPTER[ch]?.[lang] ?? ch, parent >= 0 && manual![parent][3] >= 0 ? manual![parent][1] : ""].filter(Boolean).join(" › ");
        return { kind: "manual", id: path, title, sub: `${crumbs} · ${path}`, href: manualHref(path) };
      }),
    [manual, lang]
  );
  const manualFuse = useMemo(
    () => new Fuse(manualDocs.map((d) => ({ ...d, _t: fold(d.title), _s: fold(d.sub) })), { keys: [{ name: "_t", weight: 3 }, { name: "_s", weight: 1 }], threshold: 0.3, ignoreLocation: true }),
    [manualDocs]
  );
  const catalog = useCatalogIndex();
  const catalogFuse = useMemo(() => {
    const typeTitle = Object.fromEntries(catalogTypes.map((x) => [x.id, x.title[lang]]));
    const rows: SearchDoc[] = (catalog ?? []).map(([type, id, name, vi]) => ({
      kind: "catalog",
      id: `${type}/${id}`,
      title: name,
      sub: [typeTitle[type], lang === "vi" ? vi : ""].filter(Boolean).join(" · "),
      href: `/${lang}/catalog/${type}/${id}/`,
    }));
    // Search on the name first, the Vietnamese note second (so "vát cạnh" finds Bevel).
    return new Fuse(
      rows.map((d, i) => ({ ...d, _t: fold(d.title), _s: fold((catalog ?? [])[i][3]) })),
      { keys: [{ name: "_t", weight: 3 }, { name: "_s", weight: 1 }], threshold: 0.3, ignoreLocation: true }
    );
  }, [catalog, lang]);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const fuse = useMemo(
    () =>
      new Fuse(
        docs.map((d) => ({ ...d, _t: fold(d.title), _s: fold(d.sub) })),
        { keys: [{ name: "_t", weight: 3 }, { name: "_s", weight: 1 }], threshold: 0.35, ignoreLocation: true }
      ),
    [docs]
  );
  const results = useMemo(() => {
    const k = fold(q.trim());
    if (!k) return docs.filter((d) => d.kind === "help").slice(0, 6);
    // App content first, then catalog entries, then manual pages, so 2,400 manual titles never bury a lesson.
    return [
      ...fuse.search(k, { limit: 6 }).map((r) => r.item),
      ...catalogFuse.search(k, { limit: 6 }).map((r) => r.item),
      ...manualFuse.search(k, { limit: 6 }).map((r) => r.item),
    ];
  }, [q, fuse, catalogFuse, manualFuse, docs]);

  useEffect(() => {
    input.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  useEffect(() => setSel(0), [q]);

  const go = (d: SearchDoc) => {
    onClose();
    if (d.kind === "manual") {
      visit({ kind: "manual", id: d.id, title: d.title, href: d.href });
      if (d.href.startsWith("http")) {
        window.open(d.href, "_blank", "noopener");
        return;
      }
    }
    router.push(d.href);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[12vh]" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t(lang, "search")}
        className="w-full max-w-xl overflow-hidden rounded-lg border border-line bg-raised shadow-overlay"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
          else if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, results.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
          else if (e.key === "Enter" && results[sel]) go(results[sel]);
        }}
      >
        <input
          ref={input}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t(lang, "search")}
          role="combobox"
          aria-expanded="true"
          aria-controls="search-results"
          aria-activedescendant={results[sel] ? `sr-${sel}` : undefined}
          className="h-12 w-full border-b border-line bg-transparent px-4 text-base outline-none placeholder:text-muted"
        />
        <ul id="search-results" role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
          {!q.trim() && <li className="px-3 py-2 text-sm text-muted">{t(lang, "search_hint")}</li>}
          {q.trim() && results.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">{t(lang, "search_empty")}</li>}
          {results.map((d, i) => (
            <li
              key={d.kind + d.id + i}
              id={`sr-${i}`}
              role="option"
              aria-selected={i === sel}
              onMouseEnter={() => setSel(i)}
              onClick={() => go(d)}
              className={`cursor-pointer rounded-md px-3 py-2 ${i === sel ? "bg-accent-soft" : ""}`}
            >
              <div className="flex items-center gap-2">
                <span className="rounded-sm bg-sunken px-1.5 text-[12px] font-semibold leading-[18px] text-muted">{kinds[d.kind]}</span>
                <span className="truncate font-medium">{d.title}</span>
              </div>
              <p className="mt-0.5 truncate text-sm leading-[22px] text-muted">{d.sub}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
