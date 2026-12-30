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
});
