import termsJson from "@/content/glossary.json";
import viJson from "@/content/glossary.vi.json";
import softwareJson from "@/content/software-terms.json";
import type { GlossaryTerm, SoftwareTerm } from "./types";

const vi = viJson as Record<string, string>;
export const glossary: GlossaryTerm[] = (termsJson as GlossaryTerm[]).map((x) => ({ ...x, vi: vi[x.id] }));
export const softwareTerms = softwareJson as SoftwareTerm[];
