import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";

export default function Footer({ lang }: { lang: Lang }) {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-[1180px] px-4 py-6 text-sm leading-[22px] text-muted sm:px-6">
        <p>
          {t(lang, "credits")}{" "}
          <a className="text-link underline" href="https://creativecommons.org/licenses/by-sa/4.0/" rel="license noopener" target="_blank">
            CC BY-SA 4.0
          </a>{" "}
          ·{" "}
          <a className="text-link underline" href="https://docs.blender.org/manual/en/latest/" target="_blank" rel="noopener">
            Blender Manual
          </a>
        </p>
        <p className="mt-1">Blender® is a registered trademark of the Blender Foundation.</p>
      </div>
    </footer>
  );
}
