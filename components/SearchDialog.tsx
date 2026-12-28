"use client";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { CornerDownLeft, Search } from "lucide-react";
import Icon from "./Icon";
import ItemIcon from "./ItemIcon";
import { useRouter } from "next/navigation";
import Fuse from "fuse.js";
import type { Lang, SearchDoc } from "@/lib/types";
import { t } from "@/lib/i18n";
import { useManual, useCatalogIndex, useSearchDocs, manualHref } from "@/lib/manual-data";
import { catalogTypes } from "@/lib/catalog-shared";
import { loadSettingsIndex, makeSettingIndex, pageLabel, searchSettings, type SettingIndex } from "@/lib/settings-data";
import { searchFullText, type FullTextHit } from "@/lib/fulltext";
import { readerHash } from "@/lib/manual-shared";
import { useStore } from "@/lib/store";
import groups from "@/content/reference-groups.json";

/** window event that opens the search dialog (e.g. from the Overview search box) */
export const openSearch = "tabtab:search";

const CHAPTER: Record<string, { vi: string; en: string }> = Object.fromEntries(groups.flatMap((g) => g.chapters.map((c) => [c.id, c.title])));

type Hit = SearchDoc & { group: string; html?: string };
const ORDER = ["lesson", "topic", "module", "mode", "catalog", "setting", "shortcut", "help", "term", "news", "manual", "fulltext"] as const;
const LIMIT: Record<string, number> = { catalog: 6, setting: 6, manual: 5, fulltext: 5, shortcut: 4, term: 4 };
const GROUP: Record<string, { icon: string; label: { vi: string; en: string } }> = {
  recent: { icon: "History", label: { vi: "Xem gần đây", en: "Recently viewed" } },
  lesson: { icon: "BookOpen", label: { vi: "Bài học", en: "Lessons" } },
  topic: { icon: "GraduationCap", label: { vi: "Kiến thức", en: "Topics" } },
  module: { icon: "Route", label: { vi: "Module", en: "Modules" } },
  mode: { icon: "LayoutPanelLeft", label: { vi: "Mode & Editor", en: "Modes & editors" } },
  catalog: { icon: "Boxes", label: { vi: "Danh mục", en: "Catalog" } },
  shortcut: { icon: "Keyboard", label: { vi: "Phím tắt", en: "Shortcuts" } },
  help: { icon: "LifeBuoy", label: { vi: "Gỡ rối", en: "Fix it" } },
  term: { icon: "Languages", label: { vi: "Thuật ngữ", en: "Glossary" } },
  news: { icon: "Sparkles", label: { vi: "Mới trong 5.3", en: "New in 5.3" } },
  setting: { icon: "SlidersHorizontal", label: { vi: "Thiết lập & tùy chọn", en: "Settings & options" } },
  manual: { icon: "Library", label: { vi: "Tài liệu gốc", en: "Manual" } },
  fulltext: { icon: "FileSearch", label: { vi: "Trong nội dung manual", en: "In manual text" } },
};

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
        return { kind: "manual", id: path, title, sub: `${crumbs} · ${path}`, href: manualHref(lang, path) };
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
  const [settingIx, setSettingIx] = useState<SettingIndex | null>(null);
  useEffect(() => {
    let live = true;
    loadSettingsIndex().then((rows) => live && setSettingIx(makeSettingIndex(rows)));
    return () => {
      live = false;
    };
  }, []);
  const [q, setQ] = useState("");
  const [full, setFull] = useState<{ q: string; hits: FullTextHit[] }>({ q: "", hits: [] });
  useEffect(() => {
    const k = q.trim();
    if (k.length < 3) return;
    let live = true;
    searchFullText(k).then((hits) => live && hits && setFull({ q: k, hits }));
    return () => {
      live = false;
    };
  }, [q]);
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
  const recent = useStore((s) => s.recent);
  /** Results grouped by kind, in a fixed order, a few per group (like Buddini). */
  const results = useMemo<Hit[]>(() => {
    const k = fold(q.trim());
    if (!k) {
      const rec: Hit[] = recent.slice(0, 5).map((v) => ({ kind: v.kind === "page" ? "topic" : v.kind, id: v.id, title: v.title, sub: "", href: v.href.startsWith("http") ? `/${lang}/manual/read/?p=${v.id}` : `/${lang}${v.href}`, group: "recent" }));
      return [...rec, ...docs.filter((d) => d.kind === "help").slice(0, 4).map((d) => ({ ...d, group: d.kind }))];
    }
    const app = fuse.search(k, { limit: 80 }).map((r) => r.item);
    const settings: SearchDoc[] = settingIx && manual
      ? searchSettings(settingIx, q).map(([name, pi, anchor, section, parent, vi]) => {
          const page = manual[pi];
          const where = [page && pageLabel(page[0], page[1]), section].filter(Boolean).join(" › ") + (parent ? ` · ${lang === "vi" ? "tùy chọn của" : "option of"} ${parent}` : "");
          return { kind: "setting", id: `${page?.[0]}#${anchor}`, title: name, sub: lang === "vi" && vi ? `${vi} — ${where}` : where, href: `${manualHref(lang, page?.[0] ?? "")}#${anchor}` };
        })
      : [];
    // Full-text hits arrive a moment later; keep the last ones only while they belong to this query.
    const fullHits: Hit[] = full.q === q.trim()
      ? full.hits.map((h) => ({ kind: "fulltext", id: h.path + (h.anchor ? "#" + h.anchor : ""), title: h.title, sub: "", html: h.excerpt, href: `${manualHref(lang, h.path)}${h.anchor ? "#" + h.anchor : ""}`, group: "fulltext" }))
      : [];
    const pool: SearchDoc[] = [...app, ...catalogFuse.search(k, { limit: 6 }).map((r) => r.item), ...settings, ...manualFuse.search(k, { limit: 5 }).map((r) => r.item), ...fullHits];
    const out: Hit[] = [];
    // A setting whose name is exactly the query ("persistent data") is what the reader wants: show that group first.
    const order = settings[0] && fold(settings[0].title).toLowerCase() === k.toLowerCase() ? ["setting", ...ORDER.filter((g) => g !== "setting")] : ORDER;
    for (const g of order) out.push(...pool.filter((d) => d.kind === g).slice(0, LIMIT[g] ?? 5).map((d) => ({ ...d, group: g })));
    return out;
  }, [q, fuse, catalogFuse, manualFuse, settingIx, manual, full, docs, recent, lang]);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.querySelector(`#sr-${sel}`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  useEffect(() => {
    input.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  useEffect(() => setSel(0), [q]);

  const go = (d: Hit) => {
    onClose();
    if (d.kind === "manual") {
      visit({ kind: "manual", id: d.id, title: d.title, href: `/manual/read/?p=${d.id}` });
    }
    router.push(d.href);
    // Same reader page, new anchor: the reader listens for this to scroll and highlight.
    if (d.href.includes("#")) setTimeout(() => window.dispatchEvent(new CustomEvent(readerHash, { detail: d.href })), 0);
  };

  let last: string | null = null;
  return (
    <div className="fade-in fixed inset-0 z-[60] flex items-start justify-center bg-black/60 px-4 pt-[9vh] backdrop-blur-sm" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t(lang, "search")}
        className="w-full max-w-2xl overflow-hidden rounded-lg border border-line bg-raised shadow-overlay"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
          else if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, results.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
          else if (e.key === "Enter" && results[sel]) go(results[sel]);
        }}
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={20} className="shrink-0 text-muted" aria-hidden />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t(lang, "search_ph")}
            role="combobox"
            aria-expanded="true"
            aria-controls="search-results"
            aria-activedescendant={results[sel] ? `sr-${sel}` : undefined}
            className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
          />
          <button type="button" onClick={onClose} className="kbd shrink-0 !text-[12px]" aria-label={t(lang, "search_close")}>Esc</button>
        </div>
        <div ref={list} id="search-results" role="listbox" className="thin max-h-[62vh] overflow-y-auto p-2">
          {q.trim() && results.length === 0 && <p className="p-8 text-center text-sm text-muted">{t(lang, "search_empty")}</p>}
          {results.map((d, i) => {
            const head = d.group !== last;
            last = d.group;
            const g = GROUP[d.group] ?? GROUP.lesson;
            return (
              <Fragment key={d.group + d.kind + d.id + i}>
                {head && (
                  <div role="presentation" className="flex items-center gap-1.5 px-3 pb-1 pt-3 text-[12px] font-semibold text-accent-ink">
                    <Icon name={g.icon} size={14} />
                    {g.label[lang]}
                  </div>
                )}
                <div
                  id={`sr-${i}`}
                  role="option"
                  aria-selected={i === sel}
                  onMouseEnter={() => setSel(i)}
                  onClick={() => go(d)}
                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2.5 ${i === sel ? "bg-accent-soft text-ink" : "text-ink/85"}`}
                >
                  {d.kind === "catalog" && <ItemIcon id={d.id} size={28} />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{d.title}</span>
                    {d.sub && <span className="block truncate text-[12px] text-muted">{d.sub}</span>}
                    {/* Pagefind excerpt: text is HTML-escaped by Pagefind, only <mark> is added */}
                    {d.html && <span className="search-excerpt line-clamp-2 block text-[12px] text-muted" dangerouslySetInnerHTML={{ __html: d.html }} />}
                  </span>
                  {i === sel && <CornerDownLeft size={16} className="shrink-0 text-accent-ink" aria-hidden />}
                </div>
              </Fragment>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-4 border-t border-line px-4 py-2 text-[12px] text-muted">
          <span><span className="kbd !h-5 !text-[11px]">↑</span> <span className="kbd !h-5 !text-[11px]">↓</span> {t(lang, "search_sel")}</span>
          <span><span className="kbd !h-5 !text-[11px]">Enter</span> {t(lang, "search_open")}</span>
          <span><span className="kbd !h-5 !text-[11px]">Esc</span> {t(lang, "search_close")}</span>
        </div>
      </div>
    </div>
  );
}
