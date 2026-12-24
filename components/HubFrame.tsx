"use client";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, type ReactNode } from "react";
import { HubProvider, type HubApp, type HubConfig } from "@/hub/context";
import type { Lang } from "@/lib/types";

const APP: HubApp = { id: "tabtab", name: "TabTab", repo: "Congrender/tabtab", build: process.env.NEXT_PUBLIC_BUILD ?? "dev", software: "Blender 5.3" };

/** Connects the shared Hub kit (hub/) to TabTab. The kit stores paths without the language prefix. */
export default function HubFrame({ lang, children }: { lang: Lang; children: ReactNode }) {
  const path = usePathname().replace(/^\/(vi|en)(?=\/|$)/, "") || "/";
  const value = useMemo<HubConfig>(() => ({
    lang,
    app: APP,
    path,
    Link: ({ href, ...rest }) => <NextLink prefetch={false} href={`/${lang}${href}`} {...rest} />,
  }), [lang, path]);
  return <HubProvider value={value}>{children}</HubProvider>;
}
