// League-of-Legends-Style 3-Column Draft Legend Select (POC 1)
// Left Rail: YOUR LEGEND Deck Dossier | Center: Square Champion Face Grid + Filters + Lock-In | Right Rail: OPPONENT Deck Dossier
// Built to scale effortlessly across all 58+ Champion Legends (Origins -> Proving Grounds -> Spiritforged -> Unleashed -> Vendetta -> Radiance)
import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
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

const SET_SHORT: Record<string, string> = {
  ogn: 'OGN',
  ogs: 'OGS',
  sfd: 'SFD',
  unl: 'UNL',
  ven: 'VEN',
  rad: 'RAD',
  custom: 'CST',
};

const SET_LABELS: Record<string, string> = {
  ogn: 'Origins',
  ogs: 'Proving Grounds',
  sfd: 'Spiritforged',
  unl: 'Unleashed',
  ven: 'Vendetta',
  rad: 'Radiance',
  custom: 'Custom',
};

function shortChampionName(deck: DeckPreset): string {
  const champ = CARDS[deck.chosenChampionId]?.fullName;
  if (champ) return champ.split(',')[0].trim();
  return deck.name.split(' ')[0];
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
  const faceScrollRef = useRef<HTMLDivElement>(null);
  const [gridBox, setGridBox] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  // Measure the center portrait viewport once via ResizeObserver (rAF-coalesced, 2px deadband)
  // so portraits dynamically scale to fill the center window on Ultrawide, 4K, 1440p, FHD & filtered sets!
  useEffect(() => {
    const el = faceScrollRef.current;
    if (!el) return;
    let raf: number | null = null;
    const sync = () => {
      raf = null;
      const w = Math.floor(el.clientWidth);
      const h = Math.floor(el.clientHeight);
      setGridBox((prev) => (Math.abs(prev.w - w) >= 2 || Math.abs(prev.h - h) >= 2 ? { w, h } : prev));
    };
    const schedule = () => {
      if (raf !== null) return;
      raf = window.requestAnimationFrame(sync);
    };
    schedule();
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (raf !== null) window.cancelAnimationFrame(raf);
    };
  }, []);

  const p0 = useMemo(() => allDecks.find((d) => d.id === p0Id) ?? allDecks[0], [allDecks, p0Id]);
  const p1 = useMemo(() => allDecks.find((d) => d.id === p1Id) ?? allDecks[1] ?? allDecks[0], [allDecks, p1Id]);
  const m0 = useMemo(() => computeDeckMetrics(p0), [p0]);
  const m1 = useMemo(() => computeDeckMetrics(p1), [p1]);

  // Dynamic set filter pills as sets expand (OGN -> OGS -> SFD -> UNL -> VEN -> RAD)
  const setTabs = useMemo(() => {
    const counts = new Map<string, number>();
    for (const d of allDecks) {
      const code = d.setCode ?? 'ogn';
      counts.set(code, (counts.get(code) ?? 0) + 1);
    }
    const order = ['ogn', 'ogs', 'sfd', 'unl', 'ven', 'rad', 'custom'];
    const tabs: Array<{ id: string; label: string; short: string; count: number }> = [
      { id: 'all', label: 'All', short: 'All', count: allDecks.length },
    ];
    for (const code of order) {
      const count = counts.get(code);
      if (count) {
        tabs.push({
          id: code,
          label: SET_LABELS[code] ?? code.toUpperCase(),
          short: SET_SHORT[code] ?? code.toUpperCase(),
          count,
        });
      }
    }
    return tabs;
  }, [allDecks]);

  const filteredDecks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allDecks.filter((d) => {
      const code = d.setCode ?? 'ogn';
      if (setFilter !== 'all' && code !== setFilter) return false;
      if (domainFilter && !d.domains.includes(domainFilter)) return false;
      if (!q) return true;
      const hay = [
        shortChampionName(d),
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

  const axes: Array<{ label: string; k: keyof DeckMetrics }> = [
    { label: 'Tempo', k: 'speed' },
    { label: 'Control', k: 'control' },
    { label: 'Removal', k: 'removal' },
    { label: 'Synergy', k: 'synergy' },
    { label: 'Scale', k: 'lategame' },
  ];

  // Dynamically compute optimal square portrait tile size & column count to fill the center window cleanly
  const dynamicGridStyle = useMemo<CSSProperties | undefined>(() => {
    const n = filteredDecks.length;
    const { w, h } = gridBox;
    // Keep mobile / compact viewports on the responsive scrollable CSS grid
    if (n === 0 || w < 480 || h < 310) return undefined;

    const gap = w >= 1200 ? 10 : 8;
    const labelH = w >= 1600 ? 22 : 18;
    const minTile = 66;
    const maxTile = 224;
    const usableW = Math.max(0, w - 10);
    const usableH = Math.max(0, h - 10);
    const maxCols = Math.min(n, Math.max(1, Math.floor((usableW + gap) / (minTile + gap))));

    let bestCols = 1;
    let bestTile = 0;
    let bestWaste = Infinity;

    for (let cols = 1; cols <= maxCols; cols++) {
      const rows = Math.ceil(n / cols);
      const wMax = (usableW - (cols - 1) * gap) / cols;
      const hMax = (usableH - (rows - 1) * gap) / rows - labelH;
      const tile = Math.floor(Math.min(wMax, hMax));
      const waste = rows * cols - n;
      if (tile > bestTile || (tile === bestTile && waste < bestWaste)) {
        bestTile = tile;
        bestCols = cols;
        bestWaste = waste;
      }
    }

    if (bestTile < minTile) {
      // Viewport is too compact to fit all N tiles at >= 66px without scrolling -> let CSS auto-fill scroll cleanly
      return undefined;
    }

    const tilePx = Math.min(maxTile, bestTile);
    const cols =
      bestTile > maxTile
        ? Math.min(n, Math.max(1, Math.floor((usableW + gap) / (tilePx + gap))))
        : bestCols;
    const namePx = Math.max(10.5, Math.min(14, Math.round(tilePx * 0.082 * 2) / 2));

    return {
      gridTemplateColumns: `repeat(${cols}, ${tilePx}px)`,
      gap: `${gap}px`,
      justifyContent: 'center',
      alignContent: 'center',
      minHeight: '100%',
      ['--lol-name-size' as string]: `${namePx}px`,
    };
  }, [filteredDecks.length, gridBox]);

  const renderTournamentPlaque = (t: TournamentInfo | undefined, testId: string) => {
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

  const renderDraftRail = (
    label: string,
    deck: DeckPreset,
    metrics: DeckMetrics,
    side: 'p0' | 'p1'
  ) => {
    const isYou = side === 'p0';
    const isTarget = pickingSide === side;
    const domColor = DOMAIN_META[deck.domains[0]]?.color ?? '#38bdf8';
    const splashArt = cardArtUrl(deck.chosenChampionId) ?? cardArtUrl(deck.legendId);
    const heroVid = heroVideoUrl(deck.chosenChampionId) ?? heroVideoUrl(deck.legendId);
    const setCode = deck.setCode ?? 'ogn';
    const accent = isYou ? '#38bdf8' : '#fb7185';

    return (
      <aside
        className={`rf-lol-rail ${isYou ? 'is-you-rail' : 'is-foe-rail'} ${isTarget ? 'is-active-rail' : ''}`}
        style={{ ['--bay-dom' as string]: domColor, ['--rail-accent' as string]: accent }}
        onClick={() => setPickingSide(side)}
        data-testid={`draft-rail-${side}`}
      >
        {/* Atmospheric Splash & Optional Hero Video */}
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

        <div className="rf-lol-rail-inner">
          <div className="rf-lol-rail-head">
            <span className={`rf-lol-rail-seat ${isYou ? 'is-you' : 'is-foe'}`}>{label}</span>
            <span className={`rf-set-chip is-${setCode}`}>{SET_SHORT[setCode] ?? setCode.toUpperCase()}</span>
          </div>

          {/* Interactive Legend + Chosen Champion Cards (hover/hold to zoom!) */}
          <div className="rf-lol-rail-cards">
            <div className="rf-lol-card-main">
              <CardFace cardId={deck.legendId} onInspect={onInspect} />
            </div>
            <div className="rf-lol-card-sub">
              <CardFace cardId={deck.chosenChampionId} onInspect={onInspect} />
            </div>
          </div>

          <div className="rf-lol-rail-title-block">
            <h2>{deck.name}</h2>
            <div className="rf-lol-rail-subrow">
              <span className="rf-bay-arch">{deck.archetype}</span>
              <div className="rf-bay-domains">
                {deck.domains.map((d) => (
                  <span key={d} className="rf-dom-pill rf-dom-pill-xs">
                    <DomainIcon domain={d} size={12} />
                    {d}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {renderTournamentPlaque(deck.tournament, `tourney-badge-${isYou ? 0 : 1}`)}

          <p className="rf-lol-rail-tagline">{deck.tagline}</p>

          {/* 5-Axis Deck Profile */}
          <div className="rf-lol-rail-stats">
            {axes.map((ax) => (
              <div key={ax.k} className="rf-lol-stat-row">
                <span className="rf-lol-stat-lbl">{ax.label}</span>
                <div className="rf-lol-stat-track">
                  <div
                    className="rf-lol-stat-fill"
                    style={{ width: `${Math.max(5, metrics[ax.k])}%`, background: accent }}
                  />
                </div>
                <span className="rf-lol-stat-num">{metrics[ax.k]}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="rf-btn rf-btn-ghost rf-btn-sm rf-lol-peek-btn"
            onClick={(e) => {
              e.stopPropagation();
              setPeekDeck(deck);
            }}
          >
            Peek 40 + 12 + 3 Decklist
          </button>
        </div>
      </aside>
    );
  };

  return (
    <div className="rf-picker-screen rf-lol-draft-screen">
      {/* Top Bar */}
      <header className="rf-sub-topbar rf-lol-topbar">
        <button type="button" className="rf-btn rf-btn-ghost rf-btn-sm" onClick={onBack}>
          ← Back
        </button>
        <h1>
          Choose Your Legend <span className="rf-roster-total-pill">{allDecks.length} Legends</span>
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
            Random
          </button>
        </div>
      </header>

      {/* Mobile / Duo Compact Seat Switcher Strip (hidden on desktop >= 1081px) */}
      <div className="rf-lol-mobile-seats" data-testid="mobile-seat-switcher">
        <button
          type="button"
          className={`rf-lol-mobile-seat is-you ${pickingSide === 'p0' ? 'is-active' : ''}`}
          onClick={() => setPickingSide('p0')}
          data-testid="mobile-seat-p0"
        >
          <div className="rf-lol-mobile-thumb">
            {(cardArtUrl(p0.legendId) ?? cardArtUrl(p0.chosenChampionId)) && (
              <img src={(cardArtUrl(p0.legendId) ?? cardArtUrl(p0.chosenChampionId))!} alt="" draggable={false} />
            )}
          </div>
          <div className="rf-lol-mobile-seat-meta">
            <span className="rf-lol-mobile-seat-tag is-you">
              YOUR LEGEND {pickingSide === 'p0' ? '• PICKING' : ''}
            </span>
            <strong>{shortChampionName(p0)}</strong>
            <small>{p0.name}</small>
          </div>
        </button>

        <button
          type="button"
          className={`rf-lol-mobile-seat is-foe ${pickingSide === 'p1' ? 'is-active' : ''}`}
          onClick={() => setPickingSide('p1')}
          data-testid="mobile-seat-p1"
        >
          <div className="rf-lol-mobile-thumb">
            {(cardArtUrl(p1.legendId) ?? cardArtUrl(p1.chosenChampionId)) && (
              <img src={(cardArtUrl(p1.legendId) ?? cardArtUrl(p1.chosenChampionId))!} alt="" draggable={false} />
            )}
          </div>
          <div className="rf-lol-mobile-seat-meta">
            <span className="rf-lol-mobile-seat-tag is-foe">
              OPPONENT {pickingSide === 'p1' ? '• PICKING' : ''}
            </span>
            <strong>{shortChampionName(p1)}</strong>
            <small>{p1.name}</small>
          </div>
        </button>
      </div>

      {/* POC 1: Authentic 3-Column League of Legends Draft Stage (scrolls cleanly on Mobile / Duo) */}
      <main className="rf-lol-draft-stage" data-testid="draft-stage">
        {renderDraftRail('YOUR LEGEND', p0, m0, 'p0')}

        {/* Center: Pure Square Champion Face Grid + Filters */}
        <section className="rf-lol-center-stage" data-testid="legend-roster-browser">
          <div className="rf-lol-filter-bar">
            <div className="rf-lol-filter-row">
              <div className="rf-roster-target-toggle">
                <button
                  type="button"
                  className={`rf-roster-seat-btn ${pickingSide === 'p0' ? 'is-active-you' : ''}`}
                  onClick={() => setPickingSide('p0')}
                  data-testid="roster-pick-p0"
                >
                  YOU
                </button>
                <button
                  type="button"
                  className={`rf-roster-seat-btn ${pickingSide === 'p1' ? 'is-active-foe' : ''}`}
                  onClick={() => setPickingSide('p1')}
                  data-testid="roster-pick-p1"
                >
                  FOE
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
                    {tab.id === 'all' ? 'All' : tab.short} <span>({tab.count})</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rf-lol-filter-row">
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
                    <DomainIcon domain={dom} size={13} />
                  </button>
                ))}
              </div>

              <input
                type="search"
                className="rf-roster-search rf-lol-search"
                placeholder={`Search ${allDecks.length} Legends, city, pilot...`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                data-testid="roster-search"
              />
            </div>
          </div>

          {/* Dynamically Fitted League-Style Square Face Grid */}
          <div className="rf-lol-face-scroll" ref={faceScrollRef}>
            <div
              className="rf-lol-face-grid"
              style={dynamicGridStyle}
              data-testid="legend-roster-grid"
            >
              {filteredDecks.map((d) => {
                const thumb = cardArtUrl(d.legendId) ?? cardArtUrl(d.chosenChampionId);
                const isYou = d.id === p0.id;
                const isFoe = d.id === p1.id;
                const c1 = DOMAIN_META[d.domains[0]]?.color ?? '#38bdf8';
                const c2 = DOMAIN_META[d.domains[1]]?.color ?? c1;
                const labelName = shortChampionName(d);

                return (
                  <button
                    key={d.id}
                    type="button"
                    className={[
                      'rf-lol-face-item',
                      isYou && isFoe ? 'is-both' : isYou ? 'is-you' : isFoe ? 'is-foe' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={{ ['--dom-a' as string]: c1, ['--dom-b' as string]: c2 }}
                    onClick={() => (pickingSide === 'p0' ? setP0Id(d.id) : setP1Id(d.id))}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setP1Id(d.id);
                    }}
                    data-testid={`roster-tile-${d.id}`}
                  >
                    <div className="rf-lol-face-box">
                      {thumb ? (
                        <img src={thumb} alt={labelName} draggable={false} />
                      ) : (
                        <div className="rf-roster-tile-fallback">{labelName.slice(0, 2).toUpperCase()}</div>
                      )}
                      <span className="rf-lol-face-bar" aria-hidden="true" />
                      {(isYou || isFoe) && (
                        <span className={`rf-lol-seat-pill ${isYou && isFoe ? 'is-both' : isYou ? 'is-you' : 'is-foe'}`}>
                          {isYou && isFoe ? '2P' : isYou ? 'YOU' : 'FOE'}
                        </span>
                      )}
                    </div>
                    <span className="rf-lol-face-name">{labelName}</span>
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
          </div>
        </section>

        {renderDraftRail('OPPONENT', p1, m1, 'p1')}
      </main>

      {/* Always-Visible Anchored Bottom Lock-In Footer (Desktop + Mobile + iPhone Duo + Landscape) */}
      <footer className="rf-lol-lock-footer">
        <div className="rf-lol-footer-matchup">
          <span className="rf-lol-footer-you">{shortChampionName(p0)}</span>
          <span className="rf-lol-footer-vs">VS</span>
          <span className="rf-lol-footer-foe">{shortChampionName(p1)}</span>
        </div>

        <div className="rf-lol-diff-inline">
          <span className="rf-bay-tag">AI</span>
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
          className="rf-btn rf-btn-primary rf-lol-lock-btn"
          onClick={() => onStart(p0, p1, difficulty)}
          data-testid="btn-start-match"
        >
          Lock In &amp; Enter Rift
        </button>
      </footer>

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
