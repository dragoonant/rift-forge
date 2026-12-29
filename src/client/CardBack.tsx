// Custom Arcane Hextech Runestone SVG Card Back (KB Rule 21 & 30 — zero sibling motifs)

export function CardBack({
  variant = 'main',
  className = '',
}: {
  variant?: 'main' | 'rune' | 'hidden';
  className?: string;
}) {
  const isRune = variant === 'rune';
  const isHidden = variant === 'hidden';
  const bg = isRune ? '#1b140c' : isHidden ? '#170f28' : '#0b1629';
  const rim = isRune ? '#d4a24c' : isHidden ? '#c084fc' : '#22d3ee';
  const accent = isRune ? '#f59e0b' : isHidden ? '#e879f9' : '#d4a24c';

  return (
    <div className={`rf-card-back rf-card-back-${variant} ${className}`}>
      <svg viewBox="0 0 100 140" className="rf-card-back-svg" aria-hidden="true">
        <defs>
          <radialGradient id={`rf-bg-${variant}`} cx="50%" cy="50%" r="65%">
            <stop offset="0%" stopColor={rim} stopOpacity="0.28" />
            <stop offset="100%" stopColor={bg} stopOpacity="1" />
          </radialGradient>
        </defs>
        <rect x="2" y="2" width="96" height="136" rx="8" fill={`url(#rf-bg-${variant})`} stroke={accent} strokeWidth="2.5" />
        <polygon points="14,8 86,8 92,14 92,126 86,132 14,132 8,126 8,14" fill="none" stroke={rim} strokeWidth="1.2" opacity="0.7" />
        <circle cx="50" cy="70" r="28" fill="none" stroke={rim} strokeWidth="1.5" opacity="0.8" />
        <polygon points="50,36 74,70 50,104 26,70" fill="none" stroke={accent} strokeWidth="1.8" />
        <polygon points="50,48 64,70 50,92 36,70" fill={rim} fillOpacity="0.22" stroke={rim} strokeWidth="1.4" />
        <circle cx="50" cy="70" r="7" fill={accent} />
        <line x1="50" y1="14" x2="50" y2="34" stroke={rim} strokeWidth="1.4" opacity="0.7" />
        <line x1="50" y1="106" x2="50" y2="126" stroke={rim} strokeWidth="1.4" opacity="0.7" />
      </svg>
    </div>
  );
}
