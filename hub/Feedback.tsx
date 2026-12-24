"use client";
import { useEffect, useRef, useState } from "react";
import { Bug, CircleHelp, CircleX, Copy, Download, ExternalLink, Lightbulb, MessageSquarePlus, MonitorX, Pencil, Plus, Send, ShieldCheck, Trash2, Upload, X } from "lucide-react";
import { useHub } from "./context";
import { FEEDBACK_EVENT, KINDS, asText, askFeedback, issueUrl, kindOf, newId, parseFile, useFeedback, useTickets, type Kind, type Note, type Prefill, type Ticket } from "./feedback";
import { PageHead } from "./ui";

const ICON = { wrong: CircleX, mismatch: MonitorX, ui: Bug, unclear: CircleHelp, idea: Lightbulb, ok: ShieldCheck } satisfies Record<Kind, unknown>;
const field = "w-full rounded-hub border border-hub-line bg-hub-bg px-3 text-[15px] focus:border-hub-accent";
const btn = "inline-flex min-h-11 items-center gap-1.5 rounded-hub border border-hub-line px-3 text-sm hover:border-hub-accent disabled:opacity-40";
const primary = "inline-flex min-h-11 items-center gap-2 rounded-hub bg-hub-accent px-4 font-semibold text-hub-on-accent";

/** Top bar button. */
export function FeedbackIconButton() {
  const { tr } = useHub();
  const label = tr("Góp ý trang này", "Give feedback on this page");
  return (
    <button type="button" onClick={() => askFeedback()} aria-label={label} title={label} className="hidden h-11 w-11 shrink-0 place-items-center rounded-hub border border-hub-line bg-hub-card text-hub-accent-ink hover:border-hub-accent sm:grid">
      <MessageSquarePlus size={18} aria-hidden />
    </button>
  );
}

/** Button at the bottom of every page. */
export function FeedbackFooterButton() {
  const { tr } = useHub();
  return (
    <button type="button" onClick={() => askFeedback()} className="inline-flex min-h-11 items-center gap-2 rounded-hub border border-hub-line px-4 text-left text-sm hover:border-hub-accent">
      <MessageSquarePlus size={17} className="shrink-0 text-hub-accent-ink" aria-hidden />
      {tr("Thấy chỗ sai hoặc khó hiểu? Góp ý trang này", "Something wrong or unclear? Give feedback on this page")}
    </button>
  );
}

