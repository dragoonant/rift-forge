// Cinematic Hextech Ascension Match-End Finale (Gundam Forge parity: hero video/art + stats + Inspect Board)
import { useMemo, useState } from 'react';
import { CARDS } from '../data/cards.ts';
import type { GameState, Seat } from '../engine/types.ts';
import { cardArtUrl } from './artManifest.ts';
import { heroVideoUrl } from './heroVideos.ts';

interface MatchEndFinaleProps {
  state: GameState;
  humanSeat?: Seat;
  inCup: boolean;
  onRematch: () => void;
  onExit: () => void;
}

export function MatchEndFinale({
  state,
  humanSeat = 0,
  inCup,
  onRematch,
  onExit,
}: MatchEndFinaleProps) {
  const [inspecting, setInspecting] = useState(false);

  const summary = useMemo(() => {
    const winnerSeat: Seat = state.winner ?? humanSeat;
    const didWin = winnerSeat === humanSeat;
    const wp = state.players[winnerSeat];
    const hp = state.players[humanSeat];
    const opp = state.players[humanSeat === 0 ? 1 : 0];

    // Find finishing card (last signature spell, conquer unit, or chosen champion)
    let heroCardId: string = wp.chosenChampionCardId;
    for (let i = state.log.length - 1; i >= 0; i--) {
      const ev = state.log[i];
      if (ev.seat !== winnerSeat) continue;
      if ((ev.type === 'SPELL_RESOLVE' || ev.type === 'CARD_PLAY' || ev.type === 'CONQUER') && ev.sourceCardId && CARDS[ev.sourceCardId]) {
        heroCardId = ev.sourceCardId;
        break;
      }
    }

    const heroVid = heroVideoUrl(heroCardId) ?? heroVideoUrl(wp.chosenChampionCardId) ?? heroVideoUrl(wp.legendCardId);
    const heroArt = cardArtUrl(heroCardId) ?? cardArtUrl(wp.chosenChampionCardId) ?? cardArtUrl(wp.legendCardId);
    const heroName = CARDS[heroCardId]?.fullName ?? wp.deckName;

    let myConquers = 0;
    let myHolds = 0;
    let enemyKills = 0;
    for (const ev of state.log) {
      if (ev.type === 'CONQUER' && ev.seat === humanSeat) myConquers++;
      if (ev.type === 'HOLD' && ev.seat === humanSeat) myHolds++;
      if (ev.type === 'UNIT_KILL' && ev.seat !== humanSeat) enemyKills++;
    }

    return {
      didWin,
      winnerName: wp.deckName,
      heroName,
      heroArt,
      heroVid,
      turns: state.turn,
      myPoints: hp.points,
      oppPoints: opp.points,
      victoryScore: state.victoryScore,
      myConquers,
      myHolds,
      enemyKills,
    };
  }, [state, humanSeat]);

  if (inspecting) {
    return (
      <div className="rf-finale-inspect-pill" data-testid="game-over-modal">
        <span>
          {summary.didWin ? 'VICTORY' : 'DEFEAT'} • {summary.myPoints}–{summary.oppPoints}
        </span>
        <button type="button" className="rf-btn rf-btn-gold rf-btn-xs" onClick={() => setInspecting(false)}>
          Return to Summary
        </button>
      </div>
    );
  }

  return (
    <div
      className={`rf-modal-backdrop rf-finale-backdrop ${summary.didWin ? 'is-win' : 'is-loss'}`}
      data-testid="game-over-modal"
    >
      <div className="rf-finale-card" role="dialog" aria-modal="true" aria-label={summary.didWin ? 'Victory' : 'Defeat'}>
        {/* Hero Art / Looping Video Banner */}
        <div className="rf-finale-hero">
          {summary.heroVid ? (
            <video
              className="rf-finale-video"
              src={summary.heroVid}
              poster={summary.heroArt ?? undefined}
              autoPlay
              loop
              muted
              playsInline
            />
          ) : summary.heroArt ? (
            <img className="rf-finale-art" src={summary.heroArt} alt={summary.heroName} />
          ) : null}
          <div className="rf-finale-hero-scrim" />
          <div className="rf-finale-burst" aria-hidden="true" />
          <div className="rf-finale-headline">
            <span className="rf-finale-kicker">
              {summary.didWin ? 'RIFT ASCENSION • MATCH VICTORY' : 'RIFT BREACHED • MATCH DEFEAT'}
            </span>
            <h2>{summary.didWin ? 'VICTORY' : 'DEFEAT'}</h2>
            <p className="rf-finale-reason">{state.winReason ?? `${summary.winnerName} reached ${summary.victoryScore} Victory Points.`}</p>
          </div>
          <div className="rf-finale-mvp">
            <small>FINISHING CHAMPION</small>
            <strong>{summary.heroName}</strong>
          </div>
        </div>

        {/* Telemetry Stats Row */}
        <div className="rf-finale-stats">
          <div className="rf-stat-tile">
            <span>SCORE</span>
            <strong>
              {summary.myPoints} – {summary.oppPoints}
            </strong>
          </div>
          <div className="rf-stat-tile">
            <span>TURNS</span>
            <strong>{summary.turns}</strong>
          </div>
          <div className="rf-stat-tile">
            <span>CONQUERS</span>
            <strong>{summary.myConquers}</strong>
          </div>
          <div className="rf-stat-tile">
            <span>HOLDS</span>
            <strong>{summary.myHolds}</strong>
          </div>
          <div className="rf-stat-tile">
            <span>FOES FELLED</span>
            <strong>{summary.enemyKills}</strong>
          </div>
        </div>

        {/* Actions */}
        <div className="rf-finale-actions">
          {inCup ? (
            <button type="button" className="rf-btn rf-btn-gold" onClick={onExit}>
              Continue Rift Cup
            </button>
          ) : (
            <>
              <button type="button" className="rf-btn rf-btn-primary" onClick={onRematch}>
                Rematch
              </button>
              <button type="button" className="rf-btn rf-btn-ghost" onClick={() => setInspecting(true)}>
                Inspect Final Board
              </button>
              <button type="button" className="rf-btn rf-btn-ghost" onClick={onExit}>
                Return to Menu
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
