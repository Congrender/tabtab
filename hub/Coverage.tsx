"use client";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ShieldCheck } from "lucide-react";
import { useHub, type L10n } from "./context";
import { askFeedback, useFeedback } from "./feedback";
import { PageHead } from "./ui";

/** Everything here is counted from the app's content at build time. Only goals and skipped chapters are declared by hand. */
export interface Bar {
  id: string;
  label: L10n;
  done: number;
  total: number;
  note?: L10n;
}
export interface Chapter {
  id: string;
  name: L10n;
  total: number;
  /** pages the app explains (topic, catalog entry, settings, summary) */
  explained: number;
  /** pages a lesson is based on */
  lessons: number;
  /** pages covered by either */
  used: number;
  /** reason this chapter is left out on purpose */
  skip?: L10n;
}
export interface Book {
  id: string;
  name: L10n;
  /** what one row is: "trang", "node" */
  unit: L10n;
  chapters: Chapter[];
}
export interface CoverageData {
  stages: Bar[];
  bars: Bar[];
  /** lessons nobody has redone in the software yet, most useful first */
  queue: { id: string; title: L10n; path: string; why?: L10n }[];
  books: Book[];
}
/** One page of a chapter: title, link, explained in the app, lessons that use it. */
export interface CoverageRow {
  title: string;
  href: string;
  explained?: string | boolean;
  lessons: { id: string; path: string }[];
}

const box = "min-h-10 rounded-hub border px-3 text-[13px]";

function usePercent() {
  const { lang } = useHub();
  return (a: number, b: number) => {
    const p = b ? (a / b) * 100 : 0;
    // Round down, so an unfinished part never reads as 100%.
    const s = p > 0 && p < 10 ? (Math.floor(p * 10) / 10).toString() : String(Math.floor(p));
    return `${lang === "vi" ? s.replace(".", ",") : s}%`;
  };
}

function Meter({ bar }: { bar: Bar }) {
  const { lang, num } = useHub();
  const pct = usePercent();
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="font-semibold">{bar.label[lang]}</span>
        <span className="ml-auto whitespace-nowrap font-mono text-sm">{num(bar.done)} / {num(bar.total)} <b className="ml-2 inline-block w-12 text-right">{pct(bar.done, bar.total)}</b></span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-hub-sunken" aria-hidden>
        <div className={`h-full rounded-full ${bar.done >= bar.total ? "bg-hub-ok" : "bg-hub-accent"}`} style={{ width: `${Math.min(100, (bar.done / bar.total) * 100)}%` }} />
      </div>
      {bar.note && <p className="mt-1 text-[13px] leading-5 text-hub-muted">{bar.note[lang]}</p>}
    </li>
  );
}

function Pages({ load }: { load: () => Promise<CoverageRow[]> }) {
  const { Link, num, tr } = useHub();
  const [rows, setRows] = useState<CoverageRow[] | null | "fail">(null);
  const [have, setHave] = useState(false);
  const [limit, setLimit] = useState(60);
  const loader = useRef(load);
  useEffect(() => {
    let live = true;
    loader.current().then((r) => live && setRows(r), () => live && setRows("fail"));
    return () => {
      live = false;
    };
  }, []);
  if (!rows) return <p className="p-4 text-sm text-hub-muted">{tr("Đang tải…", "Loading…")}</p>;
  if (rows === "fail") return <p className="p-4 text-sm text-hub-muted">{tr("Không tải được danh sách. Hãy thử tải lại trang.", "The list could not be loaded. Try reloading the page.")}</p>;
  const used = rows.filter((r) => r.explained || r.lessons.length);
  const list = have ? used : rows.filter((r) => !used.includes(r));
  const tab = (value: boolean, label: string) => (
    <button type="button" aria-pressed={have === value} onClick={() => { setHave(value); setLimit(60); }} className={`${box} ${have === value ? "border-hub-accent bg-hub-accent-soft font-semibold" : "border-hub-line"}`}>{label}</button>
  );
  return (
    <div className="border-t border-hub-line bg-hub-bg p-4">
      <div className="flex flex-wrap gap-1.5">
        {tab(false, `${tr("Còn thiếu", "Missing")} ${num(rows.length - used.length)}`)}
        {tab(true, `${tr("Đã có", "Covered")} ${num(used.length)}`)}
      </div>
      <ul className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {list.slice(0, limit).map((r) => (
          <li key={r.href} className="min-w-0 break-words py-0.5">
            <Link href={r.href} className="text-hub-link hover:underline">{r.title}</Link>
            {typeof r.explained === "string" && <> <Link href={r.explained} className="ml-1 text-[12px] text-hub-muted underline">{tr("giải thích", "explained")}</Link></>}
            {r.lessons.map((l) => <span key={l.id}> <Link href={l.path} className="ml-1 text-[12px] text-hub-muted underline">{tr("bài", "lesson")} {l.id}</Link></span>)}
          </li>
        ))}
      </ul>
      {!list.length && <p className="mt-3 text-sm text-hub-muted">{tr("Không có mục nào.", "Nothing here.")}</p>}
      {list.length > limit && <button type="button" onClick={() => setLimit(limit + 200)} className={`${box} mt-3 border-hub-line hover:border-hub-accent`}>{tr("Hiện thêm, còn", "Show more, remaining")} {num(list.length - limit)}</button>}
    </div>
  );
}

