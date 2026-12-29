// Full 1:1 Riftbound Deck Builder (1 Legend, 1 Chosen Champion, 39 Main Deck = 40, 12 Runes, 3 Battlefields)
import { useMemo, useState } from 'react';
import { BASIC_RUNE_BY_DOMAIN, BASE_CARDS, CARDS } from '../data/cards.ts';
import { DECKS } from '../data/decks.ts';
import type { DeckPreset, Domain } from '../engine/types.ts';
import { CardFace, type ZoomRequest } from './CardFace.tsx';
import { DomainIcon } from './DomainIcon.tsx';

interface DeckBuilderProps {
  customDecks: DeckPreset[];
  onSaveDecks: (decks: DeckPreset[]) => void;
  onBack: () => void;
  onInspect: (req: ZoomRequest | null) => void;
}

export function DeckBuilder({ customDecks, onSaveDecks, onBack, onInspect }: DeckBuilderProps) {
  const legends = useMemo(
    () => Object.values(BASE_CARDS).filter((c) => c.cardType === 'Legend').sort((a, b) => a.fullName.localeCompare(b.fullName)),
    []
  );
  const battlefields = useMemo(
    () => Object.values(BASE_CARDS).filter((c) => c.cardType === 'Battlefield').sort((a, b) => a.fullName.localeCompare(b.fullName)),
    []
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('Custom Rift List');
  const [legendId, setLegendId] = useState(DECKS[0].legendId);
  const [chosenId, setChosenId] = useState(DECKS[0].chosenChampionId);
  const [cards, setCards] = useState<Record<string, number>>({ ...DECKS[0].cards });
  const [runeSplit, setRuneSplit] = useState<[number, number]>([6, 6]);
  const [selectedBfs, setSelectedBfs] = useState<string[]>([...DECKS[0].battlefields]);
  const [filterType, setFilterType] = useState<'ALL' | 'Unit' | 'Spell' | 'Gear' | 'Battlefield'>('ALL');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const legend = CARDS[legendId];
  const domains = (legend?.domains ?? ['Fury', 'Mind']) as [Domain, Domain];
  const champTag = legend?.tags.find((t) => t !== 'Yordle') ?? '';

  const legalChosen = useMemo(
    () =>
      Object.values(BASE_CARDS).filter(
        (c) =>
          c.cardType === 'Unit' &&
          c.isChampion &&
          c.tags.includes(champTag) &&
          c.domains.every((d) => domains.includes(d))
      ),
    [champTag, domains]
  );

  const legalPool = useMemo(
    () =>
      Object.values(BASE_CARDS)
        .filter((c) => {
          if (filterType === 'Battlefield') return c.cardType === 'Battlefield';
          if (!['Unit', 'Spell', 'Gear'].includes(c.cardType)) return false;
          if (filterType !== 'ALL' && c.cardType !== filterType) return false;
          if (!c.domains.every((d) => domains.includes(d))) return false;
          if (c.isSignature && !c.tags.includes(champTag)) return false;
          return true;
        })
        .sort((a, b) => a.energy - b.energy || a.fullName.localeCompare(b.fullName)),
    [domains, champTag, filterType]
  );

  const mainCount = 1 + Object.values(cards).reduce((s, n) => s + n, 0);
  const sigCount = Object.entries(cards).reduce((s, [id, q]) => s + (CARDS[id]?.isSignature ? q : 0), 0);

  const handleLegendChange = (newLegId: string) => {
    setLegendId(newLegId);
    const matchingPreset = DECKS.find((d) => d.legendId === newLegId);
    if (matchingPreset) {
      setChosenId(matchingPreset.chosenChampionId);
      setCards({ ...matchingPreset.cards });
      setSelectedBfs([...matchingPreset.battlefields]);
    } else {
      const nl = CARDS[newLegId];
      const nt = nl.tags.find((t) => t !== 'Yordle') ?? '';
      const firstChamp = Object.values(BASE_CARDS).find((c) => c.isChampion && c.tags.includes(nt));
      if (firstChamp) setChosenId(firstChamp.id);
      setCards({});
    }
  };

  const adjustCard = (cid: string, delta: number) => {
    setCards((prev) => {
      const cur = prev[cid] || 0;
      const isChosen = cid === chosenId;
      const maxAllowed = isChosen ? 2 : 3; // +1 in Champion Zone = 3 total
      const next = Math.max(0, Math.min(maxAllowed, cur + delta));
      const copy = { ...prev };
      if (next === 0) delete copy[cid];
      else copy[cid] = next;
      return copy;
    });
  };

  const toggleBf = (bfId: string) => {
    setSelectedBfs((prev) => {
      if (prev.includes(bfId)) return prev.filter((x) => x !== bfId);
      if (prev.length >= 3) return [...prev.slice(1), bfId];
      return [...prev, bfId];
    });
  };

  const isValid = mainCount === 40 && sigCount <= 3 && selectedBfs.length === 3 && runeSplit[0] + runeSplit[1] === 12;

  const handleSave = () => {
    if (!isValid) {
      setStatusMsg('Deck must have 40 Main Deck cards (incl. Chosen Champion), ≤3 Signatures, 12 Runes, and 3 Battlefields.');
      return;
    }
    const id = editingId || `custom-${Date.now()}`;
    const r0 = BASIC_RUNE_BY_DOMAIN[domains[0]];
    const r1 = BASIC_RUNE_BY_DOMAIN[domains[1]];
    const deck: DeckPreset = {
      id,
      name: name.trim() || 'Custom Rift Deck',
      tagline: `Custom ${domains.join('/')} list built around ${CARDS[chosenId]?.fullName || 'Champion'}`,
      archetype: 'Custom Brew',
      legendId,
      chosenChampionId: chosenId,
      domains,
      cards,
      runes: { [r0]: runeSplit[0], [r1]: runeSplit[1] },
      battlefields: [selectedBfs[0], selectedBfs[1], selectedBfs[2]],
      showcaseIds: [legendId, chosenId],
    };
    const next = [...customDecks.filter((d) => d.id !== id), deck];
    onSaveDecks(next);
    setEditingId(id);
    setStatusMsg(`Saved "${deck.name}"! Available immediately in Deck Picker & Rift Cup.`);
  };

  return (
    <div className="rf-builder-screen">
      <header className="rf-sub-topbar">
        <button type="button" className="rf-btn rf-btn-ghost" onClick={onBack}>← Back</button>
        <h1>Deck Builder</h1>
        <div className="rf-builder-status-pills">
          <span className={mainCount === 40 ? 'rf-ok-pill' : 'rf-warn-pill'}>Main: {mainCount}/40</span>
          <span className={sigCount <= 3 ? 'rf-ok-pill' : 'rf-warn-pill'}>Sig: {sigCount}/3</span>
          <span className={selectedBfs.length === 3 ? 'rf-ok-pill' : 'rf-warn-pill'}>BF: {selectedBfs.length}/3</span>
          <button type="button" className="rf-btn rf-btn-gold rf-btn-sm" onClick={handleSave} disabled={!isValid}>
            Save Deck
          </button>
        </div>
      </header>

      {statusMsg && <div className="rf-builder-toast">{statusMsg}</div>}

      <div className="rf-builder-body">
        <section className="rf-builder-catalog">
          <div className="rf-builder-filters">
            {(['ALL', 'Unit', 'Spell', 'Gear', 'Battlefield'] as const).map((t) => (
              <button
                key={t}
                type="button"
                className={`rf-btn rf-btn-sm ${filterType === t ? 'rf-btn-primary' : 'rf-btn-ghost'}`}
                onClick={() => setFilterType(t)}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="rf-card-grid rf-builder-grid">
            {(filterType === 'Battlefield' ? battlefields : legalPool).map((c) => {
              const qty = filterType === 'Battlefield' ? (selectedBfs.includes(c.id) ? 1 : 0) : (cards[c.id] || 0);
              return (
                <div key={c.id} className="rf-builder-tile">
                  <CardFace
                    cardId={c.id}
                    countBadge={qty}
                    selected={qty > 0}
                    onInspect={onInspect}
                    onClick={() => (filterType === 'Battlefield' ? toggleBf(c.id) : adjustCard(c.id, 1))}
                  />
                  <div className="rf-builder-qty-row">
                    {filterType === 'Battlefield' ? (
                      <button type="button" className="rf-btn-mini" onClick={() => toggleBf(c.id)}>
                        {qty ? 'Selected ✓' : 'Pick BF'}
                      </button>
                    ) : (
                      <>
                        <button type="button" className="rf-btn-mini" onClick={() => adjustCard(c.id, -1)}>−</button>
                        <span>{qty}/{c.id === chosenId ? 2 : 3}</span>
                        <button type="button" className="rf-btn-mini" onClick={() => adjustCard(c.id, 1)}>+</button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <aside className="rf-builder-sidebar">
          <label className="rf-field">
            <span>Deck Name</span>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} maxLength={32} />
          </label>

          <label className="rf-field">
            <span>Champion Legend</span>
            <select value={legendId} onChange={(e) => handleLegendChange(e.target.value)}>
              {legends.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.fullName} ({l.domains.join('/')})
                </option>
              ))}
            </select>
          </label>

          <label className="rf-field">
            <span>Chosen Champion (Champion Zone)</span>
            <select value={chosenId} onChange={(e) => setChosenId(e.target.value)}>
              {legalChosen.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} ({c.energy}E / {c.might}M)
                </option>
              ))}
            </select>
          </label>

          <div className="rf-field">
            <span>Rune Deck Split (12 Total)</span>
            <div className="rf-rune-split-row">
              <DomainIcon domain={domains[0]} size={16} />
              <strong>{runeSplit[0]}</strong>
              <input
                type="range"
                min={2}
                max={10}
                value={runeSplit[0]}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setRuneSplit([v, 12 - v]);
                }}
              />
              <strong>{runeSplit[1]}</strong>
              <DomainIcon domain={domains[1]} size={16} />
            </div>
          </div>

          <div className="rf-sidebar-list-head">Saved Custom Decks ({customDecks.length})</div>
          <div className="rf-saved-decks-list">
            {customDecks.map((d) => (
              <div key={d.id} className="rf-saved-deck-row">
                <button
                  type="button"
                  className="rf-btn-mini"
                  onClick={() => {
                    setEditingId(d.id);
                    setName(d.name);
                    setLegendId(d.legendId);
                    setChosenId(d.chosenChampionId);
                    setCards({ ...d.cards });
                    setSelectedBfs([...d.battlefields]);
                  }}
                >
                  Load {d.name}
                </button>
                <button
                  type="button"
                  className="rf-btn-mini rf-btn-danger"
                  onClick={() => onSaveDecks(customDecks.filter((x) => x.id !== d.id))}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
