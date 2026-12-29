// 3-Round Rift Championship Cup Bracket (PLAN D7)
import { useState } from 'react';
import { DECK_BY_ID, DECKS } from '../data/decks.ts';
import { createCup } from '../engine/cup.ts';
import type { CupState, DeckPreset } from '../engine/types.ts';
import { CardFace, type ZoomRequest } from './CardFace.tsx';
import { DomainIcon } from './DomainIcon.tsx';

export function CupBracket({
  cup,
  customDecks,
  onStartCup,
  onPlayRound,
  onResetCup,
  onBack,
  onInspect,
}: {
  cup: CupState | null;
  customDecks: DeckPreset[];
  onStartCup: (newCup: CupState) => void;
  onPlayRound: (cup: CupState) => void;
  onResetCup: () => void;
  onBack: () => void;
  onInspect: (req: ZoomRequest | null) => void;
}) {
  const allDecks = [...DECKS, ...customDecks];
  const [selectedId, setSelectedId] = useState(allDecks[0].id);

  if (!cup) {
    const picked = allDecks.find((d) => d.id === selectedId) ?? allDecks[0];
    return (
      <div className="rf-cup-screen">
        <header className="rf-sub-topbar">
          <button type="button" className="rf-btn rf-btn-ghost" onClick={onBack}>← Back</button>
          <h1>Rift Championship Cup — 3-Round Bracket</h1>
          <div />
        </header>

        <div className="rf-cup-setup">
          <div className="rf-cup-pick-preview">
            <CardFace cardId={picked.legendId} onInspect={onInspect} />
            <div>
              <h2>{picked.name}</h2>
              <p>{picked.tagline}</p>
              <p className="rf-muted">Face 3 escalating AI challengers (Easy → Normal → Hard) to claim the Rift Crown.</p>
              <button
                type="button"
                className="rf-btn rf-btn-primary rf-btn-xl"
                onClick={() => {
                  const isCustom = !DECK_BY_ID[picked.id];
                  const next = createCup(picked.id, Date.now() & 0xfffffff, isCustom ? picked : undefined);
                  onStartCup(next);
                }}
              >
                Begin 3-Round Cup
              </button>
            </div>
          </div>

          <div className="rf-cup-deck-list">
            {allDecks.map((d) => (
              <button
                key={d.id}
                type="button"
                className={`rf-cup-deck-btn ${d.id === selectedId ? 'rf-film-active' : ''}`}
                onClick={() => setSelectedId(d.id)}
              >
                <DomainIcon domain={d.domains[0]} size={15} />
                <DomainIcon domain={d.domains[1]} size={15} />
                <span>{d.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const playerDeck = cup.playerCustom ?? DECK_BY_ID[cup.playerDeckId] ?? DECKS[0];

  return (
    <div className="rf-cup-screen">
      <header className="rf-sub-topbar">
        <button type="button" className="rf-btn rf-btn-ghost" onClick={onBack}>← Title</button>
        <h1>Rift Championship Cup — {playerDeck.name}</h1>
        <button type="button" className="rf-btn rf-btn-danger rf-btn-sm" onClick={onResetCup}>Abandon Cup</button>
      </header>

      <div className="rf-cup-bracket-body">
        {cup.champion && (
          <div className="rf-cup-banner rf-cup-win">
            <h2>RIFT CHAMPION!</h2>
            <p>You conquered all 3 rounds with {playerDeck.name}!</p>
            <button type="button" className="rf-btn rf-btn-gold" onClick={onResetCup}>Start New Cup</button>
          </div>
        )}
        {cup.eliminated && (
          <div className="rf-cup-banner rf-cup-loss">
            <h2>ELIMINATED IN ROUND {cup.currentRound + 1}</h2>
            <p>Regroup and challenge the Rift Cup again!</p>
            <button type="button" className="rf-btn rf-btn-primary" onClick={onResetCup}>Try Again</button>
          </div>
        )}

        <div className="rf-cup-rounds">
          {cup.rounds.map((r, i) => {
            const opp = DECK_BY_ID[r.opponentDeckId] ?? DECKS[0];
            const isCurrent = !cup.champion && !cup.eliminated && i === cup.currentRound;
            return (
              <div key={r.round} className={`rf-cup-round-card ${isCurrent ? 'rf-round-active' : ''}`}>
                <div className="rf-kicker">ROUND {r.round} • {r.difficulty.toUpperCase()} AI</div>
                <div className="rf-cup-round-art">
                  <CardFace cardId={opp.legendId} onInspect={onInspect} />
                </div>
                <h3>{opp.name}</h3>
                <div className="rf-round-status">
                  {r.winner === 0 && <span className="rf-status-win">VICTORY</span>}
                  {r.winner === 1 && <span className="rf-status-loss">DEFEAT</span>}
                  {r.winner === null && isCurrent && (
                    <button type="button" className="rf-btn rf-btn-primary" onClick={() => onPlayRound(cup)}>
                      Play Round {r.round}
                    </button>
                  )}
                  {r.winner === null && !isCurrent && <span className="rf-muted">Locked</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
