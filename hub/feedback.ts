"use client";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { HubApp, L10n, Lang } from "./context";

/** Feedback: saved in the browser first, then sent as a GitHub issue or exported to a file. */
export type Kind = "wrong" | "mismatch" | "ui" | "unclear" | "idea" | "ok";

export const KINDS: { id: Kind; label: L10n; hint: L10n }[] = [
  { id: "wrong", label: { vi: "Sai nội dung", en: "Wrong content" }, hint: { vi: "Sai ở đâu, và đúng ra là gì?", en: "What is wrong, and what should it say?" } },
  { id: "mismatch", label: { vi: "Không khớp phần mềm", en: "Differs from the software" }, hint: { vi: "Bước nào không giống? Trong phần mềm bạn thấy gì?", en: "Which step differs? What do you see in the software?" } },
  { id: "ui", label: { vi: "Lỗi hiển thị", en: "Display problem" }, hint: { vi: "Bạn bấm gì và thấy gì? Đang dùng máy tính hay điện thoại?", en: "What did you press and what happened? Computer or phone?" } },
  { id: "unclear", label: { vi: "Khó hiểu", en: "Hard to follow" }, hint: { vi: "Câu nào hoặc phần nào khó hiểu?", en: "Which sentence or part is hard to follow?" } },
  { id: "idea", label: { vi: "Đề xuất", en: "Suggestion" }, hint: { vi: "Bạn muốn thêm hoặc đổi gì?", en: "What would you add or change?" } },
  { id: "ok", label: { vi: "Đã thử, đúng", en: "Tried it, correct" }, hint: { vi: "Có gì cần ghi thêm không? Để trống cũng được.", en: "Anything to add? You can leave this empty." } },
];
export const kindOf = (k: Kind) => KINDS.find((x) => x.id === k)!;

export interface Note {
  id: string;
  at: string;
  kind: Kind;
  text: string;
  path: string;
  title: string;
  part?: string;
  /** settings of the interactive part the note is about */
  state?: string;
  soft?: string;
  build: string;
  sent?: "github" | "file";
}

/* ---------- Browser store ---------- */
const EMPTY: Note[] = [];
const stores = new Map<string, ReturnType<typeof makeStore>>();

function makeStore(key: string) {
  let notes = EMPTY;
  const subs = new Set<() => void>();
  const read = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(key) ?? "[]");
      notes = Array.isArray(raw) ? raw.flatMap(cleanNote) : EMPTY;
    } catch {
      notes = EMPTY;
    }
  };
  if (typeof window !== "undefined") {
    read();
    window.addEventListener("storage", (e) => {
      if (e.key !== key) return;
      read();
      subs.forEach((f) => f());
    });
  }
  const put = (next: Note[]) => {
    notes = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* private mode or full storage: keep the notes for this visit */
    }
    subs.forEach((f) => f());
  };
  return {
    get: () => notes,
    subscribe: (f: () => void) => {
      subs.add(f);
      return () => void subs.delete(f);
    },
    save: (n: Note) => put(notes.some((x) => x.id === n.id) ? notes.map((x) => (x.id === n.id ? n : x)) : [n, ...notes]),
    remove: (id: string) => put(notes.filter((x) => x.id !== id)),
    mark: (ids: string[], sent: Note["sent"]) => put(notes.map((x) => (ids.includes(x.id) ? { ...x, sent } : x))),
    merge: (more: Note[]) => {
      const have = new Set(notes.map((x) => x.id));
      const add = more.filter((x) => !have.has(x.id));
      put([...add, ...notes].sort((a, b) => b.at.localeCompare(a.at)));
      return add.length;
    },
  };
}

