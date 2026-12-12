import type { Metadata } from "next";
import { Suspense } from "react";
import ManualReader from "@/components/ManualReader";
import { getLessons } from "@/lib/content";
import { lessonsByPage } from "@/lib/manual";
import { getTopics, topicsByPage } from "@/lib/topics";
import { catalogByPage } from "@/lib/catalog";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/manual/read">): Promise<Metadata> {
  return { title: t((await params).lang as Lang, "manual_eyebrow") };
}

export default async function ManualReadPage({ params }: PageProps<"/[lang]/manual/read">) {
  const lang = (await params).lang as Lang;
  return (
    <Suspense fallback={<p className="py-10 text-muted">{t(lang, "rd_loading")}</p>}>
      <ManualReader
        lang={lang}
        lessons={lessonsByPage()}
        lessonTitles={Object.fromEntries(getLessons(lang).map((l) => [l.id, l.title[lang]]))}
        topics={topicsByPage()}
        topicTitles={Object.fromEntries(getTopics().map((x) => [x.id, x.title[lang]]))}
        catalog={Object.fromEntries(Object.entries(catalogByPage()).map(([p, v]) => [p, v.join("/")]))}
      />
    </Suspense>
  );
}
