// Log-Driven Kinetic FX Layer & Click-Anywhere-to-Skip Spotlight Queue (Rules 34, 40)
// Includes resting-mouse pointer-movement guard & 20s pause cap (Gundam Forge v0.11.0 fix!)
import { useEffect, useRef, useState } from 'react';
import { CARDS } from '../data/cards.ts';
import { cardArtUrl } from './artManifest.ts';
import type { FloatPop, SpotlightBeat } from './battleBeats.ts';
import { type ArrowLine, CombatArrows } from './CombatArrows.tsx';
import type { ZoomRequest } from './CardFace.tsx';

interface BattleFxLayerProps {
  activeSpotlight: SpotlightBeat | null;
  queueLength: number;
  pops: FloatPop[];
  recapPills: SpotlightBeat[];
  dragArrow: ArrowLine | null;
  onAdvance: () => void;
  onSkipAll: () => void;
  onInspect: (req: ZoomRequest | null) => void;
}

// Track mouse position globally from load so a resting cursor never freezes the first spotlight!
let lastMouseX = -999;
let lastMouseY = -999;
let hasMouseMovedSinceLoad = false;
if (typeof window !== 'undefined') {
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse') {
        if (lastMouseX !== -999 && (Math.abs(e.clientX - lastMouseX) > 2 || Math.abs(e.clientY - lastMouseY) > 2)) {
          hasMouseMovedSinceLoad = true;
        }
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
      }
    },
    { passive: true }
  );
}

export function BattleFxLayer({
  activeSpotlight,
  queueLength,
  pops,
  recapPills,
  dragArrow,
  onAdvance,
  onSkipAll,
  onInspect,
}: BattleFxLayerProps) {
  const [paused, setPaused] = useState(false);
  const pauseStartedRef = useRef<number | null>(null);
  const [arrows, setArrows] = useState<ArrowLine[]>([]);

  // Reset hover pause whenever spotlight changes
  useEffect(() => {
    setPaused(false);
    pauseStartedRef.current = null;
  }, [activeSpotlight?.id]);

  // Countdown timer with resting-mouse guard and hard 20s pause cap
  useEffect(() => {
    if (!activeSpotlight || activeSpotlight.durationMs <= 0) return;
    if (paused) {
      if (pauseStartedRef.current === null) pauseStartedRef.current = Date.now();
      const capTimer = window.setTimeout(() => onAdvance(), 20_000);
      return () => window.clearTimeout(capTimer);
    }
    const timer = window.setTimeout(() => onAdvance(), activeSpotlight.durationMs);
    return () => window.clearTimeout(timer);
  }, [activeSpotlight, paused, onAdvance]);

  // Keyboard skip (Space / Enter / Escape)
  useEffect(() => {
    if (!activeSpotlight) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        onAdvance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeSpotlight, onAdvance]);

  // Compute live SVG targeting arrow for active spotlight
  useEffect(() => {
    const next: ArrowLine[] = [];
    if (dragArrow) next.push(dragArrow);
    if (activeSpotlight) {
      const targetKey = activeSpotlight.targetUid
        ? `unit:${activeSpotlight.targetUid}`
        : activeSpotlight.battlefieldIndex !== undefined
        ? `bf:${activeSpotlight.battlefieldIndex}`
        : activeSpotlight.targetLocation
        ? `loc:${activeSpotlight.targetLocation}`
        : null;
      if (targetKey) {
        const el = document.querySelector(`[data-fx-anchor="${targetKey}"]`);
        if (el) {
          const r = el.getBoundingClientRect();
          const x1 = window.innerWidth * 0.5;
          const y1 = activeSpotlight.seat === 0 ? window.innerHeight * 0.72 : window.innerHeight * 0.25;
          next.push({
            id: `sp-arrow-${activeSpotlight.id}`,
            x1,
            y1,
            x2: r.left + r.width / 2,
            y2: r.top + r.height / 2,
            tone: activeSpotlight.tone,
          });
        }
      }
    }
    setArrows(next);
  }, [activeSpotlight, dragArrow]);

  return (
    <>
      <CombatArrows arrows={arrows} />

      {/* Floating on-board numbers & stamps */}
      <div className="rf-pops-layer" aria-hidden="true">
        {pops.map((p, idx) => {
          const el = document.querySelector(`[data-fx-anchor="${p.anchorKey}"]`);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return (
            <div
              key={p.id}
              className={`rf-float-pop rf-pop-${p.tone}`}
              style={{ left: r.left + r.width / 2, top: Math.max(40, r.top - 6 - (idx % 3) * 26) }}
            >
              {p.text}
            </div>
          );
        })}
      </div>

      {/* Non-blocking Recent Recap Rail (capped 2 pills) */}
      {recapPills.length > 0 && (
        <div className="rf-recap-rail">
          {recapPills.slice(-2).map((pill) => (
            <div
              key={pill.id}
              className={`rf-recap-pill rf-tone-${pill.tone}`}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse' && pill.cardId) {
                  onInspect({ cardId: pill.cardId, rect: e.currentTarget.getBoundingClientRect() });
                }
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === 'mouse') onInspect(null);
              }}
            >
              <strong>{pill.headline}</strong>
              <span>{pill.detail}</span>
            </div>
          ))}
        </div>
      )}

      {/* Full-Screen Click-Anywhere-to-Skip Spotlight (Rule 40) */}
      {activeSpotlight && (
        <div className="rf-spotlight-backdrop" onClick={onAdvance} data-testid="fx-spotlight">
          <div
            className={`rf-spotlight-card rf-tone-${activeSpotlight.tone}`}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse' && hasMouseMovedSinceLoad) setPaused(true);
            }}
            onPointerLeave={() => setPaused(false)}
          >
            {activeSpotlight.cardId && (
              <div className="rf-spotlight-art">
                {cardArtUrl(activeSpotlight.cardId) ? (
                  <img src={cardArtUrl(activeSpotlight.cardId)!} alt={CARDS[activeSpotlight.cardId]?.fullName || ''} />
                ) : (
                  <div className="rf-spotlight-art-ph">◈</div>
                )}
              </div>
            )}
            <div className="rf-spotlight-body">
              <div className="rf-spotlight-head">{activeSpotlight.headline}</div>
              <div className="rf-spotlight-detail">{activeSpotlight.detail}</div>
              <div className="rf-spotlight-hint">
                <span>{paused ? 'Paused (hovering) • Click anywhere to continue' : 'Click / tap anywhere to skip'}</span>
                {queueLength > 1 && (
                  <button
                    type="button"
                    className="rf-btn-mini"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSkipAll();
                    }}
                  >
                    Skip All ({queueLength})
                  </button>
                )}
              </div>
              {!paused && (
                <div
                  key={activeSpotlight.id}
                  className="rf-spotlight-bar"
                  style={{ animationDuration: `${activeSpotlight.durationMs}ms` }}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
