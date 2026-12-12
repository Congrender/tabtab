"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Client-side redirect for moved pages (static export has no server redirects). */
export default function Redirect({ to, label }: { to: string; label: string }) {
  const router = useRouter();
  useEffect(() => router.replace(to), [router, to]);
  return (
    <p className="text-muted">
      <Link className="text-link underline" href={to}>{label}</Link>
    </p>
  );
}
