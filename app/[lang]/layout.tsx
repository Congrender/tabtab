import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import LangSync from "@/components/LangSync";
import { getLessons, searchDocs, kindLabel } from "@/lib/content";
import { isLang, LANGS } from "@/lib/types";
import { t } from "@/lib/i18n";

export const dynamicParams = false;
export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export default async function LangLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const lessonIds = getLessons(lang).map((l) => l.id);
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-accent focus:px-4 focus:py-2 focus:text-on-accent">
        {t(lang, "skip_content")}
      </a>
      <LangSync lang={lang} />
      <Header lang={lang} docs={searchDocs(lang)} kinds={kindLabel(lang)} totalLessons={lessonIds.length} lessonIds={lessonIds} />
      <main id="main" className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6">
        {children}
      </main>
      <Footer lang={lang} />
    </>
  );
}
