// Live Animated SVG Targeting & Combat Arrows (Rule 40 & Gundam Forge v0.14.0)

export interface ArrowLine {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  tone: 'cyan' | 'gold' | 'crimson' | 'violet';
  dashed?: boolean;
}

const TONE_COLOR: Record<ArrowLine['tone'], string> = {
  cyan: '#22d3ee',
  gold: '#f59e0b',
  crimson: '#ef4444',
  violet: '#c084fc',
};

export function CombatArrows({ arrows }: { arrows: ArrowLine[] }) {
  if (arrows.length === 0) return null;
  return (
    <svg className="rf-arrows-svg" aria-hidden="true">
      <defs>
        {(['cyan', 'gold', 'crimson', 'violet'] as const).map((t) => (
          <marker
            key={t}
            id={`rf-arrow-${t}`}
            viewBox="0 0 12 12"
            refX="9"
            refY="6"
            markerWidth="8"
            markerHeight="8"
            orient="auto-start-reverse"
          >
            <path d="M 1 1 L 11 6 L 1 11 z" fill={TONE_COLOR[t]} />
          </marker>
        ))}
      </defs>
      {arrows.map((a) => {
        const mx = (a.x1 + a.x2) / 2;
        const my = Math.min(a.y1, a.y2) - 34;
        const color = TONE_COLOR[a.tone];
        return (
          <g key={a.id}>
            <path
              d={`M ${a.x1} ${a.y1} Q ${mx} ${my} ${a.x2} ${a.y2}`}
              fill="none"
              stroke={color}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={a.dashed ? '8 6' : undefined}
              markerEnd={`url(#rf-arrow-${a.tone})`}
              className="rf-arrow-path"
            />
            <circle cx={a.x2} cy={a.y2} r="10" fill="none" stroke={color} strokeWidth="2.5" className="rf-arrow-reticle" />
          </g>
        );
      })}
    </svg>
  );
}
