#!/usr/bin/env python3
"""Glossary terms of the Blender 5.3 Manual -> content/glossary.json.

Usage: python3 -I scripts/build-glossary.py <manual_html_dir> content/glossary.json

Each entry: {id, term, aliases, def}. `def` is the manual's definition, verbatim
(CC BY-SA 4.0). Vietnamese notes live in content/glossary.vi.json, keyed by id.
"""
import json, re, sys

root, out = sys.argv[1:3]
s = open(f"{root}/glossary/index.html", encoding="utf-8").read()
body = s[s.find("<h1"):s.find("<footer")]

from html.parser import HTMLParser


class Glossary(HTMLParser):
    """Top-level <dt>/<dd> pairs of the glossary list; nested lists stay inside their <dd>."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.depth = 0  # <dl> nesting
        self.cur = None  # "dt" | "dd" while inside a top-level one
        self.buf, self.ids, self.pending, self.entries = "", [], [], []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "dl":
            self.depth += 1
        elif self.depth == 1 and tag in ("dt", "dd") and self.cur is None:
            self.cur, self.buf = tag, ""
            if tag == "dt":
                self.ids = [a["id"]] if a.get("id") else []
        elif self.cur == "dt" and a.get("id", "").startswith("term-"):
            self.ids.append(a["id"])
        if self.cur == "dt" and tag == "br":
            self.buf += "\n"
        if self.cur == "dd" and tag == "p":
            self.buf += "\n"

    def handle_endtag(self, tag):
        if tag == "dl":
            self.depth -= 1
        elif self.depth == 1 and tag == self.cur:
            t = self.buf.replace("¶", "")
            if tag == "dt":
                self.pending.append((self.ids, [n.strip() for n in t.split("\n") if n.strip()]))
            elif self.pending:
                names = [n for _, ns in self.pending for n in ns]
                ids = [i for ids, _ in self.pending for i in ids]
                paras = [re.sub(r"\s+", " ", x).strip() for x in t.split("\n")]
                self.entries.append({
                    "id": (ids[0] if ids else "term-" + names[0]).removeprefix("term-").lower(),
                    "term": names[0],
                    "aliases": names[1:],
                    "def": " ".join(x for x in paras if x),
                })
                self.pending = []
            self.cur = None

    def handle_data(self, d):
        if self.cur:
            self.buf += d


g = Glossary()
g.feed(body)
entries = g.entries
json.dump(entries, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(entries), "terms")
