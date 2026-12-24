import type { Metadata } from "next";
import CoverageView from "@/components/CoverageView";
import { coverage } from "@/lib/coverage";

export async function generateMetadata({ params }: PageProps<"/[lang]/coverage">): Promise<Metadata> {
  return { title: (await params).lang === "vi" ? "Độ phủ" : "Coverage" };
}

export default function Page() {
  return <CoverageView data={coverage()} />;
}
