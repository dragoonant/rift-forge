// Arcane Hextech Card Face with unified Rule 32 Mouse-Hover / 380ms Touch Tap-and-Hold Zoom
import React, { useRef } from 'react';
import { CARDS } from '../data/cards.ts';
import type { BoardUnit, CardDef, Domain } from '../engine/types.ts';
import { cardArtUrl } from './artManifest.ts';
import { DOMAIN_META, DomainIcon } from './DomainIcon.tsx';

export interface ZoomRequest {
  cardId: string;
  rect: DOMRect;
  pointerX?: number;
  pointerY?: number;
  unit?: BoardUnit;
  liveMight?: number;
  ownerXp?: number;
  fromTouch?: boolean;
  fromHand?: boolean;
  pinned?: boolean;
}

export function isXpCardDef(def: CardDef | undefined): boolean {
  if (!def) return false;
  return (
    def.keywords.includes('Hunt') ||
    (def.huntValue ?? 0) > 0 ||
    /\bXP\b|\bLevel\s+\d/i.test(def.rulesText || '')
  );
}

export function formatXpBadge(cardId: string, xp: number): { label: string; maxed: boolean } {
  const thresholds: Record<string, number[]> = {
    'unl-203-219': [3], // Keeper of the Hammer: Spend 3 XP
    'unl-201-219': [1, 2], // Voidreaver: Spend 1 / 2 XP
    'unl-191-219': [6, 11], // Wuju Master: Level 6 / Level 11
    'unl-047-219': [3], // Mosstomper: Level 3
    'unl-113-219': [6], // Master Yi, Tempered: Level 6
    'unl-059-219': [3, 6, 11, 16], // Master Yi, Unstoppable
    'unl-119-219': [3], // Kha'Zix, Evolving Hunter: Spend 3 XP
    'unl-178-219': [3], // Poppy, Defender of the Meek: Spend 3 XP
  };
  const list = thresholds[cardId];
  if (!list || list.length === 0) {
    return { label: `${xp} XP`, maxed: xp > 0 };
  }
  const next = list.find((t) => xp < t);
  if (next === undefined) {
    return { label: `★ ${xp} XP`, maxed: true };
  }
  const hitAny = list.some((t) => xp >= t);
  return { label: `${hitAny ? '★ ' : ''}${xp}/${next} XP`, maxed: hitAny };
}

interface CardFaceProps {
  cardId: string;
  unit?: BoardUnit;
  liveMight?: number;
  ownerXp?: number;
  compact?: boolean;
  exhausted?: boolean;
  playable?: boolean;
  selected?: boolean;
  targetable?: boolean;
  dimmed?: boolean;
  fromHand?: boolean;
  countBadge?: number;
  className?: string;
  onInspect?: (req: ZoomRequest | null) => void;
  onClick?: (e: React.MouseEvent) => void;
  onPointerDown?: (e: React.PointerEvent) => void;
}

