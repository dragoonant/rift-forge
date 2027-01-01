// Auto-scrolling Battlefield rule description ticker (scrolls smoothly when text overflows its box, especially on mobile)
import { useCallback, useEffect, useRef, useState } from 'react';

interface BattlefieldRuleTickerProps {
  text: string;
  testId?: string;
}

export function BattlefieldRuleTicker({ text, testId }: BattlefieldRuleTickerProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const rafRef = useRef<number | null>(null);
  const [overflowPx, setOverflowPx] = useState(0);

  const measure = useCallback(() => {
    const wrap = wrapRef.current;
    const inner = textRef.current;
    if (!wrap || !inner) return;
    const diff = Math.ceil(inner.scrollWidth - wrap.clientWidth);
    const next = diff > 4 ? diff : 0;
    setOverflowPx((prev) => (Math.abs(prev - next) >= 2 ? next : prev));
  }, []);

  const scheduleMeasure = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      measure();
    });
  }, [measure]);

  useEffect(() => {
    scheduleMeasure();
    const wrap = wrapRef.current;
    if (!wrap) return;
    const ro = new ResizeObserver(() => scheduleMeasure());
    ro.observe(wrap);
    return () => {
      ro.disconnect();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [scheduleMeasure, text]);

  const isScrolling = overflowPx > 0;
  const shiftPx = overflowPx + 12;
  const durSec = Math.max(5.5, shiftPx / 28 + 3.2);

  return (
    <div
      ref={wrapRef}
      className={`rf-bf-rule-line ${isScrolling ? 'rf-bf-rule-scrolling' : ''}`}
      data-testid={testId}
      data-scrolling={isScrolling ? 'true' : 'false'}
    >
      <span
        ref={textRef}
        className="rf-bf-rule-track"
        style={
          isScrolling
            ? ({
                ['--rf-ticker-shift' as string]: `-${shiftPx}px`,
                ['--rf-ticker-dur' as string]: `${durSec.toFixed(2)}s`,
              } as React.CSSProperties)
            : undefined
        }
      >
        {text}
      </span>
    </div>
  );
}
