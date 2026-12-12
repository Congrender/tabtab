"""Build content/catalog/<type>.json from the offline Blender Manual HTML.

Usage: python3 -I scripts/build-catalog.py <manual_html_dir> <manual-pages.json> <out_dir>

One entry per manual page under each type's folders: name, category, mode/menu/shortcut
from the page's Reference box, the first paragraph (verbatim, CC BY-SA 4.0) and option names.
Vietnamese one-liners live separately in content/catalog/vi/<type>.json and are never overwritten.
"""
import json, os, re, sys
from html import unescape
from html.parser import HTMLParser


class OptionNames(HTMLParser):
    """Top-level <dt> terms of option lists (nested enum values and Reference boxes are skipped)."""

    def __init__(self):
        super().__init__()
        self.stack, self.names, self.buf, self.in_dt, self.kbd = [], [], "", False, 0

    def handle_starttag(self, tag, attrs):
        if tag == "kbd":  # modal hotkeys such as "Width Type <kbd>M</kbd>" are not part of the name
            self.kbd += 1
        elif tag == "dl":
            self.stack.append("field-list" in (dict(attrs).get("class") or ""))
        elif tag == "dt" and self.stack and not self.stack[-1] and sum(1 for f in self.stack if not f) == 1:
            self.in_dt, self.buf = True, ""

    def handle_endtag(self, tag):
        if tag == "kbd":
            self.kbd -= 1
        elif tag == "dl" and self.stack:
            self.stack.pop()
        elif tag == "dt" and self.in_dt:
            self.in_dt = False
            t = re.sub(r"\s+", " ", self.buf).strip().rstrip(":").strip()
            if t and len(t) < 50 and t not in self.names:
                self.names.append(t)

    def handle_data(self, data):
        if self.in_dt and not self.kbd:
            self.buf += data

root, pages_json, out_dir = sys.argv[1:4]
pages = json.load(open(pages_json, encoding="utf-8"))

# type id -> (folder prefixes, category = path segment index after prefix)
TYPES = {
    "modifiers": ["modeling/modifiers/"],
    "mesh-tools": ["modeling/meshes/editing/", "modeling/meshes/tools/"],
    "constraints": ["animation/constraints/"],
    "shader-nodes": ["render/shader_nodes/"],
    "gp-modifiers": ["grease_pencil/modifiers/"],
    "geometry-nodes": ["modeling/geometry_nodes/"],
    "compositor-nodes": ["compositing/types/"],
}
SKIP_NAMES = {"index.html", "introduction.html", "common_options.html", "groups.html"}
SKIP_DIRS = {"interface"}  # constraint UI pages

TAGS = re.compile(r"<[^>]+>")
def text(h):
    return re.sub(r"\s+", " ", unescape(TAGS.sub("", h))).strip()

def keys(h):
    # <kbd>Shift</kbd>-<kbd>Ctrl</kbd>-<kbd>B</kbd> -> Shift + Ctrl + B
    h = re.sub(r"</kbd>\s*-\s*<kbd", "</kbd> + <kbd", h)
    return text(h)

def article(p):
    s = open(os.path.join(root, p), encoding="utf-8").read()
    i = s.find('<article role="main"')
    j = s.find("</article>", i)
    return s[i:j] if i >= 0 else ""

def parse(p):
    a = article(p)
    h1 = re.search(r"<h1>(.*?)<a class=\"headerlink\"", a, re.S)
    name = text(h1.group(1)) if h1 else p
    ref = {}
    rb = re.search(r'<div class="refbox admonition".*?</div>', a, re.S)
    if rb:
        for k, v in re.findall(r'<dt class="field-\w+">(.*?)<span class="colon">.*?</dt>\s*<dd class="field-\w+">(.*?)</dd>', rb.group(0), re.S):
            k = text(k).lower()
            ref[k] = keys(v) if k == "shortcut" else text(v)
        a_rest = a[rb.end():]
    else:
        a_rest = a[h1.end():] if h1 else a
    # first real paragraph: skip figures, admonitions
    body = re.sub(r"<figure.*?</figure>", "", a_rest, flags=re.S)
    body = re.sub(r'<div class="(?:admonition|refbox)[^"]*".*?</div>', "", body, flags=re.S)
    m = re.search(r"<p>(.*?)</p>", body, re.S)
    desc = text(m.group(1)) if m else ""
    op = OptionNames()
    op.feed(a_rest)
    return name, ref, desc, op.names[:40]

for tid, prefixes in TYPES.items():
    out = []
    for path, title, depth, parent in pages:
        pre = next((x for x in prefixes if path.startswith(x)), None)
        if not pre:
            continue
        rest = path[len(pre):].split("/")
        if rest[-1] in SKIP_NAMES or rest[0] in SKIP_DIRS:
            continue
        cat = rest[0] if len(rest) > 1 else ("tools" if pre.endswith("tools/") else "general")
        name, ref, desc, opts = parse(path)
        ent = {
            "id": re.sub(r"[^a-z0-9]+", "-", "/".join(rest).replace(".html", "").lower()).strip("-"),
            "name": name,
            "cat": cat,
            "path": path,
            "desc": desc,
        }
        for k in ("mode", "menu", "shortcut", "editor", "panel"):
            if ref.get(k):
                ent[k] = ref[k]
        if opts:
            ent["options"] = opts
        out.append(ent)
    with open(os.path.join(out_dir, f"{tid}.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=0)
    print(tid, len(out))
