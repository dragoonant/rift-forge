// Original Crystalline Geometric 6-Domain Emblems for Rift Forge (KB Rule 3 & 21)
import type { Domain } from '../engine/types.ts';

export const DOMAIN_META: Record<Domain, { color: string; glow: string; label: string; glyph: string }> = {
  Fury: { color: '#ef4444', glow: 'rgba(239, 68, 68, 0.45)', label: 'Fury', glyph: 'F' },
  Calm: { color: '#2dd4bf', glow: 'rgba(45, 212, 191, 0.45)', label: 'Calm', glyph: 'C' },
  Mind: { color: '#3b82f6', glow: 'rgba(59, 130, 246, 0.45)', label: 'Mind', glyph: 'M' },
  Body: { color: '#f59e0b', glow: 'rgba(245, 158, 11, 0.45)', label: 'Body', glyph: 'B' },
  Chaos: { color: '#c084fc', glow: 'rgba(192, 132, 252, 0.45)', label: 'Chaos', glyph: 'X' },
  Order: { color: '#eab308', glow: 'rgba(234, 179, 8, 0.45)', label: 'Order', glyph: 'O' },
};

export function DomainIcon({ domain, size = 18 }: { domain: Domain; size?: number }) {
  const meta = DOMAIN_META[domain];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className="rf-domain-icon"
      style={{ filter: `drop-shadow(0 0 4px ${meta.glow})`, flexShrink: 0 }}
      aria-hidden="true"
    >
      <polygon points="12,1.5 21.5,7 21.5,17 12,22.5 2.5,17 2.5,7" fill="#0b1526" stroke={meta.color} strokeWidth="2" />
      {domain === 'Fury' && (
        <path d="M12 5 L16 11 L13.5 11.5 L15.5 18.5 L8.5 13 L11 12.5 L8.5 7.5 Z" fill={meta.color} />
      )}
      {domain === 'Calm' && (
        <path d="M12 5.5 C16 9 16 15 12 18.5 C8 15 8 9 12 5.5 Z M12 9 L14 12 L12 15 L10 12 Z" fill={meta.color} fillRule="evenodd" />
      )}
      {domain === 'Mind' && (
        <path d="M12 5 L18 12 L12 19 L6 12 Z M12 9.2 L14.8 12 L12 14.8 L9.2 12 Z" fill={meta.color} fillRule="evenodd" />
      )}
      {domain === 'Body' && (
        <path d="M7 7.5 L12 5 L17 7.5 L16 15.5 L12 19 L8 15.5 Z M10 10 L14 10 L13.4 14 L12 15.5 L10.6 14 Z" fill={meta.color} fillRule="evenodd" />
      )}
      {domain === 'Chaos' && (
        <path d="M7 7 L12 10.5 L17 7 L13.5 12 L17 17 L12 13.5 L7 17 L10.5 12 Z" fill={meta.color} />
      )}
      {domain === 'Order' && (
        <path d="M12 4.8 L14.2 9.5 L19 12 L14.2 14.5 L12 19.2 L9.8 14.5 L5 12 L9.8 9.5 Z" fill={meta.color} />
      )}
    </svg>
  );
}
