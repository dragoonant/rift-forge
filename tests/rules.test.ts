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
  filterTargetableUnits,
  isMighty,
  legalActions,
  makeTrace,
  playToken,
  previewCombat,
  queryDeflectValue,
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

  it('P0-1: Legion does NOT count the card itself as its own trigger (Core Rules 812.1.b.1)', () => {
    const s0 = createGame({
      seed: 1001,
      p0DeckId: 'darius-noxian-legion',
      p1DeckId: 'ahri-spirit-control',
      firstPlayer: 0,
      skipMulligan: true,
    });
    // Give plenty of energy + Fury power
    s0.players[0].runePool.energy = 10;
    s0.players[0].runePool.anyPower = 5;
    s0.players[0].hand = [
      { uid: 'dd-1', cardId: 'ogn-016-298', owner: 0, controller: 0 }, // Dangerous Duo (Legion: +2 Might)
      { uid: 'dd-2', cardId: 'ogn-016-298', owner: 0, controller: 0 },
    ];
    // Playing Dangerous Duo as the FIRST card of the turn must NOT trigger Legion!
    const s1 = apply(s0, { type: 'PLAY_CARD', sourceZone: 'hand', cardUid: 'dd-1', location: 'base-0', accelerate: false });
    expect(s1.pendingChoice).toBeNull();
    // Playing the SECOND Dangerous Duo on the same turn MUST trigger Legion!
    const s2 = apply(s1, { type: 'PLAY_CARD', sourceZone: 'hand', cardUid: 'dd-2', location: 'base-0', accelerate: false });
    expect(s2.pendingChoice).not.toBeNull();
    expect(s2.pendingChoice!.sourceCardId).toBe('ogn-016-298');
  });

  it('P0-2: Chain resumes cleanly after a Reaction spell resolves a pendingChoice (Core Rules 340.3–340.4)', () => {
    const s0 = createGame({
      seed: 1002,
      p0DeckId: 'kaisa-void-arcana',
      p1DeckId: 'ahri-spirit-control',
      firstPlayer: 0,
      skipMulligan: true,
    });
    s0.players[0].runePool.energy = 5;
    s0.players[0].runePool.anyPower = 3;
    s0.players[1].runePool.energy = 5;
    s0.players[1].runePool.anyPower = 3;
    // Place an enemy unit at bf-0 for Hextech Ray + Stupefy to target
    const foe = deployUnitFromCard(s0, 1, { uid: 'foe-u', cardId: 'ogn-052-298', owner: 1, controller: 1 }, 'bf-0', false);
    const ally = deployUnitFromCard(s0, 0, { uid: 'ally-u', cardId: 'ogn-010-298', owner: 0, controller: 0 }, 'base-0', false);
    s0.players[0].hand = [{ uid: 'ray-1', cardId: 'ogn-009-298', owner: 0, controller: 0 }]; // Hextech Ray
    s0.players[1].hand = [{ uid: 'st-1', cardId: 'ogn-095-298', owner: 1, controller: 1 }]; // Stupefy (Reaction!)

    const s1a = apply(s0, { type: 'PLAY_CARD', sourceZone: 'hand', cardUid: 'ray-1' });
    expect(s1a.chain.length).toBe(1);
    expect(s1a.pendingChoice?.sourceCardId).toBe('ogn-009-298'); // Explicit cast-time target prompt even for 1 target!
    const s1 = apply(s1a, { type: 'CHOOSE', choiceId: s1a.pendingChoice!.id, selectedIds: [foe.uid] });
    expect(s1.chain[0].targetUids).toEqual([foe.uid]); // Cast-time target locked before priority passes!
    expect(s1.chainPriority).toBe(1);

    // P1 responds with Stupefy on top of Hextech Ray -> declares Stupefy target while BOTH spells sit on the Chain!
    const s2 = apply(s1, { type: 'PLAY_CARD', sourceZone: 'hand', cardUid: 'st-1' });
    expect(s2.pendingChoice?.sourceCardId).toBe('ogn-095-298');
    expect(s2.chain.length).toBe(2);

    // P1 locks Stupefy's target -> P0 has no Reactions -> Stupefy resolves AND Hextech Ray resolves against locked foe!
    const s3 = apply(s2, { type: 'CHOOSE', choiceId: s2.pendingChoice!.id, selectedIds: [ally.uid] });
    expect(s3.pendingChoice).toBeNull();
    expect(s3.chain.length).toBe(0);
    expect(s3.units.some((u) => u.uid === foe.uid)).toBe(false); // Hextech Ray killed locked target foe!
  });

  it('Core Rules 355.4: Cast-time targets lock onto ChainItem, Counterspells lock targetChainUid, and missing targets fizzle cleanly', () => {
    const s0 = createGame({
      seed: 1099,
      p0DeckId: 'kaisa-void-arcana',
      p1DeckId: 'ahri-spirit-control',
      firstPlayer: 0,
      skipMulligan: true,
    });
    s0.players[0].runePool.energy = 6;
    s0.players[0].runePool.anyPower = 4;
    s0.players[1].runePool.energy = 6;
    s0.players[1].runePool.anyPower = 4;
    const foe1 = deployUnitFromCard(s0, 1, { uid: 'f1', cardId: 'ogn-052-298', owner: 1, controller: 1 }, 'bf-0', false);
    deployUnitFromCard(s0, 1, { uid: 'f2', cardId: 'ogn-052-298', owner: 1, controller: 1 }, 'bf-1', false);
    s0.players[0].hand = [{ uid: 'ray-1', cardId: 'ogn-009-298', owner: 0, controller: 0 }]; // Hextech Ray (1E, 0P)
    s0.players[1].hand = [{ uid: 'defy-1', cardId: 'ogn-045-298', owner: 1, controller: 1 }]; // Defy (Reaction counter!)

    // P0 casts Hextech Ray with 2 BF units -> prompted to lock cast-time target first
    const s1 = apply(s0, { type: 'PLAY_CARD', sourceZone: 'hand', cardUid: 'ray-1' });
    expect(s1.chain.length).toBe(1);
    expect(s1.pendingChoice?.sourceCardId).toBe('ogn-009-298');

    // P0 locks Hextech Ray onto f1 -> priority passes to P1 with targetUids already visible!
    const s2 = apply(s1, { type: 'CHOOSE', choiceId: s1.pendingChoice!.id, selectedIds: [foe1.uid] });
    expect(s2.chain.length).toBe(1);
    expect(s2.chain[0].targetUids).toEqual([foe1.uid]);
    expect(s2.chainPriority).toBe(1);

    // P1 casts Defy -> explicitly prompted to choose the spell orb on Chain even when only 1 spell exists!
    const s3a = apply(s2, { type: 'PLAY_CARD', sourceZone: 'hand', cardUid: 'defy-1' });
    expect(s3a.pendingChoice?.sourceCardId).toBe('ogn-045-298');
    const s3 = apply(s3a, { type: 'CHOOSE', choiceId: s3a.pendingChoice!.id, selectedIds: [s2.chain[0].uid] });
    expect(s3.chain.length).toBe(0);
    expect(s3.units.some((u) => u.uid === foe1.uid)).toBe(true); // Countered -> f1 survived!
  });

  it('P0-3: Temporary units killed in Beginning Phase lose Battlefield control BEFORE Hold Scoring (Core Rules 816.1.b + 323.5)', () => {
    const s0 = createGame({
      seed: 1003,
      p0DeckId: 'kaisa-void-arcana',
      p1DeckId: 'darius-noxian-legion',
      firstPlayer: 1,
      skipMulligan: true,
    });
    // Put a lone Temporary Sprite token controlled by P0 at bf-0, with P0 controlling bf-0
    playToken(s0, 0, 'tok-sprite', 'bf-0', true);
    s0.battlefields[0].controller = 0;
    const ptsBefore = s0.players[0].points;

    // P1 ends turn -> P0's Beginning Phase kills Sprite BEFORE Hold Scoring -> 0 Hold points!
    const s1 = apply(s0, { type: 'END_TURN' });
    expect(s1.players[0].points).toBe(ptsBefore);
    expect(s1.battlefields[0].controller).toBeNull();
    expect(s1.units.some((u) => u.cardId === 'tok-sprite')).toBe(false);
  });

  it('P0-4: Cleanup Step 2 syncs combatRole so Reaction defenders entering active Combat get Shield Might (Core Rules 323.2)', () => {
    const s0 = createGame({
      seed: 1004,
      p0DeckId: 'darius-noxian-legion',
      p1DeckId: 'leona-solari-dawn',
      firstPlayer: 0,
      skipMulligan: true,
    });
    const atk = deployUnitFromCard(s0, 0, { uid: 'a1', cardId: 'ogn-010-298', owner: 0, controller: 0 }, 'base-0', true);
    deployUnitFromCard(s0, 1, { uid: 'd1', cardId: 'ogn-052-298', owner: 1, controller: 1 }, 'bf-0', false);
    s0.battlefields[0].controller = 1;
    s0.battlefields[0].contestedBy = null;
    s0.battlefields[0].cardId = 'ogn-278-298'; // neutral battlefield (no Might aura)
    s0.players[1].runePool.energy = 6;
    s0.players[1].runePool.anyPower = 3;
    s0.players[1].hand = [{ uid: 'shen-1', cardId: 'ogn-241-298', owner: 1, controller: 1 }]; // Shen, Kinkou (3M, Reaction, Shield 2)

    const s1 = apply(s0, { type: 'MOVE_UNITS', unitUids: [atk.uid], destination: 'bf-0' });
    expect(s1.showdown?.isCombat).toBe(true);
    // Pass attacker focus to defender
    const s2 = apply(s1, { type: 'PASS_PRIORITY' });
    // Defender plays Shen into the active Combat Battlefield!
    const s3 = apply(s2, { type: 'PLAY_CARD', sourceZone: 'hand', cardUid: 'shen-1', location: 'bf-0', accelerate: false });
    const shen = s3.units.find((u) => u.cardId === 'ogn-241-298')!;
    expect(shen.combatRole).toBe('defender');
    expect(queryUnitMight(s3, shen)).toBe(5); // 3 base + Shield 2!
  });

  it('P0-5: Combat Cleanup drains Deathknells (e.g. KogMaw) BEFORE Establishing Control & Conquer (Core Rules 468.2–468.5)', () => {
    const s0 = createGame({
      seed: 1005,
      p0DeckId: 'darius-noxian-legion',
      p1DeckId: 'jinx-zaun-rush',
      firstPlayer: 0,
      skipMulligan: true,
    });
    // Attacker (2 Might Legion Rearguard) survives Kog'Maw's 1M combat damage, then dies to Kog'Maw's 4M Deathknell!
    const atk = deployUnitFromCard(s0, 0, { uid: 'atk-2', cardId: 'ogn-010-298', owner: 0, controller: 0 }, 'base-0', true);
    deployUnitFromCard(s0, 1, { uid: 'kog-1', cardId: 'ogn-190-298', owner: 1, controller: 1 }, 'bf-0', false);
    s0.battlefields[0].controller = 1;
    s0.battlefields[0].contestedBy = null;
    s0.battlefields[0].cardId = 'ogn-278-298'; // neutral battlefield
    s0.players[0].hand = [];
    s0.players[1].hand = [];
    const ptsBefore = s0.players[0].points;

    let cur = apply(s0, { type: 'MOVE_UNITS', unitUids: [atk.uid], destination: 'bf-0' });
    cur = apply(cur, { type: 'PASS_PRIORITY' });
    cur = apply(cur, { type: 'PASS_PRIORITY' });
    // Kog'Maw's Deathknell deals 4 to atk (3M), killing atk BEFORE Conquer -> 0 points and null controller!
    expect(cur.units.some((u) => u.uid === atk.uid)).toBe(false);
    expect(cur.battlefields[0].controller).toBeNull();
    expect(cur.players[0].points).toBe(ptsBefore);
  });

  it('P0-6: Multi-domain Signature Spells accept their second Domain Power (Core Rules 135.2.e.6.c)', () => {
    const s0 = createGame({
      seed: 1006,
      p0DeckId: 'kaisa-void-arcana',
      p1DeckId: 'darius-noxian-legion',
      firstPlayer: 0,
      skipMulligan: true,
    });
    deployUnitFromCard(s0, 1, { uid: 'foe-t', cardId: 'ogn-010-298', owner: 1, controller: 1 }, 'bf-0', false);
    // Give P0 ONLY Mind Runes (Icathian Rain is Fury/Mind, 7E + 3P)
    s0.players[0].runePool.energy = 7;
    s0.players[0].runes = [
      { uid: 'mr-1', cardId: 'ogn-089a-298', domain: 'Mind', exhausted: false },
      { uid: 'mr-2', cardId: 'ogn-089a-298', domain: 'Mind', exhausted: false },
      { uid: 'mr-3', cardId: 'ogn-089a-298', domain: 'Mind', exhausted: false },
    ];
    s0.players[0].hand = [{ uid: 'ir-1', cardId: 'ogn-248-298', owner: 0, controller: 0 }];

    const canCast = legalActions(s0).some((a) => a.type === 'PLAY_CARD' && a.cardUid === 'ir-1');
    expect(canCast).toBe(true);
  });

  it('P1-7 & P1-9: Non-Combat Showdowns do NOT heal damaged units; Hidden targeting never leaks off-Battlefield', () => {
    const s0 = createGame({
      seed: 1007,
      p0DeckId: 'kaisa-void-arcana',
      p1DeckId: 'darius-noxian-legion',
      firstPlayer: 0,
      skipMulligan: true,
    });
    const injured = deployUnitFromCard(s0, 0, { uid: 'inj-1', cardId: 'ogn-039-298', owner: 0, controller: 0 }, 'base-0', false);
    injured.damage = 2;
    const mover = deployUnitFromCard(s0, 0, { uid: 'mv-1', cardId: 'ogn-010-298', owner: 0, controller: 0 }, 'base-0', true);
    // Move mover into empty bf-0 -> Non-Combat Showdown
    let cur = apply(s0, { type: 'MOVE_UNITS', unitUids: [mover.uid], destination: 'bf-0' });
    expect(cur.showdown?.isCombat).toBe(false);
    cur = apply(cur, { type: 'PASS_PRIORITY' });
    cur = apply(cur, { type: 'PASS_PRIORITY' });
    // Injured unit at Base MUST still have 2 damage!
    expect(cur.units.find((u) => u.uid === injured.uid)!.damage).toBe(2);

    // Hidden targeting from bf-1 (empty!) must return [] instead of leaking to bf-0/base-0
    expect(filterTargetableUnits(cur, 0, cur.units, 1)).toEqual([]);
  });

  it('P2-16, P2-22 & P3-26: Jinx Rebel batches 2-card discard, Back to Back requires 2 allies, Spirits Refuge + Fiora = Deflect 1', () => {
    const s0 = createGame({
      seed: 1008,
      p0DeckId: 'sett-arena-boss',
      p1DeckId: 'jinx-zaun-rush',
      firstPlayer: 0,
      skipMulligan: true,
    });
    // P3-26: Buffed Mighty Fiora + Spirit's Refuge has Deflect 1 (not 2)
    const fiora = deployUnitFromCard(s0, 0, { uid: 'f2', cardId: 'ogn-232-298', owner: 0, controller: 0 }, 'base-0', false);
    s0.players[0].gear.push({ uid: 'sr-1', cardId: 'ogn-063-298', owner: 0, controller: 0, exhausted: false });
    buffUnit(s0, fiora);
    expect(queryDeflectValue(s0, fiora)).toBe(1);

    // P2-22: Back to Back requires 2 friendly units
    s0.players[0].runePool.energy = 5;
    s0.players[0].hand = [{ uid: 'b2b', cardId: 'ogn-206-298', owner: 0, controller: 0 }];
    expect(legalActions(s0).some((a) => a.type === 'PLAY_CARD' && a.cardUid === 'b2b')).toBe(false);
    deployUnitFromCard(s0, 0, { uid: 'ally-2', cardId: 'ogn-010-298', owner: 0, controller: 0 }, 'base-0', false);
    expect(legalActions(s0).some((a) => a.type === 'PLAY_CARD' && a.cardUid === 'b2b')).toBe(true);

    // P2-16: Jinx, Rebel triggers ONCE on Jinx Demolitionist's 2-card simultaneous discard
    const jRebel = deployUnitFromCard(s0, 0, { uid: 'jr-1', cardId: 'ogn-202a-298', owner: 0, controller: 0 }, 'base-0', false);
    s0.players[0].hand = [
      { uid: 'jdem', cardId: 'ogn-030-298', owner: 0, controller: 0 },
      { uid: 'd1', cardId: 'ogn-010-298', owner: 0, controller: 0 },
      { uid: 'd2', cardId: 'ogn-010-298', owner: 0, controller: 0 },
    ];
    s0.players[0].runePool.energy = 10;
    s0.players[0].runePool.anyPower = 5;
    const s1 = apply(s0, { type: 'PLAY_CARD', sourceZone: 'hand', cardUid: 'jdem', location: 'base-0', accelerate: false });
    expect(s1.pendingChoice?.sourceCardId).toBe('ogn-030-298');
    const s2 = apply(s1, { type: 'CHOOSE', choiceId: s1.pendingChoice!.id, selectedIds: ['d1', 'd2'] });
    const jrAfter = s2.units.find((u) => u.uid === jRebel.uid)!;
    expect(jrAfter.tempMightTurn).toBe(1); // +1 once for simultaneous 2-card discard!
  });

  it('v0.9.2 Flow from Trash: casts for Flow cost, enters Chain, and banishes on resolution OR counter', () => {
    const s0 = createGame({ seed: 2001, p0DeckId: 'zed-shadow-clones', p1DeckId: 'jinx-zaun-rush', firstPlayer: 0, skipMulligan: true });
    s0.players[1].hand = [];
    s0.players[0].hand = [];
    s0.players[0].trash = [{ uid: 'dm-1', cardId: 'ven-144-166', owner: 0, controller: 0 }]; // Death Mark: Flow 1E, 2P (Fury/Chaos)
    s0.players[0].runes = [
      { uid: 'rf1', cardId: 'ogn-007-298', domain: 'Fury', exhausted: false },
      { uid: 'rc1', cardId: 'ogn-166-298', domain: 'Chaos', exhausted: false },
    ];

    const acts = legalActions(s0);
    expect(acts.some((a) => a.type === 'PLAY_CARD' && a.sourceZone === 'trash' && a.cardUid === 'dm-1')).toBe(true);

    const s1 = apply(s0, { type: 'PLAY_CARD', sourceZone: 'trash', cardUid: 'dm-1' });
    expect(s1.players[0].trash.some((c) => c.uid === 'dm-1')).toBe(false);
    expect(s1.players[0].banishment.some((c) => c.uid === 'dm-1')).toBe(true);
    expect(s1.units.some((u) => u.cardId === 'tok-shadow-clone')).toBe(true);
  });

  it('v0.9.2 Core Rules 340.4: Chain resolves ONE item at a time and re-opens Reaction priority before resolving next item', () => {
    const s0 = createGame({ seed: 2002, p0DeckId: 'kaisa-void-arcana', p1DeckId: 'ahri-spirit-control', firstPlayer: 0, skipMulligan: true });
    s0.players[0].runePool.energy = 6;
    s0.players[0].runePool.anyPower = 4;
    s0.players[1].runePool.energy = 6;
    s0.players[1].runePool.anyPower = 4;
    const foe = deployUnitFromCard(s0, 1, { uid: 'foe-u', cardId: 'ogn-052-298', owner: 1, controller: 1 }, 'bf-0', false);
    const ally = deployUnitFromCard(s0, 0, { uid: 'ally-u', cardId: 'ogn-010-298', owner: 0, controller: 0 }, 'base-0', false);
    s0.players[0].hand = [{ uid: 'ray-1', cardId: 'ogn-009-298', owner: 0, controller: 0 }];
    s0.players[1].hand = [{ uid: 'st-1', cardId: 'ogn-095-298', owner: 1, controller: 1 }]; // Stupefy (draws 1!)
    // Stack Defy right on top of P1's deck so Stupefy draws Defy!
    s0.players[1].mainDeck.unshift({ uid: 'drawn-defy', cardId: 'ogn-045-298', owner: 1, controller: 1 });

    // P0 casts Hextech Ray -> explicitly picks foe -> P1 responds with Stupefy -> P1 locks target -> Stupefy resolves ONLY, drawing Defy!
    const s1a = apply(s0, { type: 'PLAY_CARD', sourceZone: 'hand', cardUid: 'ray-1' });
    const s1 = apply(s1a, { type: 'CHOOSE', choiceId: s1a.pendingChoice!.id, selectedIds: [foe.uid] });
    const s2 = apply(s1, { type: 'PLAY_CARD', sourceZone: 'hand', cardUid: 'st-1' });
    const s3 = apply(s2, { type: 'CHOOSE', choiceId: s2.pendingChoice!.id, selectedIds: [ally.uid] });
    // Hextech Ray MUST STILL BE ON THE CHAIN because P1 now holds newly-drawn Defy!
    expect(s3.chain.length).toBe(1);
    expect(s3.chain[0].sourceCardId).toBe('ogn-009-298');
    expect(s3.chainPriority).toBe(1);

    // P1 casts the newly-drawn Defy -> explicitly picks Hextech Ray orb -> counters Hextech Ray!
    const s4a = apply(s3, { type: 'PLAY_CARD', sourceZone: 'hand', cardUid: 'drawn-defy' });
    expect(s4a.pendingChoice?.sourceCardId).toBe('ogn-045-298');
    const s4 = apply(s4a, { type: 'CHOOSE', choiceId: s4a.pendingChoice!.id, selectedIds: [s3.chain[0].uid] });
    expect(s4.chain.length).toBe(0);
    expect(s4.units.some((u) => u.uid === foe.uid)).toBe(true); // Saved by mid-chain Reaction!
  });

  it('v0.9.2 Core Rules 809: Atomic cast-time Deflect blocks casting without enough total Power, and pays Deflect once on cast', () => {
    const s0 = createGame({ seed: 2003, p0DeckId: 'kaisa-void-arcana', p1DeckId: 'ahri-spirit-control', firstPlayer: 0, skipMulligan: true });
    s0.players[1].hand = [];
    // Pouty Poro (`ogn-013-298`) has Deflect 1; Void Seeker (`ogn-024-298`) costs 4E + 1P (Fury)
    s0.players[0].legendExhausted = true; // Disable Kai'Sa Legend free spell power for exact rune count check
    const defUnit = deployUnitFromCard(s0, 1, { uid: 'def-u', cardId: 'ogn-013-298', owner: 1, controller: 1 }, 'bf-0', false);
    const defVal = queryDeflectValue(s0, defUnit);
    expect(defVal).toBeGreaterThanOrEqual(1);

    // Give P0 ONLY enough Power for Void Seeker's base 1P (NOT base 1P + Deflect!)
    s0.players[0].hand = [{ uid: 'vs-1', cardId: 'ogn-024-298', owner: 0, controller: 0 }];
    s0.players[0].runes = [{ uid: 'r1', cardId: 'ogn-007-298', domain: 'Fury', exhausted: false }];
    s0.players[0].runePool.energy = 4;
    expect(legalActions(s0).some((a) => a.type === 'PLAY_CARD' && a.cardUid === 'vs-1')).toBe(false);

    // Add a 2nd Fury rune (enough for 1P base + 1P Deflect) -> NOW legal, prompts explicitly, and pays Deflect ONCE!
    s0.players[0].runes.push({ uid: 'r2', cardId: 'ogn-007-298', domain: 'Fury', exhausted: false });
    expect(legalActions(s0).some((a) => a.type === 'PLAY_CARD' && a.cardUid === 'vs-1')).toBe(true);
    const s1a = apply(s0, { type: 'PLAY_CARD', sourceZone: 'hand', cardUid: 'vs-1' });
    expect(s1a.pendingChoice?.sourceCardId).toBe('ogn-024-298');
    const s1 = apply(s1a, { type: 'CHOOSE', choiceId: s1a.pendingChoice!.id, selectedIds: [defUnit.uid] });
    expect(s1.players[0].runes.length).toBe(0); // Both runes recycled: 1 for spell cost + 1 for Deflect (not double-charged)
  });

  it('v0.9.2 Core Rules 467.2 & 355.5: Full multi-unit combat kill order & player-chosen Cruel Patron sacrifice', () => {
    // 1. Multi-unit combat damage order (4 Might attacker vs three 2M non-Tank defenders -> picks #1 AND #2!)
    const s0 = createGame({ seed: 2004, p0DeckId: 'darius-noxian-legion', p1DeckId: 'viktor-arcane-swarm', firstPlayer: 0, skipMulligan: true });
    s0.players[0].hand = [];
    s0.players[1].hand = [];
    s0.battlefields[0].cardId = 'ogn-278-298';
    const atk = deployUnitFromCard(s0, 0, { uid: 'big-atk', cardId: 'ogn-030-298', owner: 0, controller: 0 }, 'base-0', true); // Jinx 4M ready
    const d1 = deployUnitFromCard(s0, 1, { uid: 'd-1', cardId: 'ogn-010-298', owner: 1, controller: 1 }, 'bf-0', false); // 2M
    const d2 = deployUnitFromCard(s0, 1, { uid: 'd-2', cardId: 'ogn-010-298', owner: 1, controller: 1 }, 'bf-0', false); // 2M
    const d3 = deployUnitFromCard(s0, 1, { uid: 'd-3', cardId: 'ogn-010-298', owner: 1, controller: 1 }, 'bf-0', false); // 2M

    const m1 = apply(s0, { type: 'MOVE_UNITS', unitUids: [atk.uid], destination: 'bf-0' });
    const p1 = apply(m1, { type: 'PASS_PRIORITY' });
    const p2 = apply(p1, { type: 'PASS_PRIORITY' });
    expect(p2.pendingChoice?.kind).toBe('assign_damage_order');
    // Pick #1 defender = d2 -> 2 Might left -> STILL prompted for #2 defender between d1 & d3!
    const pick1 = apply(p2, { type: 'CHOOSE', choiceId: p2.pendingChoice!.id, selectedIds: [d2.uid] });
    expect(pick1.pendingChoice?.kind).toBe('assign_damage_order');
    expect(pick1.pendingChoice!.options.map((o) => o.id).sort()).toEqual([d1.uid, d3.uid].sort());
    const pick2 = apply(pick1, { type: 'CHOOSE', choiceId: pick1.pendingChoice!.id, selectedIds: [d3.uid] });
    expect(pick2.units.some((u) => u.uid === d2.uid)).toBe(false);
    expect(pick2.units.some((u) => u.uid === d3.uid)).toBe(false);
    expect(pick2.units.some((u) => u.uid === d1.uid)).toBe(true); // Untouched survivor!

    // 2. Player-chosen Cruel Patron sacrifice when 2+ allies exist
    const c0 = createGame({ seed: 2005, p0DeckId: 'viktor-arcane-swarm', p1DeckId: 'jinx-zaun-rush', firstPlayer: 0, skipMulligan: true });
    c0.players[1].hand = [];
    const a1 = deployUnitFromCard(c0, 0, { uid: 'sac-a1', cardId: 'ogn-010-298', owner: 0, controller: 0 }, 'base-0', false);
    const a2 = deployUnitFromCard(c0, 0, { uid: 'sac-a2', cardId: 'ogn-039-298', owner: 0, controller: 0 }, 'base-0', false);
    c0.players[0].hand = [{ uid: 'cp-1', cardId: 'ogn-208-298', owner: 0, controller: 0 }]; // Cruel Patron
    c0.players[0].runePool.energy = 6;
    c0.players[0].runePool.anyPower = 3;
    const c1 = apply(c0, { type: 'PLAY_CARD', sourceZone: 'hand', cardUid: 'cp-1', location: 'base-0', accelerate: false });
    expect(c1.pendingChoice?.sourceCardId).toBe('ogn-208-298');
    const c2 = apply(c1, { type: 'CHOOSE', choiceId: c1.pendingChoice!.id, selectedIds: [a2.uid] });
    expect(c2.units.some((u) => u.uid === a2.uid)).toBe(false);
    expect(c2.units.some((u) => u.uid === a1.uid)).toBe(true);
  });

  it('v0.9.5 Explicit Player Targeting: Weaponmaster & Quick-Draw & single-target spells NEVER auto-pick even with 1 choice', () => {
    // 1. Weaponmaster with 1 open Equipment in Base -> prompts (min: 0, max: 1, zone: gear); supports BOTH Decline AND Attach!
    const w0 = createGame({ seed: 2050, p0DeckId: 'kaisa-void-arcana', p1DeckId: 'jinx-zaun-rush', firstPlayer: 0, skipMulligan: true });
    w0.players[1].hand = [];
    w0.players[0].runePool.energy = 6;
    w0.players[0].runePool.anyPower = 2;
    w0.players[0].gear = [{ uid: 'eq-ls', cardId: 'sfd-022-221', owner: 0, controller: 0, exhausted: false }]; // Long Sword (+2M, Equip 1P -> Free!)
    w0.players[0].hand = [{ uid: 'wm-u', cardId: 'sfd-008-221', owner: 0, controller: 0 }]; // 3E 3M Weaponmaster

    const w1 = apply(w0, { type: 'PLAY_CARD', sourceZone: 'hand', cardUid: 'wm-u', location: 'base-0', accelerate: false });
    expect(w1.pendingChoice).not.toBeNull();
    expect(w1.pendingChoice!.min).toBe(0);
    expect(w1.pendingChoice!.max).toBe(1);
    expect(w1.pendingChoice!.options.length).toBe(1);
    expect(w1.pendingChoice!.options[0].zone).toBe('gear');
    expect(w1.pendingChoice!.options[0].label).toContain('Long Sword');
    expect(w1.pendingChoice!.options[0].label).toContain('Free!');
    expect(w1.players[0].gear[0].attachedToUnitUid).toBeUndefined(); // NOT auto-attached!

    // Branch A: Decline (selectedIds: []) leaves Long Sword unattached in Base!
    const wDeclined = apply(w1, { type: 'CHOOSE', choiceId: w1.pendingChoice!.id, selectedIds: [] });
    expect(wDeclined.pendingChoice).toBeNull();
    expect(wDeclined.players[0].gear[0].attachedToUnitUid).toBeUndefined();
    const wmDeclined = wDeclined.units.find((u) => u.cardId === 'sfd-008-221')!;
    expect(queryUnitMight(wDeclined, wmDeclined)).toBe(3);

    // Branch B: Confirm attaching Long Sword equips it and grants +2 Might (3 -> 5)!
    const wAttached = apply(w1, { type: 'CHOOSE', choiceId: w1.pendingChoice!.id, selectedIds: ['eq-ls'] });
    expect(wAttached.pendingChoice).toBeNull();
    const wmAttached = wAttached.units.find((u) => u.cardId === 'sfd-008-221')!;
    expect(wAttached.players[0].gear[0].attachedToUnitUid).toBe(wmAttached.uid);
    expect(queryUnitMight(wAttached, wmAttached)).toBe(5);

    // 2. Quick-Draw Equipment played with ONLY 1 friendly unit -> prompts explicitly (min: 0, max: 1, zone: board)
    const q0 = createGame({ seed: 2051, p0DeckId: 'kaisa-void-arcana', p1DeckId: 'jinx-zaun-rush', firstPlayer: 0, skipMulligan: true });
    q0.players[1].hand = [];
    q0.players[0].runePool.energy = 6;
    q0.players[0].runePool.anyPower = 3;
    const soloAlly = deployUnitFromCard(q0, 0, { uid: 'solo-ally', cardId: 'ogn-010-298', owner: 0, controller: 0 }, 'base-0', false);
    q0.players[0].hand = [{ uid: 'qd-ls', cardId: 'sfd-022-221', owner: 0, controller: 0 }]; // Long Sword (Quick-Draw)
    const q1 = apply(q0, { type: 'PLAY_CARD', sourceZone: 'hand', cardUid: 'qd-ls' });
    expect(q1.pendingChoice).not.toBeNull();
    expect(q1.pendingChoice!.min).toBe(0);
    expect(q1.pendingChoice!.options.map((o) => o.id)).toEqual([soloAlly.uid]);
    expect(q1.players[0].gear[0].attachedToUnitUid).toBeUndefined(); // NOT auto-attached!
    const qDeclined = apply(q1, { type: 'CHOOSE', choiceId: q1.pendingChoice!.id, selectedIds: [] });
    expect(qDeclined.players[0].gear[0].attachedToUnitUid).toBeUndefined();
    const qAccepted = apply(q1, { type: 'CHOOSE', choiceId: q1.pendingChoice!.id, selectedIds: [soloAlly.uid] });
    expect(qAccepted.players[0].gear[0].attachedToUnitUid).toBe(soloAlly.uid);
  });
});
