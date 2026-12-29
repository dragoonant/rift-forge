// Interactive Battle Log line with hover/tap-to-pin CardZoom doorways (Rule 30 & 32)
import { CARDS } from '../data/cards.ts';
import type { LogEvent } from '../engine/types.ts';
import type { ZoomRequest } from './CardFace.tsx';

export function LogMessage({
  ev,
  onInspect,
}: {
  ev: LogEvent;
  onInspect: (req: ZoomRequest | null) => void;
}) {
  const cardId = ev.sourceCardId || ev.targetCardId;
  const cardName = cardId ? CARDS[cardId]?.fullName : undefined;

  return (
    <div className={`rf-log-row rf-log-seat-${ev.seat}`}>
      <span className="rf-log-turn">T{ev.turn}</span>
      <span className="rf-log-text">
        {ev.text}
        {cardId && cardName && (
          <button
            type="button"
            className="rf-log-card-link"
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') {
                onInspect({ cardId, rect: e.currentTarget.getBoundingClientRect() });
              }
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') onInspect(null);
            }}
            onClick={(e) => {
              e.stopPropagation();
              onInspect({ cardId, rect: e.currentTarget.getBoundingClientRect(), pinned: true });
            }}
          >
            [{cardName}]
          </button>
        )}
      </span>
    </div>
  );
}
