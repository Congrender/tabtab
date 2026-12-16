#!/usr/bin/env python3
"""Every setting, option and sub-section of the Blender 5.3 Manual -> searchable records.

Usage: python3 -I scripts/build-settings.py
Reads public/manual-html (written by build-manual-pages.py) and public/data/manual-pages.json.
Needs beautifulsoup4.

Writes
- public/data/settings/<chapter>.json : every row of a chapter, for the /options pages and the reader
    [pageIndex, kind 0/1/2, name, anchor, section, parent, EN definition, VI line]
- public/data/settings-index.json : compact rows for Ctrl K, loaded on demand
    [name, pageIndex, anchor, section, parent, vi]
- public/data/settings-deep/<chapter>.json : "<page>#<anchor>" -> {what, when, tip} "Hiểu sâu" cards
- content/settings/stats.json : per chapter totals, how many have a VI line / a deep card
- content/settings/keys.json : chapter -> record keys, the keys VI files must use

Kinds: "h" = section heading (anchor = its section id), "s" = setting/property (a <dt>),
"o" = one option of a setting (an enum item written as a field list).
Anchors of <dt> rows are "dt-<n>", n = position among all <dt> of the page in document order;
components/ManualArticle.tsx numbers them the same way.
VI lines live in content/settings/vi/<chapter>.json as {key: text}; key = "<page>|<name>" plus
"|<k>" for the k-th repeat (k >= 2) of the same name on one page.
"""
import json, os, re
from bs4 import BeautifulSoup

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML = os.path.join(ROOT, "public", "manual-html")
pages = [r[0] for r in json.load(open(os.path.join(ROOT, "public", "data", "manual-pages.json"), encoding="utf-8"))]
page_ix = {p: i for i, p in enumerate(pages)}
REF_LABELS = {"menu", "mode", "shortcut", "panel", "editor", "tool", "header", "region", "type", "context", "category"}

def clean(s):
    return re.sub(r"\s+", " ", s or "").strip().rstrip(":").strip()

def first_def(dd, limit=220):
    if dd is None:
        return ""
    p = dd.find("p")
    txt = clean(p.get_text(" ") if p else dd.get_text(" "))
    if len(txt) > limit:
        cut = txt[:limit]
        dot = cut.rfind(". ")
        txt = cut[: dot + 1] if dot > 80 else cut.rsplit(" ", 1)[0] + "…"
    return txt

def section_title(el, page_title):
    sec = el.find_parent("section")
    while sec is not None:
        h = sec.find(re.compile("^h[1-6]$"), recursive=False)
        if h is not None:
            t = clean(h.get_text(" "))
            return "" if t == page_title else t
        sec = sec.find_parent("section")
    return ""

vi = {}
vdir = os.path.join(ROOT, "content", "settings", "vi")
for f in os.listdir(vdir) if os.path.isdir(vdir) else []:
    if f.endswith(".json"):
        vi.update(json.load(open(os.path.join(vdir, f), encoding="utf-8")))

# "Hiểu sâu" cards: content/settings/deep/<chapter>.json = {key: {"what", "when", "tip"}} (tip optional)
deep = {}
ddir = os.path.join(ROOT, "content", "settings", "deep")
for f in os.listdir(ddir) if os.path.isdir(ddir) else []:
    if f.endswith(".json"):
        deep.update(json.load(open(os.path.join(ddir, f), encoding="utf-8")))

by_ch, rows = {}, []
for path in pages:
    fp = os.path.join(HTML, path)
    if not os.path.exists(fp):
        continue
    soup = BeautifulSoup(open(fp, encoding="utf-8").read(), "html.parser")
    h1 = soup.find("h1")
    ptitle = clean(h1.get_text(" ")) if h1 else path
    ch = path.split("/")[0].replace(".html", "")
    seen = {}
    out = by_ch.setdefault(ch, [])

    def add(name, kind, anchor, section, parent, d):
        n = seen[name] = seen.get(name, 0) + 1
        key = f"{path}|{name}" + (f"|{n}" if n > 1 else "")
        out.append({"key": key, "name": name, "kind": kind, "page": path, "anchor": anchor, "section": section, "parent": parent, "def": d})

    for sec in soup.find_all("section"):
        h = sec.find(re.compile("^h[2-4]$"), recursive=False)
        if h is None or not sec.get("id"):
            continue
        name = clean(h.get_text(" "))
        if name and len(name) <= 80:
            nxt = h.find_next_sibling("p")
            add(name, "h", sec["id"], section_title(sec.parent, ptitle) if sec.parent else "", "", first_def(nxt) if nxt else "")
    for i, dt in enumerate(soup.find_all("dt")):
        if dt.find_parent(class_="refbox") or dt.find_parent(class_="admonition"):
            continue
        name = clean(dt.get_text(" "))
        if not name or len(name) > 80 or name.lower() in REF_LABELS:
            continue
        dl = dt.find_parent("dl")
        kind, parent = "s", ""
        if dl is not None and "field-list" in (dl.get("class") or []):
            kind = "o"
            owner = dl.find_parent("dd")
            if owner is not None:
                pdt = owner.find_previous_sibling("dt")
                parent = clean(pdt.get_text(" ")) if pdt else ""
        add(name, kind, f"dt-{i}", section_title(dt, ptitle), parent, first_def(dt.find_next_sibling("dd")))

import shutil
os.makedirs(os.path.join(ROOT, "content", "settings"), exist_ok=True)
outdir = os.path.join(ROOT, "public", "data", "settings")
deepdir = os.path.join(ROOT, "public", "data", "settings-deep")
for d in (outdir, deepdir):
    shutil.rmtree(d, ignore_errors=True)
    os.makedirs(d)
KIND = {"h": 0, "s": 1, "o": 2}
stats = []
for ch, recs in sorted(by_ch.items()):
    # [pageIndex, kind 0=heading 1=setting 2=option, name, anchor, section, parent, EN definition, VI line]
    json.dump([[page_ix[r["page"]], KIND[r["kind"]], r["name"], r["anchor"], r["section"], r["parent"], r["def"], vi.get(r["key"], "")] for r in recs],
              open(os.path.join(outdir, f"{ch}.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    chdeep = {r["page"] + "#" + r["anchor"]: deep[r["key"]] for r in recs if r["key"] in deep}
    if chdeep:
        json.dump(chdeep, open(os.path.join(deepdir, f"{ch}.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    for r in recs:
        rows.append([r["name"], page_ix[r["page"]], r["anchor"], r["section"], r["parent"], vi.get(r["key"], "")])
    stats.append({"chapter": ch, "total": len(recs), "settings": sum(r["kind"] != "h" for r in recs),
                  "vi": sum(r["key"] in vi for r in recs), "viSettings": sum(r["key"] in vi and r["kind"] != "h" for r in recs),
                  "pages": len({r["page"] for r in recs}), "deep": len(chdeep)})
json.dump(rows, open(os.path.join(ROOT, "public", "data", "settings-index.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
json.dump(stats, open(os.path.join(ROOT, "content", "settings", "stats.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
# Keys of every record, for writing VI files (content/settings/vi/<chapter>.json uses these keys).
json.dump({ch: [r["key"] for r in recs] for ch, recs in sorted(by_ch.items())}, open(os.path.join(ROOT, "content", "settings", "keys.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
unknown = (set(vi) | set(deep)) - {r["key"] for recs in by_ch.values() for r in recs}
if unknown:
    print("WARNING: VI keys not found in manual:", len(unknown), sorted(unknown)[:5])
print(len(rows), "rows;", sum(s["vi"] for s in stats), "with VI;", len(deep), "deep cards")
