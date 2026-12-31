// Scalable Championship Legend Roster & Live 5-Axis Matchup Telemetry Deck Picker
// Built to scale cleanly from 16 -> 28 -> 58+ Champion Legends with Set/Domain filters,
// search, full-bleed Champion splashes/cut-ins, and verified Tournament Pedigree plaques!
import { useMemo, useState } from 'react';
import { CARDS } from '../data/cards.ts';
import { DECKS } from '../data/decks.ts';
import type { AiDifficulty, DeckPreset, Domain, TournamentInfo } from '../engine/types.ts';
import { cardArtUrl } from './artManifest.ts';
import { CardFace, type ZoomRequest } from './CardFace.tsx';
import { DOMAIN_META, DomainIcon } from './DomainIcon.tsx';
import { heroVideoUrl } from './heroVideos.ts';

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

const ALL_DOMAINS: Domain[] = ['Fury', 'Calm', 'Mind', 'Body', 'Order', 'Chaos'];

const SET_LABELS: Record<string, string> = {
  ogn: 'Origins',
  ogs: 'Proving Grounds',
  sfd: 'Spiritforged',
  unl: 'Unleashed',
  ven: 'Vendetta',
  rad: 'Radiance',
  custom: 'Custom',
};

const SET_BADGE: Record<string, string> = {
  ogn: 'OGN',
  ogs: 'OGS',
  sfd: 'SFD',
  unl: 'UNL',
  ven: 'VEN',
  rad: 'RAD',
  custom: 'CST',
};

