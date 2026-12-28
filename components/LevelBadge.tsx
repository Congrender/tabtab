import type { Level } from "@/lib/catalog-shared";
import { t } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

/** Marks entries that say more than the one-line summary. */
export default function LevelBadge({ level, lang }: { level: Level; lang: Lang }) {
  if (level === 1) return null;
  return (
    <span className={`inline-flex h-[22px] shrink-0 items-center rounded-full px-2 text-[12px] font-semibold ${level === 3 ? "bg-accent-soft text-accent-ink" : "bg-sunken text-muted"}`}>
      {t(lang, level === 3 ? "lv_3" : "lv_2")}
    </span>
  );
}
