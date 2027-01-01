// Rule 32 In-Place Floating CardZoom + Automatic Keyword Guide Pop-Out (Rule 38)
import React from 'react';
import { CARDS } from '../data/cards.ts';
import { cardArtUrl } from './artManifest.ts';
import type { ZoomRequest } from './CardFace.tsx';
import { DOMAIN_META, DomainIcon } from './DomainIcon.tsx';
import { extractGlossaryForCard } from './keywordGlossary.ts';

export function CardZoom({
  req,
  onDismiss,
}: {
  req: ZoomRequest | null;
  onDismiss?: () => void;
}) {
  if (!req) return null;
  const def = CARDS[req.cardId];
  if (!def) return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  const isNarrow = vw < 700;
  const cardW = isNarrow ? Math.min(224, vw - 24) : 272;
  const cardH = Math.min(Math.round(cardW * 1.46), vh - 24);
  const glossary = extractGlossaryForCard(def);
  const glossW = glossary.length > 0 && !isNarrow && vw >= 900 ? 232 : 0;
  const totalW = cardW + (glossW ? glossW + 10 : 0);

  // Rule 43: ALWAYS place zoomed card AWAY from the mouse cursor or finger so pointer NEVER obscures card text!
  const px = req.pointerX ?? (req.rect.left + req.rect.width / 2);
  const py = req.pointerY ?? (req.rect.top + req.rect.height / 2);
  const pad = 12;
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

  let left = pad;
  let top = pad;

  if (req.fromTouch) {
    // Touch: prefer well ABOVE the finger (48px clearance), else well BELOW the finger, else opposite horizontal half!
    const aboveTop = Math.min(req.rect.top, py - 42) - cardH - 14;
    const belowTop = Math.max(req.rect.bottom, py + 48) + 14;
    if (aboveTop >= pad) {
      top = aboveTop;
      left = clamp(req.rect.left + req.rect.width / 2 - totalW / 2, pad, vw - totalW - pad);
    } else if (belowTop + cardH + pad <= vh) {
      top = belowTop;
      left = clamp(req.rect.left + req.rect.width / 2 - totalW / 2, pad, vw - totalW - pad);
    } else {
      // Constrained height (e.g. phone landscape): place on opposite horizontal side from finger
      left = px < vw / 2 ? vw - totalW - pad : pad;
      top = clamp(vh / 2 - cardH / 2, pad, vh - cardH - pad);
    }
  } else {
    // Desktop hover: place adjacent to the hovered card & cursor with >= 22px gutter
    const gutter = 22;
    const rightLeft = Math.max(req.rect.right + gutter, px + 26);
    const leftLeft = Math.min(req.rect.left - gutter, px - 26) - totalW;
    const aboveTop = Math.min(req.rect.top - 16, py - 26) - cardH;
    const belowTop = Math.max(req.rect.bottom + 16, py + 26);
    const centeredTop = clamp(req.rect.top + req.rect.height / 2 - cardH / 2, pad, vh - cardH - pad);

    if (req.fromHand && aboveTop >= pad) {
      // Hand cards sit along the bottom dock -> float cleanly ABOVE the hand card, away from the cursor below
      top = aboveTop;
      left = clamp(req.rect.left + req.rect.width / 2 - totalW / 2, pad, vw - totalW - pad);
    } else if (px < vw / 2 && rightLeft + totalW + pad <= vw) {
      left = rightLeft;
      top = centeredTop;
    } else if (px >= vw / 2 && leftLeft >= pad) {
      left = leftLeft;
      top = centeredTop;
    } else if (rightLeft + totalW + pad <= vw) {
      left = rightLeft;
      top = centeredTop;
    } else if (leftLeft >= pad) {
      left = leftLeft;
      top = centeredTop;
    } else if (aboveTop >= pad) {
      top = aboveTop;
      left = clamp(req.rect.left + req.rect.width / 2 - totalW / 2, pad, vw - totalW - pad);
    } else if (belowTop + cardH + pad <= vh) {
      top = belowTop;
      left = clamp(req.rect.left + req.rect.width / 2 - totalW / 2, pad, vw - totalW - pad);
    } else {
      // Final fallback: opposite viewport corner from pointer
      left = px < vw / 2 ? vw - totalW - pad : pad;
      top = py < vh / 2 ? vh - cardH - pad : pad;
    }
  }

  left = clamp(left, pad, Math.max(pad, vw - totalW - pad));
  top = clamp(top, pad, Math.max(pad, vh - cardH - pad));

  // Hard Rule 43 guarantee: if clamped box still contains (px, py), flip to the farthest side away from pointer
  const pointerInside = px >= left - 8 && px <= left + totalW + 8 && py >= top - 8 && py <= top + cardH + 8;
  if (pointerInside) {
    if (vw - totalW - pad - px > px - pad) {
      left = Math.max(pad, vw - totalW - pad);
    } else {
      left = pad;
    }
    if (px >= left - 8 && px <= left + totalW + 8 && py >= top - 8 && py <= top + cardH + 8) {
      top = py < vh / 2 ? Math.max(pad, vh - cardH - pad) : pad;
    }
  }

  const primaryDomain = def.domains[0] ?? null;
  const domColor = primaryDomain ? DOMAIN_META[primaryDomain].color : '#38bdf8';
  const art = cardArtUrl(def.id);
  const liveMight = req.liveMight ?? def.might;

  return (
    <div
      className={`rf-zoom-wrap ${req.pinned ? 'rf-zoom-pinned' : ''}`}
      data-testid="card-zoom"
      style={{ left, top }}
      onClick={req.pinned ? onDismiss : undefined}
    >
      <div
        className="rf-zoom-card"
        style={{ width: cardW, minHeight: cardH, maxHeight: vh - 24, '--rf-dom': domColor } as React.CSSProperties}
      >
        <div className="rf-zoom-art">
          {art ? (
            <img src={art} alt={def.fullName} draggable={false} />
          ) : (
            <div className="rf-card-art-fallback">
              {primaryDomain ? <DomainIcon domain={primaryDomain} size={52} /> : <span className="rf-bf-sigil">◈</span>}
            </div>
          )}
        </div>
        <div className="rf-zoom-feather" aria-hidden="true" />
        <div className="rf-zoom-brass-trim" aria-hidden="true" />

        <div className="rf-zoom-top-row">
          <div className="rf-zoom-cost">
            {(def.cardType === 'Unit' || def.cardType === 'Spell' || def.cardType === 'Gear') && (
              <span className="rf-energy-pip rf-energy-lg">{def.energy}</span>
            )}
            {def.power > 0 && primaryDomain && (
              <span className="rf-power-pips">
                {Array.from({ length: def.power }).map((_, i) => (
                  <DomainIcon key={i} domain={primaryDomain} size={16} />
                ))}
              </span>
            )}
            {(def.cardType === 'Legend' || def.cardType === 'Rune') &&
              def.domains.map((d) => <DomainIcon key={d} domain={d} size={18} />)}
          </div>
          {def.cardType === 'Unit' && (
            <div className="rf-might-badge rf-might-lg">{liveMight}</div>
          )}
          {def.cardType === 'Gear' && def.might > 0 && (
            <div className="rf-might-badge rf-might-lg rf-might-equip" data-testid="zoom-equip-might">
              +{def.might}
            </div>
          )}
        </div>

        <div className="rf-zoom-body">
          <div className="rf-zoom-title">{def.fullName}</div>
          <div className="rf-zoom-meta">
            <span>
              {def.isChampion ? 'Champion ' : def.isSignature ? 'Signature ' : ''}
              {def.cardType}
            </span>
            {def.domains.length > 0 && <span>• {def.domains.join(' / ')}</span>}
            {def.tags.length > 0 && <span>• {def.tags.join(', ')}</span>}
          </div>

          {(req.unit || (req.ownerXp !== undefined && req.ownerXp >= 0) || (def.cardType === 'Gear' && def.might > 0)) && (
            <div className="rf-zoom-status">
              {def.cardType === 'Gear' && def.might > 0 && (
                <span className="rf-st-buff">⚔ Equipped unit gets +{def.might} Might</span>
              )}
              {req.unit && <span>Status: {req.unit.exhausted ? 'Exhausted' : 'Ready'}</span>}
              {req.ownerXp !== undefined && <span className="rf-st-xp">✦ {req.ownerXp} XP</span>}
              {req.unit?.empowered && <span className="rf-st-emp">★ Empowered</span>}
              {req.unit && req.unit.buffs > 0 && <span className="rf-st-buff">+{req.unit.buffs} Buff</span>}
              {req.unit && req.unit.damage > 0 && <span className="rf-st-dmg">{req.unit.damage} Dmg</span>}
              {req.unit?.stunned && <span className="rf-st-stun">Stunned</span>}
              {req.unit && req.unit.tempAssaultTurn > 0 && <span className="rf-st-buff">Assault +{req.unit.tempAssaultTurn}</span>}
              {req.unit && (req.unit.tempDeflectTurn ?? 0) > 0 && <span className="rf-st-emp">Deflect +{req.unit.tempDeflectTurn}</span>}
              {req.unit?.tempKeywordsTurn.map((kw) => (
                <span key={kw} className="rf-st-buff">{kw}</span>
              ))}
            </div>
          )}

          {def.keywords.length > 0 && (
            <div className="rf-zoom-kws">
              {def.keywords.map((kw) => (
                <span key={kw} className="rf-kw-chip">
                  {kw}
                  {kw === 'Assault' && def.assaultValue && def.assaultValue > 1 ? ` ${def.assaultValue}` : ''}
                  {kw === 'Shield' && def.shieldValue && def.shieldValue > 1 ? ` ${def.shieldValue}` : ''}
                  {kw === 'Deflect' && def.deflectValue && def.deflectValue > 1 ? ` ${def.deflectValue}` : ''}
                </span>
              ))}
            </div>
          )}

          <div className="rf-zoom-rules">{def.rulesText || 'No special abilities.'}</div>
        </div>
      </div>

      {glossary.length > 0 && !isNarrow && (
        <div className="rf-zoom-glossary" style={{ width: glossW }}>
          <div className="rf-gloss-head">Keyword & Rules Guide</div>
          {glossary.map((g) => (
            <div key={g.term} className="rf-gloss-row">
              <strong>{g.term}:</strong> {g.summary}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
