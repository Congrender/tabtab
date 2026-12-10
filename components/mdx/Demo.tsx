import { Box } from "lucide-react";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";

/** Placeholder for the Three.js sandboxes planned for 1.0 (NavDemo, GRSDemo). */
export default function Demo({ lang, name }: { lang: Lang; name: string }) {
  return (
    <div className="my-6 flex min-h-40 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line-strong bg-sunken text-center text-muted" data-demo={name}>
      <Box size={32} aria-hidden className="text-accent-ink" />
      <p className="!m-0 text-sm">{t(lang, "sandbox_soon")}</p>
    </div>
  );
}
