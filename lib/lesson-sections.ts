/** Icon + tint for each fixed lesson section (VI and EN headings share the same slug). Matched on the heading's first words. */
export const SECTION_ICONS: { match: RegExp; icon: string; tone: "accent" | "info" | "success" | "warning" | "neutral" }[] = [
  { match: /^(muc-tieu|goal)/, icon: "Target", tone: "accent" },
  { match: /^(xem|watch)/, icon: "Eye", tone: "info" },
  { match: /^(hieu|understand)/, icon: "Lightbulb", tone: "warning" },
  { match: /^(lam-thu|try-it)/, icon: "MousePointerClick", tone: "success" },
  { match: /^(kiem-tra|check)/, icon: "CircleCheck", tone: "accent" },
  { match: /^(tra-sau|go-deeper)/, icon: "BookOpenText", tone: "neutral" },
];
export const sectionOf = (slug: string) => SECTION_ICONS.find((s) => s.match.test(slug));