export function useFeedback(app: HubApp) {
  const key = `${app.id}-feedback`;
  const store = useMemo(() => {
    // The server render must not share a store between requests or builds.
    if (typeof window === "undefined") return makeStore(key);
    if (!stores.has(key)) stores.set(key, makeStore(key));
    return stores.get(key)!;
  }, [key]);
  const notes = useSyncExternalStore(store.subscribe, store.get, () => EMPTY);
  return { ...store, notes };
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/** Keeps only known fields with the right types, for stored data and imported files. */
function cleanNote(raw: unknown): Note[] {
  const n = (raw ?? {}) as Record<string, unknown>;
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
  if (!KINDS.some((k) => k.id === n.kind) || !str(n.id, 40) || !str(n.at, 40)) return [];
  const path = str(n.path, 300);
  return [{
    id: str(n.id, 40),
    at: str(n.at, 40),
    kind: n.kind as Kind,
    text: str(n.text, 5000),
    // Only in-app paths: an imported file must not be able to plant a javascript: or outside link.
    path: /^(#|\/(?!\/))/.test(path) ? path : "/",
    title: str(n.title, 300),
    part: str(n.part, 200) || undefined,
    state: str(n.state, 500) || undefined,
    soft: str(n.soft, 200) || undefined,
    build: str(n.build, 40),
    sent: n.sent === "github" || n.sent === "file" ? n.sent : undefined,
  }];
}

export function parseFile(app: HubApp, raw: string): Note[] {
  const d = JSON.parse(raw);
  if (d?.app !== app.id || !Array.isArray(d.notes)) throw new Error("format");
  return d.notes.flatMap(cleanNote);
}

/* ---------- Sending ---------- */
export const asText = (n: Note, lang: Lang) => {
  const tr = (vi: string, en: string) => (lang === "en" ? en : vi);
  return [
    `${tr("Loại", "Type")}: ${kindOf(n.kind).label[lang]}`,
    `${tr("Trang", "Page")}: ${n.title} (${n.path})`,
    n.part && `${tr("Phần", "Part")}: ${n.part}`,
    n.state && `${tr("Đang đặt", "Settings")}: ${n.state}`,
    n.soft && `${tr("Phần mềm", "Software")}: ${n.soft}`,
    `${tr("Bản app", "App build")}: ${n.build} · ${tr("Ngày", "Date")}: ${n.at.slice(0, 10)}`,
    "",
    n.text || tr("(không ghi thêm)", "(nothing added)"),
  ].filter((x) => x !== undefined).join("\n");
};

/**
 * Pre-filled issue link. The label comes from the issue form (.github/ISSUE_TEMPLATE/gop-y.yml), because
 * GitHub only accepts a `labels` parameter from people who are allowed to label issues.
 * Too long for a link: `paste` holds the text to put on the clipboard.
 */
export function issueUrl(app: HubApp, n: Note, lang: Lang): { url: string; paste?: string } {
  const text = asText(n, lang);
  const mark = `<!-- ${app.id}-note:${n.id} -->`;
  const title = `[${kindOf(n.kind).label[lang]}] ${n.title}${n.part ? ` › ${n.part}` : ""}`.slice(0, 160);
  const make = (body: string) => `https://github.com/${app.repo}/issues/new?${new URLSearchParams({ template: "gop-y.yml", title, "noi-dung": body })}`;
  const url = make(`${text}\n\n${mark}`);
  if (url.length < 7500) return { url };
  return { url: make(`${lang === "en" ? "(Paste the copied text here)" : "(Dán nội dung đã chép vào đây)"}\n\n${mark}`), paste: text };
}

export interface Ticket {
  number: number;
  title: string;
  url: string;
  state: "open" | "done" | "wont";
  /** the project has accepted it (label "da-nhan") */
  ack: boolean;
  note?: string;
}

interface Issue {
  number: number;
  title: string;
  html_url: string;
  state: string;
  state_reason: string | null;
  body: string | null;
  labels: { name: string }[];
  pull_request?: unknown;
}

/** Public issues labelled "gop-y". Other people's issues are shown only once the project has accepted them. */
export function useTickets(app: HubApp) {
  const [data, setData] = useState<{ list: Ticket[]; fail: boolean } | null>(null);
  useEffect(() => {
    let live = true;
    const mark = new RegExp(`${app.id}-note:([a-z0-9]+)`);
    fetch(`https://api.github.com/repos/${app.repo}/issues?labels=gop-y&state=all&per_page=100`)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<Issue[]>;
      })
      .then((issues) => {
        if (!live) return;
        const list = issues.filter((i) => !i.pull_request).map((i): Ticket => ({
          number: i.number,
          title: i.title,
          url: i.html_url,
          state: i.state === "open" ? "open" : i.state_reason === "not_planned" ? "wont" : "done",
          ack: i.labels.some((l) => l.name === "da-nhan"),
          note: i.body?.match(mark)?.[1],
        }));
        setData({ list, fail: false });
      })
      .catch(() => live && setData({ list: [], fail: true }));
    return () => {
      live = false;
    };
  }, [app.id, app.repo]);
  return data;
}

/* ---------- Opening the dialog from anywhere ---------- */
export const FEEDBACK_EVENT = "hub:feedback";
export interface Prefill {
  note?: Note;
  kind?: Kind;
  path?: string;
  title?: string;
  part?: string;
  state?: string;
}
export const askFeedback = (p: Prefill = {}) => window.dispatchEvent(new CustomEvent<Prefill>(FEEDBACK_EVENT, { detail: p }));
