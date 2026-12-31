// Crowded Battlefield Row: Auto-Fan + Identical Token Stacking + Explicit Scroll Chevrons + Wheel Scroll
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CARDS } from '../data/cards.ts';
import type { BoardUnit } from '../engine/types.ts';

export interface UnitStackGroup {
  key: string;
  lead: BoardUnit;
  units: BoardUnit[];
}

/**
 * Stack identical vanilla tokens sharing identical live state (exhausted, damage, buffs, stunned, temp stats)
 * so Viktor/Order Recruit swarms stay compact and readable. Automatically unstacks when targeting is active.
 */
export function groupRowUnits(units: BoardUnit[], allowStacking: boolean): UnitStackGroup[] {
  if (!allowStacking) {
    return units.map((u) => ({ key: u.uid, lead: u, units: [u] }));
  }
  const groups: UnitStackGroup[] = [];
  const tokenMap = new Map<string, UnitStackGroup>();
  for (const u of units) {
    const def = CARDS[u.cardId];
    const isStackableToken = Boolean(u.isToken && def && !def.hasActivated);
    if (!isStackableToken) {
      groups.push({ key: u.uid, lead: u, units: [u] });
      continue;
    }
    const sig = `${u.cardId}|${u.exhausted ? 1 : 0}|${u.damage}|${u.buffs}|${u.stunned ? 1 : 0}|${u.tempMightTurn}|${u.tempMightCombat}`;
    const existing = tokenMap.get(sig);
    if (existing) {
      existing.units.push(u);
    } else {
      const grp: UnitStackGroup = { key: `stack:${u.uid}`, lead: u, units: [u] };
      tokenMap.set(sig, grp);
      groups.push(grp);
    }
  }
  return groups;
}

interface BattlefieldUnitRowProps {
  testIdPrefix: string;
  sideClass: string;
  units: BoardUnit[];
  allowStacking: boolean;
  totalMight: number;
  sideLabel: string;
  onOverflowChange?: (overflows: boolean) => void;
  renderGroup: (group: UnitStackGroup, index: number, overlapPx: number, isScrollable: boolean) => React.ReactNode;
}

