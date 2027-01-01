// Log-Driven Kinetic Hextech FX Layer, Full-Screen Hero Cut-Ins & Spotlight Queue (Rules 34, 40)
// Includes resting-mouse pointer-movement guard & 20s pause cap (Gundam Forge v0.11.0/v0.14.0 parity!)
import { useEffect, useRef, useState } from 'react';
import { CARDS } from '../data/cards.ts';
import { cardArtUrl } from './artManifest.ts';
import type { FloatPop, HeroCutIn, KineticFx, SpotlightBeat } from './battleBeats.ts';
import type { ZoomRequest } from './CardFace.tsx';
import { type ArrowLine, CombatArrows } from './CombatArrows.tsx';

interface BattleFxLayerProps {
  activeCutIn: HeroCutIn | null;
  activeSpotlight: SpotlightBeat | null;
  queueLength: number;
  pops: FloatPop[];
  kineticFx: KineticFx[];
  recapPills: SpotlightBeat[];
  dragArrow: ArrowLine | null;
  onAdvanceCutIn: () => void;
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

const TONE_HEX: Record<'gold' | 'cyan' | 'crimson' | 'violet', string> = {
  gold: '#f0cc6b',
  cyan: '#38bdf8',
  crimson: '#fb7185',
  violet: '#c084fc',
};

export function BattleFxLayer({
  activeCutIn,
  activeSpotlight,
  queueLength,
  pops,
  kineticFx,
  recapPills,
  dragArrow,
  onAdvanceCutIn,
  onAdvance,
  onSkipAll,
  onInspect,
}: BattleFxLayerProps) {
  const [paused, setPaused] = useState(false);
  const pauseStartedRef = useRef<number | null>(null);
  const [arrows, setArrows] = useState<ArrowLine[]>([]);

  // Hero Cut-In timer + keyboard skip
  useEffect(() => {
    if (!activeCutIn) return;
    if (activeCutIn.durationMs <= 0) {
      onAdvanceCutIn();
      return;
    }
    const t = window.setTimeout(() => onAdvanceCutIn(), activeCutIn.durationMs);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        onAdvanceCutIn();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [activeCutIn, onAdvanceCutIn]);

  // Reset hover pause whenever spotlight changes
  useEffect(() => {
    setPaused(false);
    pauseStartedRef.current = null;
  }, [activeSpotlight?.id]);

  // Countdown timer with resting-mouse guard and hard 20s pause cap
  useEffect(() => {
    if (!activeSpotlight || activeCutIn) return;
    if (activeSpotlight.durationMs <= 0) {
      onAdvance();
      return;
    }
    if (paused) {
      if (pauseStartedRef.current === null) pauseStartedRef.current = Date.now();
      const capTimer = window.setTimeout(() => onAdvance(), 20_000);
      return () => window.clearTimeout(capTimer);
    }
    const timer = window.setTimeout(() => onAdvance(), activeSpotlight.durationMs);
    return () => window.clearTimeout(timer);
  }, [activeSpotlight, activeCutIn, paused, onAdvance]);

  // Keyboard skip for spotlight
  useEffect(() => {
    if (!activeSpotlight || activeCutIn) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        onAdvance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeSpotlight, activeCutIn, onAdvance]);

  // Compute live SVG targeting arrow for active spotlight
  useEffect(() => {
    const next: ArrowLine[] = [];
    if (dragArrow) next.push(dragArrow);
    if (activeSpotlight && !activeCutIn) {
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
  }, [activeSpotlight, activeCutIn, dragArrow]);

  return (
    <>
      <CombatArrows arrows={arrows} />

      {/* Kinetic Hextech Board Effects: Arcane Bolts, Clash X-Slashes, Conquer Waves, Shatters, Buff/Stun Rings */}
      <div className="rf-kinetic-layer" aria-hidden="true">
        {kineticFx.map((fx) => {
          const targetEl = document.querySelector(`[data-fx-anchor="${fx.anchorKey}"]`);
          if (!targetEl) return null;
          const tr = targetEl.getBoundingClientRect();
          const cx = tr.left + tr.width / 2;
          const cy = tr.top + tr.height / 2;
          const col = TONE_HEX[fx.tone];

          if (fx.kind === 'arcane-bolt') {
            const srcEl = fx.sourceAnchorKey
              ? document.querySelector(`[data-fx-anchor="${fx.sourceAnchorKey}"]`)
              : null;
            const sr = srcEl?.getBoundingClientRect();
            const sx = sr ? sr.left + sr.width / 2 : window.innerWidth * 0.5;
            const sy = sr ? sr.top + sr.height / 2 : fx.seat === 0 ? window.innerHeight * 0.8 : window.innerHeight * 0.16;
            const len = Math.hypot(cx - sx, cy - sy);
            const ang = (Math.atan2(cy - sy, cx - sx) * 180) / Math.PI;
            return (
              <div key={fx.id} className="rf-fx-bolt-wrap">
                <div
                  className="rf-fx-bolt-beam"
                  style={{
                    left: sx,
                    top: sy,
                    width: len,
                    transform: `rotate(${ang}deg)`,
                    ['--fx-col' as string]: col,
                  }}
                />
                <div className="rf-fx-impact-burst" style={{ left: cx, top: cy, ['--fx-col' as string]: col }} />
              </div>
            );
          }

          if (fx.kind === 'clash-slash') {
            return (
              <div key={fx.id} className="rf-fx-clash" style={{ left: cx, top: cy, ['--fx-col' as string]: col }}>
                <span className="rf-fx-slash rf-slash-a" />
                <span className="rf-fx-slash rf-slash-b" />
                <span className="rf-fx-clash-core" />
              </div>
            );
          }

          if (fx.kind === 'conquer-wave') {
            return (
              <div
                key={fx.id}
                className="rf-fx-conquer-wave"
                style={{ left: cx, top: cy, ['--fx-col' as string]: col }}
              >
                <span className="rf-fx-wave-ring r1" />
                <span className="rf-fx-wave-ring r2" />
                <span className="rf-fx-wave-hex" />
              </div>
            );
          }

          if (fx.kind === 'unit-shatter') {
            return (
              <div
                key={fx.id}
                className="rf-fx-shatter"
                style={{ left: cx, top: cy, ['--fx-col' as string]: col }}
              >
                <span className="rf-fx-shatter-flash" />
                <span className="rf-fx-shard sh1" />
                <span className="rf-fx-shard sh2" />
                <span className="rf-fx-shard sh3" />
                <span className="rf-fx-shard sh4" />
                <span className="rf-fx-shard sh5" />
                <span className="rf-fx-shard sh6" />
              </div>
            );
          }

          if (fx.kind === 'buff-ring' || fx.kind === 'deploy-ring') {
            return (
              <div
                key={fx.id}
                className={`rf-fx-ring ${fx.kind === 'buff-ring' ? 'is-buff' : 'is-deploy'}`}
                style={{ left: cx, top: cy, ['--fx-col' as string]: col }}
              />
            );
          }

          if (fx.kind === 'stun-cage') {
            return (
              <div
                key={fx.id}
                className="rf-fx-stun-cage"
                style={{ left: cx, top: cy, ['--fx-col' as string]: col }}
              />
            );
          }

          return null;
        })}
      </div>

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
              style={{ left: r.left + r.width / 2, top: Math.max(44, r.top - 8 - (idx % 3) * 28) }}
            >
              {p.text}
            </div>
          );
        })}
      </div>

