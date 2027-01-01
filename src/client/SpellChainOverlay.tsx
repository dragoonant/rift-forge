// Legends of Runeterra–Style Arcane Hextech Spell Chain Orbs & Luminous Target Tendrils
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CARDS } from '../data/cards.ts';
import type { LocationId, Seat } from '../engine/types.ts';
import { cardArtUrl } from './artManifest.ts';
import type { ZoomRequest } from './CardFace.tsx';
import { DOMAIN_META } from './DomainIcon.tsx';

export interface ChainDisplayItem {
  uid: string;
  cardId: string;
  label: string;
  controller: Seat;
  targetUids: string[];
  targetChainUid?: string;
  targetLocations?: LocationId[];
  targetBattlefield?: 0 | 1;
  countered?: boolean;
  awaitingTargets?: boolean;
}

interface TendrilPath {
  key: string;
  sourceUid: string;
  d: string;
  tx: number;
  ty: number;
  tone: 'cyan' | 'crimson' | 'emerald' | 'violet' | 'countered';
  isCounterArc: boolean;
}

interface SpellChainOverlayProps {
  /** Bottom-to-top chain order (same as state.chain). Rendered LEFTMOST = #1 resolves first! */
  items: ChainDisplayItem[];
  mode: 'live' | 'beat';
  /** When player is actively picking a board unit target, pass pointer events through so units underneath are tappable! */
  passThrough?: boolean;
  beatDurationMs?: number;
  selectableChainUids?: Set<string>;
  selectedChainUids?: string[];
  onSelectChainOrb?: (uid: string) => void;
  onDismissBeat?: () => void;
  onInspectHoldChange?: (holding: boolean) => void;
  onInspect: (req: ZoomRequest | null) => void;
}

const TOUCH_HOLD_MS = 380;
const TOUCH_DRAG_CANCEL_PX = 10;

const TONE_STROKE: Record<TendrilPath['tone'], { main: string; glow: string; core: string }> = {
  cyan: { main: '#38bdf8', glow: 'rgba(56, 189, 248, 0.72)', core: '#e0f2fe' },
  crimson: { main: '#fb7185', glow: 'rgba(251, 113, 133, 0.72)', core: '#ffe4e6' },
  emerald: { main: '#34d399', glow: 'rgba(52, 211, 153, 0.72)', core: '#d1fae5' },
  violet: { main: '#c084fc', glow: 'rgba(192, 132, 252, 0.78)', core: '#f3e8ff' },
  countered: { main: '#94a3b8', glow: 'rgba(148, 163, 184, 0.35)', core: '#cbd5e1' },
};

