// Piltover Hextech Steamworks Physical Board Components (KB Rules 21, 28, 30, 39)
// - ArenaBackdrop: Playmat <img> + pulsing Hextech energy core + turning brass steamworks gears
//   + translucent rising alchemy steam wisps + drifting arcane sparks + dual Legend domain lighting
// - PileStack: 3D physical card stack whose edge thickness scales with card count and shows top card art
// - HexcoreConduit: Sculpted brass Piltover End-Turn / Pass-Priority Hexcore dial with rotating runic bezel
import { CARDS } from '../data/cards.ts';
import type { Domain } from '../engine/types.ts';
import { cardArtUrl } from './artManifest.ts';
import { CardBack } from './CardBack.tsx';
import { DOMAIN_META } from './DomainIcon.tsx';

/**
 * Rich Hextech Steamworks living backdrop behind the Battle Arena (purely decorative, pointer-events: none).
 */
export function ArenaBackdrop({
  playmatUrl,
  playmatFailed,
  onPlaymatError,
  myDomain,
  foeDomain,
  myLegendId,
  foeLegendId,
  isShowdown,
}: {
  playmatUrl: string;
  playmatFailed: boolean;
  onPlaymatError: () => void;
  myDomain: Domain;
  foeDomain: Domain;
  myLegendId: string;
  foeLegendId: string;
  isShowdown: boolean;
}) {
  const myColor = DOMAIN_META[myDomain]?.color ?? '#38bdf8';
  const foeColor = DOMAIN_META[foeDomain]?.color ?? '#f43f5e';
  const myArt = cardArtUrl(myLegendId);
  const foeArt = cardArtUrl(foeLegendId);

  return (
    <div className={`rf-hx-backdrop ${isShowdown ? 'is-showdown' : ''}`} aria-hidden="true">
      {/* Rule 39: Real <img> playmat element */}
      {!playmatFailed && (
        <img
          src={playmatUrl}
          alt=""
          className="rf-playmat-img"
          draggable={false}
          onError={onPlaymatError}
        />
      )}

      {/* Dual Legend Atmospheric Domain Washes & Subtle Art Projection */}
      <div className="rf-hx-atmo rf-hx-atmo-foe" style={{ ['--hx-dom' as string]: foeColor }}>
        {foeArt && <img className="rf-hx-atmo-art" src={foeArt} alt="" draggable={false} />}
        <div className="rf-hx-atmo-wash" />
        <div className="rf-hx-atmo-beams" />
      </div>
      <div className="rf-hx-atmo rf-hx-atmo-my" style={{ ['--hx-dom' as string]: myColor }}>
        {myArt && <img className="rf-hx-atmo-art" src={myArt} alt="" draggable={false} />}
        <div className="rf-hx-atmo-wash" />
        <div className="rf-hx-atmo-beams" />
      </div>

      {/* Central Pulsing Hextech Energy Core & Conduit Ley-Lines */}
      <div className="rf-hx-core-pulse" />
      <div className="rf-hx-ley-lines" />

      {/* Slowly Turning Piltover Brass Steamworks Gears */}
      <svg className="rf-hx-gear rf-hx-gear-tl" viewBox="0 0 200 200">
        <defs>
          <radialGradient id="hxBrassA" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.45" />
            <stop offset="65%" stopColor="#b4832c" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#785016" stopOpacity="0.12" />
          </radialGradient>
        </defs>
        <g fill="none" stroke="url(#hxBrassA)" strokeWidth="2.5">
          <circle cx="100" cy="100" r="82" strokeDasharray="12 8" strokeWidth="10" />
          <circle cx="100" cy="100" r="68" strokeWidth="2.2" />
          <circle cx="100" cy="100" r="46" strokeDasharray="6 6" strokeWidth="1.8" />
          <circle cx="100" cy="100" r="22" strokeWidth="3" />
          <line x1="100" y1="32" x2="100" y2="168" />
          <line x1="32" y1="100" x2="168" y2="100" />
          <line x1="52" y1="52" x2="148" y2="148" />
          <line x1="148" y1="52" x2="52" y2="148" />
        </g>
      </svg>

      <svg className="rf-hx-gear rf-hx-gear-br" viewBox="0 0 200 200">
        <g fill="none" stroke="#38bdf8" strokeOpacity="0.22" strokeWidth="2">
          <circle cx="100" cy="100" r="84" strokeDasharray="10 9" strokeWidth="9" stroke="#d4af37" strokeOpacity="0.26" />
          <circle cx="100" cy="100" r="66" stroke="#d4af37" strokeOpacity="0.28" />
          <circle cx="100" cy="100" r="42" strokeDasharray="14 6" />
          <polygon points="100,26 164,63 164,137 100,174 36,137 36,63" strokeOpacity="0.24" />
        </g>
      </svg>

      <svg className="rf-hx-gear rf-hx-gear-center" viewBox="0 0 320 320">
        <g fill="none" stroke="#38bdf8" strokeOpacity="0.22" strokeWidth="1.5">
          <circle cx="160" cy="160" r="144" strokeDasharray="4 10" stroke="#e8c872" strokeOpacity="0.28" strokeWidth="2" />
          <circle cx="160" cy="160" r="118" strokeDasharray="24 12" />
          <polygon points="160,24 278,92 278,228 160,296 42,228 42,92" stroke="#e8c872" strokeOpacity="0.18" />
        </g>
      </svg>

      {/* Rising Translucent Steamworks Vapor Plumes */}
      <div className="rf-hx-steam rf-hx-steam-1" />
      <div className="rf-hx-steam rf-hx-steam-2" />
      <div className="rf-hx-steam rf-hx-steam-3" />

      {/* Drifting Radiant Hextech Arcane Sparks */}
      <div className="rf-hx-sparks">
        <span className="rf-hx-spark s1" />
        <span className="rf-hx-spark s2" />
        <span className="rf-hx-spark s3" />
        <span className="rf-hx-spark s4" />
        <span className="rf-hx-spark s5" />
        <span className="rf-hx-spark s6" />
        <span className="rf-hx-spark s7" />
        <span className="rf-hx-spark s8" />
      </div>

      {/* Vignette Scrim keeping middle cards razor-readable */}
      <div className="rf-playmat-overlay" />
    </div>
  );
}