export function CardFace({
  cardId,
  unit,
  liveMight,
  ownerXp,
  compact = false,
  exhausted = false,
  playable = false,
  selected = false,
  targetable = false,
  dimmed = false,
  fromHand = false,
  countBadge,
  className = '',
  onInspect,
  onClick,
  onPointerDown,
}: CardFaceProps) {
  const def: CardDef | undefined = CARDS[cardId];
  const elRef = useRef<HTMLDivElement>(null);
  const holdTimer = useRef<number | null>(null);
  const holdOrigin = useRef<{ x: number; y: number } | null>(null);
  const heldZoom = useRef(false);

  if (!def) return null;

  const primaryDomain: Domain | null = def.domains[0] ?? null;
  const domColor = primaryDomain ? DOMAIN_META[primaryDomain].color : '#38bdf8';
  const art = cardArtUrl(cardId);
  const displayMight = liveMight ?? def.might;
  const isBuffed = unit ? displayMight > def.might : false;
  const isDebuffed = unit ? displayMight < def.might : false;

  const clearHold = () => {
    if (holdTimer.current !== null) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
    holdOrigin.current = null;
  };

  const handlePointerEnter = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || !onInspect || !elRef.current) return;
    onInspect({
      cardId,
      rect: elRef.current.getBoundingClientRect(),
      pointerX: e.clientX,
      pointerY: e.clientY,
      unit,
      liveMight: displayMight,
      ownerXp,
      fromTouch: false,
      fromHand,
    });
  };

  const handlePointerLeave = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || !onInspect) return;
    onInspect(null);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    onPointerDown?.(e);
    if (e.pointerType === 'mouse' || !onInspect) return;
    clearHold();
    heldZoom.current = false;
    const touchX = e.clientX;
    const touchY = e.clientY;
    holdOrigin.current = { x: touchX, y: touchY };
    holdTimer.current = window.setTimeout(() => {
      if (!elRef.current) return;
      heldZoom.current = true;
      onInspect({
        cardId,
        rect: elRef.current.getBoundingClientRect(),
        pointerX: touchX,
        pointerY: touchY,
        unit,
        liveMight: displayMight,
        ownerXp,
        fromTouch: true,
        fromHand,
      });
    }, 380);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!holdOrigin.current) return;
    const dx = e.clientX - holdOrigin.current.x;
    const dy = e.clientY - holdOrigin.current.y;
    if (Math.hypot(dx, dy) > 10) {
      clearHold();
      if (heldZoom.current) {
        heldZoom.current = false;
        onInspect?.(null);
      }
    }
  };

  const handlePointerEnd = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    clearHold();
    if (heldZoom.current) {
      onInspect?.(null);
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    if (heldZoom.current) {
      e.preventDefault();
      e.stopPropagation();
      heldZoom.current = false;
      return;
    }
    onClick?.(e);
  };

  const isExhausted = exhausted || Boolean(unit?.exhausted);

  return (
    <div
      ref={elRef}
      className={[
        'rf-card',
        `rf-type-${def.cardType.toLowerCase()}`,
        compact ? 'rf-card-compact' : '',
        isExhausted ? 'rf-exhausted' : '',
        playable ? 'rf-playable' : '',
        selected ? 'rf-selected' : '',
        targetable ? 'rf-targetable' : '',
        dimmed ? 'rf-dimmed' : '',
        unit?.stunned ? 'rf-stunned' : '',
        def.isChampion || def.isSignature || def.cardType === 'Legend' ? 'rf-card-premium' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ '--rf-dom': domColor } as React.CSSProperties}
      data-card-id={cardId}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onClick={handleClick}
    >
      {/* Art backdrop */}
      <div className="rf-card-art">
        {art ? (
          <img src={art} alt={def.fullName} draggable={false} />
        ) : (
          <div className="rf-card-art-fallback">
            <div className="rf-fallback-sigil">
              {primaryDomain ? <DomainIcon domain={primaryDomain} size={compact ? 28 : 42} /> : <span className="rf-bf-sigil">◈</span>}
            </div>
            <div className="rf-fallback-type">{def.cardType}</div>
          </div>
        )}
        <div className="rf-card-vignette" />
        {(def.isChampion || def.isSignature || def.cardType === 'Legend') && (
          <div className="rf-foil-sheen" aria-hidden="true" />
        )}
        <div className="rf-card-brass-trim" aria-hidden="true" />
      </div>

      {/* Top Strip: Energy + Domain Power pips */}
      {(def.cardType === 'Unit' || def.cardType === 'Spell' || def.cardType === 'Gear') && (
        <div className="rf-card-cost-bar">
          <span className="rf-energy-pip">{def.energy}</span>
          {def.power > 0 && (
            <span className="rf-power-pips">
              {Array.from({ length: def.power }).map((_, i) =>
                primaryDomain ? <DomainIcon key={i} domain={primaryDomain} size={compact ? 11 : 13} /> : <span key={i}>◆</span>
              )}
            </span>
          )}
        </div>
      )}

      {/* Domain emblems for Legends / Runes */}
      {(def.cardType === 'Legend' || def.cardType === 'Rune') && (
        <div className="rf-card-cost-bar">
          {def.domains.map((d) => (
            <DomainIcon key={d} domain={d} size={compact ? 14 : 16} />
          ))}
        </div>
      )}

      {/* Might Medallion (Units & Equipment +Might Bonus!) */}
      {def.cardType === 'Unit' && (
        <div
          className={[
            'rf-might-badge',
            isBuffed ? 'rf-might-up' : '',
            isDebuffed ? 'rf-might-down' : '',
            displayMight >= 5 ? 'rf-might-mighty' : '',
          ].join(' ')}
        >
          <span>{displayMight}</span>
        </div>
      )}
      {def.cardType === 'Gear' && def.might > 0 && (
        <div className="rf-might-badge rf-might-equip" data-testid="equip-might-badge">
          <span>+{def.might}</span>
        </div>
      )}

      {/* Live status overlays */}
      {unit && unit.damage > 0 && (
        <div className="rf-dmg-pill">-{unit.damage}</div>
      )}
      {unit && unit.buffs > 0 && (
        <div className="rf-buff-pill">+{unit.buffs}</div>
      )}
      {unit && unit.empowered && <div className="rf-emp-pill">★ EMP</div>}
      {unit && ownerXp !== undefined && isXpCardDef(def) && (() => {
        const badge = formatXpBadge(cardId, ownerXp);
        return (
          <div
            className={`rf-xp-pill ${badge.maxed ? 'is-ready' : ''}`}
            data-testid="unit-xp-pill"
          >
            {badge.label}
          </div>
        );
      })()}
      {unit && unit.stunned && <div className="rf-stun-tag">STUN</div>}
      {def.isChampion && !compact && <div className="rf-champ-ribbon">CHAMPION</div>}
      {def.isSignature && !compact && <div className="rf-sig-ribbon">SIGNATURE</div>}
      {countBadge !== undefined && countBadge > 1 && <div className="rf-count-pill">×{countBadge}</div>}

      {/* Bottom Name & Keywords Plate */}
      <div className="rf-card-footer">
        <div className="rf-card-name">{def.fullName}</div>
        {!compact && def.keywords.length > 0 && (
          <div className="rf-card-kws">
            {def.keywords.slice(0, 3).map((kw) => (
              <span key={kw} className="rf-kw-chip">
                {kw}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
