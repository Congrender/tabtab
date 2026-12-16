"use client";

/** One full-text hit from Pagefind (index built by scripts/build-fulltext.mjs after `next build`). */
export interface FullTextHit {
  /** manual page path, e.g. "render/cycles/render_settings/performance.html" */
  path: string;
  /** section id inside the page, when the match is in a sub-section */
  anchor?: string;
  title: string;
  /** excerpt with <mark> around the matched words (HTML escaped by Pagefind) */
  excerpt: string;
}

interface PagefindResult {
  data: () => Promise<{ url: string; excerpt: string; meta: { title?: string }; sub_results?: { url: string; title: string; excerpt: string }[] }>;
}
interface Pagefind {
  options: (o: Record<string, unknown>) => Promise<void>;
  debouncedSearch: (q: string, o?: unknown, ms?: number) => Promise<{ results: PagefindResult[] } | null>;
}

let pf: Promise<Pagefind | null> | null = null;
/** Pagefind ships only in the built site; in `next dev` this resolves to null and the group stays hidden. */
function load(): Promise<Pagefind | null> {
  if (!pf) {
    const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
    const url = `${base}/pagefind/pagefind.js`;
    pf = import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url)
      .then(async (m: Pagefind) => {
        await m.options({ excerptLength: 24 });
        return m;
      })
      .catch(() => null);
  }
  return pf;
}

const toHit = (url: string, title: string, excerpt: string): FullTextHit => {
  const [p, anchor] = url.split("#");
  return { path: p.replace(/^.*\/manual-html\//, ""), anchor: anchor || undefined, title, excerpt };
};

/** Up to `limit` matches, best first; a page's best sub-section is used when there is one. Null if superseded by a newer query. */
export async function searchFullText(q: string, limit = 5): Promise<FullTextHit[] | null> {
  const m = await load();
  if (!m || q.trim().length < 3) return [];
  const res = await m.debouncedSearch(q, {}, 250);
  if (!res) return null;
  const data = await Promise.all(res.results.slice(0, limit).map((r) => r.data()));
  return data.map((d) => {
    const sub = d.sub_results?.find((s) => s.url.includes("#"));
    const title = d.meta.title ?? d.url;
    return sub ? toHit(sub.url, sub.title === title ? title : `${title} › ${sub.title}`, sub.excerpt) : toHit(d.url, title, d.excerpt);
  });
}
