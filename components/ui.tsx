import Icon from "./Icon";

/** Section heading with an accent icon and an optional link on the right (shared Hub style). */
export function SectionTitle({ icon, children, right, id }: { icon?: string; children: React.ReactNode; right?: React.ReactNode; id?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 id={id} className="flex min-w-0 items-center gap-2 text-lg font-bold leading-7">
        {icon && <Icon name={icon} size={20} className="shrink-0 text-accent-ink" />}
        <span className="min-w-0">{children}</span>
      </h2>
      {right}
    </div>
  );
}

/** Circular progress (percent in the middle). */
export function Ring({ value, max, size = 96, label }: { value: number; max: number; size?: number; label: string }) {
  const pct = max ? Math.round((value / max) * 100) : 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--surface-sunken)" strokeWidth="3.5" />
        <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--accent)" strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${pct * 0.974} 100`} style={{ transition: "stroke-dasharray .5s" }} />
      </svg>
      <span className="absolute inset-0 grid place-items-center font-mono text-sm font-bold">{pct}%</span>
    </div>
  );
}
