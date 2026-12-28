"""Drawing helpers for the catalog icons. 24-unit grid, round caps, stroke 1.8.

Three inks, so one drawing works on every tile:
  n  what was there before (light grey)
  c  what the tool adds or changes (the colour Blender uses for that type)
  t  a fainter c
"""
import math

W = 1.8


def f(v):
    return ("%.2f" % v).rstrip("0").rstrip(".")


def pts(q, close=False):
    return "M" + " L".join(f"{f(x)} {f(y)}" for x, y in q) + (" Z" if close else "")


def line(d, k="c", w=W, dash=None):
    d = d if isinstance(d, str) else pts(d)
    extra = f' stroke-dasharray="{dash}"' if dash else ""
    return f'<path d="{d}" fill="none" stroke="var(--{k})" stroke-width="{f(w)}" stroke-linecap="round" stroke-linejoin="round"{extra}/>'


def dots(d, k="n", w=1.6):
    """Dotted line: axes, guides, the old position."""
    return line(d, k, w, ".1 3")


def fill(d, k="c", r=1):
    d = d if isinstance(d, str) else pts(d, True)
    return f'<path d="{d}" fill="var(--{k})" stroke="var(--{k})" stroke-width="{f(r)}" stroke-linejoin="round"/>'


def dot(x, y, r=1.9, k="c"):
    return f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="var(--{k})"/>'


def ring(x, y, r, k="c", w=W, dash=None):
    extra = f' stroke-linecap="round" stroke-dasharray="{dash}"' if dash else ""
    return f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="none" stroke="var(--{k})" stroke-width="{f(w)}"{extra}/>'


def box(x, y, w, h, k="c", r=1):
    return f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" rx="{f(r)}" fill="var(--{k})"/>'


def frame(x, y, w, h, k="n", s=W, r=1):
    return f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" rx="{f(r)}" fill="none" stroke="var(--{k})" stroke-width="{f(s)}" stroke-linejoin="round"/>'


def arrow(x, y, X, Y, k="c", w=W, h=3):
    a = math.atan2(Y - y, X - x)
    wing = [(X - h * math.cos(a + s * 0.75), Y - h * math.sin(a + s * 0.75)) for s in (-1, 1)]
    return line(f"{pts([(x, y), (X, Y)])} {pts([wing[0], (X, Y), wing[1]])}", k, w)


def cube(x, y, s, k="c", w=1.6):
    a = s * 0.87
    return line(f"M{f(x)} {f(y-s)} L{f(x+a)} {f(y-s/2)} V{f(y+s/2)} L{f(x)} {f(y+s)} L{f(x-a)} {f(y+s/2)} V{f(y-s/2)} Z M{f(x-a)} {f(y-s/2)} L{f(x)} {f(y)} L{f(x+a)} {f(y-s/2)} M{f(x)} {f(y)} V{f(y+s)}", k, w)


def wave(y, a=2.2, x0=3.5, x1=20.5, n=2, k="c", w=W):
    step = (x1 - x0) / (2 * n)
    d = f"M{f(x0)} {f(y)}"
    for i in range(2 * n):
        x = x0 + i * step
        s = -a if i % 2 == 0 else a
        d += f" C{f(x+step*.36)} {f(y+s*1.3)} {f(x+step*.64)} {f(y+s*1.3)} {f(x+step)} {f(y)}"
    return line(d, k, w)


def polar(x, y, r, n, start=-90):
    return [(x + r * math.cos(math.radians(start + i * 360 / n)), y + r * math.sin(math.radians(start + i * 360 / n))) for i in range(n)]


def turn(s, a, x=12, y=12):
    return f'<g transform="rotate({f(a)} {f(x)} {f(y)})">{s}</g>'


def move(s, x, y):
    return f'<g transform="translate({f(x)} {f(y)})">{s}</g>'


SQUARE = frame(4, 4, 16, 16)
GRID = SQUARE + line("M12 4 V20 M4 12 H20", "n", 1.5)
KNIFE = line("M19.6 4.4 L12.4 11.6", "c", 2.2) + fill([(12.6, 9.6), (14.4, 11.4), (6.6, 17.4)], "c", 1.2)
CORNERS = "".join(dot(x, y, 1.7, "n") for x in (4.6, 19.4) for y in (4.6, 19.4))
