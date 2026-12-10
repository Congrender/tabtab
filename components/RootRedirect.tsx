"use client";
import { useEffect } from "react";

export default function RootRedirect() {
  useEffect(() => {
    let lang = "vi";
    try {
      const saved = JSON.parse(localStorage.getItem("tabtab-progress") || "{}")?.state?.lang;
      if (saved === "en" || saved === "vi") lang = saved;
      else if (!navigator.language.toLowerCase().startsWith("vi") && navigator.language) lang = "en";
    } catch {}
    window.location.replace(`/${lang}/`);
  }, []);
  return (
    <main className="grid min-h-dvh place-items-center">
      <p className="text-muted">
        <a className="text-link underline" href="/vi/">Tiếng Việt</a> · <a className="text-link underline" href="/en/">English</a>
      </p>
    </main>
  );
}
