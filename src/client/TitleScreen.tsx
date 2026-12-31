// Piltover Hextech Steamworks Title Screen (KB Rules 21, 22, 28, 29, 36, 42)
// Features cross-fading looping Hextech battle videos, rotating brass Astrolabe gears,
// drifting radiant arcane embers, custom Hextech crest lockup, and beveled brass mode plates!
import { useEffect, useState } from 'react';
import { CARDS } from '../data/cards.ts';
import { DECKS } from '../data/decks.ts';
import type { Domain } from '../engine/types.ts';
import { RELEASE } from '../release.ts';
import { PLAYMAT_URL } from './artManifest.ts';
import { CardFace, type ZoomRequest } from './CardFace.tsx';
import { DomainIcon } from './DomainIcon.tsx';
import type { SavedMatchEnvelope } from './storage.ts';
import { TITLE_VIDEO_SCENES } from './titleVideos.ts';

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

const ALL_DOMAINS: Domain[] = ['Fury', 'Calm', 'Mind', 'Body', 'Chaos', 'Order'];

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
  const [sceneIdx, setSceneIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSceneIdx((prev) => (prev + 1) % Math.max(1, TITLE_VIDEO_SCENES.length));
    }, 9500);
    return () => window.clearInterval(id);
  }, []);

  const activeScene = TITLE_VIDEO_SCENES[sceneIdx] ?? {
    id: 'hextech-1',
    url: '',
    leftCardId: 'ogn-247-298',
    leftSubId: 'ogn-039-298',
    rightCardId: 'ogn-251-298',
    rightSubId: 'ogn-030-298',
  };
  const hasAnyVideo = TITLE_VIDEO_SCENES.some((s) => Boolean(s.url));
  const leftShowcase = [activeScene.leftCardId, activeScene.leftSubId];
  const rightShowcase = [activeScene.rightCardId, activeScene.rightSubId];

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
      {/* Full-Bleed Hextech Steamworks Video & Living Brass Astrolabe Backdrop */}
      <div className="rf-title-backdrop" aria-hidden="true">
        <img className="rf-title-playmat-bg" src={PLAYMAT_URL} alt="" draggable={false} />
        {hasAnyVideo &&
          TITLE_VIDEO_SCENES.map((sc, i) =>
            sc.url ? (
              <video
                key={sc.id}
                className={`rf-title-video ${i === sceneIdx ? 'is-visible' : ''}`}
                src={sc.url}
                autoPlay
                loop
                muted
                playsInline
              />
            ) : null
          )}
        <div className="rf-title-scrim" />
        <div className="rf-hx-core-pulse rf-title-core" />
        <div className="rf-hex-ring rf-hex-ring-1" />
        <div className="rf-hex-ring rf-hex-ring-2" />
        <div className="rf-hx-steam rf-hx-steam-1" />
        <div className="rf-hx-steam rf-hx-steam-2" />
        <div className="rf-hx-sparks">
          <span className="rf-hx-spark s1" />
          <span className="rf-hx-spark s2" />
          <span className="rf-hx-spark s3" />
          <span className="rf-hx-spark s4" />
          <span className="rf-hx-spark s5" />
          <span className="rf-hx-spark s6" />
        </div>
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

      {/* Main Centered Hero + Flanking Rotating Champion Legends */}
      <main className="rf-title-main">
        <div className="rf-title-flank rf-flank-left" key={`L-${activeScene.id}`}>
          {leftShowcase.map((cid, i) => (
            <div key={cid} className={`rf-showcase-tilt rf-tilt-l${i}`}>
              <CardFace cardId={cid} onInspect={onInspect} />
            </div>
          ))}
        </div>

        <section className="rf-title-center">
          {/* Sculpted Piltover Hextech Hexcore Crest */}
          <div className="rf-title-crest" aria-hidden="true">
            <svg viewBox="0 0 140 52" width="112" height="42">
              <defs>
                <linearGradient id="rfBrassCrest" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fff3c4" />
                  <stop offset="50%" stopColor="#d4af37" />
                  <stop offset="100%" stopColor="#8a5a19" />
                </linearGradient>
                <radialGradient id="rfGemGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#e0f2fe" />
                  <stop offset="55%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#0284c7" />
                </radialGradient>
              </defs>
              <polygon points="10,26 42,14 54,26 42,38" fill="url(#rfBrassCrest)" stroke="#09101f" strokeWidth="2" />
              <polygon points="130,26 98,14 86,26 98,38" fill="url(#rfBrassCrest)" stroke="#09101f" strokeWidth="2" />
              <polygon points="70,4 92,16 92,36 70,48 48,36 48,16" fill="#0d1b34" stroke="url(#rfBrassCrest)" strokeWidth="2.8" />
              <polygon points="70,11 84,19 84,33 70,41 56,33 56,19" fill="url(#rfGemGlow)" />
              <polygon points="70,17 77,26 70,35 63,26" fill="#f0f9ff" opacity="0.88" />
            </svg>
          </div>

          <div className="rf-kicker">RUNETERRA 1:1 TRADING CARD SIMULATOR</div>
          <h1 className="rf-wordmark">
            <span className="rf-word-rift">RIFT</span> <span className="rf-word-forge">FORGE</span>
          </h1>
          <div className="rf-title-domain-strip">
            {ALL_DOMAINS.map((d) => (
              <span key={d} className="rf-title-domain-chip">
                <DomainIcon domain={d} size={13} />
                <span>{d.toUpperCase()}</span>
              </span>
            ))}
          </div>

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
            <button type="button" className="rf-mode-plate rf-plate-cyan" onClick={onQuickDuel} data-testid="btn-quick-duel">
              <em className="rf-plate-code">CONDUIT 01</em>
              <strong>Quick Duel vs AI</strong>
              <small>{savedMatch ? 'Starts new match (replaces save)' : `${DECKS.length} Champion Legends • All 6 Sets • Easy / Normal / Hard`}</small>
            </button>

            <button type="button" className="rf-mode-plate rf-plate-violet" onClick={onOpenDojo} data-testid="btn-tutorial-dojo">
              <em className="rf-plate-code">CONDUIT 02</em>
              <strong>Tutorial Dojo</strong>
              <small>
                {tutorialDoneCount}/{tutorialTotalCount} Lessons • Card Anatomy, Board Tour &amp; Scenarios
              </small>
            </button>

            <button type="button" className="rf-mode-plate rf-plate-gold" onClick={onOpenCup} data-testid="btn-rift-cup">
              <em className="rf-plate-code">CONDUIT 03</em>
              <strong>Rift Cup Bracket</strong>
              <small>3-Round Championship Run</small>
            </button>

            <button type="button" className="rf-mode-plate rf-plate-brass" onClick={onOpenBuilder} data-testid="btn-deck-builder">
              <em className="rf-plate-code">CONDUIT 04</em>
              <strong>Deck Builder</strong>
              <small>Craft 40+12+3 Custom Lists</small>
            </button>
          </div>

          <div className="rf-title-sub-links">
            <button type="button" className="rf-btn rf-btn-ghost" onClick={onOpenHelp}>
              How to Play &amp; Controls
            </button>
            <span className="rf-card-count-note">
              {Object.keys(CARDS).length} Cards • {DECKS.length} Champion Legends (All 6 Sets)
            </span>
          </div>
        </section>

        <div className="rf-title-flank rf-flank-right" key={`R-${activeScene.id}`}>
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
