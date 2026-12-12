import { searchDocs } from "@/lib/content";

// Built once at export time and fetched by the search dialog on first open, so the
// search index no longer rides along in every page's HTML.
export const dynamic = "force-static";
export function GET() {
  return Response.json(searchDocs("vi"));
}
