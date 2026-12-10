"use client";
import { useEffect } from "react";
import type { Lang } from "@/lib/types";

/** Keeps <html lang> in step with the URL during client-side navigation. */
export default function LangSync({ lang }: { lang: Lang }) {
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return null;
}
