import type { Metadata } from "next";
import Link from "next/link";
import { getLessons, troubles } from "@/lib/content";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import { Keys } from "@/components/Kbd";

export async function generateMetadata({ params }: PageProps<"/[lang]/help">): Promise<Metadata> {
  return { title: t((await params).lang as Lang, "help_title") };
}

export default async function HelpPage({ params }: PageProps<"/[lang]/help">) {
  const lang = (await params).lang as Lang;
  const lessons = getLessons(lang);
  return (
    <div className="max-w-3xl">
      <h1 className="text-[28px] font-extrabold leading-9 tracking-tight">{t(lang, "help_title")}</h1>
      <p className="mt-2 text-muted">{t(lang, "help_sub")}</p>
      <div className="mt-8 space-y-3">
        {troubles.map((h) => {
          const l = lessons.find((x) => x.id === h.lesson);
          return (
            <details key={h.id} id={h.id} className="group scroll-mt-24 rounded-lg border border-line bg-raised open:border-line-strong">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-semibold">
                {h.q[lang]}
                <span aria-hidden className="text-muted transition-transform group-open:rotate-45">+</span>
              </summary>
              <div className="px-4 pb-4">
                <p>{h.a[lang]}</p>
                {h.keys.length > 0 && (
                  <p className="mt-3 flex flex-wrap gap-3">
                    {h.keys.map((k) => (
                      <Keys key={k} combo={k} />
                    ))}
                  </p>
                )}
                {l && (
                  <p className="mt-3 text-sm">
                    <Link className="text-link underline" href={`/${lang}/lessons/${l.id}/`}>
                      {t(lang, "go_lesson")} {l.id}: {l.title[lang]}
                    </Link>
                  </p>
                )}
              </div>
            </details>
          );
        })}
      </div>
    </div>
  );
}
