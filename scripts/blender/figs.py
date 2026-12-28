#!/usr/bin/env python3
"""Comparison pictures for the in-depth part of catalog entries, rendered with the real Blender.

Setup (Python 3.13):  python3.13 -m venv .venv && .venv/bin/pip install bpy==5.3.1 pillow
Run:                  .venv/bin/python scripts/blender/figs.py [name ...]     (no name = all, "array-*" = a group)

Each figure is a list of functions that build a scene (figs_*.py); picture i goes to
public/images/deep/<name>-<i>.webp. Orange marks what the modifier or tool creates, where that is possible.
"""
import fnmatch, importlib, pathlib, sys, time, traceback
from base import shot

FIGS = {}
for f in sorted(pathlib.Path(__file__).parent.glob("figs_*.py")):
    FIGS.update(importlib.import_module(f.stem).FIGS)

if __name__ == "__main__":
    names = [n for n in FIGS if not sys.argv[1:] or any(fnmatch.fnmatch(n, a) for a in sys.argv[1:])]
    t, failed = time.time(), 0
    for name in names:
        for i, build in enumerate(FIGS[name]):
            try:
                build()
                shot(name, i)
            except Exception:
                failed += 1
                print("FAILED", name, i)
                traceback.print_exc()
    print(f"{len(names)} figures, {failed} pictures failed, {time.time() - t:.0f} s")
    sys.exit(bool(failed))
