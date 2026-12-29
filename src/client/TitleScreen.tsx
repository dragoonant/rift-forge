// Arcane Hextech Runesmith Arena Title Screen (KB Rules 21, 22, 28, 29, 36, 42)
import { useState } from 'react';
import { CARDS } from '../data/cards.ts';
import { DECKS } from '../data/decks.ts';
import { RELEASE } from '../release.ts';
import { CardFace, type ZoomRequest } from './CardFace.tsx';
import type { SavedMatchEnvelope } from './storage.ts';

interface TitleScreenProps {
  savedMatch: SavedMatchEnvelope | null;
  saveError: string | null;
  tutorialDoneCount: number;
  tutorialTotalCount: number;
  muted: boolean;
  onToggleMute: () => void;
  onContinue: () => void;
  onDiscardSave: () => void;
  onQuickDuel: () => void;
  onOpenDojo: () => void;
  onOpenCup: () => void;
  onOpenBuilder: () => void;
  onOpenHelp: () => void;
  onInspect: (req: ZoomRequest | null) => void;
}

export function TitleScreen({
  savedMatch,
  saveError,
  tutorialDoneCount,
  tutorialTotalCount,
  muted,
  onToggleMute,
  onContinue,
  onDiscardSave,
  onQuickDuel,
  onOpenDojo,
  onOpenCup,
  onOpenBuilder,
  onOpenHelp,
  onInspect,
}: TitleScreenProps) {
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const leftShowcase = DECKS[0].showcaseIds.slice(0, 2); // Kai'Sa
  const rightShowcase = DECKS[2].showcaseIds.slice(0, 2); // Jinx

  const savedSummary = savedMatch
    ? {
        p0: savedMatch.state.players[0].deckName,
        p1: savedMatch.state.players[1].deckName,
        turn: savedMatch.state.turn,
        score: `${savedMatch.state.players[0].points}–${savedMatch.state.players[1].points}`,
        whoseTurn: savedMatch.state.turnPlayer === 0 ? 'Your Turn' : "Opponent's Turn",
        when: new Date(savedMatch.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
    : null;

  return (
    <div className="rf-title-screen">
      {/* Animated Arcane Runestone Geometry Backdrop */}
      <div className="rf-title-backdrop" aria-hidden="true">
        <div className="rf-hex-ring rf-hex-ring-1" />
        <div className="rf-hex-ring rf-hex-ring-2" />
        <div className="rf-rune-beam rf-beam-left" />
        <div className="rf-rune-beam rf-beam-right" />
      </div>

      {/* Top Bar: Release Version Badge (Rule 42) + Mute */}
      <header className="rf-title-topbar">
        <div className="rf-release-badge" data-testid="release-version-badge">
          <span className="rf-release-ver">v{RELEASE.version}</span>
          <span className="rf-release-sep">·</span>
          <span className="rf-release-title">{RELEASE.title}</span>
        </div>
        <div className="rf-title-top-actions">
          <button type="button" className="rf-btn rf-btn-ghost" onClick={onToggleMute}>
            {muted ? 'Audio: Muted' : 'Audio: On'}
          </button>
          <a className="rf-btn rf-btn-ghost" href="./sounds.html" target="_blank" rel="noreferrer">
            Sound Room
          </a>
        </div>
      </header>

      {/* Main Centered Hero + Flanking Showcase Legends */}
      <main className="rf-title-main">
        <div className="rf-title-flank rf-flank-left">
          {leftShowcase.map((cid, i) => (
            <div key={cid} className={`rf-showcase-tilt rf-tilt-l${i}`}>
              <CardFace cardId={cid} onInspect={onInspect} />
            </div>
          ))}
        </div>

        <section className="rf-title-center">
          <div className="rf-kicker">RUNETERRA 1:1 TRADING CARD SIMULATOR</div>
          <h1 className="rf-wordmark">RIFT FORGE</h1>
          <p className="rf-subtitle">
            12 Origins Champion Legends • 217 Official Cards • Battlefields, Showdowns &amp; Runes 1:1
          </p>

          {/* Rule 22 Continue Banner */}
          {savedMatch && savedSummary && (
            <div className="rf-continue-card" data-testid="continue-card">
              <div className="rf-continue-info">
                <div className="rf-continue-head">MATCH IN PROGRESS</div>
                <div className="rf-continue-match">
                  {savedSummary.p0} vs {savedSummary.p1}
                </div>
                <div className="rf-continue-meta">
                  Turn {savedSummary.turn} ({savedSummary.whoseTurn}) • Score {savedSummary.score} • Saved {savedSummary.when}
                </div>
              </div>
              <div className="rf-continue-btns">
                <button type="button" className="rf-btn rf-btn-gold" onClick={onContinue} data-testid="btn-continue">
                  Continue Match
                </button>
                {!confirmDiscard ? (
                  <button type="button" className="rf-btn rf-btn-ghost" onClick={() => setConfirmDiscard(true)}>
                    Discard
                  </button>
                ) : (
                  <button
                    type="button"
                    className="rf-btn rf-btn-danger"
                    onClick={() => {
                      setConfirmDiscard(false);
                      onDiscardSave();
                    }}
                  >
                    Confirm Discard
                  </button>
                )}
              </div>
            </div>
          )}

          {saveError && (
            <div className="rf-error-banner">
              <span>{saveError}</span>
              <button type="button" className="rf-btn-mini" onClick={onDiscardSave}>
                Clear Save
              </button>
            </div>
          )}

          <div className="rf-title-cta-grid">
            <button type="button" className="rf-btn rf-btn-primary rf-btn-xl" onClick={onQuickDuel} data-testid="btn-quick-duel">
              <span>Quick Duel vs AI</span>
              <small>{savedMatch ? 'Starts new match (replaces save)' : '12 Champion Legends • Easy / Normal / Hard'}</small>
            </button>

            <button type="button" className="rf-btn rf-btn-arcane rf-btn-xl" onClick={onOpenDojo} data-testid="btn-tutorial-dojo">
              <span>Tutorial Dojo</span>
              <small>
                {tutorialDoneCount}/{tutorialTotalCount} Lessons • Card Anatomy, Board Tour &amp; Scenarios
              </small>
            </button>

            <button type="button" className="rf-btn rf-btn-secondary" onClick={onOpenCup} data-testid="btn-rift-cup">
              <span>Rift Cup Bracket</span>
              <small>3-Round Championship Run</small>
            </button>

            <button type="button" className="rf-btn rf-btn-secondary" onClick={onOpenBuilder} data-testid="btn-deck-builder">
              <span>Deck Builder</span>
              <small>Craft 40+12+3 Custom Lists</small>
            </button>
          </div>

          <div className="rf-title-sub-links">
            <button type="button" className="rf-btn rf-btn-ghost" onClick={onOpenHelp}>
              How to Play &amp; Controls
            </button>
            <span className="rf-card-count-note">{Object.keys(CARDS).length} Cards Loaded</span>
          </div>
        </section>

        <div className="rf-title-flank rf-flank-right">
          {rightShowcase.map((cid, i) => (
            <div key={cid} className={`rf-showcase-tilt rf-tilt-r${i}`}>
              <CardFace cardId={cid} onInspect={onInspect} />
            </div>
          ))}
        </div>
      </main>

      <footer className="rf-title-footer">
        Unofficial, non-commercial fan project by <strong>evilgouki</strong>. Not affiliated with Riot Games or UVS Games. Zero official art or audio.
      </footer>
    </div>
  );
}
