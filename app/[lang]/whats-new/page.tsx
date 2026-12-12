import type { Metadata } from "next";
import NewsView from "@/components/NewsView";
import newsJson from "@/content/whats-new.json";
import { getTopics } from "@/lib/topics";
import { getEntries } from "@/lib/catalog";
import type { Lang, NewsItem } from "@/lib/types";
import { t } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/whats-new">): Promise<Metadata> {
  return { title: t((await params).lang as Lang, "nw_title") };
}

export default async function WhatsNewPage({ params }: PageProps<"/[lang]/whats-new">) {
  const lang = (await params).lang as Lang;
  const items = newsJson as NewsItem[];
  const topics = Object.fromEntries(getTopics().map((x) => [x.id, x.title[lang]]));
  const labels: Record<string, string> = {};
  for (const n of items) {
    if (!n.link) continue;
    const [kind, v] = n.link.split(":");
    if (kind === "topic") labels[n.link] = topics[v];
    else {
      const [type, id] = v.split("/");
      labels[n.link] = getEntries(type).find((e) => e.id === id)?.name ?? id;
    }
  }
  return (
    <div>
      <p className="text-sm font-semibold text-accent-ink">{t(lang, "nw_eyebrow")}</p>
      <h1 className="mt-1 text-[28px] font-extrabold leading-9 tracking-tight">{t(lang, "nw_title")}</h1>
      <p className="mt-2 max-w-3xl text-muted">{t(lang, "nw_sub", { n: items.length })}</p>
      <NewsView lang={lang} items={items} labels={labels} />
    </div>
  );
}
