// Rule 38 Lesson 1: Visual Card Anatomy (All 6 Card Types) + Interactive Board Tour with Everyday TCG Analogies
import { useState } from 'react';
import { CardFace, type ZoomRequest } from './CardFace.tsx';

const SAMPLE_CARDS = [
  {
    id: 'ogn-247-298',
    type: 'Champion Legend',
    pins: [
      '1. Domain Identity (top-left): Dictates the 2 Domains allowed in your 40-card Main Deck & 12-card Rune Deck.',
      '2. Permanent Legend Zone: Never leaves play; activates its signature passive or exhaust ability all game.',
    ],
  },
  {
    id: 'ogn-030-298',
    type: 'Champion Unit',
    pins: [
      '1. Energy Cost (circle) + Domain Power Pips (gems): Tap Runes for Energy; Recycle matching Runes for Power.',
      '2. Might (top-right): Both attack power AND health! Damage clears after Combat & End of Turn.',
      '3. Chosen Champion: Starts in your Champion Zone (like a Commander) ready to cast anytime.',
    ],
  },
  {
    id: 'ogn-009-298',
    type: 'Spell (Action / Reaction)',
    pins: [
      '1. Action timing: Playable during your Main Phase AND during Showdowns on either turn.',
      '2. Reaction timing: Fastest speed — playable in response to Spells on the Chain!',
    ],
  },
  {
    id: 'ogn-063-298',
    type: 'Gear',
    pins: [
      '1. Stays in your Base providing ongoing passive auras or tap abilities.',
      '2. Some Gears (like Seals) tap for free Domain Power without recycling Runes!',
    ],
  },
  {
    id: 'ogn-296-298',
    type: 'Battlefield',
    pins: [
      '1. Two active Battlefields sit in the center of the arena (1 randomly picked from each player’s 3).',
      '2. Conquer (+1 pt) & Hold (+1 pt) Battlefields to race to 8 Victory Points!',
    ],
  },
  {
    id: 'ogn-007-298',
    type: 'Basic Rune',
    pins: [
      '1. Separate 12-card Rune Deck — you automatically channel 2 Runes every turn (Player 2 gets 3 on Turn 1).',
      '2. Exhaust = +1 Energy. Recycle to bottom of Rune Deck (even while exhausted!) = +1 Domain Power!',
    ],
  },
];

const BOARD_ZONES = [
  { id: 'bf', name: 'Twin Battlefields (Center)', analogy: 'Control Points / Capture Zones', desc: 'Move ready units here to Conquer (+1 pt) or defend to Hold (+1 pt on your next turn). First to 8 Points wins!' },
  { id: 'base', name: 'Your Base', analogy: 'Home Staging Area', desc: 'Newly deployed units (and Gear/Runes) start here safely before marching onto a Battlefield.' },
  { id: 'legend', name: 'Legend & Champion Zone', analogy: 'Leader + Commander Zone', desc: 'Your Champion Legend stays active all match; your Chosen Champion waits face-up ready to cast anytime.' },
  { id: 'runes', name: 'Rune Row & Rune Deck', analogy: 'Separate Mana / Land Deck', desc: 'No mana screw! Channel 2 Runes automatically each turn. Tap for Energy, Recycle for colored Power.' },
  { id: 'hidden', name: 'Battlefield Facedown Slot', analogy: 'Face-Down Trap / Ambush', desc: 'While you control a Battlefield, hide a Hidden card here for 1 Power — flip it next turn as a 0-cost Reaction!' },
  { id: 'trash', name: 'Trash & Banishment', analogy: 'Discard Pile & Exile', desc: 'Killed units and resolved spells go to Trash (recycled if you Burn Out!). Banishment removes cards from play.' },
];

