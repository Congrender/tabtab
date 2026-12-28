import { figSrc, type Guide, type GuideItem } from "@/lib/guide";
import { t } from "@/lib/i18n";
import type { L10n, Lang } from "@/lib/types";
import { SectionTitle } from "./ui";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const text = (v: string | L10n, lang: Lang) => (typeof v === "string" ? v : v[lang]);
export const groupId = (i: number) => `g-${i + 1}`;

function Item({ item, lang }: { item: GuideItem; lang: Lang }) {
  const def = text(item.def, lang);
  return (
    <li className="p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-semibold" lang="en">
          {item.name}
        </h3>
        {def && (
          <span className="text-sm text-muted">
            {t(lang, "gd_default")} <span className="font-mono text-ink">{def}</span>
          </span>
        )}
      </div>
      <p className="mt-1 max-w-[72ch] leading-[26px]">{item.text[lang]}</p>
      {item.try && (
        <p className="mt-1 max-w-[72ch] text-sm leading-[22px] text-muted">
          <span className="font-semibold text-ink">{t(lang, "gd_try")}</span> {item.try[lang]}
        </p>
      )}
      {item.fig && item.caps && (
        <div className={`mt-3 grid gap-2 sm:gap-3 ${item.caps.length === 3 ? "grid-cols-3" : "grid-cols-2 sm:max-w-[67%]"}`}>
          {item.caps.map((c, i) => (
            <figure key={i} className="min-w-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={BASE + figSrc(item.fig!, i)} alt={`${item.name}: ${c[lang]}`} width={480} height={360} loading="lazy" className="w-full rounded-md border border-line" />
              <figcaption className="mt-1 text-[12px] leading-[18px] text-muted sm:text-sm">{c[lang]}</figcaption>
            </figure>
          ))}
        </div>
      )}
    </li>
  );
}

/** "When to use it" and the quick start: the first thing on an explained entry. */
export function GuideIntro({ guide, lang }: { guide: Guide; lang: Lang }) {
  return (
    <section>
      <SectionTitle icon="Compass">{t(lang, "gd_when")}</SectionTitle>
      <ul className="max-w-[72ch] list-disc space-y-1.5 pl-5 leading-[26px] marker:text-muted">
        {guide.when.map((w) => (
          <li key={w.en}>{w[lang]}</li>
        ))}
      </ul>
      {guide.start && (
        <p className="mt-4 max-w-[72ch] rounded-lg bg-accent-soft p-4 leading-[26px]">
          <span className="font-semibold">{t(lang, "gd_start")}</span> {guide.start[lang]}
        </p>
      )}
    </section>
  );
}

/** The few settings to learn first, on entries without a deep dive. */
export function GuideKeys({ guide, lang }: { guide: Guide; lang: Lang }) {
  if (!guide.keys?.length) return null;
  return (
    <section>
      <SectionTitle icon="SlidersHorizontal">{t(lang, "gd_keys")}</SectionTitle>
      <dl className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-raised">
        {guide.keys.map((k) => (
          <div key={k.name} className="grid gap-x-6 gap-y-0.5 p-4 sm:grid-cols-[180px_minmax(0,1fr)]">
            <dt className="min-w-0 break-words font-semibold" lang="en">
              {k.name}
            </dt>
            <dd className="leading-[26px]">{k.text[lang]}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function GuideDeep({ guide, lang }: { guide: Guide; lang: Lang }) {
  if (!guide.groups) return null;
  return (
    <section aria-labelledby="deep">
      <SectionTitle icon="Layers" id="deep">
        {t(lang, "lv_3")}
      </SectionTitle>
      <nav aria-label={t(lang, "lv_3")} className="flex flex-wrap gap-2">
        {guide.groups.map((g, i) => (
          <a key={i} href={`#${groupId(i)}`} className="inline-flex min-h-8 items-center rounded-full border border-line px-3 py-1 text-sm text-muted hover:border-line-strong hover:text-ink">
            {g.title[lang]}
          </a>
        ))}
      </nav>
      <div className="mt-6 space-y-8">
        {guide.groups.map((g, i) => (
          <div key={i} id={groupId(i)} className="scroll-mt-20">
            <h3 className="mb-2 font-bold">{g.title[lang]}</h3>
            <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-raised">
              {g.items.map((it) => (
                <Item key={it.name} item={it} lang={lang} />
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-3 max-w-[72ch] text-[12px] leading-[18px] text-muted">{t(lang, "gd_note")}</p>
    </section>
  );
}

export function GuideRecipes({ guide, lang }: { guide: Guide; lang: Lang }) {
  if (!guide.recipes?.length) return null;
  return (
    <section>
      <SectionTitle icon="Target">{t(lang, "gd_recipes")}</SectionTitle>
      <div className="grid gap-3 sm:grid-cols-2">
        {guide.recipes.map((r) => (
          <div key={r.title.en} className="rounded-lg border border-line bg-raised p-4">
            <h3 className="font-semibold">{r.title[lang]}</h3>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm leading-[22px]">
              {r.rows.map(([k, v]) => (
                <div key={text(k, lang)} className="contents">
                  <dt className="text-muted">{text(k, lang)}</dt>
                  <dd>{v[lang]}</dd>
                </div>
              ))}
            </dl>
            {r.note && <p className="mt-2 text-sm leading-[22px] text-muted">{r.note[lang]}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

export function GuidePitfalls({ guide, lang }: { guide: Guide; lang: Lang }) {
  return (
    <section>
      <SectionTitle icon="LifeBuoy">{t(lang, "gd_pitfalls")}</SectionTitle>
      <dl className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-raised">
        {guide.pitfalls.map((p) => (
          <div key={p.q.en} className="p-4">
            <dt className="font-semibold">{p.q[lang]}</dt>
            <dd className="mt-1 max-w-[72ch] leading-[26px]">{p.a[lang]}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
