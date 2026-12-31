// Hextech Runic Turn-Order Coin Flip Opening Modal (Gundam Forge parity, Piltover Art Deco style)
import { useEffect, useRef, useState } from 'react';
import type { Seat } from '../engine/types.ts';

interface CoinFlipModalProps {
  playerWonFlip: boolean;
  aiChosenFirstSeat: Seat;
  playerDeckName: string;
  oppDeckName: string;
  onChooseFirstSeat: (firstSeat: Seat) => void;
}

export function CoinFlipModal({
  playerWonFlip,
  aiChosenFirstSeat,
  playerDeckName,
  oppDeckName,
  onChooseFirstSeat,
}: CoinFlipModalProps) {
  const [landed, setLanded] = useState(false);
  const doneRef = useRef(false);

  const commit = (firstSeat: Seat) => {
    if (doneRef.current) return;
    doneRef.current = true;
    onChooseFirstSeat(firstSeat);
  };

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const landMs = reduced ? 90 : 1100;

    const t1 = window.setTimeout(() => setLanded(true), landMs);
    const t2 = !playerWonFlip
      ? window.setTimeout(() => commit(aiChosenFirstSeat), reduced ? 1200 : 2300)
      : null;

    const onKey = (e: KeyboardEvent) => {
      if (!playerWonFlip && (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape')) {
        e.preventDefault();
        commit(aiChosenFirstSeat);
      } else if (playerWonFlip && !landed && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        setLanded(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t1);
      if (t2 !== null) window.clearTimeout(t2);
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerWonFlip, aiChosenFirstSeat]);

  return (
    <div
      className="rf-modal-backdrop rf-coin-backdrop"
      data-testid="coin-flip-modal"
      onClick={() => {
        if (!landed) {
          setLanded(true);
          return;
        }
        if (!playerWonFlip) commit(aiChosenFirstSeat);
      }}
    >
      <div
        className={`rf-modal rf-coin-modal ${landed ? 'is-landed' : 'is-flipping'} ${
          playerWonFlip ? 'is-won' : 'is-lost'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Hextech Turn Order Coin Flip"
        onClick={(e) => {
          e.stopPropagation();
          if (!landed) setLanded(true);
        }}
      >
        <div className="rf-coin-kicker">RIFTBOUND CORE RULES 115 • FIRST TURN DETERMINATION</div>
        <h2 className="rf-coin-title">
          {!landed
            ? 'CASTING THE HEXCORE COIN...'
            : playerWonFlip
            ? 'YOU WON THE FLIP!'
            : 'OPPONENT WON THE FLIP'}
        </h2>

        <div className="rf-coin-stage" aria-hidden="true">
          <div className="rf-coin-ring-glow" />
          <div className={`rf-coin-disc ${landed ? 'is-settled' : 'is-spinning'}`}>
            <div className="rf-coin-face rf-coin-front">
              <span className="rf-coin-glyph">◈</span>
              <small>PILTOVER</small>
            </div>
            <div className="rf-coin-face rf-coin-back">
              <span className="rf-coin-glyph">✦</span>
              <small>ZAUN</small>
            </div>
          </div>
        </div>

        <div className="rf-coin-matchup">
          <span className="rf-coin-side is-you">{playerDeckName}</span>
          <span className="rf-coin-vs">VS</span>
          <span className="rf-coin-side is-foe">{oppDeckName}</span>
        </div>

        {landed && playerWonFlip ? (
          <div className="rf-coin-choice">
            <p className="rf-coin-note">
              Going 1st claims early Battlefields; going 2nd channels <strong>3 Runes</strong> on Turn 1.
            </p>
            <div className="rf-coin-btns">
              <button
                type="button"
                className="rf-btn rf-btn-primary"
                data-testid="coin-go-first"
                onClick={() => commit(0)}
              >
                Go First (2 Runes T1)
              </button>
              <button
                type="button"
                className="rf-btn rf-btn-gold"
                data-testid="coin-go-second"
                onClick={() => commit(1)}
              >
                Go Second (3 Runes T1)
              </button>
            </div>
          </div>
        ) : landed ? (
          <div className="rf-coin-choice">
            <p className="rf-coin-note">
              Opponent chose to go <strong>{aiChosenFirstSeat === 1 ? 'First' : 'Second'}</strong> — entering Opening Mulligan...
            </p>
            <button
              type="button"
              className="rf-btn rf-btn-ghost rf-btn-sm"
              onClick={() => commit(aiChosenFirstSeat)}
            >
              Continue Now
            </button>
          </div>
        ) : (
          <p className="rf-coin-note">Click anywhere to skip animation</p>
        )}
      </div>
    </div>
  );
}
