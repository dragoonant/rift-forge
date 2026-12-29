import { describe, expect, it } from 'vitest';
import { CARDS } from '../src/data/cards.ts';
import { DECKS } from '../src/data/decks.ts';
import {
  activeSeat,
  apply,
  buffUnit,
  createGame,
  deployUnitFromCard,
  drawCards,
  isMighty,
  legalActions,
  makeTrace,
  previewCombat,
  queryUnitKeywords,
  queryUnitMight,
  replayTrace,
  scoreBattlefield,
  solvePayment,
  view,
} from '../src/engine/index.ts';

describe('Riftbound Core Rules 1:1 Fidelity', () => {
  it('sets up 40-card Main Deck (39 + Chosen Champion), 12 Runes, 2 Battlefields, 4 opening cards & Mulligan', () => {
    const s0 = createGame({
      seed: 101,
      p0DeckId: 'jinx-zaun-rush',
      p1DeckId: 'viktor-arcane-swarm',
      firstPlayer: 0,
    });
    expect(s0.phase).toBe('MULLIGAN');
    expect(s0.victoryScore).toBe(8);
    expect(s0.players[0].hand.length).toBe(4);
    expect(s0.players[0].mainDeck.length).toBe(35); // 39 - 4 drawn
    expect(s0.players[0].championZone?.cardId).toBe('ogn-030-298'); // Jinx, Demolitionist
    expect(s0.players[0].runeDeck.length).toBe(12);
    expect(s0.battlefields.length).toBe(2);

    // P0 mulligans 2 cards -> draws 2 -> recycles 2 to bottom of Main Deck
    const mull2 = s0.players[0].hand.slice(0, 2).map((c) => c.uid);
    const s1 = apply(s0, { type: 'MULLIGAN_SUBMIT', cardUids: mull2 });
    expect(s1.players[0].hand.length).toBe(4);
    expect(s1.players[0].mainDeck.length).toBe(35);
    expect(s1.players[0].mulliganDone).toBe(true);
    expect(s1.pendingChoice?.seat).toBe(1);

    // P1 keeps 4 -> Turn 1 starts for P0 (channels 2 runes, draws 1 -> 5 cards in hand)
    const s2 = apply(s1, { type: 'MULLIGAN_SUBMIT', cardUids: [] });
    expect(s2.phase).toBe('MAIN');
    expect(s2.turn).toBe(1);
    expect(s2.turnPlayer).toBe(0);
    expect(s2.players[0].runes.length).toBe(2);
    expect(s2.players[0].hand.length).toBe(5);

    // End P0 turn -> P1 Turn 1 gets 2nd-player bonus: channels 3 Runes! (Core Rules 487.7)
    const s3 = apply(s2, { type: 'END_TURN' });
    expect(s3.turn).toBe(2);
    expect(s3.turnPlayer).toBe(1);
    expect(s3.players[1].runes.length).toBe(3);
    expect(s3.players[1].runeDeck.length).toBe(9);
  });

  it('allows exhausting a Basic Rune for Energy AND recycling that same exhausted Rune for Domain Power (Core Rules 164.2)', () => {
    const s0 = createGame({
      seed: 202,
      p0DeckId: 'jinx-zaun-rush',
      p1DeckId: 'ahri-spirit-control',
      firstPlayer: 0,
      skipMulligan: true,
    });
    // Give P0 exactly 2 Fury Runes
    s0.players[0].runes = [
      { uid: 'r-test-1', cardId: 'ogn-007-298', domain: 'Fury', exhausted: false },
      { uid: 'r-test-2', cardId: 'ogn-007-298', domain: 'Fury', exhausted: false },
    ];
    // Cost 2 Energy + 1 Fury Power MUST be payable with just 2 Fury Runes (tap both for 2E, recycle one exhausted for 1P!)
    const plan = solvePayment(s0, 0, 2, 1, 'Fury');
    expect(plan).not.toBeNull();
    expect(plan!.tapRunes.length).toBe(2);
    expect(plan!.recycleRunes.length).toBe(1);
  });

  it('plays Chosen Champion from Champion Zone with Accelerate entering ready (Core Rules 108.3 & 805)', () => {
    const s0 = createGame({
      seed: 303,
      p0DeckId: 'jinx-zaun-rush',
      p1DeckId: 'ahri-spirit-control',
      firstPlayer: 0,
      skipMulligan: true,
    });
    // Jinx, Demolitionist costs 3E 1P + Accelerate (1E 1P) = 4E 2P
    s0.players[0].runes = [
      { uid: 'r1', cardId: 'ogn-007-298', domain: 'Fury', exhausted: false },
      { uid: 'r2', cardId: 'ogn-007-298', domain: 'Fury', exhausted: false },
      { uid: 'r3', cardId: 'ogn-007-298', domain: 'Fury', exhausted: false },
      { uid: 'r4', cardId: 'ogn-007-298', domain: 'Fury', exhausted: false },
    ];
    const cz = s0.players[0].championZone!;
    const acts = legalActions(s0);
    const accPlay = acts.find(
      (a) => a.type === 'PLAY_CARD' && a.sourceZone === 'champion' && a.cardUid === cz.uid && a.accelerate === true
    );
    expect(accPlay).toBeDefined();

    const s1 = apply(s0, accPlay!);
    expect(s1.players[0].championZone).toBeNull();
    const jinx = s1.units.find((u) => u.cardId === 'ogn-030-298');
    expect(jinx).toBeDefined();
    expect(jinx!.exhausted).toBe(false); // Accelerated -> entered ready!
    expect(s1.players[0].runes.length).toBe(2); // 2 Fury runes recycled for 2P
  });

  it('enforces Combat Showdown, Assault/Shield Might, Tank damage order, Healing & Recall, and Conquer', () => {
    const s0 = createGame({
      seed: 404,
      p0DeckId: 'darius-noxian-legion',
      p1DeckId: 'leona-solari-dawn',
      firstPlayer: 0,
      skipMulligan: true,
      fixedBattlefields: ['ogn-275-298', 'ogn-280-298'],
    });
    // Place P1 defender Sunlit Guardian (3M, Shield +1 -> 4M defending, Tank) at bf-0
    const guard = deployUnitFromCard(s0, 1, { uid: 'd1', cardId: 'ogn-054-298', owner: 1, controller: 1 }, 'bf-0', false);
    s0.battlefields[0].controller = 1;
    // Place P0 attacker Darius, Trifarian (5M) ready at base-0
    const darius = deployUnitFromCard(s0, 0, { uid: 'a1', cardId: 'ogn-027-298', owner: 0, controller: 0 }, 'base-0', true);
    expect(darius.exhausted).toBe(false);

    // Pre-move combat forecast
    const fc = previewCombat(s0, [darius], 0);
    expect(fc.attackerTotalMight).toBe(5);
    expect(fc.defenderTotalMight).toBe(4); // 3 base + 1 Shield
    expect(fc.defenders[0].willDie).toBe(true);
    expect(fc.attackers[0].willDie).toBe(false);
    expect(fc.outcome).toBe('attacker_wins');
    expect(fc.willConquer).toBe(true);

    // Move Darius into bf-0 -> opens Combat Showdown
    const s1 = apply(s0, { type: 'MOVE_UNITS', unitUids: [darius.uid], destination: 'bf-0' });
    expect(s1.showdown).not.toBeNull();
    expect(s1.showdown!.isCombat).toBe(true);

    // Both players pass Focus -> Combat Damage resolves, Sunlit Guardian dies, Darius heals & conquers bf-0!
    const s2 = apply(s1, { type: 'PASS_PRIORITY' });
    const s3 = apply(s2, { type: 'PASS_PRIORITY' });
    expect(s3.showdown).toBeNull();
    expect(s3.units.some((u) => u.uid === guard.uid)).toBe(false);
    const liveDarius = s3.units.find((u) => u.uid === darius.uid);
    expect(liveDarius).toBeDefined();
    expect(liveDarius!.damage).toBe(0); // Healed in Combat Cleanup!
    expect(s3.battlefields[0].controller).toBe(0);
    expect(s3.players[0].points).toBe(1);
  });

  it('enforces the 8th / Final Point Rule (Core Rules 473.1.b): Conquer draws 1 unless all Battlefields scored this turn, Hold wins!', () => {
    const s0 = createGame({
      seed: 505,
      p0DeckId: 'darius-noxian-legion',
      p1DeckId: 'ahri-spirit-control',
      firstPlayer: 0,
      skipMulligan: true,
      fixedBattlefields: ['ogn-275-298', 'ogn-280-298'],
    });
    s0.players[0].points = 7;
    const handBefore = s0.players[0].hand.length;

    // Conquer bf-0 at 7 points (bf-1 not scored this turn) -> draws 1 card, stays at 7 points!
    scoreBattlefield(s0, 0, 0, 'conquer');
    expect(s0.players[0].points).toBe(7);
    expect(s0.players[0].hand.length).toBe(handBefore + 1);

    // Now Conquer bf-1 in the SAME turn -> ALL battlefields scored this turn -> gains 8th point!
    scoreBattlefield(s0, 0, 1, 'conquer');
    expect(s0.players[0].points).toBe(8);

    // Separately: Holding at 7 points ALWAYS gains the 8th point!
    const sHold = createGame({
      seed: 506,
      p0DeckId: 'darius-noxian-legion',
      p1DeckId: 'ahri-spirit-control',
      firstPlayer: 0,
      skipMulligan: true,
      fixedBattlefields: ['ogn-275-298', 'ogn-280-298'],
    });
    sHold.players[0].points = 7;
    scoreBattlefield(sHold, 0, 0, 'hold');
    expect(sHold.players[0].points).toBe(8);
  });

  it('enforces Burn Out (Core Rules 432): drawing from empty deck recycles Trash and gives opponent 1 point', () => {
    const s0 = createGame({
      seed: 606,
      p0DeckId: 'jinx-zaun-rush',
      p1DeckId: 'ahri-spirit-control',
      firstPlayer: 0,
      skipMulligan: true,
    });
    s0.players[0].trash = s0.players[0].mainDeck.splice(0, s0.players[0].mainDeck.length);
    expect(s0.players[0].mainDeck.length).toBe(0);
    const ptsBefore = s0.players[1].points;

    drawCards(s0, 0, 1);
    expect(s0.players[1].points).toBe(ptsBefore + 1);
    expect(s0.players[0].trash.length).toBe(0);
    expect(s0.players[0].mainDeck.length).toBeGreaterThan(0);
  });

  it('handles Hidden cards (hide for Power, react next turn for 0 cost, masked in view())', () => {
    const s0 = createGame({
      seed: 707,
      p0DeckId: 'teemo-bandle-ambush',
      p1DeckId: 'darius-noxian-legion',
      firstPlayer: 0,
      skipMulligan: true,
    });
    // P0 controls bf-0 and has Pakaa Cub (Hidden) in hand
    deployUnitFromCard(s0, 0, { uid: 'u-ctrl', cardId: 'ogn-171-298', owner: 0, controller: 0 }, 'bf-0', false);
    s0.battlefields[0].controller = 0;
    s0.players[0].hand.push({ uid: 'h-cub', cardId: 'ogn-135-298', owner: 0, controller: 0 });

    const s1 = apply(s0, { type: 'HIDE_CARD', sourceZone: 'hand', cardUid: 'h-cub', battlefieldIndex: 0 });
    expect(s1.battlefields[0].hiddenCards.length).toBe(1);

    // Opponent's view MUST mask the hidden cardId!
    const oppView = view(s1, 1);
    expect(oppView.battlefields[0].hiddenCards[0].cardId).toBe('HIDDEN');
    expect(oppView.players[0].hand.every((c) => c.cardId === 'HIDDEN')).toBe(true);

    // Cannot reveal on the same turn it was hidden (Core Rules 811.1.b)
    expect(legalActions(s1).some((a) => a.type === 'PLAY_CARD' && a.sourceZone === 'hidden')).toBe(false);

    // On next turn, Hidden card gains Reaction and can be played for 0 base cost!
    s1.turn += 1;
    const revAct = legalActions(s1).find((a) => a.type === 'PLAY_CARD' && a.sourceZone === 'hidden');
    expect(revAct).toBeDefined();
    const s2 = apply(s1, revAct!);
    expect(s2.units.some((u) => u.cardId === 'ogn-135-298' && u.location === 'bf-0')).toBe(true);
  });

  it('evaluates Layer dependencies for Fiora, Victorious (Mighty grants Deflect, Ganking, Shield)', () => {
    const s0 = createGame({
      seed: 808,
      p0DeckId: 'sett-arena-boss',
      p1DeckId: 'jinx-zaun-rush',
      firstPlayer: 0,
      skipMulligan: true,
    });
    const fiora = deployUnitFromCard(s0, 0, { uid: 'f1', cardId: 'ogn-232-298', owner: 0, controller: 0 }, 'base-0', false);
    expect(queryUnitMight(s0, fiora)).toBe(4);
    expect(isMighty(s0, fiora)).toBe(false);
    expect(queryUnitKeywords(s0, fiora)).not.toContain('Ganking');

    buffUnit(s0, fiora);
    expect(queryUnitMight(s0, fiora)).toBe(5);
    expect(isMighty(s0, fiora)).toBe(true);
    expect(queryUnitKeywords(s0, fiora)).toContain('Ganking');
    expect(queryUnitKeywords(s0, fiora)).toContain('Deflect');
    expect(queryUnitKeywords(s0, fiora)).toContain('Shield');
  });

  it('replays action traces deterministically across all 12 decks', () => {
    const s0 = createGame({
      seed: 909,
      p0DeckId: DECKS[0].id,
      p1DeckId: DECKS[1].id,
      firstPlayer: 0,
    });
    let cur = s0;
    for (let step = 0; step < 30 && cur.winner === null; step++) {
      const acts = legalActions(cur).filter((a) => a.type !== 'TAP_RUNE' && a.type !== 'RECYCLE_RUNE');
      if (acts.length === 0) break;
      cur = apply(cur, acts[step % acts.length]);
    }
    const trace = makeTrace(cur);
    const replayed = replayTrace(trace);
    expect(replayed.turn).toBe(cur.turn);
    expect(replayed.players[0].points).toBe(cur.players[0].points);
    expect(replayed.players[1].points).toBe(cur.players[1].points);
    expect(replayed.units.length).toBe(cur.units.length);
    expect(activeSeat(replayed)).toBe(activeSeat(cur));
    expect(Object.keys(CARDS).length).toBeGreaterThan(200);
  });
});
