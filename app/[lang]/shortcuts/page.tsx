import type { Metadata } from "next";
import ShortcutsView from "@/components/ShortcutsView";
import shortcutsJson from "@/content/shortcuts.json";
import { getTopics } from "@/lib/topics";
import { getEntries } from "@/lib/catalog";
import type { Lang, Shortcut } from "@/lib/types";
import { t } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/shortcuts">): Promise<Metadata> {
  return { title: t((await params).lang as Lang, "sc_eyebrow") };
}

export default async function ShortcutsPage({ params }: PageProps<"/[lang]/shortcuts">) {
  const lang = (await params).lang as Lang;
  const list = shortcutsJson as Shortcut[];
  // Resolve link labels on the server so the client gets only what it shows.
  const topics = Object.fromEntries(getTopics().map((x) => [x.id, x.title[lang]]));
  const labels: Record<string, string> = {};
  for (const s of list) {
    if (!s.link) continue;
    const [kind, v] = s.link.split(":");
    if (kind === "topic") labels[s.link] = topics[v];
    else {
      const [type, id] = v.split("/");
      labels[s.link] = getEntries(type).find((e) => e.id === id)?.name ?? id;
    }
  }
  return (
    <div>
      <p className="text-sm font-semibold text-accent-ink">{t(lang, "sc_eyebrow")}</p>
      <h1 className="mt-1 text-[28px] font-extrabold leading-9 tracking-tight">{t(lang, "sc_title")}</h1>
      <p className="mt-2 max-w-3xl text-muted">{t(lang, "sc_sub", { n: list.length })}</p>
      <ShortcutsView lang={lang} list={list} labels={labels} />
    </div>
  );
}
