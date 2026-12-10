"use client";
import { Children, cloneElement, createContext, isValidElement, useCallback, useContext, useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { Keys } from "../Kbd";
import { chordFromKey, chordFromMouse, chordFromWheel, normChord, normSeq, usesMouse } from "./keys";

interface Ctx {
  lang: Lang;
  report: (qid: string, correct: boolean) => void;
}
const QuizCtx = createContext<Ctx>({ lang: "vi", report: () => {} });

export function Quiz({ children, lang, lessonId }: { children?: ReactNode; lang: Lang; lessonId: string }) {
  const total = Children.toArray(children).filter(isValidElement).length;
  const [results, setResults] = useState<Record<string, boolean>>({});
  const setQuiz = useStore((s) => s.setQuiz);
  // First answer counts: a retry after a wrong answer does not raise the score.
  const report = useCallback((qid: string, correct: boolean) => setResults((r) => (qid in r ? r : { ...r, [qid]: correct })), []);
  const answered = Object.keys(results).length;
  const score = Object.values(results).filter(Boolean).length;
  useEffect(() => {
    if (total && answered === total) setQuiz(lessonId, score);
  }, [answered, total, score, lessonId, setQuiz]);
  const ctx = useMemo(() => ({ lang, report }), [lang, report]);
  return (
    <QuizCtx.Provider value={ctx}>
      <div className="my-6 space-y-4">{children}</div>
      {answered > 0 && (
        <p className="text-sm font-semibold text-muted" aria-live="polite">
          {score}/{total} {t(lang, "quiz_score")}
        </p>
      )}
    </QuizCtx.Provider>
  );
}

/** Marker element: Question reads its props. */
export function Option(_: { id: string; children?: ReactNode }) {
  return null;
}

export function Question({ kind, answer, children }: { kind: "keys" | "choice"; answer: string; children?: ReactNode }) {
  const qid = useId();
  const { lang, report } = useContext(QuizCtx);
  const options: { id: string; label: ReactNode }[] = [];
  // MDX may wrap <Option>s in a paragraph together with the prompt, so search nested children too.
  const strip = (node: ReactNode): ReactNode =>
    Children.map(node, (c) => {
      if (!isValidElement<{ id?: string; children?: ReactNode }>(c)) return c;
      if (typeof c.props.id === "string" && typeof c.type !== "string") {
        options.push({ id: c.props.id, label: c.props.children });
        return null;
      }
      return c.props.children !== undefined ? cloneElement(c, undefined, strip(c.props.children)) : c;
    });
  const prompt = strip(children);
  return (
    <fieldset className="rounded-lg border border-line bg-raised p-4">
      <legend className="sr-only">{t(lang, "quiz_check")}</legend>
      <div className="font-medium [&>p]:m-0">{prompt}</div>
      {kind === "choice" ? (
        <Choice qid={qid} options={options} answer={answer} lang={lang} report={report} />
      ) : (
        <KeysAnswer qid={qid} answer={answer} lang={lang} report={report} />
      )}
    </fieldset>
  );
}

function Feedback({ ok, lang }: { ok: boolean | null; lang: Lang }) {
  if (ok === null) return null;
  return (
    <p role="status" className={`!mb-0 mt-3 flex items-center gap-2 text-sm font-semibold ${ok ? "text-success" : "text-danger"}`}>
      {ok ? <Check size={16} aria-hidden /> : <X size={16} aria-hidden />} {t(lang, ok ? "quiz_correct" : "quiz_wrong")}
    </p>
  );
}

function Choice({ qid, options, answer, lang, report }: { qid: string; options: { id: string; label: ReactNode }[]; answer: string } & Ctx & { qid: string }) {
  const [picked, setPicked] = useState<string | null>(null);
  const ok = picked === null ? null : picked === answer;
  return (
    <>
      <div role="radiogroup" className="mt-3 grid gap-2">
        {options.map((o) => {
          const state = picked === o.id ? (o.id === answer ? "border-success bg-success-soft" : "border-danger bg-danger-soft") : "border-line hover:border-line-strong";
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={picked === o.id}
              disabled={ok === true}
              onClick={() => {
                setPicked(o.id);
                report(qid, o.id === answer);
              }}
              className={`flex items-start gap-3 rounded-md border p-3 text-left ${state}`}
            >
              <span className="font-mono text-sm text-muted">{o.id.toUpperCase()}</span>
              <span>{o.label}</span>
            </button>
          );
        })}
      </div>
      <Feedback ok={ok} lang={lang} />
    </>
  );
}

function KeysAnswer({ qid, answer, lang, report }: { qid: string; answer: string } & Ctx) {
  const target = useMemo(() => normSeq(answer), [answer]);
  const mouse = usesMouse(answer);
  const wantsTab = target.some((c) => c.endsWith("TAB"));
  const [seq, setSeq] = useState<string[]>([]);
  const [ok, setOk] = useState<boolean | null>(null);
  const [revealed, setRevealed] = useState(false);

  const push = (chord: string) => {
    if (ok) return;
    const attempt = [...(ok === false ? [] : seq), chord];
    const n = attempt.map(normChord);
    if (n.every((c, i) => c === target[i])) {
      setSeq(attempt);
      if (n.length === target.length) {
        setOk(true);
        if (!revealed) report(qid, true);
      } else setOk(null);
      return;
    }
    // Wrong key: show it, count the miss, and let the next press start a fresh attempt.
    setSeq(attempt);
    setOk(false);
    report(qid, false);
  };

  return (
    <div className="mt-3">
      <div
        tabIndex={0}
        role="textbox"
        aria-label={t(lang, "quiz_press")}
        aria-readonly="true"
        onKeyDown={(e) => {
          if (e.key === "Tab" && !wantsTab) return; // never trap focus
          const c = chordFromKey(e.nativeEvent);
          if (!c) return;
          e.preventDefault();
          push(c);
        }}
        onMouseDown={(e) => {
          if (!mouse) return;
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
          push(chordFromMouse(e.nativeEvent));
        }}
        onWheel={(e) => mouse && push(chordFromWheel(e.nativeEvent))}
        onContextMenu={(e) => mouse && e.preventDefault()}
        className={`flex min-h-12 flex-wrap items-center gap-2 rounded-md border-2 border-dashed px-3 py-2 ${
          ok ? "border-success bg-success-soft" : ok === false ? "border-danger" : "border-line-strong focus:border-accent"
        } bg-sunken`}
      >
        {seq.length ? <Keys combo={seq.join(" ")} /> : <span className="text-sm text-muted">{t(lang, "quiz_press")}</span>}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
        <button type="button" onClick={() => { setSeq([]); setOk(null); }} className="inline-flex items-center gap-1 text-link underline">
          <RotateCcw size={14} aria-hidden /> {t(lang, "quiz_reset")}
        </button>
        {!revealed ? (
          <button type="button" onClick={() => { setRevealed(true); report(qid, false); }} className="text-link underline">
            {t(lang, "quiz_reveal")}
          </button>
        ) : (
          <span className="inline-flex items-center gap-2 text-muted">
            {t(lang, "quiz_answer")}: <Keys combo={answer} />
          </span>
        )}
      </div>
      <Feedback ok={ok} lang={lang} />
    </div>
  );
}