/** Mount once in the layout. Any page opens it with askFeedback(). */
export function FeedbackDialog() {
  const { app, lang, path, tr } = useHub();
  const { save, mark } = useFeedback(app);
  const dialog = useRef<HTMLDialogElement>(null);
  const here = useRef({ path, build: app.build });
  here.current = { path, build: app.build };
  const [note, setNote] = useState<Note | null>(null);
  const [parts, setParts] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ sent: boolean; pasted: boolean | null } | null>(null);

  useEffect(() => {
    const open = (e: Event) => {
      const p = (e as CustomEvent<Prefill>).detail ?? {};
      const main = document.getElementById("main");
      const thisPage = !p.path || p.path === here.current.path;
      const headings = thisPage && !p.note ? [...(main?.querySelectorAll("h2") ?? [])].map((h) => h.textContent?.trim() ?? "") : [];
      setParts([...new Set([p.part ?? "", ...headings])].filter(Boolean));
      setError("");
      setDone(null);
      setNote(p.note ?? {
        id: newId(),
        at: new Date().toISOString(),
        kind: p.kind ?? "wrong",
        text: "",
        path: p.path ?? here.current.path,
        title: p.title ?? main?.querySelector("h1")?.textContent?.trim() ?? document.title,
        part: p.part,
        state: p.state,
        build: here.current.build,
      });
      dialog.current?.showModal();
    };
    window.addEventListener(FEEDBACK_EVENT, open);
    return () => window.removeEventListener(FEEDBACK_EVENT, open);
  }, []);

  const set = (x: Partial<Note>) => {
    setError("");
    setNote((o) => o && { ...o, ...x });
  };
  const store = () => {
    if (!note) return null;
    if (!note.text.trim() && note.kind !== "ok") {
      setError(tr("Hãy ghi vài chữ để biết cần sửa gì.", "Write a few words so we know what to fix."));
      return null;
    }
    const clean = { ...note, text: note.text.trim(), soft: note.soft?.trim() || undefined };
    save(clean);
    return clean;
  };
  const send = async () => {
    const clean = store();
    if (!clean) return;
    const { url, paste } = issueUrl(app, clean, lang);
    const copy = paste ? navigator.clipboard.writeText(paste).then(() => true, () => false) : null;
    window.open(url, "_blank", "noopener");
    mark([clean.id], "github");
    setDone({ sent: true, pasted: copy && (await copy) });
  };
  const close = () => dialog.current?.close();

  return (
    <dialog ref={dialog} aria-labelledby="fb-title" onClick={(e) => e.target === dialog.current && !note?.text && close()} className="m-auto w-[min(560px,calc(100vw-24px))] rounded-hub-lg border border-hub-line bg-hub-card p-0 text-hub-fg shadow-2xl backdrop:bg-black/60">
      {note && (
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="fb-title" className="text-lg font-bold">{tr("Góp ý", "Feedback")}</h2>
              <p className="truncate text-sm text-hub-muted">{note.title}</p>
            </div>
            <button type="button" onClick={close} aria-label={tr("Đóng", "Close")} className="-mr-2 -mt-2 grid h-11 w-11 shrink-0 place-items-center rounded-hub hover:bg-hub-sunken">
              <X size={20} aria-hidden />
            </button>
          </div>
          {done ? (
            <div className="mt-4">
              <p role="status" className="rounded-hub bg-hub-ok-soft p-3 text-[15px]">
                {done.sent
                  ? tr("Đã lưu và mở phiếu GitHub ở tab mới. Bấm nút tạo phiếu ở đó thì góp ý mới được gửi.", "Saved, and a GitHub issue is open in a new tab. Your feedback is sent once you submit it there.")
                  : tr("Đã lưu trên trình duyệt này.", "Saved in this browser.")}
                {done.pasted === true && tr(" Nội dung khá dài nên đã được chép sẵn, bạn chỉ cần dán vào ô trên GitHub.", " The text is long, so it has been copied: paste it into the box on GitHub.")}
                {done.pasted === false && tr(" Nội dung quá dài để điền sẵn. Mở trang Góp ý và bấm Chép dạng chữ, rồi dán vào ô trên GitHub.", " The text is too long to fill in. Open the Feedback page, press Copy as text, then paste it on GitHub.")}
              </p>
              <button type="button" onClick={close} className={`${primary} mt-4`}>{tr("Xong", "Done")}</button>
            </div>
          ) : (
            <form className="mt-4 space-y-4" onSubmit={(e) => { e.preventDefault(); if (store()) setDone({ sent: false, pasted: null }); }}>
              <fieldset>
                <legend className="text-sm font-semibold">{tr("Loại", "Type")}</legend>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {KINDS.map((k) => {
                    const I = ICON[k.id];
                    return (
                      <label key={k.id} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-hub border px-2.5 text-[13px] leading-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-hub-accent ${note.kind === k.id ? "border-hub-accent bg-hub-accent-soft font-semibold" : "border-hub-line hover:border-hub-line2"}`}>
                        <input type="radio" name="fb-kind" value={k.id} checked={note.kind === k.id} onChange={() => set({ kind: k.id })} className="sr-only" />
                        <I size={16} className="shrink-0" aria-hidden />
                        {k.label[lang]}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              {parts.length > 1 && (
                <div>
                  <label htmlFor="fb-part" className="text-sm font-semibold">{tr("Ở phần nào", "Which part")} <span className="font-normal text-hub-muted">{tr("(không bắt buộc)", "(optional)")}</span></label>
                  <select id="fb-part" value={note.part ?? ""} onChange={(e) => set({ part: e.target.value || undefined, state: undefined })} className={`${field} mt-1.5 h-11`}>
                    <option value="">{tr("Cả trang", "Whole page")}</option>
                    {parts.map((p) => <option key={p}>{p}</option>)}
                  </select>
                </div>
              )}
              {note.state && <p className="text-[13px] leading-5 text-hub-muted">{tr("Ghi kèm các giá trị đang đặt", "Current settings are included")}: {note.state}</p>}
              <div>
                <label htmlFor="fb-text" className="text-sm font-semibold">{tr("Nội dung", "Details")}</label>
                <textarea id="fb-text" rows={5} maxLength={4000} value={note.text} aria-invalid={!!error} aria-describedby={error ? "fb-error" : undefined} onChange={(e) => set({ text: e.target.value })} placeholder={kindOf(note.kind).hint[lang]} className={`${field} mt-1.5 py-2.5 leading-6`} />
                {error && <p id="fb-error" role="alert" className="mt-1 text-sm text-hub-danger">{error}</p>}
              </div>
              {(note.kind === "ok" || note.kind === "mismatch") && (
                <div>
                  <label htmlFor="fb-soft" className="text-sm font-semibold">{tr("Bản phần mềm bạn dùng", "Your software version")}</label>
                  <input id="fb-soft" value={note.soft ?? ""} maxLength={100} onChange={(e) => set({ soft: e.target.value })} placeholder={`${tr("Ví dụ", "Example")}: ${app.software}`} className={`${field} mt-1.5 h-11`} />
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={send} className={primary}>{tr("Lưu và gửi lên GitHub", "Save and send to GitHub")}</button>
                <button type="submit" className={`${btn} px-4 font-semibold`}>{tr("Chỉ lưu ở máy này", "Save on this device only")}</button>
              </div>
              <p className="text-[13px] leading-5 text-hub-muted">
                {tr("Phiếu trên GitHub là công khai và cần tài khoản GitHub. Đừng ghi thông tin riêng tư. Chưa có tài khoản thì lưu ở máy này, rồi xuất thành tệp ở trang Góp ý để gửi cho người làm app.", "GitHub issues are public and need a GitHub account. Do not include private information. No account? Save on this device, then export a file from the Feedback page and send it to the app's maker.")}
              </p>
            </form>
          )}
        </div>
      )}
    </dialog>
  );
}

const day = (s: string) => s.slice(0, 10).split("-").reverse().join("/");
const TONE = { info: "bg-hub-info-soft", ok: "bg-hub-ok-soft", warn: "bg-hub-warn-soft", off: "bg-hub-sunken" };

/** The Feedback page. */
export function FeedbackPage() {
  const { app, lang, Link, tr } = useHub();
  const { notes, remove, mark, merge } = useFeedback(app);
  const tickets = useTickets(app);
  const [ready, setReady] = useState(false);
  const [filter, setFilter] = useState("all");
  const [message, setMessage] = useState("");
  const [deleting, setDeleting] = useState("");
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => setReady(true), []);
  if (!ready) return <div className="h-96" aria-busy="true" />;

  const mine = new Map<string, Ticket>();
  tickets?.list.forEach((t) => t.note && mine.set(t.note, t));
  const waiting = notes.filter((n) => !n.sent && !mine.has(n.id));
  const shown = notes.filter((n) => filter === "all" || (filter === "wait" ? waiting.includes(n) : n.kind === filter));
  const others = tickets?.list.filter((t) => t.ack && !(t.note && notes.some((n) => n.id === t.note))) ?? [];

  const ticketStatus = (t: Ticket): [string, string] =>
    t.state === "done" ? [tr("Đã xử lý", "Fixed"), TONE.ok]
      : t.state === "wont" ? [tr("Không làm", "Not planned"), TONE.off]
        : [t.ack ? tr("Đang xử lý", "In progress") : tr("Đang chờ xử lý", "Waiting for review"), TONE.info];
  const status = (n: Note): [string, string] => {
    const t = mine.get(n.id);
    if (t) return ticketStatus(t);
    if (n.sent === "github") return [tr("Đã mở phiếu, chờ GitHub xác nhận", "Issue opened, waiting for GitHub"), TONE.warn];
    if (n.sent === "file") return [tr("Đã xuất tệp", "Exported"), TONE.info];
    return [tr("Chưa gửi", "Not sent"), TONE.warn];
  };

  const exportFile = () => {
    const a = document.createElement("a");
    const now = new Date();
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: app.id, build: app.build, exported: now.toISOString(), notes }, null, 1)], { type: "application/json" }));
    a.download = `${app.id}-gop-y-${now.toLocaleDateString("sv")}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    mark(waiting.map((n) => n.id), "file");
    setMessage(tr(`Đã xuất ${notes.length} góp ý ra tệp.`, `Exported ${notes.length} to a file.`));
  };
  const copy = (list: Note[]) =>
    navigator.clipboard.writeText(list.map((n) => asText(n, lang)).join("\n\n---\n\n")).then(
      () => setMessage(tr(`Đã chép ${list.length} góp ý.`, `Copied ${list.length}.`)),
      () => setMessage(tr("Trình duyệt không cho chép. Hãy dùng nút Xuất tệp.", "The browser blocked copying. Use Export file.")),
    );
  const send = (n: Note) => {
    const { url, paste } = issueUrl(app, n, lang);
    if (paste) void copy([n]);
    window.open(url, "_blank", "noopener");
    mark([n.id], "github");
  };
  const restore = async (f: File) => {
    try {
      const added = merge(parseFile(app, await f.text()));
      setMessage(tr(`Đã thêm ${added} góp ý từ tệp.`, `Added ${added} from the file.`));
    } catch {
      setMessage(tr("Tệp không đúng. Hãy chọn tệp đã xuất từ trang này.", "Wrong file. Choose one exported from this page."));
    }
  };
  const filters: [string, string, number][] = [
    ["all", tr("Tất cả", "All"), notes.length],
    ["wait", tr("Chưa gửi", "Not sent"), waiting.length],
    ...KINDS.map((k): [string, string, number] => [k.id, k.label[lang], notes.filter((n) => n.kind === k.id).length]),
  ];

  return (
    <div className="space-y-8">
      <PageHead eyebrow={tr("Dự án", "Project")} title={tr("Góp ý", "Feedback")}>
        {tr("Ghi lỗi, chỗ khó hiểu và đề xuất để app tốt hơn. Trang nào cũng có nút Góp ý ở cuối trang.", "Report mistakes, unclear parts and ideas. Every page has a feedback button at the bottom.")}
      </PageHead>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => askFeedback({ kind: "idea", path: "/", title: tr("Toàn bộ app", "The whole app") })} className={primary}><Plus size={18} aria-hidden />{tr("Góp ý chung", "General feedback")}</button>
        <button type="button" onClick={exportFile} disabled={!notes.length} className={btn}><Download size={16} aria-hidden />{tr("Xuất tệp", "Export file")}</button>
        <button type="button" onClick={() => copy(notes)} disabled={!notes.length} className={btn}><Copy size={16} aria-hidden />{tr("Chép dạng chữ", "Copy as text")}</button>
        <button type="button" onClick={() => file.current?.click()} className={btn}><Upload size={16} aria-hidden />{tr("Khôi phục từ tệp", "Restore from file")}</button>
        <input ref={file} type="file" accept="application/json,.json" className="hidden" aria-hidden tabIndex={-1} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void restore(f); }} />
        <span role="status" className="text-sm text-hub-muted">{message}</span>
      </div>
      {waiting.length > 0 && (
        <p className="rounded-hub bg-hub-warn-soft p-4 text-[15px]">
          <b>{tr(`${waiting.length} góp ý chưa gửi.`, `${waiting.length} not sent yet.`)}</b> {tr("Chúng chỉ nằm trên trình duyệt này và sẽ mất nếu bạn xóa dữ liệu trình duyệt.", "They exist only in this browser and are lost if you clear its data.")}
        </p>
      )}
      <section>
        <h2 className="text-xl font-bold">{tr("Góp ý của bạn", "Your feedback")}</h2>
        {notes.length > 0 && (
          <div role="group" aria-label={tr("Lọc góp ý", "Filter feedback")} className="mt-3 flex flex-wrap gap-1.5">
            {filters.filter(([id, , count]) => id === "all" || count > 0 || filter === id).map(([id, label, count]) => (
              <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} className={`min-h-10 rounded-hub border px-3 text-[13px] ${filter === id ? "border-hub-accent bg-hub-accent-soft font-semibold" : "border-hub-line hover:border-hub-line2"}`}>
                {label} <span className="font-mono text-hub-muted">{count}</span>
              </button>
            ))}
          </div>
        )}
        {!notes.length ? (
          <p className="mt-3 rounded-hub-lg border border-dashed border-hub-line2 p-6 text-center text-hub-muted">
            {tr("Chưa có góp ý nào. Khi gặp chỗ sai hoặc thử một bài thấy đúng, bấm nút Góp ý ở ngay trang đó.", "Nothing yet. When something is wrong, or a lesson works as described, press the feedback button on that page.")}
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {shown.map((n) => {
              const t = mine.get(n.id);
              const [label, tone] = status(n);
              const I = ICON[n.kind];
              return (
                <li key={n.id} data-note className="rounded-hub-lg border border-hub-line bg-hub-card p-4">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="inline-flex items-center gap-1.5 font-semibold"><I size={16} className="text-hub-accent-ink" aria-hidden />{kindOf(n.kind).label[lang]}</span>
                    <span className={`rounded px-2 text-[12px] font-semibold leading-5 ${tone}`}>{label}</span>
                    <span className="text-hub-muted">{day(n.at)}</span>
                  </div>
                  <p className="mt-1.5 text-[13px] text-hub-muted">
                    <Link href={n.path} className="text-hub-link underline">{n.title}</Link>
                    {n.part && ` › ${n.part}`}{n.state && ` (${n.state})`}{n.soft && ` · ${n.soft}`}
                  </p>
                  {n.text && <p className="mt-2 whitespace-pre-wrap break-words">{n.text}</p>}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {t ? (
                      <a href={t.url} target="_blank" rel="noopener" className={btn}>{tr("Phiếu", "Issue")} #{t.number}<ExternalLink size={14} aria-hidden /></a>
                    ) : (
                      <>
                        <button type="button" onClick={() => send(n)} className={btn}><Send size={15} aria-hidden />{n.sent === "github" ? tr("Mở lại phiếu", "Reopen the form") : tr("Gửi lên GitHub", "Send to GitHub")}</button>
                        <button type="button" onClick={() => askFeedback({ note: n })} className={btn}><Pencil size={15} aria-hidden />{tr("Sửa", "Edit")}</button>
                        {n.sent === "github" && <button type="button" onClick={() => mark([n.id], undefined)} className={btn}>{tr("Tôi chưa gửi", "I did not send it")}</button>}
                      </>
                    )}
                    {deleting === n.id ? (
                      <>
                        <button type="button" onClick={() => { remove(n.id); setDeleting(""); }} className={`${btn} border-hub-danger font-semibold`}>{tr("Xóa hẳn", "Delete for good")}</button>
                        <button type="button" onClick={() => setDeleting("")} className={btn}>{tr("Giữ lại", "Keep")}</button>
                      </>
                    ) : (
                      <button type="button" onClick={() => setDeleting(n.id)} className={btn}><Trash2 size={15} aria-hidden />{tr("Xóa", "Delete")}</button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <section>
        <h2 className="text-xl font-bold">{tr("Dự án đã tiếp nhận", "Accepted by the project")}</h2>
        {!tickets ? (
          <p className="mt-2 text-hub-muted">{tr("Đang đọc từ GitHub…", "Reading from GitHub…")}</p>
        ) : tickets.fail ? (
          <p className="mt-2 text-hub-muted">
            {tr("Chưa đọc được GitHub lúc này.", "GitHub cannot be read right now.")} <a className="text-hub-link underline" href={`https://github.com/${app.repo}/issues`} target="_blank" rel="noopener">{tr("Xem trực tiếp trên GitHub", "See the list on GitHub")}</a>
          </p>
        ) : !others.length ? (
          <p className="mt-2 text-hub-muted">{tr("Chưa có phiếu nào từ người khác. Phiếu sẽ hiện ở đây sau khi được duyệt.", "Nothing from other people yet. Issues appear here once accepted.")}</p>
        ) : (
          <ul className="mt-3 divide-y divide-hub-line rounded-hub-lg border border-hub-line bg-hub-card">
            {others.map((t) => {
              const [label, tone] = ticketStatus(t);
              return (
                <li key={t.number}>
                  <a href={t.url} target="_blank" rel="noopener" className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3 hover:bg-hub-sunken">
                    <span className="font-mono text-sm text-hub-muted">#{t.number}</span>
                    <span className="min-w-0 flex-1">{t.title}</span>
                    <span className={`rounded px-2 text-[12px] font-semibold leading-5 ${tone}`}>{label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
