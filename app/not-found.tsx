import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-6 py-24 text-center">
      <p className="font-mono text-sm text-muted">404</p>
      <h1 className="mt-2 text-[28px] font-extrabold leading-9 tracking-tight">Không tìm thấy trang này · Page not found</h1>
      <p className="mt-6 flex justify-center gap-4">
        <Link className="text-link underline" href="/vi/">Về trang chính</Link>
        <Link className="text-link underline" href="/en/">Back home</Link>
      </p>
    </main>
  );
}
