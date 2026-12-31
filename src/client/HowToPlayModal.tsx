// Concise 1:1 Riftbound Rules, Domain Power & Complete Keywords Reference Modal (KB Rule 49)
import { KEYWORD_GLOSSARY } from './keywordGlossary.ts';

const RESOURCE_TERMS = ['Domain Power', 'Energy', 'Conquer', 'Hold', 'Gold', 'XP / Level'];
const TIMING_TERMS = ['Action', 'Reaction', 'Quick-Draw', 'Ambush', 'Hidden', 'Flow'];
const COMBAT_TERMS = ['Assault', 'Shield', 'Tank', 'Backline', 'Ganking', 'Stun', 'Mighty', 'Buff', 'Disarm'];
const MECHANIC_TERMS = [
  'Accelerate',
  'Equipment',
  'Equip',
  'Weaponmaster',
  'Repeat',
  'Unique',
  'Legion',
  'Deathknell',
  'Deflect',
  'Temporary',
  'Vision',
  'Predict',
  'Hunt',
  'Empower',
  'Burn',
  'Deploy',
];

export function HowToPlayModal({ onClose }: { onClose: () => void }) {
  const renderGlossaryGroup = (title: string, terms: string[]) => (
    <div className="rf-help-gloss-group">
      <h5>{title}</h5>
      <dl className="rf-help-gloss-list">
        {terms
          .filter((t) => KEYWORD_GLOSSARY[t])
          .map((t) => (
            <div key={t} className="rf-help-gloss-item">
              <dt>{t}</dt>
              <dd>{KEYWORD_GLOSSARY[t]}</dd>
            </div>
          ))}
      </dl>
    </div>
  );

  return (
    <div className="rf-modal-backdrop" onClick={onClose}>
      <div className="rf-help-modal" onClick={(e) => e.stopPropagation()} data-testid="how-to-play-modal">
        <div className="rf-modal-head">
          <h3>How to Play &amp; Complete Keywords Guide (1:1 Official Rules)</h3>
          <button type="button" className="rf-btn rf-btn-ghost" onClick={onClose}>Close</button>
        </div>
        <div className="rf-help-body">
          <section>
            <h4>Goal — Race to 8 Victory Points</h4>
            <p>
              Control the two central <strong>Battlefields</strong> to score points:
              <strong> Conquer (+1 pt)</strong> when you seize a Battlefield you haven’t scored this turn, and
              <strong> Hold (+1 pt)</strong> at the start of your turn for each Battlefield you control.
              <strong> Final Point Rule:</strong> Conquering for the 8th point only wins if you scored <em>both</em> Battlefields this turn (otherwise you draw 1 card). Holding at 7 points always wins!
            </p>
          </section>

          <section>
            <h4>Runes — Energy vs Domain Power</h4>
            <p>
              Each turn you channel <strong>2 Runes</strong> (Player 2 gets 3 on Turn 1).
              <strong> Exhaust</strong> a ready Rune for <strong>1 Energy</strong> (the numeric cost in the top-left).
              <strong> Recycle</strong> a Rune back to the bottom of your Rune Deck (even if already exhausted!) to generate <strong>1 Domain Power</strong> matching its color (or <strong>Any Power [A]</strong>).
              <strong> Gold</strong> tokens also sacrifice as a Reaction for <strong>1 Any Power</strong>.
              Dragging a card automatically pays optimal Energy &amp; Domain Power, or click Runes manually.
            </p>
          </section>

          <section>
            <h4>Controls (Mouse &amp; Touch)</h4>
            <ul>
              <li><strong>Play Cards:</strong> Drag a card from your hand (or your Chosen Champion) onto your Base, a controlled Battlefield, or the center arena. Single clicks never accidentally play a card.</li>
              <li><strong>Equip Gear:</strong> Play Equipment to your Base (or flash <em>Quick-Draw</em> directly onto a unit!), then click <strong>Equip</strong> on unattached Base Gear and pick a friendly unit.</li>
              <li><strong>Move &amp; Attack:</strong> Drag a ready unit onto a Battlefield to Conquer or start a Combat Showdown (shows Combat Forecast first!). Or tap multiple ready units to select a squad and click a Battlefield to march together!</li>
              <li><strong>Inspect Cards:</strong> Hover with a mouse, or tap-and-hold (380 ms) on touchscreens to zoom away from your pointer with the automatic Keyword &amp; Rules Guide.</li>
              <li><strong>Open Information:</strong> Click any Deck, Rune Deck, Trash, or Banishment pile to view cards; press <code>L</code> to toggle the Battle Log drawer.</li>
            </ul>
          </section>

          <section>
            <h4>Complete Keywords &amp; Mechanics Guide</h4>
            {renderGlossaryGroup('Resources, Scoring & Tokens', RESOURCE_TERMS)}
            {renderGlossaryGroup('Timing & Flash Mechanics', TIMING_TERMS)}
            {renderGlossaryGroup('Combat & Board Control', COMBAT_TERMS)}
            {renderGlossaryGroup('Equipment, Expansion & Deck Mechanics', MECHANIC_TERMS)}
          </section>
        </div>
      </div>
    </div>
  );
}
