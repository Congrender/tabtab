#!/usr/bin/env node
// Full-text search over every manual page (Pagefind), run after `next build`.
// Usage: node scripts/build-fulltext.mjs [outDir=out]
// Indexes public/manual-html/** and writes <outDir>/pagefind/ (pagefind.js + index chunks, loaded by lib/fulltext.ts).
// Section ids are moved onto their headings (in the indexed copy only) so hits can point at a sub-section.
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import * as pagefind from "pagefind";

const root = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const outDir = path.resolve(process.argv[2] || path.join(root, "out"));
const src = path.join(root, "public", "manual-html");

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.name.endsWith(".html")) yield p;
  }
}

const { index, errors } = await pagefind.createIndex({ forceLanguage: "en" });
if (!index) throw new Error(errors.join("\n"));
let n = 0;
for await (const file of walk(src)) {
  const rel = path.relative(src, file).split(path.sep).join("/");
  let body = await readFile(file, "utf8");
  body = body.replace(/<section id="([^"]+)">(\s*)<h([1-6])>/g, '<section>$2<h$3 id="$1">');
  const title = (/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(body)?.[1] ?? rel).replace(/<[^>]+>/g, "").trim();
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title></head><body><main data-pagefind-body>${body}</main></body></html>`;
  const r = await index.addHTMLFile({ url: `/manual-html/${rel}`, content: html });
  if (r.errors.length) console.warn(rel, r.errors);
  n++;
}
const w = await index.writeFiles({ outputPath: path.join(outDir, "pagefind") });
if (w.errors.length) throw new Error(w.errors.join("\n"));
await pagefind.close();
console.log(`pagefind: ${n} manual pages -> ${path.relative(root, w.outputPath) || w.outputPath}`);