export function BattlefieldUnitRow({
  testIdPrefix,
  sideClass,
  units,
  allowStacking,
  totalMight,
  sideLabel,
  onOverflowChange,
  renderGroup,
}: BattlefieldUnitRowProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const onOverflowRef = useRef(onOverflowChange);
  onOverflowRef.current = onOverflowChange;
  const lastReportedOverflowRef = useRef<boolean | null>(null);
  const rafRef = useRef<number | null>(null);

  const [containerW, setContainerW] = useState(0);
  const [cardW, setCardW] = useState(74);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const groups = useMemo(() => groupRowUnits(units, allowStacking), [units, allowStacking]);
  const hasUnits = units.length > 0;

  // Calculate adaptive fan overlap: 0 overlap when all cards fit, smoothly tightening up to 24% card width
  // Beyond 24% overlap, explicit ‹ / › scroll chevrons + wheel/swipe scrolling take over so cards stay legible!
  const overlapPx = useMemo(() => {
    const n = groups.length;
    if (n <= 1 || containerW <= 0) return 0;
    const gap = 6;
    const naturalW = n * cardW + (n - 1) * gap;
    if (naturalW <= containerW - 12) return 0;
    const neededPerOverlap = Math.ceil((naturalW - (containerW - 12)) / (n - 1));
    const maxOverlap = Math.round(cardW * 0.24);
    return Math.min(maxOverlap, neededPerOverlap + gap);
  }, [groups.length, containerW, cardW]);

  const syncMetrics = useCallback(() => {
    const wrap = wrapRef.current;
    const el = scrollerRef.current;
    if (!wrap || !el) return;

    // Measure container width from the outer wrapper (independent of child overlap or scroll state)
    const nextW = Math.round(wrap.clientWidth);
    if (nextW > 0) {
      setContainerW((prev) => (Math.abs(prev - nextW) >= 2 ? nextW : prev));
    }

    const firstSlot = el.querySelector('.rf-board-unit-slot') as HTMLElement | null;
    if (firstSlot && firstSlot.offsetWidth > 20) {
      const nextCardW = Math.round(firstSlot.offsetWidth);
      setCardW((prev) => (Math.abs(prev - nextCardW) >= 2 ? nextCardW : prev));
    }

    const maxScroll = el.scrollWidth - el.clientWidth;
    const left = el.scrollLeft > 4;
    const right = maxScroll > 6 && el.scrollLeft < maxScroll - 4;
    setCanLeft((prev) => (prev === left ? prev : left));
    setCanRight((prev) => (prev === right ? prev : right));

    // Hysteresis prevents borderline 1-2px oscillation on viewport rotation
    const prevOver = lastReportedOverflowRef.current ?? false;
    const nextOver = prevOver ? maxScroll > 2 : maxScroll > 8;
    if (lastReportedOverflowRef.current !== nextOver) {
      lastReportedOverflowRef.current = nextOver;
      onOverflowRef.current?.(nextOver);
    }
  }, []);

  const scheduleSync = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      syncMetrics();
    });
  }, [syncMetrics]);

  // Attach ResizeObserver ONCE to outer wrapRef (never re-created on overlapPx or parent render!)
  useEffect(() => {
    if (!hasUnits) {
      if (lastReportedOverflowRef.current !== false) {
        lastReportedOverflowRef.current = false;
        onOverflowRef.current?.(false);
      }
      return;
    }
    scheduleSync();
    const wrap = wrapRef.current;
    if (!wrap) return;
    const ro = new ResizeObserver(() => scheduleSync());
    ro.observe(wrap);
    return () => {
      ro.disconnect();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [hasUnits, scheduleSync]);

  // Re-sync once whenever unit group count changes (cards added/removed)
  useEffect(() => {
    if (hasUnits) scheduleSync();
  }, [hasUnits, groups.length, scheduleSync]);

  const scrollByStep = (dir: -1 | 1, e: React.MouseEvent) => {
    e.stopPropagation();
    const el = scrollerRef.current;
    if (!el) return;
    const step = Math.max(120, Math.round(el.clientWidth * 0.65));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    if (!el || el.scrollWidth <= el.clientWidth + 4) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      el.scrollLeft += e.deltaY * 1.1;
      syncMetrics();
    }
  };

  if (units.length === 0) {
    return <div className={`rf-bf-side-wrap ${sideClass} rf-bf-side-empty`} />;
  }

  const isScrollable = canLeft || canRight;

  return (
    <div
      ref={wrapRef}
      className={[
        'rf-bf-side-wrap',
        sideClass,
        canLeft ? 'rf-fade-left' : '',
        canRight ? 'rf-fade-right' : '',
        isScrollable ? 'rf-side-scrollable' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      data-testid={`${testIdPrefix}-row`}
    >
      {canLeft && (
        <button
          type="button"
          className="rf-bf-scroll-btn rf-bf-scroll-left"
          aria-label={`Scroll ${sideLabel} units left`}
          data-testid={`${testIdPrefix}-scroll-left`}
          onClick={(e) => scrollByStep(-1, e)}
        >
          ‹
        </button>
      )}

      <div
        ref={scrollerRef}
        className={`rf-bf-side ${overlapPx > 0 ? 'rf-bf-side-fanned' : ''}`}
        onScroll={syncMetrics}
        onWheel={handleWheel}
      >
        {groups.map((grp, idx) => renderGroup(grp, idx, idx === 0 ? 0 : overlapPx, isScrollable))}
      </div>

      {canRight && (
        <button
          type="button"
          className="rf-bf-scroll-btn rf-bf-scroll-right"
          aria-label={`Scroll ${sideLabel} units right`}
          data-testid={`${testIdPrefix}-scroll-right`}
          onClick={(e) => scrollByStep(1, e)}
        >
          ›
        </button>
      )}

      {units.length >= 2 && (
        <div className="rf-bf-side-summary" aria-hidden="true">
          {units.length}u · {totalMight}M
        </div>
      )}
    </div>
  );
}
