"use client";
import { useState } from "react";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import { manualImg } from "./Figure";

export default function BeforeAfter({ before, after, caption, lang }: { before: string; after: string; caption?: string; lang: Lang }) {
  const [show, setShow] = useState<"before" | "after">("before");
  const tab = (k: "before" | "after") => (
    <button
      type="button"
      role="tab"
      aria-selected={show === k}
      onClick={() => setShow(k)}
      className={`h-8 rounded-md px-3 text-sm font-semibold ${show === k ? "bg-accent text-on-accent" : "text-muted hover:bg-hover"}`}
    >
      {t(lang, k)}
    </button>
  );
  return (
    <figure className="my-6">
      <div role="tablist" className="mb-2 inline-flex gap-1 rounded-lg border border-line bg-raised p-1">
        {tab("before")}
        {tab("after")}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={manualImg(show === "before" ? before : after)} alt={`${t(lang, show)}: ${caption ?? ""}`} className="max-w-full rounded-md border border-line bg-sunken" />
      {caption && <figcaption className="mt-2 text-sm leading-[22px] text-muted">{caption}</figcaption>}
    </figure>
  );
}
