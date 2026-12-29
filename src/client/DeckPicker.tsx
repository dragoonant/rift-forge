// Dual Sanctum Carousel & Live 5-Axis Matchup Telemetry Deck Picker (inspired by Gundam Forge Concept C)
import { useMemo, useState } from 'react';
import { CARDS } from '../data/cards.ts';
import { DECKS } from '../data/decks.ts';
import type { AiDifficulty, DeckPreset } from '../engine/types.ts';
import { CardFace, type ZoomRequest } from './CardFace.tsx';
import { DomainIcon } from './DomainIcon.tsx';

interface DeckPickerProps {
  customDecks: DeckPreset[];
  initialP0Id: string;
  initialP1Id: string;
  initialDifficulty: AiDifficulty;
  onStart: (p0: DeckPreset, p1: DeckPreset, difficulty: AiDifficulty) => void;
  onBack: () => void;
  onInspect: (req: ZoomRequest | null) => void;
}

interface DeckMetrics {
  speed: number;
  control: number;
  removal: number;
  synergy: number;
  lategame: number;
}

function computeDeckMetrics(deck: DeckPreset): DeckMetrics {
  let totalCards = 1;
  let totalEnergy = CARDS[deck.chosenChampionId]?.energy ?? 4;
  let lowCost = (CARDS[deck.chosenChampionId]?.energy ?? 4) <= 3 ? 1 : 0;
  let highMight = (CARDS[deck.chosenChampionId]?.might ?? 0) >= 5 ? 1 : 0;
  let spells = 0;
  let controlCards = 0;
  let removalCards = 0;
  let synergyCards = 0;

  for (const [cid, qty] of Object.entries(deck.cards)) {
    const c = CARDS[cid];
    if (!c) continue;
    totalCards += qty;
    totalEnergy += c.energy * qty;
    if (c.energy <= 3) lowCost += qty;
    if (c.might >= 5) highMight += qty;
    if (c.cardType === 'Spell') spells += qty;
    const rt = c.rulesText.toLowerCase();
    if (c.keywords.includes('Shield') || c.keywords.includes('Tank') || c.keywords.includes('Hidden') || rt.includes('stun') || rt.includes('counter')) {
      controlCards += qty;
    }
    if (rt.includes('deal ') || rt.includes('kill ')) {
      removalCards += qty;
    }
    if (rt.includes('buff') || c.keywords.includes('Legion') || c.keywords.includes('Ganking') || c.keywords.includes('Deathknell') || rt.includes('token')) {
      synergyCards += qty;
    }
  }

  const avgE = totalEnergy / Math.max(1, totalCards);
  return {
    speed: Math.min(100, Math.round((lowCost / 28) * 75 + Math.max(0, 5 - avgE) * 14)),
    control: Math.min(100, Math.round((controlCards / 22) * 100)),
    removal: Math.min(100, Math.round(((removalCards + spells * 0.3) / 22) * 100)),
    synergy: Math.min(100, Math.round((synergyCards / 26) * 100)),
    lategame: Math.min(100, Math.round((highMight / 16) * 75 + Math.max(0, avgE - 2.6) * 18)),
  };
}

