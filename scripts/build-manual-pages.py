#!/usr/bin/env python3
"""Article bodies of every Blender 5.3 Manual page -> public/manual-html/<path>.

Usage: python3 -I scripts/build-manual-pages.py <manual_html_dir> public/data/manual-pages.json public/manual-html

The text stays verbatim (CC BY-SA 4.0, (c) Blender Documentation Team). Only the markup
around it changes so the in-app reader can show it:
- links to other manual pages become "?p=<path>#anchor" (the reader route handles them)
- images and downloads point at the official 5.3 manual on docs.blender.org
- external links open in a new tab; scripts, inline handlers and "¶" anchors are removed
- only video.blender.org embeds are kept, lazy-loaded
"""
import json, os, posixpath, re, sys

root, pages_json, out_dir = sys.argv[1:4]
DOCS = "https://docs.blender.org/manual/en/5.3/"
pages = [r[0] for r in json.load(open(pages_json, encoding="utf-8"))]
known = set(pages)

def rewrite(html, path):
    here = posixpath.dirname(path)
    html = re.sub(r'<a class="headerlink"[^>]*>.*?</a>', "", html, flags=re.S)
    html = re.sub(r"<script\b.*?</script>", "", html, flags=re.S | re.I)
    html = re.sub(r'\son[a-z]+="[^"]*"', "", html, flags=re.I)

    def iframe(m):
        src = re.search(r'src="([^"]+)"', m.group(0))
        if src and src.group(1).startswith("https://video.blender.org/"):
            return m.group(0).replace("<iframe", '<iframe loading="lazy" title="Video"', 1)
        return ""
    html = re.sub(r"<iframe\b.*?</iframe>", iframe, html, flags=re.S | re.I)

    def src(m):
        attr, url = m.group(1), m.group(2)
        if re.match(r"^(https?:|data:|#|mailto:)", url):
            return m.group(0)
        target = posixpath.normpath(posixpath.join(here, url))
        return f'{attr}="{DOCS}{target}"'
    html = re.sub(r'\b(src)="([^"]*)"', src, html)

    def href(m):
        url = m.group(1)
        if url.startswith("#"):
            return f'href="{url}"'
        if re.match(r"^(https?:|mailto:)", url):
            return f'href="{url}" target="_blank" rel="noopener"'
        page, _, frag = url.partition("#")
        target = posixpath.normpath(posixpath.join(here, page)) if page else path
        if target in known:
            return f'href="?p={target}{"#" + frag if frag else ""}" data-mp="{target}"'
        return f'href="{DOCS}{target}{"#" + frag if frag else ""}" target="_blank" rel="noopener"'
    html = re.sub(r'href="([^"]*)"', href, html)
    html = re.sub(r"<img\b", '<img loading="lazy" decoding="async"', html)
    html = re.sub(r'(<img[^>]*?)\salt="[^"]*_images/[^"]*"', r'\1 alt=""', html)
    return re.sub(r"\n\s*\n+", "\n", html).strip()

total = 0
for p in pages:
    s = open(os.path.join(root, p), encoding="utf-8").read()
    a = s.find('<article role="main"')
    a = s.find(">", a) + 1
    b = s.find("</article>", a)
    body = rewrite(s[a:b], p)
    out = os.path.join(out_dir, p)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, "w", encoding="utf-8").write(body)
    total += len(body.encode())
print(len(pages), "pages,", round(total / 1e6, 1), "MB")
