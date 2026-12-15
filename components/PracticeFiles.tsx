import { Download } from "lucide-react";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import practice from "@/content/practice.json";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Downloadable starter / reference .blend files for a lesson (public/practice/). */
export default function PracticeFiles({ lesson, lang }: { lesson: string; lang: Lang }) {
  const list = practice.filter((p) => p.lesson === lesson);
  if (!list.length) return null;
  return (
    <section className="rounded-lg border border-line bg-raised p-4">
      <h2 className="text-[12px] font-semibold uppercase leading-[18px] tracking-wide text-muted">{t(lang, "practice_h")}</h2>
      <ul className="mt-2 space-y-3 text-sm">
        {list.map((p) => (
          <li key={p.file}>
            <a href={`${base}/practice/${p.file}`} download className="inline-flex items-center gap-2 font-semibold text-link hover:underline">
              <Download size={15} aria-hidden /> {p.title[lang]}
            </a>
            <span className="block text-muted">{p.desc[lang]}</span>
            <span className="block font-mono text-[11px] text-muted">{p.file}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[12px] text-muted">{t(lang, "practice_note")}</p>
    </section>
  );
}
