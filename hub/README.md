# Hub kit

Shared by every Hub app (TabTab, Buddini, ...): feedback, coverage, verification label and lesson interactives.
The rules behind it are in the Hub spec.

**This folder is identical in every app. The master copy is in `Congrender/tabtab`.** Change it there, run
`node hub/check.mjs --write`, then copy the whole folder to the other apps. `node hub/check.mjs` fails if a file was
edited without that; `--remote` also compares with TabTab's `main` branch.

An app provides three things:

- `HubProvider` (context.tsx): language, app id, repository, build, link component, current path.
- The `hub-*` colors and `rounded-hub` radii as Tailwind tokens, for light and dark.
- `<FeedbackDialog />` once in the layout, `id="main"` on the page's `<main>`, and the issue form
  `.github/ISSUE_TEMPLATE/gop-y.yml` with the labels `gop-y` and `da-nhan`.

## Rules for an interactive part

1. One idea per interactive, placed where the lesson shows that idea.
2. Parameter names exactly as in the software, passed in through `names`.
3. Every change is visible at once, with the value next to it.
4. A comment that explains the current state, not a fixed caption.
5. Two or three self-checked tasks that no preset can solve.
6. Reset, a fallback when the browser cannot draw, and the line saying it is a simulation.
7. Vietnamese and English, usable by keyboard and at 390 px, loaded only when needed, paused off screen.
8. Feedback from it carries the current settings (`state`).
