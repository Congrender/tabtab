/** TabTab mark: an orange keycap with the Tab glyph (→|). Independent of the Blender logo. */
export default function Logo({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className={`shrink-0 drop-shadow-[0_4px_10px_rgba(245,130,31,.35)] ${className}`}>
      <defs>
        <linearGradient id="tt-logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffa94d" />
          <stop offset="1" stopColor="#e8650d" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="38" height="38" rx="11" fill="url(#tt-logo-g)" />
      <rect x="1" y="31" width="38" height="8" rx="4" fill="#000" opacity=".12" />
      <path d="M10 19h15m-5-5.5 5.5 5.5-5.5 5.5M29.5 12.5v13" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
