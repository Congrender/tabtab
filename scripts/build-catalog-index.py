#!/usr/bin/env python3
"""Compact Ctrl K index of the catalog: public/data/catalog-index.json.

Rows are [typeId, entryId, name, viLine]. Run after editing content/catalog/*.json
or content/catalog/vi/*.json. Loaded lazily by the search dialog, so the 985
entries never ride along on every page.
"""
import json, os

root = os.path.join(os.path.dirname(__file__), "..")
types = json.load(open(os.path.join(root, "content", "catalog-types.json"), encoding="utf-8"))
rows = []
for t in types:
    entries = json.load(open(os.path.join(root, "content", "catalog", f"{t['id']}.json"), encoding="utf-8"))
    vf = os.path.join(root, "content", "catalog", "vi", f"{t['id']}.json")
    vi = json.load(open(vf, encoding="utf-8")) if os.path.exists(vf) else {}
    rows += [[t["id"], e["id"], e["name"], vi.get(e["id"], "")] for e in entries]
out = os.path.join(root, "public", "data", "catalog-index.json")
with open(out, "w", encoding="utf-8") as f:
    json.dump(rows, f, ensure_ascii=False, separators=(",", ":"))
print(len(rows), "rows ->", out)