/**
 * Physical 3D Card Stack whose edge thickness scales with card count (`--layers`) and displays
 * the real top-card artwork for Trash / Banish piles (Gundam Forge BoardParts parity).
 */
export function PileStack({
  kind,
  label,
  count,
  topCardId,
  foe = false,
  compact = false,
  testId,
  onClick,
}: {
  kind: 'main' | 'rune' | 'trash' | 'banish';
  label: string;
  count: number;
  topCardId?: string;
  foe?: boolean;
  compact?: boolean;
  testId?: string;
  onClick?: () => void;
}) {
  const layers = count <= 1 ? 0 : Math.min(8, 1 + Math.floor(count / 5));
  const art = topCardId ? cardArtUrl(topCardId) : null;
  const topName = topCardId ? CARDS[topCardId]?.fullName : undefined;
  const isClickable = Boolean(onClick);

  const inner = (
    <>
      <span className="rf-stack-body" style={{ ['--layers' as string]: layers }}>
        <span className="rf-stack-edge" />
        <span className="rf-stack-face">
          {count === 0 ? (
            <span className="rf-stack-empty-sigil">{kind === 'banish' ? '✦' : '◈'}</span>
          ) : kind === 'main' || kind === 'rune' ? (
            <CardBack variant={kind} />
          ) : art ? (
            <img src={art} alt={topName ?? label} draggable={false} />
          ) : (
            <span className="rf-stack-empty-sigil">◈</span>
          )}
        </span>
        <strong className="rf-stack-num">{count}</strong>
      </span>
      <span className="rf-stack-label">{label}</span>
    </>
  );

  const cls = [
    'rf-pile-stack',
    `is-${kind}`,
    count === 0 ? 'is-empty' : '',
    foe ? 'is-foe' : '',
    compact ? 'is-compact' : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (isClickable) {
    return (
      <button
        type="button"
        className={cls}
        data-testid={testId}
        aria-label={`${foe ? 'Foe ' : ''}${label}: ${count} cards${topName ? `, top card ${topName}` : ''}`}
        onClick={onClick}
      >
        {inner}
      </button>
    );
  }
  return (
    <div className={cls} data-testid={testId} aria-label={`${foe ? 'Foe ' : ''}${label}: ${count} cards`}>
      {inner}
    </div>
  );
}

/**
 * Sculpted Piltover Hextech Hexcore Conduit button for End Turn / Pass Priority / AI Thinking.
 */
export function HexcoreConduit({
  mode,
  disabled,
  testId,
  onClick,
}: {
  mode: 'end' | 'pass' | 'wait';
  disabled: boolean;
  testId?: string;
  onClick: () => void;
}) {
  const title = mode === 'pass' ? 'PASS PRIORITY' : mode === 'end' ? 'END TURN' : 'AI TURN';
  const sub = mode === 'pass' ? 'Resolve Chain' : mode === 'end' ? 'Seal Phase' : 'Channeling...';

  return (
    <button
      type="button"
      className={`rf-hexcore-btn is-${mode} ${disabled ? 'is-disabled' : ''}`}
      disabled={disabled}
      data-testid={testId}
      onClick={onClick}
    >
      <span className="rf-hexcore-ring" aria-hidden="true" />
      <span className="rf-hexcore-core" aria-hidden="true">
        <span className="rf-hexcore-gem" />
      </span>
      <span className="rf-hexcore-copy">
        <strong>{title}</strong>
        <small>{sub}</small>
      </span>
    </button>
  );
}