function shortPlacementTag(t?: TournamentInfo): string | null {
  if (!t) return null;
  if (t.tier === 'gold') return '1ST';
  if (t.tier === 'silver') return '2ND';
  if (t.tier === 'bronze') return 'TOP 4';
  return 'BEST';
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
    if (
      c.keywords.includes('Shield') ||
      c.keywords.includes('Tank') ||
      c.keywords.includes('Hidden') ||
      rt.includes('stun') ||
      rt.includes('counter')
    ) {
      controlCards += qty;
    }
    if (rt.includes('deal ') || rt.includes('kill ')) {
      removalCards += qty;
    }
    if (
      rt.includes('buff') ||
      c.keywords.includes('Legion') ||
      c.keywords.includes('Ganking') ||
      c.keywords.includes('Deathknell') ||
      rt.includes('token') ||
      rt.includes('equip')
    ) {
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
  const allDecks = useMemo<DeckPreset[]>(
    () => [
      ...DECKS,
      ...customDecks.map((d) => ({ ...d, setCode: d.setCode ?? ('custom' as const) })),
    ],
    [customDecks]
  );

  const [p0Id, setP0Id] = useState(() => (allDecks.some((d) => d.id === initialP0Id) ? initialP0Id : allDecks[0].id));
  const [p1Id, setP1Id] = useState(() => (allDecks.some((d) => d.id === initialP1Id) ? initialP1Id : (allDecks[1] ?? allDecks[0]).id));
  const [pickingSide, setPickingSide] = useState<'p0' | 'p1'>('p0');
  const [setFilter, setSetFilter] = useState<string>('all');
  const [domainFilter, setDomainFilter] = useState<Domain | null>(null);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<AiDifficulty>(initialDifficulty);
  const [peekDeck, setPeekDeck] = useState<DeckPreset | null>(null);

  const p0 = useMemo(() => allDecks.find((d) => d.id === p0Id) ?? allDecks[0], [allDecks, p0Id]);
  const p1 = useMemo(() => allDecks.find((d) => d.id === p1Id) ?? allDecks[1] ?? allDecks[0], [allDecks, p1Id]);
  const m0 = useMemo(() => computeDeckMetrics(p0), [p0]);
  const m1 = useMemo(() => computeDeckMetrics(p1), [p1]);

  // Available sets derived dynamically as new sets are added
  const setTabs = useMemo(() => {
    const counts = new Map<string, number>();
    for (const d of allDecks) {
      const code = d.setCode ?? 'ogn';
      counts.set(code, (counts.get(code) ?? 0) + 1);
    }
    const order = ['ogn', 'ogs', 'sfd', 'unl', 'ven', 'rad', 'custom'];
    const tabs: Array<{ id: string; label: string; count: number }> = [
      { id: 'all', label: 'All Sets', count: allDecks.length },
    ];
    for (const code of order) {
      const count = counts.get(code);
      if (count) tabs.push({ id: code, label: SET_LABELS[code] ?? code.toUpperCase(), count });
    }
    return tabs;
  }, [allDecks]);

  // Filtered roster list
  const filteredDecks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allDecks.filter((d) => {
      const code = d.setCode ?? 'ogn';
      if (setFilter !== 'all' && code !== setFilter) return false;
      if (domainFilter && !d.domains.includes(domainFilter)) return false;
      if (!q) return true;
      const hay = [
        d.name,
        d.archetype,
        d.tagline,
        CARDS[d.legendId]?.fullName ?? '',
        CARDS[d.chosenChampionId]?.fullName ?? '',
        d.tournament?.event ?? '',
        d.tournament?.location ?? '',
        d.tournament?.placement ?? '',
        d.tournament?.pilot ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [allDecks, setFilter, domainFilter, search]);

  const cycleDeck = (currentId: string, delta: number, setter: (id: string) => void) => {
    const list = filteredDecks.length > 0 ? filteredDecks : allDecks;
    const idx = list.findIndex((d) => d.id === currentId);
    const nextIdx = idx < 0 ? 0 : (idx + delta + list.length) % list.length;
    setter(list[nextIdx].id);
  };

  const renderTournamentPlaque = (deck: DeckPreset, testId: string) => {
    const t = deck.tournament;
    if (!t) return null;
    return (
      <div className={`rf-tourney-plaque is-${t.tier}`} data-testid={testId}>
        <div className="rf-tourney-top">
          <span className="rf-tourney-medal" aria-hidden="true">
            {t.tier === 'gold' ? '★' : t.tier === 'silver' ? '◆' : '✦'}
          </span>
          <strong className="rf-tourney-place">{t.placement}</strong>
          {t.pilot && <span className="rf-tourney-pilot">• {t.pilot}</span>}
        </div>
        <div className="rf-tourney-event">{t.event}</div>
        <div className="rf-tourney-loc">{t.location}</div>
      </div>
    );
  };

  const renderSanctum = (
    label: string,
    deck: DeckPreset,
    side: 'p0' | 'p1',
    setter: (id: string) => void
  ) => {
    const domColor = DOMAIN_META[deck.domains[0]]?.color ?? '#38bdf8';
    const splashArt = cardArtUrl(deck.chosenChampionId) ?? cardArtUrl(deck.legendId);
    const heroVid = heroVideoUrl(deck.chosenChampionId) ?? heroVideoUrl(deck.legendId);
    const isTarget = pickingSide === side;
    const setCode = deck.setCode ?? 'ogn';

    return (
      <div
        className={`rf-sanctum-bay rf-sanctum-compact ${side === 'p0' ? 'rf-bay-left' : 'rf-bay-right'} ${
          isTarget ? 'rf-bay-active-target' : ''
        }`}
        style={{ ['--bay-dom' as string]: domColor }}
        onClick={() => setPickingSide(side)}
      >
        {/* Full-bleed atmospheric Champion splash & looping cut-in video backdrop */}
        <div className="rf-bay-backdrop" aria-hidden="true">
          {splashArt && <img className="rf-bay-splash" src={splashArt} alt="" draggable={false} />}
          {heroVid && (
            <video
              key={heroVid}
              className="rf-bay-video"
              src={heroVid}
              poster={splashArt ?? undefined}
              autoPlay
              loop
              muted
              playsInline
            />
          )}
          <div className="rf-bay-scrim" />
        </div>

        <div className="rf-bay-header">
          <div className="rf-bay-tag-group">
            <span className="rf-bay-tag">{label}</span>
            <span className={`rf-set-chip is-${setCode}`}>{SET_LABELS[setCode] ?? setCode.toUpperCase()}</span>
          </div>
          <div className="rf-bay-domains">
            {deck.domains.map((d) => (
              <span key={d} className="rf-dom-pill">
                <DomainIcon domain={d} size={13} />
                {d}
              </span>
            ))}
          </div>
        </div>

        <div className="rf-bay-hero-row">
          <button
            type="button"
            className="rf-nav-arrow"
            onClick={(e) => {
              e.stopPropagation();
              setPickingSide(side);
              cycleDeck(deck.id, -1, setter);
            }}
            aria-label={`Previous ${label}`}
          >
            ‹
          </button>

          <div className="rf-bay-cards rf-bay-cards-compact">
            <div className="rf-bay-card-main">
              <CardFace cardId={deck.legendId} onInspect={onInspect} />
            </div>
            <div className="rf-bay-card-sub">
              <CardFace cardId={deck.chosenChampionId} onInspect={onInspect} />
            </div>
          </div>

          <div className="rf-bay-info-col">
            <h2>{deck.name}</h2>
            <div className="rf-bay-arch">{deck.archetype}</div>
            {renderTournamentPlaque(deck, `tourney-badge-${side === 'p0' ? 0 : 1}`)}
            <p className="rf-bay-tagline">{deck.tagline}</p>
            <button
              type="button"
              className="rf-btn rf-btn-ghost rf-btn-xs"
              onClick={(e) => {
                e.stopPropagation();
                setPeekDeck(deck);
              }}
            >
              Peek 40 + 12 + 3 Cards
            </button>
          </div>

          <button
            type="button"
            className="rf-nav-arrow"
            onClick={(e) => {
              e.stopPropagation();
              setPickingSide(side);
              cycleDeck(deck.id, 1, setter);
            }}
            aria-label={`Next ${label}`}
          >
            ›
          </button>
        </div>
      </div>
    );
  };

  const axes: Array<{ label: string; k: keyof DeckMetrics }> = [
    { label: 'Tempo Speed', k: 'speed' },
    { label: 'Hold Control', k: 'control' },
    { label: 'Removal', k: 'removal' },
    { label: 'Synergy', k: 'synergy' },
    { label: 'Mighty Scale', k: 'lategame' },
  ];

  return (
    <div className="rf-picker-screen rf-picker-roster-layout">
      <header className="rf-sub-topbar">
        <button type="button" className="rf-btn rf-btn-ghost" onClick={onBack}>
          ← Back
        </button>
        <h1>
          Choose Champion Legends <span className="rf-roster-total-pill">{allDecks.length} Decks</span>
        </h1>
        <div className="rf-picker-quick-tools">
          <button
            type="button"
            className="rf-btn rf-btn-ghost rf-btn-sm"
            onClick={() => {
              const t = p0Id;
              setP0Id(p1Id);
              setP1Id(t);
            }}
          >
            Swap
          </button>
          <button type="button" className="rf-btn rf-btn-ghost rf-btn-sm" onClick={() => setP1Id(p0Id)}>
            Mirror
          </button>
          <button
            type="button"
            className="rf-btn rf-btn-ghost rf-btn-sm"
            onClick={() => {
              const a = Math.floor(Math.random() * allDecks.length);
              const b = (a + 1 + Math.floor(Math.random() * Math.max(1, allDecks.length - 1))) % allDecks.length;
              setP0Id(allDecks[a].id);
              setP1Id(allDecks[b].id);
            }}
          >
            Surprise Me
          </button>
        </div>
      </header>

      {/* Upper Dual Matchup Showcase + Telemetry & Launch */}
      <div className="rf-picker-stage">
        {renderSanctum('YOUR LEGEND', p0, 'p0', setP0Id)}

        <section className="rf-matchup-telemetry rf-telemetry-compact">
          <div className="rf-telemetry-bars">
            {axes.map((ax) => (
              <div key={ax.k}>
                <div className="rf-tel-label">
                  <span style={{ color: '#38bdf8', fontWeight: 800 }}>{m0[ax.k]}</span>
                  <strong>{ax.label}</strong>
                  <span style={{ color: '#fb7185', fontWeight: 800 }}>{m1[ax.k]}</span>
                </div>
                <div className="rf-tel-track">
                  <div className="rf-tel-left" style={{ width: `${Math.max(4, Math.round(m0[ax.k] / 2))}%` }} />
                  <div className="rf-tel-right" style={{ width: `${Math.max(4, Math.round(m1[ax.k] / 2))}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="rf-diff-block">
            <div className="rf-bay-tag">AI DIFFICULTY</div>
            <div className="rf-diff-pills">
              {(['easy', 'normal', 'hard'] as AiDifficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`rf-btn rf-btn-sm ${difficulty === d ? 'rf-btn-gold' : 'rf-btn-ghost'}`}
                  onClick={() => setDifficulty(d)}
                  data-testid={`diff-${d}`}
                >
                  {d[0].toUpperCase() + d.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="rf-btn rf-btn-primary rf-start-match-btn"
            onClick={() => onStart(p0, p1, difficulty)}
            data-testid="btn-start-match"
          >
            Enter the Rift
          </button>
        </section>

        {renderSanctum('OPPONENT LEGEND', p1, 'p1', setP1Id)}
      </div>

      {/* Lower Scalable Champion Legend Roster Browser (16 -> 28 -> 58+ Legends!) */}
      <section className="rf-roster-browser" data-testid="legend-roster-browser">
        <div className="rf-roster-toolbar">
          <div className="rf-roster-target-toggle">
            <button
              type="button"
              className={`rf-roster-seat-btn ${pickingSide === 'p0' ? 'is-active-you' : ''}`}
              onClick={() => setPickingSide('p0')}
              data-testid="roster-pick-p0"
            >
              Picking: YOUR LEGEND
            </button>
            <button
              type="button"
              className={`rf-roster-seat-btn ${pickingSide === 'p1' ? 'is-active-foe' : ''}`}
              onClick={() => setPickingSide('p1')}
              data-testid="roster-pick-p1"
            >
              Picking: OPPONENT
            </button>
          </div>

          <div className="rf-roster-set-tabs" data-testid="roster-set-tabs">
            {setTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`rf-roster-tab ${setFilter === tab.id ? 'is-active' : ''}`}
                onClick={() => setSetFilter(tab.id)}
                data-testid={`set-tab-${tab.id}`}
              >
                {tab.label} <span>({tab.count})</span>
              </button>
            ))}
          </div>

          <div className="rf-roster-domains">
            {ALL_DOMAINS.map((dom) => (
              <button
                key={dom}
                type="button"
                className={`rf-roster-dom-btn ${domainFilter === dom ? 'is-active' : ''}`}
                style={{ ['--dom-col' as string]: DOMAIN_META[dom]?.color ?? '#38bdf8' }}
                onClick={() => setDomainFilter((cur) => (cur === dom ? null : dom))}
                aria-label={`Filter by ${dom}`}
              >
                <DomainIcon domain={dom} size={14} />
              </button>
            ))}
          </div>

          <input
            type="search"
            className="rf-roster-search"
            placeholder="Search Legend, archetype, city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-testid="roster-search"
          />
        </div>

        <div className="rf-roster-grid" data-testid="legend-roster-grid">
          {filteredDecks.map((d) => {
            const thumb = cardArtUrl(d.legendId) ?? cardArtUrl(d.chosenChampionId);
            const isYou = d.id === p0.id;
            const isFoe = d.id === p1.id;
            const setCode = d.setCode ?? 'ogn';
            const placeTag = shortPlacementTag(d.tournament);
            return (
              <button
                key={d.id}
                type="button"
                className={[
                  'rf-roster-tile',
                  isYou ? 'is-selected-you' : '',
                  isFoe ? 'is-selected-foe' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{ ['--tile-dom' as string]: DOMAIN_META[d.domains[0]]?.color ?? '#38bdf8' }}
                onClick={() => (pickingSide === 'p0' ? setP0Id(d.id) : setP1Id(d.id))}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setP1Id(d.id);
                }}
                data-testid={`roster-tile-${d.id}`}
              >
                <div className="rf-roster-tile-art">
                  {thumb ? (
                    <img src={thumb} alt="" draggable={false} />
                  ) : (
                    <div className="rf-roster-tile-fallback">{d.name.slice(0, 2).toUpperCase()}</div>
                  )}
                  <span className={`rf-tile-set is-${setCode}`}>{SET_BADGE[setCode] ?? setCode.toUpperCase()}</span>
                  {placeTag && (
                    <span className={`rf-tile-medal is-${d.tournament?.tier ?? 'best-of'}`}>{placeTag}</span>
                  )}
                  {(isYou || isFoe) && (
                    <span className={`rf-tile-seat-tag ${isYou && isFoe ? 'is-both' : isYou ? 'is-you' : 'is-foe'}`}>
                      {isYou && isFoe ? 'MIRROR' : isYou ? 'YOU' : 'FOE'}
                    </span>
                  )}
                </div>
                <div className="rf-roster-tile-meta">
                  <strong className="rf-roster-tile-name">{d.name.split(' ').slice(0, 2).join(' ')}</strong>
                  <div className="rf-roster-tile-sub">
                    <span className="rf-roster-tile-doms">
                      {d.domains.map((dom) => (
                        <DomainIcon key={dom} domain={dom} size={11} />
                      ))}
                    </span>
                    <span className="rf-roster-tile-arch">{d.archetype}</span>
                  </div>
                </div>
              </button>
            );
          })}
          {filteredDecks.length === 0 && (
            <div className="rf-roster-empty">
              No Champion Legends match that filter.{' '}
              <button
                type="button"
                className="rf-btn rf-btn-ghost rf-btn-xs"
                onClick={() => {
                  setSetFilter('all');
                  setDomainFilter(null);
                  setSearch('');
                }}
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Peek Full Deck Visual Card Grid Modal (Rule 33) */}
      {peekDeck && (
        <div className="rf-modal-backdrop" onClick={() => setPeekDeck(null)}>
          <div className="rf-peek-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rf-peek-head">
              <div>
                <h3>{peekDeck.name}</h3>
                {peekDeck.tournament && (
                  <p className="rf-peek-tourney">
                    <strong>{peekDeck.tournament.placement}</strong> • {peekDeck.tournament.event} ({peekDeck.tournament.location})
                    {peekDeck.tournament.pilot ? ` — Pilot: ${peekDeck.tournament.pilot}` : ''}
                  </p>
                )}
                <p>
                  Legend + Chosen Champion + 39 Main + 12 Runes + 3 Battlefields • Hover/Hold any card to zoom
                </p>
              </div>
              <button type="button" className="rf-btn rf-btn-ghost" onClick={() => setPeekDeck(null)}>
                Close
              </button>
            </div>

            <div className="rf-peek-scroll">
              <div className="rf-peek-section">
                <h4>Champion Legend, Chosen Champion &amp; 3 Battlefields</h4>
                <div className="rf-peek-grid">
                  <CardFace cardId={peekDeck.legendId} onInspect={onInspect} />
                  <CardFace cardId={peekDeck.chosenChampionId} onInspect={onInspect} />
                  {peekDeck.battlefields.map((bfId) => (
                    <CardFace key={bfId} cardId={bfId} onInspect={onInspect} />
                  ))}
                </div>
              </div>

              <div className="rf-peek-section">
                <h4>Main Deck (39 Cards)</h4>
                <div className="rf-peek-grid">
                  {Object.entries(peekDeck.cards)
                    .sort((a, b) => (CARDS[a[0]]?.energy ?? 0) - (CARDS[b[0]]?.energy ?? 0))
                    .map(([cid, qty]) => (
                      <div key={cid} className="rf-peek-card-wrap">
                        <CardFace cardId={cid} onInspect={onInspect} />
                        <span className="rf-qty-badge">×{qty}</span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