export function DeckPicker({
  customDecks,
  initialP0Id,
  initialP1Id,
  initialDifficulty,
  onStart,
  onBack,
  onInspect,
}: DeckPickerProps) {
  const allDecks = useMemo(() => [...DECKS, ...customDecks], [customDecks]);
  const [p0Idx, setP0Idx] = useState(() => Math.max(0, allDecks.findIndex((d) => d.id === initialP0Id)));
  const [p1Idx, setP1Idx] = useState(() => Math.max(0, allDecks.findIndex((d) => d.id === initialP1Id)));
  const [difficulty, setDifficulty] = useState<AiDifficulty>(initialDifficulty);
  const [peekDeck, setPeekDeck] = useState<DeckPreset | null>(null);

  const p0 = allDecks[p0Idx] ?? allDecks[0];
  const p1 = allDecks[p1Idx] ?? allDecks[1] ?? allDecks[0];
  const m0 = useMemo(() => computeDeckMetrics(p0), [p0]);
  const m1 = useMemo(() => computeDeckMetrics(p1), [p1]);

  const cycle = (cur: number, delta: number) => (cur + delta + allDecks.length) % allDecks.length;

  const renderSanctum = (
    label: string,
    deck: DeckPreset,
    idx: number,
    setIdx: (n: number) => void,
    side: 'left' | 'right'
  ) => (
    <div className={`rf-sanctum-bay rf-bay-${side}`}>
      <div className="rf-bay-header">
        <span className="rf-bay-tag">{label}</span>
        <div className="rf-bay-domains">
          {deck.domains.map((d) => (
            <span key={d} className="rf-dom-pill">
              <DomainIcon domain={d} size={14} />
              {d}
            </span>
          ))}
        </div>
      </div>

      <div className="rf-bay-hero">
        <button type="button" className="rf-nav-arrow" onClick={() => setIdx(cycle(idx, -1))} aria-label="Previous deck">
          ‹
        </button>
        <div className="rf-bay-cards">
          <div className="rf-bay-card-main">
            <CardFace cardId={deck.legendId} onInspect={onInspect} />
          </div>
          <div className="rf-bay-card-sub">
            <CardFace cardId={deck.chosenChampionId} onInspect={onInspect} />
          </div>
        </div>
        <button type="button" className="rf-nav-arrow" onClick={() => setIdx(cycle(idx, 1))} aria-label="Next deck">
          ›
        </button>
      </div>

      <div className="rf-bay-meta">
        <h2>{deck.name}</h2>
        <div className="rf-bay-arch">{deck.archetype}</div>
        <p>{deck.tagline}</p>
        <button type="button" className="rf-btn rf-btn-ghost rf-btn-sm" onClick={() => setPeekDeck(deck)}>
          Peek 40 + 12 + 3 Cards
        </button>
      </div>

      <div className="rf-filmstrip">
        {allDecks.map((d, i) => (
          <button
            key={d.id}
            type="button"
            className={`rf-film-item ${i === idx ? 'rf-film-active' : ''}`}
            onClick={() => setIdx(i)}
          >
            <DomainIcon domain={d.domains[0]} size={13} />
            <span>{d.name.split(' ')[0]}</span>
          </button>
        ))}
      </div>
    </div>
  );

  const axes: Array<{ label: string; k: keyof DeckMetrics }> = [
    { label: 'Tempo Speed', k: 'speed' },
    { label: 'Hold Control', k: 'control' },
    { label: 'Removal', k: 'removal' },
    { label: 'Synergy', k: 'synergy' },
    { label: 'Mighty Scale', k: 'lategame' },
  ];

  return (
    <div className="rf-picker-screen">
      <header className="rf-sub-topbar">
        <button type="button" className="rf-btn rf-btn-ghost" onClick={onBack}>
          ← Back
        </button>
        <h1>Choose Champion Legends</h1>
        <div className="rf-picker-quick-tools">
          <button type="button" className="rf-btn rf-btn-ghost rf-btn-sm" onClick={() => { const t = p0Idx; setP0Idx(p1Idx); setP1Idx(t); }}>
            Swap
          </button>
          <button type="button" className="rf-btn rf-btn-ghost rf-btn-sm" onClick={() => setP1Idx(p0Idx)}>
            Mirror
          </button>
          <button
            type="button"
            className="rf-btn rf-btn-ghost rf-btn-sm"
            onClick={() => {
              const a = Math.floor(Math.random() * allDecks.length);
              const b = (a + 1 + Math.floor(Math.random() * (allDecks.length - 1))) % allDecks.length;
              setP0Idx(a);
              setP1Idx(b);
            }}
          >
            Surprise Me
          </button>
        </div>
      </header>

      <div className="rf-picker-grid">
        {renderSanctum('YOUR LEGEND', p0, p0Idx, setP0Idx, 'left')}

        <aside className="rf-matchup-telemetry">
          <div className="rf-kicker">MATCHUP TELEMETRY</div>
          <div className="rf-telemetry-bars">
            {axes.map((ax) => (
              <div key={ax.k} className="rf-tel-row">
                <div className="rf-tel-label">
                  <span>{m0[ax.k]}</span>
                  <strong>{ax.label}</strong>
                  <span>{m1[ax.k]}</span>
                </div>
                <div className="rf-tel-track">
                  <div className="rf-tel-left" style={{ width: `${m0[ax.k] / 2}%` }} />
                  <div className="rf-tel-right" style={{ width: `${m1[ax.k] / 2}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="rf-diff-block">
            <div className="rf-kicker">AI DIFFICULTY</div>
            <div className="rf-diff-pills">
              {(['easy', 'normal', 'hard'] as AiDifficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`rf-btn rf-btn-sm ${difficulty === d ? 'rf-btn-gold' : 'rf-btn-ghost'}`}
                  onClick={() => setDifficulty(d)}
                >
                  {d[0].toUpperCase() + d.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="rf-btn rf-btn-primary rf-btn-xl rf-start-match-btn"
            onClick={() => onStart(p0, p1, difficulty)}
            data-testid="btn-start-match"
          >
            Enter the Rift
          </button>
        </aside>

        {renderSanctum('OPPONENT LEGEND', p1, p1Idx, setP1Idx, 'right')}
      </div>

      {/* Visual Peek 40+12+3 Card Grid Modal (Rule 33) */}
      {peekDeck && (
        <div className="rf-modal-backdrop" onClick={() => setPeekDeck(null)}>
          <div className="rf-peek-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rf-modal-head">
              <div>
                <h3>{peekDeck.name} — Complete Decklist</h3>
                <small>1 Legend • 1 Chosen Champion • 39 Main Deck • 12 Runes • 3 Battlefields</small>
              </div>
              <button type="button" className="rf-btn rf-btn-ghost" onClick={() => setPeekDeck(null)}>
                Close
              </button>
            </div>
            <div className="rf-peek-scroll">
              <div className="rf-peek-section-label">Legend, Chosen Champion &amp; Battlefields</div>
              <div className="rf-card-grid">
                <CardFace cardId={peekDeck.legendId} onInspect={onInspect} />
                <CardFace cardId={peekDeck.chosenChampionId} onInspect={onInspect} />
                {peekDeck.battlefields.map((bfId) => (
                  <CardFace key={bfId} cardId={bfId} onInspect={onInspect} />
                ))}
              </div>
              <div className="rf-peek-section-label">Main Deck (39 + Chosen Champion = 40)</div>
              <div className="rf-card-grid">
                {Object.entries(peekDeck.cards).map(([cid, qty]) => (
                  <CardFace key={cid} cardId={cid} countBadge={qty} onInspect={onInspect} />
                ))}
              </div>
              <div className="rf-peek-section-label">Rune Deck (12)</div>
              <div className="rf-card-grid">
                {Object.entries(peekDeck.runes).map(([rid, qty]) => (
                  <CardFace key={rid} cardId={rid} countBadge={qty} onInspect={onInspect} />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
