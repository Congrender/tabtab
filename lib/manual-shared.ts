export const MANUAL_BASE = "https://docs.blender.org/manual/en/latest/";
/** Manual chapter of a page path, e.g. "modeling/meshes/tools/index.html" -> "modeling" */
export const chapterOf = (path: string) => path.split("/")[0];
