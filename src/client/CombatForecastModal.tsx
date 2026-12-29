// Pre-Move Combat Forecast Modal (Gundam Forge M10 standard)
// Pure engine-computed preview showing exact Assault/Shield Might, WILL BE KILLED! stamps,
// Conquer & Final Point Rule notice, Commit (Enter) / Cancel (Esc).
import { useEffect } from 'react';
import { CARDS } from '../data/cards.ts';
import type { CombatForecast } from '../engine/types.ts';
import { CardFace, type ZoomRequest } from './CardFace.tsx';

export function CombatForecastModal({
  forecast,
  battlefieldCardId,
  onConfirm,
  onCancel,
  onInspect,
}: {
  forecast: CombatForecast;
  battlefieldCardId: string;
  onConfirm: () => void;
  onCancel: () => void;
  onInspect: (req: ZoomRequest | null) => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        onConfirm();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onConfirm, onCancel]);

  const bfName = CARDS[battlefieldCardId]?.fullName || `Battlefield ${forecast.battlefieldIndex + 1}`;
  const outcomeLabel =
    forecast.outcome === 'attacker_wins'
      ? forecast.willConquer
        ? forecast.isFinalPointRestricted
          ? 'WIN CLASH → FINAL POINT RULE (DRAW 1)'
          : 'WIN CLASH → CONQUER (+1 PT!)'
        : 'WIN CLASH — BATTLEFIELD CLEARED'
      : forecast.outcome === 'defender_wins'
      ? 'DEFENDERS WIN — YOUR ATTACKERS FALL'
      : forecast.outcome === 'mutual_wipe'
      ? 'MUTUAL WIPE — BATTLEFIELD UNCONTROLLED'
      : 'STALEMATE — SURVIVING ATTACKERS RECALL TO BASE';

  return (
    <div className="rf-modal-backdrop" onClick={onCancel} data-testid="combat-forecast-modal">
      <div className="rf-forecast-modal" onClick={(e) => e.stopPropagation()}>
        <div className="rf-forecast-header">
          <div>
            <div className="rf-kicker">COMBAT SHOWDOWN FORECAST</div>
            <h3>Clash at {bfName}</h3>
          </div>
          <div className={`rf-outcome-badge rf-out-${forecast.outcome}`}>{outcomeLabel}</div>
        </div>

        <div className="rf-forecast-sides">
          <div className="rf-forecast-col">
            <div className="rf-forecast-col-head rf-atk-head">
              <span>YOUR ATTACKERS</span>
              <strong>{forecast.attackerTotalMight} Total Might</strong>
            </div>
            <div className="rf-forecast-units">
              {forecast.attackers.map((u) => (
                <div key={u.uid} className="rf-forecast-unit-wrap">
                  <CardFace cardId={u.cardId} liveMight={u.combatMight} onInspect={onInspect} />
                  <div className={`rf-fate-stamp ${u.willDie ? 'rf-fate-die' : 'rf-fate-live'}`}>
                    {u.willDie ? 'WILL BE KILLED!' : 'SURVIVES'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rf-forecast-vs">VS</div>

          <div className="rf-forecast-col">
            <div className="rf-forecast-col-head rf-def-head">
              <span>ENEMY DEFENDERS</span>
              <strong>{forecast.defenderTotalMight} Total Might</strong>
            </div>
            <div className="rf-forecast-units">
              {forecast.defenders.map((u) => (
                <div key={u.uid} className="rf-forecast-unit-wrap">
                  <CardFace cardId={u.cardId} liveMight={u.combatMight} onInspect={onInspect} />
                  <div className={`rf-fate-stamp ${u.willDie ? 'rf-fate-die' : 'rf-fate-live'}`}>
                    {u.willDie ? 'WILL BE KILLED!' : 'SURVIVES'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {forecast.notes.length > 0 && (
          <div className="rf-forecast-notes">
            {forecast.notes.map((n, i) => (
              <div key={i}>• {n}</div>
            ))}
          </div>
        )}

        <div className="rf-forecast-actions">
          <button type="button" className="rf-btn rf-btn-secondary" onClick={onCancel}>
            Cancel (Esc)
          </button>
          <button type="button" className="rf-btn rf-btn-primary" onClick={onConfirm} data-testid="forecast-confirm">
            Commit Assault (Enter)
          </button>
        </div>
      </div>
    </div>
  );
}
