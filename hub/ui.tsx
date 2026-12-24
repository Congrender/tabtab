"use client";
import type { ReactNode } from "react";
import { FlaskConical, ShieldCheck } from "lucide-react";
import { useHub } from "./context";

export function PageHead({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div>
      <p className="text-sm font-semibold text-hub-accent-ink">{eyebrow}</p>
      <h1 className="mt-1 text-[28px] font-extrabold leading-9 tracking-tight">{title}</h1>
      {children && <p className="mt-2 max-w-3xl text-hub-muted">{children}</p>}
    </div>
  );
}

/** One entry of content/verified.json. A lesson that is not listed has only been checked against the documentation. */
export interface VerifiedEntry {
  /** date the lesson was redone in the software, YYYY-MM-DD */
  checked: string;
  /** exact software version used */
  soft: string;
}

/** Whether a lesson was only checked against the documentation or also redone in the software. */
export function Verified({ entry }: { entry?: VerifiedEntry }) {
  const { tr } = useHub();
  const I = entry ? ShieldCheck : FlaskConical;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[12px] font-semibold leading-[18px] text-hub-fg ${entry ? "bg-hub-ok-soft" : "bg-hub-warn-soft"}`} title={entry && `${entry.soft} · ${entry.checked}`}>
      <I size={13} aria-hidden className="shrink-0" />
      {entry ? tr("Đã thử trong phần mềm", "Tried in the software") : tr("Theo tài liệu, chưa thử trong phần mềm", "From the docs, not yet tried in the software")}
    </span>
  );
}
