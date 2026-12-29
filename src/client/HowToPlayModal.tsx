// Concise 1:1 Riftbound Rules & Controls Reference Modal

export function HowToPlayModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="rf-modal-backdrop" onClick={onClose}>
      <div className="rf-help-modal" onClick={(e) => e.stopPropagation()}>
        <div className="rf-modal-head">
          <h3>How to Play Rift Forge (1:1 Official Rules)</h3>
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
            <h4>Runes — Energy vs Power</h4>
            <p>
              Each turn you channel <strong>2 Runes</strong> (Player 2 gets 3 on Turn 1).
              <strong> Exhaust</strong> a Rune for <strong>1 Energy</strong>.
              <strong> Recycle</strong> a Rune back to the bottom of your Rune Deck (even while exhausted!) for <strong>1 Domain Power</strong>.
              Dragging a card automatically spends optimal Energy &amp; Power, or click Runes to tap/recycle manually.
            </p>
          </section>
          <section>
            <h4>Controls (Mouse &amp; Touch)</h4>
            <ul>
              <li><strong>Play Cards:</strong> Drag a card from your hand (or your Chosen Champion) onto your Base, a controlled Battlefield, or the center arena. Single clicks never accidentally play a card.</li>
              <li><strong>Move &amp; Attack:</strong> Drag a ready unit onto a Battlefield to Conquer or start a Combat Showdown (shows Combat Forecast first!). Or tap multiple ready units to select a squad and click a Battlefield to move together!</li>
              <li><strong>Inspect Cards:</strong> Hover with a mouse, or tap-and-hold (380 ms) on touchscreens to zoom in place with the automatic Keyword Guide.</li>
              <li><strong>Open Information:</strong> Click any Deck, Rune Deck, Trash, or Banishment pile to view cards; press <code>L</code> to toggle the Battle Log drawer.</li>
              <li><strong>Autosave:</strong> Progress saves locally per browser origin after every action.</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
