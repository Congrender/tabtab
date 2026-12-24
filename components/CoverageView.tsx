"use client";
import { CoveragePage, type CoverageData, type CoverageRow } from "@/hub/Coverage";

async function loadRows(_book: string, chapter: string): Promise<CoverageRow[]> {
  const r = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH}/data/coverage/${chapter}.json`);
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

export default function CoverageView({ data }: { data: CoverageData }) {
  return <CoveragePage data={data} loadRows={loadRows} />;
}
