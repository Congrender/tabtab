// Keeps hub/ identical in every app. See README.md.
//   node hub/check.mjs            files match manifest.json
//   node hub/check.mjs --remote   manifest.json also matches TabTab's main branch
//   node hub/check.mjs --write    record the current files (TabTab only)
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const dir = new URL(".", import.meta.url);
const file = new URL("manifest.json", dir);
const now = Object.fromEntries(
  readdirSync(dir).filter((f) => f !== "manifest.json").sort().map((f) => [f, createHash("sha256").update(readFileSync(new URL(f, dir), "utf8").replace(/\r\n/g, "\n")).digest("hex")]),
);
const compare = (want, name) => {
  const bad = [...new Set([...Object.keys(want), ...Object.keys(now)])].filter((f) => want[f] !== now[f]);
  if (bad.length) {
    console.error(`hub/ differs from ${name}: ${bad.join(", ")}`);
    process.exitCode = 1;
  } else console.log(`hub/ matches ${name}`);
};

if (process.argv.includes("--write")) writeFileSync(file, JSON.stringify(now, null, 1) + "\n");
compare(JSON.parse(readFileSync(file, "utf8")), "manifest.json");
if (process.argv.includes("--remote")) {
  const r = await fetch("https://raw.githubusercontent.com/Congrender/tabtab/main/hub/manifest.json");
  if (!r.ok) throw new Error(`GitHub answered ${r.status}`);
  compare(await r.json(), "TabTab main");
}
