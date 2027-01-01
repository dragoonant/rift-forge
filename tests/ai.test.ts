import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CARDS } from '../src/data/cards.ts';
import { chooseAiAction } from '../src/ai/decider.ts';
import { activeSeat, apply, createGame, deployUnitFromCard } from '../src/engine/index.ts';
import type { AiDifficulty } from '../src/engine/types.ts';

describe('Tactical AI Decision & Card Value Theory Tests', () => {
  it('references ONLY valid card IDs in src/ai/decider.ts (no stale or typoed card IDs)', () => {
    const src = fs.readFileSync(path.resolve('src/ai/decider.ts'), 'utf8');
    const ids = [...new Set(src.match(/(?:ogn-\d+[a-z]?-\d+|tok-[a-z]+)/g) ?? [])];
    const missing = ids.filter((id) => !CARDS[id]);
    expect(missing).toEqual([]);
  });
  it('pushes a ready unit to Conquer an empty Battlefield instead of ending turn', () => {
    const s0 = createGame({
      seed: 42,
      p0DeckId: 'darius-noxian-legion',
      p1DeckId: 'ahri-spirit-control',
      firstPlayer: 1,
      skipMulligan: true,
      fixedBattlefields: ['ogn-275-298', 'ogn-280-298'],
    });
    s0.players[1].hand = [];
    s0.players[1].championZone = null;
    deployUnitFromCard(s0, 1, { uid: 'ai-u1', cardId: 'ogn-027-298', owner: 1, controller: 1 }, 'base-1', true);

    const act = chooseAiAction(s0, 1, 'hard');
    expect(act.type).toBe('MOVE_UNITS');
    if (act.type === 'MOVE_UNITS') {
      expect(['bf-0', 'bf-1']).toContain(act.destination);
    }
  });

  it('refuses to suicide a weak 2M unit into a strong 5M defender on Hard AI', () => {
    const s0 = createGame({
      seed: 43,
      p0DeckId: 'darius-noxian-legion',
      p1DeckId: 'jinx-zaun-rush',
      firstPlayer: 1,
      skipMulligan: true,
      fixedBattlefields: ['ogn-275-298', 'ogn-280-298'],
    });
    s0.players[1].hand = [];
    s0.players[1].championZone = null;
    deployUnitFromCard(s0, 0, { uid: 'g0', cardId: 'ogn-027-298', owner: 0, controller: 0 }, 'bf-0', false);
    deployUnitFromCard(s0, 0, { uid: 'g1', cardId: 'ogn-027-298', owner: 0, controller: 0 }, 'bf-1', false);
    s0.battlefields[0].controller = 0;
    s0.battlefields[1].controller = 0;
    deployUnitFromCard(s0, 1, { uid: 'w1', cardId: 'ogn-010-298', owner: 1, controller: 1 }, 'base-1', true);

    const act = chooseAiAction(s0, 1, 'hard');
    expect(act.type).toBe('END_TURN');
  });

  it('NEVER recycles Trash to pump an exhausted Vi, Destructive on any difficulty (owner bug regression)', () => {
    for (const diff of ['easy', 'normal', 'hard'] as AiDifficulty[]) {
      const s0 = createGame({
        seed: 101,
        p0DeckId: 'darius-noxian-legion',
        p1DeckId: 'jinx-zaun-rush',
        firstPlayer: 1,
        skipMulligan: true,
        fixedBattlefields: ['ogn-275-298', 'ogn-280-298'],
      });
      s0.players[1].hand = [];
      s0.players[1].championZone = null;
      // Fill AI trash with 5 recyclable cards
      for (let i = 0; i < 5; i++) {
        s0.players[1].trash.push({ uid: `tr-${i}`, cardId: 'ogn-010-298', owner: 1, controller: 1 });
      }
      // Opponent occupies BF-1; AI's Vi is EXHAUSTED at BF-0 (cannot attack BF-1 this turn!)
      deployUnitFromCard(s0, 0, { uid: 'foe-1', cardId: 'ogn-027-298', owner: 0, controller: 0 }, 'bf-1', false);
      s0.battlefields[1].controller = 0;
      deployUnitFromCard(s0, 1, { uid: 'vi-1', cardId: 'ogn-036-298', owner: 1, controller: 1 }, 'bf-0', false);
      s0.battlefields[0].controller = 1;

      const act = chooseAiAction(s0, 1, diff);
      expect(act.type).not.toBe('ACTIVATE_UNIT');
      expect(act.type).toBe('END_TURN');
    }
  });

  it('DOES pump ready Vi, Destructive to the exact combat threshold (5M vs 4M), then STOPS and Conquers', () => {
    let s = createGame({
      seed: 102,
      p0DeckId: 'darius-noxian-legion',
      p1DeckId: 'jinx-zaun-rush',
      firstPlayer: 1,
      skipMulligan: true,
      fixedBattlefields: ['ogn-275-298', 'ogn-280-298'],
    });
    s.players[1].hand = [];
    s.players[1].championZone = null;
    for (let i = 0; i < 4; i++) {
      s.players[1].trash.push({ uid: `tr-${i}`, cardId: 'ogn-010-298', owner: 1, controller: 1 });
    }
    // Opponent holds BF-0 with a 4M defender (ogn-012-298 Noxus Hopeful 4M) and BF-1 with 8M Tryndamere (ogn-034-298)
    deployUnitFromCard(s, 0, { uid: 'foe-4m', cardId: 'ogn-012-298', owner: 0, controller: 0 }, 'bf-0', false);
    deployUnitFromCard(s, 0, { uid: 'foe-big', cardId: 'ogn-034-298', owner: 0, controller: 0 }, 'bf-1', false);
    s.battlefields[0].controller = 0;
    s.battlefields[1].controller = 0;
    // Ready Vi (3M) in Base — needs +2M (to 5M) to kill 4M and survive!
    deployUnitFromCard(s, 1, { uid: 'vi-ready', cardId: 'ogn-036-298', owner: 1, controller: 1 }, 'base-1', true);

    let pumps = 0;
    let movedToBf0 = false;
    for (let step = 0; step < 12; step++) {
      const seat = activeSeat(s);
      const act = seat === 1 ? chooseAiAction(s, 1, 'hard') : { type: 'PASS_PRIORITY' as const };
      if (seat === 1 && act.type === 'ACTIVATE_UNIT') pumps++;
      if (seat === 1 && act.type === 'MOVE_UNITS' && act.destination === 'bf-0') {
        movedToBf0 = true;
        break;
      }
      if (seat === 1 && act.type === 'END_TURN') break;
      s = apply(s, act);
    }
    expect(pumps).toBe(2); // Pumps from 3M -> 5M and stops without draining the remaining 2 Trash cards!
    expect(movedToBf0).toBe(true);
  });

  it('conserves Sett, Brawler permanent buff when exhausted or outside combat', () => {
    const s0 = createGame({
      seed: 103,
      p0DeckId: 'darius-noxian-legion',
      p1DeckId: 'sett-arena-boss',
      firstPlayer: 1,
      skipMulligan: true,
      fixedBattlefields: ['ogn-275-298', 'ogn-280-298'],
    });
    s0.players[1].hand = [];
    s0.players[1].championZone = null;
    const sett = deployUnitFromCard(s0, 1, { uid: 'sett-1', cardId: 'ogn-164a-298', owner: 1, controller: 1 }, 'base-1', false);
    sett.buffs = 1;
    deployUnitFromCard(s0, 0, { uid: 'foe-0', cardId: 'ogn-027-298', owner: 0, controller: 0 }, 'bf-0', false);
    s0.battlefields[0].controller = 0;

    const act = chooseAiAction(s0, 1, 'hard');
    expect(act.type).toBe('END_TURN');
  });

  it('sequences cheap non-Legion enabler BEFORE Legion payoff (Vanguard Captain) to gain +2 Recruits', () => {
    const s0 = createGame({
      seed: 104,
      p0DeckId: 'ahri-spirit-control',
      p1DeckId: 'darius-noxian-legion',
      firstPlayer: 1,
      skipMulligan: true,
      fixedBattlefields: ['ogn-275-298', 'ogn-280-298'],
    });
    s0.players[1].championZone = null;
    s0.players[1].cardsPlayedThisTurn = 0;
    // Give AI 6 ready Runes so it can afford BOTH cards this turn
    while (s0.players[1].runes.length < 6 && s0.players[1].runeDeck.length > 0) {
      const r = s0.players[1].runeDeck.shift()!;
      r.exhausted = false;
      s0.players[1].runes.push(r);
    }
    s0.players[1].hand = [
      { uid: 'h-vc', cardId: 'ogn-218-298', owner: 1, controller: 1 }, // Vanguard Captain (3E, Legion: +2 Recruits)
      { uid: 'h-lr', cardId: 'ogn-010-298', owner: 1, controller: 1 }, // Legion Rearguard (2E, cheap enabler)
    ];

    const act = chooseAiAction(s0, 1, 'hard');
    expect(act.type).toBe('PLAY_CARD');
    if (act.type === 'PLAY_CARD') {
      expect(act.cardUid).toBe('h-lr'); // Plays cheap enabler FIRST so Vanguard Captain gets Legion!
    }
  });

  it('exploits Jinx discard-for-value by discarding Scrapheap (draw 1) over real spells', () => {
    const s0 = createGame({
      seed: 105,
      p0DeckId: 'darius-noxian-legion',
      p1DeckId: 'jinx-zaun-rush',
      firstPlayer: 1,
      skipMulligan: true,
      fixedBattlefields: ['ogn-275-298', 'ogn-280-298'],
    });
    s0.players[1].hand = [
      { uid: 'h-smdr', cardId: 'ogn-252-298', owner: 1, controller: 1 },
      { uid: 'h-scrap', cardId: 'ogn-182-298', owner: 1, controller: 1 },
      { uid: 'h-ray', cardId: 'ogn-009-298', owner: 1, controller: 1 },
    ];
    s0.pendingChoice = {
      id: 'ch-test-discard',
      kind: 'select_target',
      seat: 1,
      sourceCardId: 'ogn-003-298',
      prompt: 'Chemtech Enforcer — Choose a card in hand to discard',
      min: 1,
      max: 1,
      options: s0.players[1].hand.map((c) => ({
        id: c.uid,
        label: c.cardId,
        cardId: c.cardId,
        uid: c.uid,
        zone: 'hand',
        seat: 1,
      })),
      resume: { op: 'discard_hand', sourceCardId: 'ogn-003-298' },
    };

    const act = chooseAiAction(s0, 1, 'hard');
    expect(act.type).toBe('CHOOSE');
    if (act.type === 'CHOOSE') {
      expect(act.selectedIds).toEqual(['h-scrap']);
    }
  });

  it('holds temporary combat tricks (Cleave) instead of wasting them on an exhausted unit in Main Phase', () => {
    const s0 = createGame({
      seed: 106,
      p0DeckId: 'ahri-spirit-control',
      p1DeckId: 'darius-noxian-legion',
      firstPlayer: 1,
      skipMulligan: true,
      fixedBattlefields: ['ogn-275-298', 'ogn-280-298'],
    });
    s0.players[1].championZone = null;
    s0.players[1].hand = [{ uid: 'h-cleave', cardId: 'ogn-004-298', owner: 1, controller: 1 }];
    deployUnitFromCard(s0, 1, { uid: 'u-exh', cardId: 'ogn-010-298', owner: 1, controller: 1 }, 'base-1', false);

    const act = chooseAiAction(s0, 1, 'hard');
    expect(act.type).toBe('END_TURN');
  });

  it('does not waste Miss Fortune Bounty Hunter Legend giving Ganking to a unit in Base', () => {
    const s0 = createGame({
      seed: 107,
      p0DeckId: 'darius-noxian-legion',
      p1DeckId: 'missfortune-bilgewater-raid',
      firstPlayer: 1,
      skipMulligan: true,
      fixedBattlefields: ['ogn-275-298', 'ogn-280-298'],
    });
    s0.players[1].hand = [];
    s0.players[1].championZone = null;
    // Unit in Base (exhausted) — Ganking does literally nothing!
    deployUnitFromCard(s0, 1, { uid: 'u-base', cardId: 'ogn-130-298', owner: 1, controller: 1 }, 'base-1', false);

    const act = chooseAiAction(s0, 1, 'hard');
    expect(act.type).toBe('END_TURN');
  });

  it('sacrifices Watchful Sentry (Deathknell: draw 1) over Karthus, Eternal on Cull the Weak', () => {
    const s0 = createGame({
      seed: 108,
      p0DeckId: 'darius-noxian-legion',
      p1DeckId: 'viktor-arcane-swarm',
      firstPlayer: 1,
      skipMulligan: true,
      fixedBattlefields: ['ogn-275-298', 'ogn-280-298'],
    });
    deployUnitFromCard(s0, 1, { uid: 'u-karthus', cardId: 'ogn-236-298', owner: 1, controller: 1 }, 'base-1', false);
    deployUnitFromCard(s0, 1, { uid: 'u-sentry', cardId: 'ogn-096-298', owner: 1, controller: 1 }, 'base-1', false);
    s0.pendingChoice = {
      id: 'ch-test-cull',
      kind: 'select_target',
      seat: 1,
      sourceCardId: 'ogn-209-298',
      prompt: 'Cull the Weak — Choose one of your units to sacrifice',
      min: 1,
      max: 1,
      options: [
        { id: 'u-karthus', label: 'Karthus, Eternal', cardId: 'ogn-236-298', uid: 'u-karthus', zone: 'board', seat: 1 },
        { id: 'u-sentry', label: 'Watchful Sentry', cardId: 'ogn-096-298', uid: 'u-sentry', zone: 'board', seat: 1 },
      ],
      resume: { op: 'cull_self', sourceCardId: 'ogn-209-298' },
    };

    const act = chooseAiAction(s0, 1, 'hard');
    expect(act.type).toBe('CHOOSE');
    if (act.type === 'CHOOSE') {
      expect(act.selectedIds).toEqual(['u-sentry']);
    }
  });

  it('safely evaluates Showdown minimax on view()-masked states when opponent has face-down Hidden cards', () => {
    const s0 = createGame({
      seed: 109,
      p0DeckId: 'teemo-bandle-ambush',
      p1DeckId: 'darius-noxian-legion',
      firstPlayer: 1,
      skipMulligan: true,
      fixedBattlefields: ['ogn-275-298', 'ogn-280-298'],
    });
    s0.turn = 3;
    s0.players[1].hand = [];
    s0.players[1].championZone = null;
    deployUnitFromCard(s0, 0, { uid: 'foe-u', cardId: 'ogn-010-298', owner: 0, controller: 0 }, 'bf-0', false);
    s0.battlefields[0].controller = 0;
    s0.battlefields[0].hiddenCards.push({
      uid: 'hid-0',
      cardId: 'ogn-190-298',
      owner: 0,
      controller: 0,
      hiddenOnTurn: 1,
      battlefieldIndex: 0,
    });
    deployUnitFromCard(s0, 1, { uid: 'my-u', cardId: 'ogn-027-298', owner: 1, controller: 1 }, 'base-1', true);

    const act = chooseAiAction(s0, 1, 'hard');
    expect(act.type).toBe('MOVE_UNITS');
  });

  it('holds back Call to Glory (+3M) in Main Phase, initiates assault into 5M defender, and springs it in Showdown to Conquer', () => {
    let s = createGame({
      seed: 201,
      p0DeckId: 'darius-noxian-legion',
      p1DeckId: 'viktor-arcane-swarm',
      firstPlayer: 1,
      skipMulligan: true,
      fixedBattlefields: ['ogn-291-298', 'ogn-280-298'],
    });
    s.players[0].hand = [];
    s.players[0].championZone = null;
    s.players[1].championZone = null;
    // Give AI 4 ready Runes + Call to Glory (+3M Reaction) in hand
    while (s.players[1].runes.length < 4 && s.players[1].runeDeck.length > 0) {
      const r = s.players[1].runeDeck.shift()!;
      r.exhausted = false;
      s.players[1].runes.push(r);
    }
    s.players[1].hand = [{ uid: 'h-ctg', cardId: 'ogn-207-298', owner: 1, controller: 1 }];
    // Opponent defends BF-0 with 5M Darius and BF-1 with 8M Tryndamere
    deployUnitFromCard(s, 0, { uid: 'foe-5m', cardId: 'ogn-027-298', owner: 0, controller: 0 }, 'bf-0', false);
    deployUnitFromCard(s, 0, { uid: 'foe-8m', cardId: 'ogn-034-298', owner: 0, controller: 0 }, 'bf-1', false);
    s.battlefields[0].controller = 0;
    s.battlefields[1].controller = 0;
    // AI has a ready 3M unit (ogn-036-298 Vi, empty trash so no trash pump) in Base
    s.players[1].trash = [];
    deployUnitFromCard(s, 1, { uid: 'atk-3m', cardId: 'ogn-036-298', owner: 1, controller: 1 }, 'base-1', true);

    // Step 1: Must NOT waste Call to Glory in Main — must initiate assault onto bf-0!
    const act1 = chooseAiAction(s, 1, 'hard');
    expect(act1.type).toBe('MOVE_UNITS');
    if (act1.type === 'MOVE_UNITS') {
      expect(act1.destination).toBe('bf-0');
    }
    s = apply(s, act1);

    // Step 2: Advance opponent Showdown pass -> AI must spring Call to Glory inside the Showdown to win!
    let castTrickInShowdown = false;
    for (let i = 0; i < 8 && s.showdown; i++) {
      const seat = activeSeat(s);
      const act = seat === 1 ? chooseAiAction(s, 1, 'hard') : { type: 'PASS_PRIORITY' as const };
      if (seat === 1 && act.type === 'PLAY_CARD' && act.cardUid === 'h-ctg') {
        castTrickInShowdown = true;
      }
      s = apply(s, act);
    }
    expect(castTrickInShowdown).toBe(true);
    expect(s.battlefields[0].controller).toBe(1); // Conquered BF-0!
  });

  it('uses Smoke Screen (-4M) defensively in Showdown to blow out a 5M attacker and keep its Hold', () => {
    let s = createGame({
      seed: 202,
      p0DeckId: 'darius-noxian-legion',
      p1DeckId: 'ahri-spirit-control',
      firstPlayer: 0,
      skipMulligan: true,
      fixedBattlefields: ['ogn-280-298', 'ogn-291-298'],
    });
    s.players[0].hand = [];
    s.players[0].championZone = null;
    s.players[1].championZone = null;
    // Give AI 4 ready Runes (ensuring Mind Rune for Smoke Screen) + Smoke Screen in hand
    while (s.players[1].runes.length < 4 && s.players[1].runeDeck.length > 0) {
      const r = s.players[1].runeDeck.shift()!;
      r.exhausted = false;
      s.players[1].runes.push(r);
    }
    if (!s.players[1].runes.some((r) => r.domain === 'Mind')) {
      s.players[1].runes[0].domain = 'Mind';
    }
    s.players[1].hand = [{ uid: 'h-smoke', cardId: 'ogn-093-298', owner: 1, controller: 1 }];
    // AI holds Grove (BF-0) with a 3M defender; human assaults with 5M Darius
    deployUnitFromCard(s, 1, { uid: 'def-3m', cardId: 'ogn-036-298', owner: 1, controller: 1 }, 'bf-0', false);
    s.battlefields[0].controller = 1;
    const atk = deployUnitFromCard(s, 0, { uid: 'atk-5m', cardId: 'ogn-027-298', owner: 0, controller: 0 }, 'base-0', true);

    // Human initiates assault onto BF-0
    s = apply(s, { type: 'MOVE_UNITS', unitUids: [atk.uid], destination: 'bf-0' });

    let castSmoke = false;
    for (let i = 0; i < 8 && s.showdown; i++) {
      const seat = activeSeat(s);
      const act = seat === 1 ? chooseAiAction(s, 1, 'hard') : { type: 'PASS_PRIORITY' as const };
      if (seat === 1 && act.type === 'PLAY_CARD' && act.cardUid === 'h-smoke') {
        castSmoke = true;
      }
      s = apply(s, act);
    }
    expect(castSmoke).toBe(true);
    expect(s.battlefields[0].controller).toBe(1); // Kept Grove Hold!
  });

  it('prioritizes capturing high-value Hold Battlefield (Grove of the God-Willow) over a generic Battlefield', () => {
    const s0 = createGame({
      seed: 203,
      p0DeckId: 'darius-noxian-legion',
      p1DeckId: 'ahri-spirit-control',
      firstPlayer: 1,
      skipMulligan: true,
      fixedBattlefields: ['ogn-291-298', 'ogn-280-298'], // BF-0 Candlelit Sanctum vs BF-1 Grove (Hold: Draw 1!)
    });
    s0.players[1].hand = [];
    s0.players[1].championZone = null;
    deployUnitFromCard(s0, 1, { uid: 'u-1', cardId: 'ogn-027-298', owner: 1, controller: 1 }, 'base-1', true);

    const act = chooseAiAction(s0, 1, 'hard');
    expect(act.type).toBe('MOVE_UNITS');
    if (act.type === 'MOVE_UNITS') {
      expect(act.destination).toBe('bf-1'); // Captures Grove of the God-Willow!
    }
  });

  it('respects Fortified Position (+2 Shield for defenders) and refuses to suicide 5M into a 4M (+2 Shield = 6M) defender', () => {
    const s0 = createGame({
      seed: 204,
      p0DeckId: 'darius-noxian-legion',
      p1DeckId: 'jinx-zaun-rush',
      firstPlayer: 1,
      skipMulligan: true,
      fixedBattlefields: ['ogn-279-298', 'ogn-291-298'], // BF-0 is Fortified Position!
    });
    s0.players[1].hand = [];
    s0.players[1].championZone = null;
    s0.battlefields[0].controller = 0;
    s0.battlefields[1].controller = 0;
    deployUnitFromCard(s0, 0, { uid: 'foe-4m', cardId: 'ogn-012-298', owner: 0, controller: 0 }, 'bf-0', false);
    deployUnitFromCard(s0, 0, { uid: 'foe-8m', cardId: 'ogn-034-298', owner: 0, controller: 0 }, 'bf-1', false);
    deployUnitFromCard(s0, 1, { uid: 'my-5m', cardId: 'ogn-027-298', owner: 1, controller: 1 }, 'base-1', true);

    const act = chooseAiAction(s0, 1, 'hard');
    expect(act.type).toBe('END_TURN'); // Sees Fortified Position makes 4M defender 6M!
  });

  it('counters opponent Void Seeker on the Chain using Defy to save its Battlefield defender', () => {
    let s = createGame({
      seed: 205,
      p0DeckId: 'kaisa-void-arcana',
      p1DeckId: 'ahri-spirit-control',
      firstPlayer: 0,
      skipMulligan: true,
      fixedBattlefields: ['ogn-280-298', 'ogn-291-298'],
    });
    while (s.players[0].runes.length < 4 && s.players[0].runeDeck.length > 0) {
      const r = s.players[0].runeDeck.shift()!;
      r.exhausted = false;
      s.players[0].runes.push(r);
    }
    while (s.players[1].runes.length < 3 && s.players[1].runeDeck.length > 0) {
      const r = s.players[1].runeDeck.shift()!;
      r.exhausted = false;
      s.players[1].runes.push(r);
    }
    if (!s.players[1].runes.some((r) => r.domain === 'Calm')) {
      s.players[1].runes[0].domain = 'Calm';
    }
    s.players[0].hand = [{ uid: 'h-vs', cardId: 'ogn-024-298', owner: 0, controller: 0 }];
    s.players[1].hand = [{ uid: 'h-defy', cardId: 'ogn-045-298', owner: 1, controller: 1 }];
    deployUnitFromCard(s, 1, { uid: 'def-4m', cardId: 'ogn-066a-298', owner: 1, controller: 1 }, 'bf-0', false);
    s.battlefields[0].controller = 1;

    // Human casts Void Seeker -> explicitly picks sole target -> Chain opens -> AI gets Reaction priority!
    s = apply(s, { type: 'PLAY_CARD', sourceZone: 'hand', cardUid: 'h-vs' });
    expect(s.pendingChoice?.sourceCardId).toBe('ogn-024-298');
    s = apply(s, { type: 'CHOOSE', choiceId: s.pendingChoice!.id, selectedIds: [s.pendingChoice!.options[0].id] });
    expect(s.chain.length).toBeGreaterThan(0);
    expect(activeSeat(s)).toBe(1);

    const act = chooseAiAction(s, 1, 'hard');
    expect(act.type).toBe('PLAY_CARD');
    if (act.type === 'PLAY_CARD') {
      expect(act.cardUid).toBe('h-defy'); // Counters Void Seeker with Defy!
    }
  });

  it('deploys a fresh unit directly onto its controlled Grove Battlefield to fortify against enemy Base threat', () => {
    const s0 = createGame({
      seed: 206,
      p0DeckId: 'darius-noxian-legion',
      p1DeckId: 'darius-noxian-legion',
      firstPlayer: 1,
      skipMulligan: true,
      fixedBattlefields: ['ogn-280-298', 'ogn-291-298'], // BF-0 is Grove (Hold: Draw 1!)
    });
    while (s0.players[1].runes.length < 5 && s0.players[1].runeDeck.length > 0) {
      const r = s0.players[1].runeDeck.shift()!;
      r.exhausted = false;
      s0.players[1].runes.push(r);
    }
    s0.players[1].championZone = null;
    s0.players[1].hand = [{ uid: 'h-4m', cardId: 'ogn-012-298', owner: 1, controller: 1 }]; // 4M unit
    // AI holds Grove with a lone exhausted 2M unit; human has a 5M Darius waiting in Base!
    deployUnitFromCard(s0, 1, { uid: 'lone-2m', cardId: 'ogn-010-298', owner: 1, controller: 1 }, 'bf-0', false);
    s0.battlefields[0].controller = 1;
    deployUnitFromCard(s0, 0, { uid: 'foe-threat', cardId: 'ogn-027-298', owner: 0, controller: 0 }, 'base-0', false);

    const act = chooseAiAction(s0, 1, 'hard');
    expect(act.type).toBe('PLAY_CARD');
    if (act.type === 'PLAY_CARD') {
      expect(act.location).toBe('bf-0'); // Fortifies Grove directly instead of leaving it to die!
    }
  });
});
