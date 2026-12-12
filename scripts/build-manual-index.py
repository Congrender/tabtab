"""Build public/data/manual-pages.json from the offline Blender Manual HTML.

Usage: python3 -I scripts/build-manual-index.py <manual_html_dir> <out_json>

Walks the manual's toctrees from index.html so pages keep the manual's own order.
Each entry: [path, title, depth, parentIndex] (parentIndex -1 for chapter roots).
"""
import json, os, posixpath, re, sys
from html import unescape

root, out = sys.argv[1], sys.argv[2]
SKIP = {"index.html", "genindex.html", "search.html", "404.html", "copyright.html", "versions.html"}
A = re.compile(r'<li class="toctree-l1"><a class="reference internal" href="([^"#]+)">(.*?)</a>', re.S)
TITLE = re.compile(r"<title>(.*?)</title>", re.S)
TAGS = re.compile(r"<[^>]+>")

def read(p):
    try:
        with open(os.path.join(root, p), encoding="utf-8") as f:
            return f.read()
    except FileNotFoundError:
        return ""

def toctree(p):
    s = read(p)
    i = s.find("toctree-wrapper")
    if i < 0:
        return []
    links = []
    for href, label in A.findall(s[i:]):
        target = posixpath.normpath(posixpath.join(posixpath.dirname(p), href))
        links.append((target, unescape(TAGS.sub("", label)).strip()))
    return links

def page_title(p):
    m = TITLE.search(read(p))
    if not m:
        return p
    return unescape(m.group(1)).split(" - Blender")[0].strip()

pages, seen = [], set()

def walk(p, title, depth, parent):
    if p in seen or p in SKIP or p.startswith("contribute/") or not read(p):
        return
    seen.add(p)
    idx = len(pages)
    pages.append([p, title or page_title(p), depth, parent])
    if p.endswith("index.html"):
        for child, label in toctree(p):
            walk(child, label, depth + 1, idx)

for chapter, label in toctree("index.html"):
    walk(chapter, label, 0, -1)

# Pages that no toctree reaches (orphans) go last under their chapter.
for dirpath, _, files in os.walk(root):
    for f in sorted(files):
        if not f.endswith(".html"):
            continue
        p = os.path.relpath(os.path.join(dirpath, f), root).replace(os.sep, "/")
        if p in seen or p in SKIP or p.startswith(("_", "contribute/")) or "/" not in p and p != "glossary/index.html":
            continue
        chap = p.split("/")[0] + "/index.html"
        parent = next((i for i, e in enumerate(pages) if e[0] == chap), -1)
        if parent < 0:
            continue
        seen.add(p)
        pages.append([p, page_title(p), 1, parent])

with open(out, "w", encoding="utf-8") as f:
    json.dump(pages, f, ensure_ascii=False, separators=(",", ":"))
print(len(pages), "pages")