      {/* Non-blocking Recent Recap Rail (anchored cleanly top-left inside center board so it NEVER covers FOE TRASH!) */}
      {recapPills.length > 0 && (
        <div className="rf-recap-rail">
          {recapPills.slice(-2).map((pill) => (
            <div
              key={pill.id}
              className={`rf-recap-pill rf-tone-${pill.tone}`}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse' && pill.cardId) {
                  onInspect({
                    cardId: pill.cardId,
                    rect: e.currentTarget.getBoundingClientRect(),
                    pointerX: e.clientX,
                    pointerY: e.clientY,
                  });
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

      {/* Full-Screen Champion / Signature Spell Cut-In Video Overlay (Tier 2 — Gundam Forge v0.14.0 parity!) */}
      {activeCutIn && (
        <div
          className={`rf-cutin-backdrop rf-tone-${activeCutIn.tone}`}
          data-testid="hero-cutin"
          onClick={onAdvanceCutIn}
        >
          <div className="rf-cutin-stage">
            <video
              className="rf-cutin-video"
              src={activeCutIn.videoUrl}
              poster={cardArtUrl(activeCutIn.cardId) ?? undefined}
              autoPlay
              muted
              playsInline
              onEnded={onAdvanceCutIn}
            />
            <div className="rf-cutin-frame" aria-hidden="true" />
            <div className="rf-cutin-banner">
              <span className="rf-cutin-sub">{activeCutIn.subtitle}</span>
              <strong>{activeCutIn.title}</strong>
              <small>Click or press Space to skip</small>
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Click-Anywhere-to-Skip Spotlight (Rule 40) */}
      {activeSpotlight && !activeCutIn && (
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
