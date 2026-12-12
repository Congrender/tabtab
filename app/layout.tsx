import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "TabTab – Tự học Blender từ số 0", template: "%s · TabTab" },
  description: "Học Blender 5.3 song ngữ Việt/Anh, từng bước, có bài tập và kiểm tra. Nội dung chuyển thể từ Blender Manual (CC BY-SA 4.0).",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#151517" },
    { media: "(prefers-color-scheme: light)", color: "#f5f3ee" },
  ],
};

// Runs before paint: apply the saved theme (else follow the system, like Buddini) and the lang from the URL.
const boot = `(function(){try{var t=localStorage.getItem('tabtab-theme');var d=document.documentElement;var dk=t?t==='dark':!(window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches);d.classList.toggle('dark',dk);var m=location.pathname.match(/\\/(vi|en)(\\/|$)/);if(m)d.lang=m[1]}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500&display=swap"
        />
      </head>
      <body className="min-h-dvh bg-surface text-ink">{children}</body>
    </html>
  );
}
