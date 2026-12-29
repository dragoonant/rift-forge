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
  const cardW = isNarrow ? Math.min(230, vw - 24) : 264;
  const cardH = Math.round(cardW * 1.4);
  const glossary = extractGlossaryForCard(def);
  const glossW = glossary.length > 0 && !isNarrow ? 236 : 0;
  const totalW = cardW + (glossW ? glossW + 10 : 0);

  // Anchor in-place over card, clamped inside viewport; hand grows upward; touch offsets away from finger
  let left = req.rect.left + req.rect.width / 2 - cardW / 2;
  let top = req.fromHand ? req.rect.bottom - cardH - 8 : req.rect.top + req.rect.height / 2 - cardH / 2;

  if (req.fromTouch) {
    // Shift upward/sideways so thumb doesn't block rules text
    top = req.rect.top - cardH - 18;
    if (top < 12) top = Math.min(vh - cardH - 12, req.rect.bottom + 18);
  }

  left = Math.max(12, Math.min(vw - totalW - 12, left));
  top = Math.max(12, Math.min(vh - cardH - 12, top));

  const primaryDomain = def.domains[0] ?? null;
  const domColor = primaryDomain ? DOMAIN_META[primaryDomain].color : '#38bdf8';
  const art = cardArtUrl(def.id);
  const liveMight = req.liveMight ?? def.might;

  return (
    <div
      className={`rf-zoom-wrap ${req.pinned ? 'rf-zoom-pinned' : ''}`}
      style={{ left, top }}
      onClick={req.pinned ? onDismiss : undefined}
    >
      <div className="rf-zoom-card" style={{ width: cardW, '--rf-dom': domColor } as React.CSSProperties}>
        <div className="rf-zoom-art">
          {art ? (
            <img src={art} alt={def.fullName} draggable={false} />
          ) : (
            <div className="rf-card-art-fallback">
              {primaryDomain ? <DomainIcon domain={primaryDomain} size={52} /> : <span className="rf-bf-sigil">◈</span>}
            </div>
          )}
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
          </div>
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

          {req.unit && (
            <div className="rf-zoom-status">
              <span>Status: {req.unit.exhausted ? 'Exhausted' : 'Ready'}</span>
              {req.unit.buffs > 0 && <span className="rf-st-buff">+{req.unit.buffs} Buff</span>}
              {req.unit.damage > 0 && <span className="rf-st-dmg">{req.unit.damage} Dmg</span>}
              {req.unit.stunned && <span className="rf-st-stun">Stunned</span>}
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