export function CardAnatomyLesson({
  onComplete,
  onBack,
  onInspect,
}: {
  onComplete: () => void;
  onBack: () => void;
  onInspect: (req: ZoomRequest | null) => void;
}) {
  const [tab, setTab] = useState<'anatomy' | 'board'>('anatomy');
  const [activeZone, setActiveZone] = useState(BOARD_ZONES[0].id);
  const zoneInfo = BOARD_ZONES.find((z) => z.id === activeZone) ?? BOARD_ZONES[0];

  return (
    <div className="rf-primer-screen">
      <header className="rf-sub-topbar">
        <button type="button" className="rf-btn rf-btn-ghost" onClick={onBack}>← Dojo</button>
        <h1>Lesson 1: Card Anatomy &amp; Game Board Tour</h1>
        <div className="rf-primer-tabs">
          <button type="button" className={`rf-btn rf-btn-sm ${tab === 'anatomy' ? 'rf-btn-primary' : 'rf-btn-ghost'}`} onClick={() => setTab('anatomy')}>
            1. Card Types
          </button>
          <button type="button" className={`rf-btn rf-btn-sm ${tab === 'board' ? 'rf-btn-primary' : 'rf-btn-ghost'}`} onClick={() => setTab('board')}>
            2. Board Tour
          </button>
        </div>
      </header>

      {tab === 'anatomy' ? (
        <div className="rf-primer-body">
          <p className="rf-primer-intro">
            Hover (mouse) or tap-and-hold (touch) any card below to inspect its full Keyword Guide.
          </p>
          <div className="rf-anatomy-grid">
            {SAMPLE_CARDS.map((sc) => (
              <div key={sc.id} className="rf-anatomy-item">
                <div className="rf-anatomy-card-box">
                  <CardFace cardId={sc.id} onInspect={onInspect} />
                </div>
                <div className="rf-anatomy-notes">
                  <h3>{sc.type}</h3>
                  {sc.pins.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="rf-primer-footer">
            <button type="button" className="rf-btn rf-btn-primary rf-btn-xl" onClick={() => setTab('board')}>
              Next: Interactive Game Board Tour →
            </button>
          </div>
        </div>
      ) : (
        <div className="rf-primer-body">
          <p className="rf-primer-intro">
            Click any zone on the miniature Runestone Arena to learn how it compares to familiar card games.
          </p>
          <div className="rf-board-tour-layout">
            <div className="rf-mini-board">
              <button type="button" className={`rf-mini-zone ${activeZone === 'bf' ? 'rf-mini-active' : ''}`} onClick={() => setActiveZone('bf')}>
                ⚔ Twin Battlefields (Conquer &amp; Hold)
              </button>
              <button type="button" className={`rf-mini-zone ${activeZone === 'hidden' ? 'rf-mini-active' : ''}`} onClick={() => setActiveZone('hidden')}>
                ✦ Battlefield Facedown Trap Slot
              </button>
              <div className="rf-mini-row">
                <button type="button" className={`rf-mini-zone ${activeZone === 'legend' ? 'rf-mini-active' : ''}`} onClick={() => setActiveZone('legend')}>
                  ★ Legend &amp; Champion Zone
                </button>
                <button type="button" className={`rf-mini-zone ${activeZone === 'base' ? 'rf-mini-active' : ''}`} onClick={() => setActiveZone('base')}>
                  ⌂ Your Base (Units &amp; Gear)
                </button>
              </div>
              <div className="rf-mini-row">
                <button type="button" className={`rf-mini-zone ${activeZone === 'runes' ? 'rf-mini-active' : ''}`} onClick={() => setActiveZone('runes')}>
                  ◈ Rune Deck &amp; Active Runes
                </button>
                <button type="button" className={`rf-mini-zone ${activeZone === 'trash' ? 'rf-mini-active' : ''}`} onClick={() => setActiveZone('trash')}>
                  ☠ Trash &amp; Banishment
                </button>
              </div>
            </div>

            <div className="rf-zone-explainer">
              <div className="rf-kicker">EVERYDAY TCG ANALOGY: {zoneInfo.analogy}</div>
              <h2>{zoneInfo.name}</h2>
              <p>{zoneInfo.desc}</p>
            </div>
          </div>

          <div className="rf-primer-footer">
            <button type="button" className="rf-btn rf-btn-gold rf-btn-xl" onClick={onComplete} data-testid="primer-complete">
              Complete Lesson 1 &amp; Start Scenarios →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
