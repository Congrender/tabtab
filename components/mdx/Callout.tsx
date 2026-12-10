import type { ReactNode } from "react";
import { Info, Lightbulb, TriangleAlert } from "lucide-react";

const styles = {
  tip: { box: "border-success bg-success-soft", icon: Lightbulb, color: "text-success" },
  note: { box: "border-select bg-info-soft", icon: Info, color: "text-link" },
  warning: { box: "border-warning bg-warning-soft", icon: TriangleAlert, color: "text-warning" },
} as const;

export default function Callout({ type = "note", title, children }: { type?: keyof typeof styles; title?: string; children?: ReactNode }) {
  const s = styles[type] ?? styles.note;
  const Icon = s.icon;
  return (
    <aside className={`my-6 rounded-md border-l-4 p-4 ${s.box}`}>
      {title && (
        <p className={`!mt-0 flex items-center gap-2 font-semibold ${s.color}`}>
          <Icon size={18} aria-hidden /> <span className="text-ink">{title}</span>
        </p>
      )}
      <div className="[&>p:first-child]:mt-1 [&>p:last-child]:mb-0">{children}</div>
    </aside>
  );
}