export function CoveragePage({ data, loadRows }: { data: CoverageData; loadRows: (book: string, chapter: string) => Promise<CoverageRow[]> }) {
  const { app, lang, Link, num, tr } = useHub();
  const pct = usePercent();
  const { notes } = useFeedback(app);
  const [bookId, setBook] = useState(data.books[0].id);
  const [open, setOpen] = useState("");
  const [all, setAll] = useState(false);
  const book = data.books.find((b) => b.id === bookId)!;
  const current = data.stages.find((s) => s.done < s.total);
  const totals = (b: Book) => b.chapters.filter((c) => !c.skip).reduce((s, c) => ({ used: s.used + c.used, total: s.total + c.total }), { used: 0, total: 0 });
  const said = (path: string) => notes.find((n) => n.path === path && (n.kind === "ok" || n.kind === "mismatch"));
  const level = (c: Chapter): [string, string] =>
    c.skip ? [tr("Không làm", "Left out"), "bg-hub-sunken text-hub-muted"]
      : c.lessons ? [tr("Có bài học", "Has lessons"), "bg-hub-accent-soft"]
        : c.explained ? [tr("Có giải thích", "Explained"), "bg-hub-info-soft"]
          : [tr("Chỉ có link", "Link only"), "bg-hub-warn-soft"];
  const columns = "md:grid-cols-[minmax(0,1fr)_72px_84px_84px_116px_24px]";
  const cell = "hidden text-right font-mono text-sm md:block";

  return (
    <div className="space-y-10">
      <PageHead eyebrow={tr("Dự án", "Project")} title={tr("Độ phủ", "Coverage")}>
        {tr(`App đã làm được bao nhiêu so với tài liệu gốc. Số liệu tự tính lại mỗi lần đăng bản mới. Bản hiện tại: ${app.build}.`, `How much of the original documentation the app covers. Counted again each time a new version is published. Current version: ${app.build}.`)}
      </PageHead>

      <section>
        <h2 className="text-xl font-bold">{tr("Giai đoạn", "Stages")}</h2>
        <ol className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {data.stages.map((s, i) => {
            const ok = s.done >= s.total;
            return (
              <li key={s.id} aria-current={s === current ? "step" : undefined} className={`rounded-hub-lg border p-3 ${s === current ? "border-hub-accent bg-hub-accent-soft" : "border-hub-line bg-hub-card"}`}>
                <p className="flex items-center gap-2 text-sm text-hub-muted">
                  {ok ? <Check size={16} className="text-hub-ok" aria-label={tr("Xong", "Done")} /> : <span className="font-mono">{i + 1}</span>}
                  {s === current && <b className="text-hub-accent-ink">{tr("Đang ở đây", "We are here")}</b>}
                </p>
                <p className="mt-1 font-semibold leading-5">{s.label[lang]}</p>
                <p className="mt-1 font-mono text-[13px] text-hub-muted">{num(s.done)} / {num(s.total)}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <section>
        <h2 className="text-xl font-bold">{tr("Tiến độ từng phần", "Progress by part")}</h2>
        <ul className="mt-1 divide-y divide-hub-line">{data.bars.map((b) => <Meter key={b.id} bar={b} />)}</ul>
      </section>

      <section id="can-thu">
        <h2 className="text-xl font-bold">{tr("Bài cần thử trong phần mềm", "Lessons to try in the software")}</h2>
        <p className="mt-1 max-w-3xl text-hub-muted">
          {tr("Làm theo bài trong phần mềm thật, rồi bấm một trong hai nút. Bài được xác nhận đúng sẽ đổi nhãn thành “Đã thử trong phần mềm” ở lần đăng sau.", "Follow the lesson in the real software, then press one of the two buttons. Confirmed lessons are relabelled “Tried in the software” in a later version.")}
        </p>
        {!data.queue.length ? <p className="mt-3">{tr("Mọi bài đã được thử.", "Every lesson has been tried.")}</p> : (
          <ul className="mt-3 divide-y divide-hub-line rounded-hub-lg border border-hub-line bg-hub-card">
            {(all ? data.queue : data.queue.slice(0, 6)).map((q) => {
              const s = said(q.path);
              const about = { path: q.path, title: q.title[lang] };
              return (
                <li key={q.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3">
                  <div className="min-w-0 flex-1 basis-64">
                    <Link href={q.path} className="font-semibold hover:text-hub-accent-ink">{q.title[lang]}</Link>
                    {q.why && <p className="text-[13px] leading-5 text-hub-muted">{q.why[lang]}</p>}
                  </div>
                  {s ? (
                    <span className="rounded bg-hub-info-soft px-2 py-1 text-[13px]">
                      {s.kind === "ok" ? tr("Bạn đã ghi: đúng", "You noted: correct") : tr("Bạn đã ghi: không khớp", "You noted: differs")}{!s.sent && tr(", chưa gửi", ", not sent")}
                    </span>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      <button type="button" onClick={() => askFeedback({ kind: "ok", ...about })} className={`${box} inline-flex items-center gap-1.5 border-hub-line hover:border-hub-accent`}><ShieldCheck size={16} className="text-hub-ok" aria-hidden />{tr("Đã thử, đúng", "Tried it, correct")}</button>
                      <button type="button" onClick={() => askFeedback({ kind: "mismatch", ...about })} className={`${box} border-hub-line hover:border-hub-accent`}>{tr("Không khớp", "Differs")}</button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {!all && data.queue.length > 6 && <button type="button" onClick={() => setAll(true)} className={`${box} mt-3 border-hub-line hover:border-hub-accent`}>{tr(`Hiện cả ${data.queue.length} bài`, `Show all ${data.queue.length} lessons`)}</button>}
      </section>

      <section>
        <h2 className="text-xl font-bold">{tr("Theo từng chương tài liệu", "By documentation chapter")}</h2>
        {data.books.length > 1 && (
          <div role="group" aria-label={tr("Chọn bộ tài liệu", "Choose a set")} className="mt-3 grid gap-2 sm:grid-cols-2">
            {data.books.map((b) => {
              const n = totals(b);
              return (
                <button key={b.id} type="button" aria-pressed={b === book} onClick={() => { setBook(b.id); setOpen(""); }} className={`rounded-hub-lg border p-4 text-left ${b === book ? "border-hub-accent bg-hub-accent-soft" : "border-hub-line bg-hub-card hover:border-hub-line2"}`}>
                  <span className="font-semibold">{b.name[lang]}</span>
                  <span className="mt-1 block font-mono text-lg">{num(n.used)} / {num(n.total)} <span className="text-sm text-hub-muted">{pct(n.used, n.total)}</span></span>
                </button>
              );
            })}
          </div>
        )}
        <p className="mt-3 max-w-3xl text-sm text-hub-muted">
          {data.books.length === 1 && <b className="text-hub-fg">{num(totals(book).used)} / {num(totals(book).total)} {book.unit[lang]}, {pct(totals(book).used, totals(book).total)}. </b>}
          {tr("“Đã có” nghĩa là app có bài học hoặc giải thích dựa trên mục đó, không phải đã nói hết mọi thứ trong đó. Chương “Không làm” không tính vào phần trăm.", "“Covered” means a lesson or explanation is based on that item, not that everything in it is taught. Chapters left out do not count towards the percentage.")}
        </p>
        <div className="mt-3 overflow-hidden rounded-hub-lg border border-hub-line bg-hub-card">
          <div className={`hidden gap-3 border-b border-hub-line px-4 py-2 text-[12px] font-semibold text-hub-muted md:grid ${columns}`}>
            <span>{tr("Chương", "Chapter")}</span>
            <span className="text-right first-letter:uppercase">{book.unit[lang]}</span>
            <span className="text-right">{tr("Giải thích", "Explained")}</span>
            <span className="text-right">{tr("Trong bài", "In lessons")}</span>
            <span>{tr("Mức", "Level")}</span>
            <span />
          </div>
          <ul className="divide-y divide-hub-line">
            {[...book.chapters].sort((x, y) => Number(!!x.skip) - Number(!!y.skip)).map((c) => {
              const [label, tone] = level(c);
              const on = open === c.id;
              return (
                <li key={c.id}>
                  <button type="button" aria-expanded={on} onClick={() => setOpen(on ? "" : c.id)} className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 py-2.5 text-left hover:bg-hub-sunken ${columns}`}>
                    <span className={`font-medium ${c.skip ? "text-hub-muted" : ""}`}>{c.name[lang]}{c.skip && <span className="block text-[13px] font-normal">{c.skip[lang]}</span>}</span>
                    <span className={cell}>{num(c.total)}</span>
                    <span className={cell}>{c.explained ? num(c.explained) : "–"}</span>
                    <span className={cell}>{c.lessons ? num(c.lessons) : "–"}</span>
                    <span className={`justify-self-end rounded px-2 text-[12px] font-semibold leading-5 md:justify-self-start ${tone}`}>{label}</span>
                    <span className="col-span-2 text-[13px] text-hub-muted md:hidden">{num(c.total)} {book.unit[lang]}, {num(c.explained)} {tr("có giải thích", "explained")}, {num(c.lessons)} {tr("trong bài", "in lessons")}</span>
                    <ChevronDown size={18} aria-hidden className={`hidden text-hub-muted md:block ${on ? "rotate-180" : ""}`} />
                  </button>
                  {on && <Pages key={book.id + c.id} load={() => loadRows(book.id, c.id)} />}
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}
