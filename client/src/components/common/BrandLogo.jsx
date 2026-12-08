// Original abstract lotus mark (not a third-party logo).
export function LotusMark({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Pocket Gyna AI logo" focusable="false">
      <rect width="64" height="64" rx="14" fill="#51247A" />
      <g fill="#F6C5DE">
        <ellipse cx="32" cy="30" rx="6" ry="14" />
        <ellipse cx="32" cy="30" rx="6" ry="14" transform="rotate(-55 32 40)" />
        <ellipse cx="32" cy="30" rx="6" ry="14" transform="rotate(55 32 40)" />
      </g>
      <circle cx="32" cy="42" r="5" fill="#fff" />
    </svg>
  );
}

export function BrandLogo({ light = false }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LotusMark />
      <span className={`text-lg font-bold tracking-tight ${light ? "text-white" : "text-brand-700"}`}>Pocket Gyna <span className="text-brand-500">AI</span></span>
    </span>
  );
}
