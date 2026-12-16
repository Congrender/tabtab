/** The official 5.3 manual: "open the original" links, images and downloads of the in-app reader. */
export const MANUAL_BASE = "https://docs.blender.org/manual/en/5.3/";
/** Manual chapter of a page path, e.g. "modeling/meshes/tools/index.html" -> "modeling" */
export const chapterOf = (path: string) => path.split("/")[0];
/** In-app reader for a manual page (verbatim text, see scripts/build-manual-pages.py). */
export const readerHref = (lang: string, path: string) => `/${lang}/manual/read/?p=${path}`;
/** window event (detail = an in-app reader href with "#anchor") telling an open reader page to jump there */
export const readerHash = "tabtab:reader-hash";
