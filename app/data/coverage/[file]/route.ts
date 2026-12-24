import { coverageChapters, coverageRows } from "@/lib/coverage";

// One small file per manual chapter, fetched when a row on the Coverage page is opened.
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => coverageChapters().map((c) => ({ file: `${c}.json` }));
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  return Response.json(coverageRows((await params).file.replace(/\.json$/, "")));
}
