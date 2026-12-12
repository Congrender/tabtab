import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import LangSync from "@/components/LangSync";
import { getLessons, kindLabel, tracks } from "@/lib/content";
import { isLang, LANGS } from "@/lib/types";
import { t } from "@/lib/i18n";

export const dynamicParams = false;
export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export default async function LangLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const lessons = getLessons(lang).map((l) => ({ id: l.id, module: l.module }));
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-accent focus:px-4 focus:py-2 focus:text-on-accent">
        {t(lang, "skip_content")}
      </a>
      <LangSync lang={lang} />
      <Header lang={lang} kinds={kindLabel(lang)} lessons={lessons} tracks={tracks} footer={<Footer lang={lang} />}>
        {children}
      </Header>
    </>
  );
}