function anchorCenter(selector: string): { x: number; y: number } | null {
  const el = document.querySelector(selector) as HTMLElement | null;
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function locationAnchor(loc: LocationId): { x: number; y: number } | null {
  if (loc === 'bf-0') return anchorCenter('[data-fx-anchor="bf:0"]');
  if (loc === 'bf-1') return anchorCenter('[data-fx-anchor="bf:1"]');
  return anchorCenter(`[data-fx-anchor="loc:${loc}"]`);
}

function isFriendlyBuffSpell(cardId: string): boolean {
  const rt = (CARDS[cardId]?.rulesText ?? '').toLowerCase();
  return (
    /buff a friendly|give .* \+\d+ might|shield \d|ready a unit|assault \d/i.test(rt) &&
    !/deal \d|kill |stun |-\d+ might/i.test(rt)
  );
}

export function SpellChainOverlay({
  items,
  mode,
  passThrough = false,
  beatDurationMs = 3000,
  selectableChainUids,
  selectedChainUids = [],
  onSelectChainOrb,
  onDismissBeat,
  onInspectHoldChange,
  onInspect,
}: SpellChainOverlayProps) {
  const [hoveredUid, setHoveredUid] = useState<string | null>(null);
  const [inspectingUid, setInspectingUid] = useState<string | null>(null);
  const [tendrils, setTendrils] = useState<TendrilPath[]>([]);
  const rafRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const holdOriginRef = useRef<{ x: number; y: number } | null>(null);
  const heldUidRef = useRef<string | null>(null);
  const suppressClickUidRef = useRef<string | null>(null);
  const suppressClearTimerRef = useRef<number | null>(null);

  const onInspectRef = useRef(onInspect);
  onInspectRef.current = onInspect;
  const onInspectHoldChangeRef = useRef(onInspectHoldChange);
  onInspectHoldChangeRef.current = onInspectHoldChange;

  // Leftmost orb = top of LIFO Chain = resolves #1 (exact LoR order!)
  const ordered = useMemo(() => [...items].reverse(), [items]);

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    holdOriginRef.current = null;
  }, []);

  const clearSuppressTimer = useCallback(() => {
    if (suppressClearTimerRef.current !== null) {
      window.clearTimeout(suppressClearTimerRef.current);
      suppressClearTimerRef.current = null;
    }
  }, []);

  const endTouchInspect = useCallback(
    (keepClickSuppress: boolean) => {
      clearHoldTimer();
      const wasHeld = heldUidRef.current;
      if (wasHeld === null) return;
      heldUidRef.current = null;
      setInspectingUid(null);
      setHoveredUid((cur) => (cur === wasHeld ? null : cur));
      onInspectHoldChangeRef.current?.(false);
      onInspectRef.current(null);
      clearSuppressTimer();
      if (keepClickSuppress) {
        suppressClickUidRef.current = wasHeld;
        suppressClearTimerRef.current = window.setTimeout(() => {
          suppressClearTimerRef.current = null;
          suppressClickUidRef.current = null;
        }, 400);
      } else {
        suppressClickUidRef.current = null;
      }
    },
    [clearHoldTimer, clearSuppressTimer]
  );

  // Release touch inspection even if finger lifts outside the orb button
  useEffect(() => {
    const onGlobalPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return;
      endTouchInspect(true);
    };
    const onGlobalPointerCancel = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return;
      endTouchInspect(false);
    };
    window.addEventListener('pointerup', onGlobalPointerUp);
    window.addEventListener('pointercancel', onGlobalPointerCancel);
    return () => {
      window.removeEventListener('pointerup', onGlobalPointerUp);
      window.removeEventListener('pointercancel', onGlobalPointerCancel);
    };
  }, [endTouchInspect]);

  // If the inspected spell leaves the chain while held, dismiss zoom cleanly
  useEffect(() => {
    if (heldUidRef.current && !ordered.some((it) => it.uid === heldUidRef.current)) {
      endTouchInspect(false);
    }
  }, [ordered, endTouchInspect]);

  // Cleanup timers and active touch zoom on unmount
  useEffect(() => {
    return () => {
      clearHoldTimer();
      clearSuppressTimer();
      if (heldUidRef.current !== null) {
        heldUidRef.current = null;
        onInspectHoldChangeRef.current?.(false);
        onInspectRef.current(null);
      }
    };
  }, [clearHoldTimer, clearSuppressTimer]);

  const computeTendrils = useCallback(() => {
    const next: TendrilPath[] = [];
    const targetHitCount = new Map<string, number>();

    for (const item of ordered) {
      const src = anchorCenter(`[data-chain-orb="${item.uid}"]`);
      if (!src) continue;

      const baseTone: TendrilPath['tone'] = item.countered
        ? 'countered'
        : item.targetChainUid
          ? 'violet'
          : item.controller === 0
            ? isFriendlyBuffSpell(item.cardId)
              ? 'emerald'
              : 'cyan'
            : 'crimson';

      // 1. Counterspell orb -> sweeping upper arc directly to targeted Spell Orb!
      if (item.targetChainUid) {
        const dst = anchorCenter(`[data-chain-orb="${item.targetChainUid}"]`);
        if (dst) {
          const midX = (src.x + dst.x) / 2;
          const lift = Math.max(66, Math.min(118, Math.abs(dst.x - src.x) * 0.45 + 54));
          const midY = Math.min(src.y, dst.y) - lift;
          next.push({
            key: `${item.uid}->chain:${item.targetChainUid}`,
            sourceUid: item.uid,
            d: `M ${src.x.toFixed(1)} ${(src.y - 26).toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${dst.x.toFixed(1)} ${(dst.y - 28).toFixed(1)}`,
            tx: dst.x,
            ty: dst.y - 28,
            tone: baseTone,
            isCounterArc: true,
          });
        }
        continue;
      }

      // 2. Unit target(s) -> curved LoR Bezier ribbons to each targeted unit (falling back to unit's location if it just died)
      if (item.targetUids.length > 0) {
        for (let i = 0; i < item.targetUids.length; i++) {
          const uid = item.targetUids[i];
          const fallbackLoc = item.targetLocations?.[i];
          const dst =
            anchorCenter(`[data-fx-anchor="unit:${uid}"]`) ??
            (fallbackLoc ? locationAnchor(fallbackLoc) : null);
          if (!dst) continue;

          const destKey = `${Math.round(dst.x / 12)}:${Math.round(dst.y / 12)}`;
          const hitIdx = targetHitCount.get(destKey) ?? 0;
          targetHitCount.set(destKey, hitIdx + 1);
          const fanOffset = hitIdx === 0 ? 0 : (hitIdx % 2 === 1 ? 1 : -1) * Math.ceil(hitIdx / 2) * 26;

          const dy = dst.y - src.y;
          const dx = dst.x - src.x;
          // When unit is nearly level with the midline conduit, sweep gracefully UP (yours) or DOWN (foe)
          // with enough arch height to clear neighboring orbs in the conduit pill cleanly (LoR ribbon style!)
          const nearLevel = Math.abs(dy) < 56;
          const dirY = nearLevel ? (item.controller === 0 ? -1 : 1) : dy >= 0 ? 1 : -1;
          const startY = src.y + dirY * 26;
          const bowY = nearLevel
            ? Math.max(104, Math.min(156, Math.abs(dx) * 0.28 + 64))
            : Math.max(76, Math.abs(dy) * 0.56);
          const cp1x = src.x + fanOffset * 0.45 + dx * 0.16;
          const cp1y = startY + dirY * bowY;
          const cp2x = dst.x + fanOffset - dx * 0.18;
          const cp2y = dst.y + (nearLevel ? dirY * 68 : -dirY * Math.max(40, Math.abs(dy) * 0.36));

          next.push({
            key: `${item.uid}->u:${uid}:${i}`,
            sourceUid: item.uid,
            d: `M ${src.x.toFixed(1)} ${startY.toFixed(1)} C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${dst.x.toFixed(1)} ${dst.y.toFixed(1)}`,
            tx: dst.x,
            ty: dst.y,
            tone: baseTone,
            isCounterArc: false,
          });
        }
        continue;
      }

      // 3. Battlefield-targeted spell (e.g., Moonfall, Siphon Power)
      if (item.targetBattlefield !== undefined) {
        const dst = anchorCenter(`[data-fx-anchor="bf:${item.targetBattlefield}"]`);
        if (dst) {
          const dy = dst.y - src.y;
          const dirY = dy >= 0 ? 1 : -1;
          const startY = src.y + dirY * 20;
          const cp1y = startY + dirY * 52;
          const cp2y = dst.y - dirY * 36;
          next.push({
            key: `${item.uid}->bf:${item.targetBattlefield}`,
            sourceUid: item.uid,
            d: `M ${src.x.toFixed(1)} ${startY.toFixed(1)} C ${src.x.toFixed(1)} ${cp1y.toFixed(1)}, ${dst.x.toFixed(1)} ${cp2y.toFixed(1)}, ${dst.x.toFixed(1)} ${dst.y.toFixed(1)}`,
            tx: dst.x,
            ty: dst.y,
            tone: baseTone,
            isCounterArc: false,
          });
        }
      }
    }

    setTendrils(next);
  }, [ordered]);

  const scheduleMeasure = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      computeTendrils();
    });
  }, [computeTendrils]);

  useEffect(() => {
    if (ordered.length === 0) {
      setTendrils([]);
      return;
    }
    scheduleMeasure();
    // Second pass after orb entrance paint stabilizes
    const t = window.setTimeout(scheduleMeasure, 60);
    const ro = new ResizeObserver(scheduleMeasure);
    ro.observe(document.body);
    return () => {
      window.clearTimeout(t);
      ro.disconnect();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [ordered, scheduleMeasure]);

  if (ordered.length === 0) return null;

  const boardTendrils = tendrils.filter((t) => !t.isCounterArc);
  const counterTendrils = tendrils.filter((t) => t.isCounterArc);

  const renderTendrilGroup = (t: TendrilPath) => {
    const pal = TONE_STROKE[t.tone];
    const dimmed = hoveredUid !== null && hoveredUid !== t.sourceUid;
    const focused = hoveredUid === t.sourceUid;
    return (
      <g
        key={t.key}
        className={[
          'rf-chain-tendril-group',
          dimmed ? 'is-dimmed' : '',
          focused ? 'is-focused' : '',
          t.tone === 'countered' ? 'is-countered' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {/* Wide soft aura ribbon */}
        <path
          d={t.d}
          fill="none"
          stroke={pal.glow}
          strokeWidth={focused ? 16 : 12}
          strokeLinecap="round"
          opacity={t.tone === 'countered' ? 0.2 : 0.34}
        />
        {/* Luminous inner beam */}
        <path
          d={t.d}
          fill="none"
          stroke={pal.main}
          strokeWidth={focused ? 5.5 : 4.2}
          strokeLinecap="round"
          strokeDasharray={t.tone === 'countered' ? '6 8' : undefined}
          style={{ filter: `drop-shadow(0 0 8px ${pal.glow})` }}
        />
        {/* Flowing arcane energy pulse */}
        {t.tone !== 'countered' && (
          <path
            d={t.d}
            fill="none"
            stroke={pal.core}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeDasharray="12 24"
            className="rf-chain-tendril-flow"
          />
        )}
        {/* Target Reticle */}
        <circle
          cx={t.tx}
          cy={t.ty}
          r={t.isCounterArc ? 11 : 14}
          fill="none"
          stroke={pal.main}
          strokeWidth={2.5}
          strokeDasharray={t.tone === 'countered' ? '4 4' : undefined}
          className="rf-chain-reticle"
        />
        <circle cx={t.tx} cy={t.ty} r={4.5} fill={pal.core} />
      </g>
    );
  };

  return (
    <>
      {/* Click-anywhere skip catcher during 3s uncontested spell resolve beat */}
      {mode === 'beat' && onDismissBeat && (
        <div
          className="rf-chain-beat-backdrop"
          data-testid="chain-beat-skip-backdrop"
          onClick={onDismissBeat}
          aria-label="Click anywhere to skip spell animation"
        />
      )}

      {/* Luminous Animated SVG Target Tendrils (behind conduit pill so beams emerge cleanly from orb bezels) */}
      {boardTendrils.length > 0 && (
        <svg className="rf-chain-tendrils-svg" data-testid="spell-chain-tendrils" aria-hidden="true">
          {boardTendrils.map(renderTendrilGroup)}
        </svg>
      )}

      {/* Sweeping Counterspell Arcs (above conduit pill so orb-to-orb negations arch cleanly in foreground!) */}
      {counterTendrils.length > 0 && (
        <svg className="rf-chain-tendrils-svg is-front" data-testid="spell-chain-counter-arcs" aria-hidden="true">
          {counterTendrils.map(renderTendrilGroup)}
        </svg>
      )}

      {/* Midline Hextech Spell Chain Conduit */}
      <div
        className={`rf-chain-conduit ${mode === 'beat' ? 'is-beat' : 'is-live'}${passThrough ? ' is-pass-through' : ''}`}
        data-testid="spell-chain-overlay"
        data-chain-mode={mode}
        onContextMenu={(e) => e.preventDefault()}
        onClick={(e) => {
          if (suppressClickUidRef.current !== null) {
            e.preventDefault();
            e.stopPropagation();
            clearSuppressTimer();
            suppressClickUidRef.current = null;
            return;
          }
          if (mode === 'beat' && onDismissBeat) {
            onDismissBeat();
          }
        }}
      >
        <div className="rf-chain-conduit-head">
          <span className="rf-chain-conduit-label">
            {mode === 'beat'
              ? 'SPELL RESOLVING • CLICK TO SKIP'
              : ordered.length > 1
                ? `SPELL CHAIN (${ordered.length}) • RESOLVES LEFT → RIGHT`
                : 'SPELL ON CHAIN • REACT OR RESOLVE'}
          </span>
        </div>

        <div className="rf-chain-orbs-row">
          {ordered.map((item, idx) => {
            const def = CARDS[item.cardId];
            const art = cardArtUrl(item.cardId);
            const domColor = def?.domains[0] ? DOMAIN_META[def.domains[0]]?.color : '#38bdf8';
            const isNext = idx === 0 && !item.countered;
            const isSelectable = Boolean(selectableChainUids?.has(item.uid));
            const isSelected = selectedChainUids.includes(item.uid);
            const isInspecting = inspectingUid === item.uid;

            return (
              <div
                key={item.uid}
                className="rf-chain-orb-slot"
                onPointerDown={(e) => {
                  if (e.pointerType === 'mouse') return;
                  clearHoldTimer();
                  clearSuppressTimer();
                  suppressClickUidRef.current = null;
                  const slotEl = e.currentTarget;
                  const touchX = e.clientX;
                  const touchY = e.clientY;
                  holdOriginRef.current = { x: touchX, y: touchY };
                  holdTimerRef.current = window.setTimeout(() => {
                    holdTimerRef.current = null;
                    if (!slotEl.isConnected) return;
                    const orbEl = slotEl.querySelector('[data-chain-orb]') as HTMLElement | null;
                    const rect = (orbEl ?? slotEl).getBoundingClientRect();
                    heldUidRef.current = item.uid;
                    suppressClickUidRef.current = item.uid;
                    setHoveredUid(item.uid);
                    setInspectingUid(item.uid);
                    onInspectHoldChangeRef.current?.(true);
                    onInspectRef.current({
                      cardId: item.cardId,
                      rect,
                      pointerX: touchX,
                      pointerY: touchY,
                      fromTouch: true,
                    });
                  }, TOUCH_HOLD_MS);
                }}
                onPointerMove={(e) => {
                  if (e.pointerType === 'mouse' || !holdOriginRef.current) return;
                  // Cancel pending hold if user begins scrolling before 380ms
                  if (heldUidRef.current === null) {
                    const dx = e.clientX - holdOriginRef.current.x;
                    const dy = e.clientY - holdOriginRef.current.y;
                    if (Math.hypot(dx, dy) > TOUCH_DRAG_CANCEL_PX) {
                      clearHoldTimer();
                    }
                  }
                }}
                onPointerUp={(e) => {
                  if (e.pointerType === 'mouse') return;
                  endTouchInspect(true);
                }}
                onPointerCancel={(e) => {
                  if (e.pointerType === 'mouse') return;
                  endTouchInspect(false);
                }}
                onClickCapture={(e) => {
                  if (suppressClickUidRef.current === item.uid) {
                    e.preventDefault();
                    e.stopPropagation();
                    clearSuppressTimer();
                    suppressClickUidRef.current = null;
                  }
                }}
              >
                <button
                  type="button"
                  className={[
                    'rf-chain-orb',
                    item.controller === 0 ? 'is-you' : 'is-foe',
                    isNext ? 'is-next' : '',
                    item.countered ? 'is-countered' : '',
                    item.awaitingTargets ? 'is-awaiting' : '',
                    isSelectable ? 'is-pickable' : '',
                    isSelected ? 'is-picked' : '',
                    isInspecting ? 'is-inspecting' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={{ ['--orb-dom' as string]: domColor }}
                  data-chain-orb={item.uid}
                  data-testid={`chain-orb-${idx}`}
                  aria-label={`${idx + 1}. ${def?.fullName ?? item.label}`}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'mouse') return;
                    setHoveredUid(item.uid);
                    onInspect({
                      cardId: item.cardId,
                      rect: e.currentTarget.getBoundingClientRect(),
                      pointerX: e.clientX,
                      pointerY: e.clientY,
                      fromTouch: false,
                    });
                  }}
                  onPointerLeave={(e) => {
                    if (e.pointerType !== 'mouse') return;
                    setHoveredUid((cur) => (cur === item.uid ? null : cur));
                    onInspect(null);
                  }}
                  onClick={(e) => {
                    if (isSelectable && onSelectChainOrb) {
                      e.stopPropagation();
                      onSelectChainOrb(item.uid);
                    } else if (mode === 'beat' && onDismissBeat) {
                      e.stopPropagation();
                      onDismissBeat();
                    }
                  }}
                >
                  <span className="rf-chain-orb-ring" aria-hidden="true" />
                  <span className="rf-chain-orb-art">
                    {art ? (
                      <img src={art} alt={def?.fullName ?? item.label} draggable={false} />
                    ) : (
                      <span className="rf-chain-orb-fallback">✦</span>
                    )}
                  </span>
                  <span className="rf-chain-order-num">{idx + 1}</span>
                  {item.countered && (
                    <span className="rf-chain-countered-x" aria-hidden="true">
                      ✕
                    </span>
                  )}
                </button>
                <span className="rf-chain-orb-caption">{def?.name ?? item.label}</span>
                {idx < ordered.length - 1 && (
                  <span className="rf-chain-sep-chev" aria-hidden="true">
                    ‹
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {mode === 'beat' && (
          <div className="rf-chain-beat-bar" aria-hidden="true">
            <div
              className={`rf-chain-beat-fill ${inspectingUid ? 'is-paused' : ''}`}
              style={{ animationDuration: `${beatDurationMs}ms` }}
            />
          </div>
        )}
      </div>
    </>
  );
}
