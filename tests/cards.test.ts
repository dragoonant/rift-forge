import { describe, expect, it } from 'vitest';
import { DECKS } from '../src/data/decks.ts';
import {
  apply,
  createGame,
  deployUnitFromCard,
  HANDLED_CARD_IDS,
  legalActions,
  queryAssaultValue,
  queryDeflectValue,
  queryUnitKeywords,
  queryUnitMight,
} from '../src/engine/index.ts';
import { BASE_CARDS } from '../src/data/cards.ts';

describe('Per-Card & Legend Behaviour Tests (All 12 Origins Legends)', () => {
  it('registers handlers for 100% of authored cards (0 unhandled)', () => {
    for (const id of Object.keys(BASE_CARDS)) {
      expect(HANDLED_CARD_IDS.has(id)).toBe(true);
    }
  });

  it('Viktor Legend (Herald of the Arcane) deploys 1 Might Recruit token for 1 Energy', () => {
    const s0 = createGame({ seed: 11, p0DeckId: 'viktor-arcane-swarm', p1DeckId: 'jinx-zaun-rush', firstPlayer: 0, skipMulligan: true });
    const s1 = apply(s0, { type: 'ACTIVATE_LEGEND' });
    expect(s1.players[0].legendExhausted).toBe(true);
    expect(s1.units.some((u) => u.cardId === 'tok-recruit' && u.controller === 0)).toBe(true);
  });

  it('Lee Sin Legend (Blind Monk) buffs a friendly unit for 1 Energy', () => {
    const s0 = createGame({ seed: 12, p0DeckId: 'leesin-martial-focus', p1DeckId: 'jinx-zaun-rush', firstPlayer: 0, skipMulligan: true });
    const poro = deployUnitFromCard(s0, 0, { uid: 'p1', cardId: 'ogn-052-298', owner: 0, controller: 0 }, 'base-0', false);
    const s1 = apply(s0, { type: 'ACTIVATE_LEGEND' });
    expect(s1.pendingChoice).not.toBeNull();
    const s2 = apply(s1, { type: 'CHOOSE', choiceId: s1.pendingChoice!.id, selectedIds: [poro.uid] });
    const buffed = s2.units.find((u) => u.uid === poro.uid)!;
    expect(buffed.buffs).toBe(1);
    expect(queryUnitMight(s2, buffed)).toBe(3);
  });

  it('Volibear Legend (Relentless Storm) offers optional exhaust to channel 1 exhausted rune when playing a Mighty (5+) unit', () => {
    const s0 = createGame({ seed: 13, p0DeckId: 'volibear-storm-titans', p1DeckId: 'jinx-zaun-rush', firstPlayer: 0, skipMulligan: true });
    s0.players[1].hand = [];
    s0.players[0].hand = [{ uid: 'v1', cardId: 'ogn-001-298', owner: 0, controller: 0 }]; // Blazing Scorcher 5M
    s0.players[0].runePool.energy = 8;
    s0.players[0].runePool.anyPower = 3;
    const runesBefore = s0.players[0].runes.length;
    const s1 = apply(s0, { type: 'PLAY_CARD', sourceZone: 'hand', cardUid: 'v1', location: 'base-0', accelerate: false });
    expect(s1.pendingChoice?.sourceCardId).toBe('ogn-249-298');
    const s2 = apply(s1, { type: 'CHOOSE', choiceId: s1.pendingChoice!.id, selectedIds: ['yes'] });
    expect(s2.players[0].legendExhausted).toBe(true);
    expect(s2.players[0].runes.length).toBe(runesBefore + 1);
  });

  it('Jinx Legend (Loose Cannon) draws 1 at Beginning Phase when holding <= 1 card', () => {
    const s0 = createGame({ seed: 14, p0DeckId: 'jinx-zaun-rush', p1DeckId: 'viktor-arcane-swarm', firstPlayer: 0, skipMulligan: true });
    s0.players[0].hand = s0.players[0].hand.slice(0, 1);
    // End P0 turn, end P1 turn -> back to P0 Beginning Phase!
    const s1 = apply(s0, { type: 'END_TURN' });
    const s2 = apply(s1, { type: 'END_TURN' });
    // Hand was 1 -> Loose Cannon draws +1 -> Draw Phase draws +1 = 3 cards!
    expect(s2.players[0].hand.length).toBe(3);
  });

  it('Leona Legend (Radiant Dawn) buffs a friendly unit when stunning an enemy unit', () => {
    const s0 = createGame({ seed: 15, p0DeckId: 'leona-solari-dawn', p1DeckId: 'jinx-zaun-rush', firstPlayer: 0, skipMulligan: true });
    const ally = deployUnitFromCard(s0, 0, { uid: 'a1', cardId: 'ogn-054-298', owner: 0, controller: 0 }, 'base-0', false);
    const foe = deployUnitFromCard(s0, 1, { uid: 'e1', cardId: 'ogn-010-298', owner: 1, controller: 1 }, 'bf-0', false);
    s0.players[0].hand.push({ uid: 'sp-rp', cardId: 'ogn-050-298', owner: 0, controller: 0 }); // Rune Prison
    s0.players[0].runes = [
      { uid: 'rc1', cardId: 'ogn-042-298', domain: 'Calm', exhausted: false },
      { uid: 'rc2', cardId: 'ogn-042-298', domain: 'Calm', exhausted: false },
    ];
    const s1 = apply(s0, { type: 'PLAY_CARD', sourceZone: 'hand', cardUid: 'sp-rp' });
    const s2 = apply(s1, { type: 'CHOOSE', choiceId: s1.pendingChoice!.id, selectedIds: [foe.uid] });
    expect(s2.units.find((u) => u.uid === foe.uid)!.stunned).toBe(true);
    // Radiant Dawn trigger prompts to buff friendly unit
    expect(s2.pendingChoice?.sourceCardId).toBe('ogn-261-298');
    const s3 = apply(s2, { type: 'CHOOSE', choiceId: s2.pendingChoice!.id, selectedIds: [ally.uid] });
    expect(s3.units.find((u) => u.uid === ally.uid)!.buffs).toBe(1);
  });

  it('Sett Legend (The Boss) saves a buffed friendly unit from death by spending its buff & 1 Power and recalling it', () => {
    const s0 = createGame({ seed: 16, p0DeckId: 'sett-arena-boss', p1DeckId: 'jinx-zaun-rush', firstPlayer: 0, skipMulligan: true });
    const sett = deployUnitFromCard(s0, 0, { uid: 'u-sett', cardId: 'ogn-164a-298', owner: 0, controller: 0 }, 'bf-0', false);
    expect(sett.buffs).toBe(1);
    s0.players[0].runes = [{ uid: 'rb1', cardId: 'ogn-126-298', domain: 'Body', exhausted: false }];
    // Kill Sett with Vengeance from P1
    s0.players[1].hand.push({ uid: 'sp-v', cardId: 'ogn-229-298', owner: 1, controller: 1 });
    s0.turnPlayer = 1;
    s0.players[1].runes = [
      { uid: 'ro1', cardId: 'ogn-214-298', domain: 'Order', exhausted: false },
      { uid: 'ro2', cardId: 'ogn-214-298', domain: 'Order', exhausted: false },
      { uid: 'ro3', cardId: 'ogn-214-298', domain: 'Order', exhausted: false },
      { uid: 'ro4', cardId: 'ogn-214-298', domain: 'Order', exhausted: false },
    ];
    const s1 = apply(s0, { type: 'PLAY_CARD', sourceZone: 'hand', cardUid: 'sp-v' });
    const s2 = s1.pendingChoice ? apply(s1, { type: 'CHOOSE', choiceId: s1.pendingChoice.id, selectedIds: [sett.uid] }) : s1;
    const saved = s2.units.find((u) => u.uid === sett.uid);
    expect(saved).toBeDefined();
    expect(saved!.location).toBe('base-0');
    expect(saved!.buffs).toBe(0);
    expect(s2.players[0].legendExhausted).toBe(true);
  });

  it('Jayce, Hammer in Hand triggers on Awaken Phase ready and grants chosen Assault 2 / Deflect 2 / Ganking', () => {
    const modes: Array<{ pick: 'assault' | 'deflect' | 'ganking'; check: (s: ReturnType<typeof createGame>, uid: string) => void }> = [
      {
        pick: 'assault',
        check: (s, uid) => {
          const u = s.units.find((x) => x.uid === uid)!;
          expect(queryUnitKeywords(s, u)).toContain('Assault');
          expect(queryAssaultValue(s, u)).toBe(2);
        },
      },
      {
        pick: 'deflect',
        check: (s, uid) => {
          const u = s.units.find((x) => x.uid === uid)!;
          expect(queryUnitKeywords(s, u)).toContain('Deflect');
          expect(queryDeflectValue(s, u)).toBe(2);
        },
      },
      {
        pick: 'ganking',
        check: (s, uid) => {
          const u = s.units.find((x) => x.uid === uid)!;
          expect(queryUnitKeywords(s, u)).toContain('Ganking');
        },
      },
    ];

    for (const { pick, check } of modes) {
      const s0 = createGame({
        seed: 21,
        p0DeckId: 'jayce-tomorrow-forge',
        p1DeckId: 'jinx-zaun-rush',
        firstPlayer: 0,
        skipMulligan: true,
      });
      // Deploy Jayce, Hammer in Hand (enters exhausted); clear both hands so no Reaction holds up the Awaken trigger on the Chain
      s0.players[0].hand = [];
      s0.players[1].hand = [];
      const jayce = deployUnitFromCard(
        s0,
        0,
        { uid: `jayce-${pick}`, cardId: 'ven-088-166', owner: 0, controller: 0 },
        'base-0',
        false
      );
      expect(jayce.exhausted).toBe(true);
      // End P0 turn, end P1 turn -> P0 Awaken Phase readies Jayce -> choice prompt opens IN AWAKEN PHASE!
      const s1 = apply(s0, { type: 'END_TURN' });
      s1.players[1].hand = []; // Clear card P1 drew on T2
      const s2 = apply(s1, { type: 'END_TURN' });
      expect(s2.phase).toBe('AWAKEN');
      expect(s2.pendingChoice).not.toBeNull();
      expect(s2.pendingChoice!.sourceCardId).toBe('ven-088-166');
      expect(s2.pendingChoice!.options.map((o) => o.id)).toEqual(['assault', 'deflect', 'ganking']);

      const s3 = apply(s2, { type: 'CHOOSE', choiceId: s2.pendingChoice!.id, selectedIds: [pick] });
      expect(s3.phase).toBe('MAIN'); // Resumed smoothly through Beginning -> Channel -> Draw -> Main!
      check(s3, jayce.uid);

      // End P0 turn -> temporary bonus expires cleanly
      const s4 = apply(s3, { type: 'END_TURN' });
      const after = s4.units.find((x) => x.uid === jayce.uid)!;
      expect(after.tempAssaultTurn).toBe(0);
      expect(after.tempDeflectTurn ?? 0).toBe(0);
      expect(after.tempKeywordsTurn).toEqual([]);
    }
  });

  it('Defender of Tomorrow can Empower even while exhausted and then readies 2 exhausted gears', () => {
    const s0 = createGame({
      seed: 22,
      p0DeckId: 'jayce-tomorrow-forge',
      p1DeckId: 'jinx-zaun-rush',
      firstPlayer: 0,
      skipMulligan: true,
    });
    // Give 5 runes (2 Energy + 2 Power to Empower + 1 Energy to Activate)
    s0.players[0].runes = [
      { uid: 'rm1', cardId: 'ogn-089-298', domain: 'Mind', exhausted: false },
      { uid: 'rm2', cardId: 'ogn-089-298', domain: 'Mind', exhausted: false },
      { uid: 'rb1', cardId: 'ogn-126-298', domain: 'Body', exhausted: false },
      { uid: 'rb2', cardId: 'ogn-126-298', domain: 'Body', exhausted: false },
      { uid: 'rm3', cardId: 'ogn-089-298', domain: 'Mind', exhausted: false },
    ];
    s0.players[0].gear = [
      { uid: 'g1', cardId: 'ogn-017-298', owner: 0, controller: 0, exhausted: true, playedThisTurn: false },
      { uid: 'g2', cardId: 'ogn-017-298', owner: 0, controller: 0, exhausted: true, playedThisTurn: false },
    ];
    // Verify Empower is legal even when Defender of Tomorrow is already exhausted
    s0.players[0].legendExhausted = true;
    expect(legalActions(s0).some((a) => a.type === 'EMPOWER_LEGEND')).toBe(true);

    // Reset to unexhausted, Empower -> does NOT exhaust Defender of Tomorrow -> then Activate readies BOTH gears!
    s0.players[0].legendExhausted = false;
    const s1 = apply(s0, { type: 'EMPOWER_LEGEND' });
    expect(s1.players[0].legendEmpowered).toBe(true);
    expect(s1.players[0].legendExhausted).toBe(false);
    expect(legalActions(s1).some((a) => a.type === 'ACTIVATE_LEGEND')).toBe(true);

    const s2 = apply(s1, { type: 'ACTIVATE_LEGEND' });
    expect(s2.players[0].legendExhausted).toBe(true);
    expect(s2.players[0].gear.every((g) => !g.exhausted)).toBe(true);
  });

  it('Riven, Broken Blade triggers modal choice on exhaust and tracks modes chosen this turn', () => {
    const s0 = createGame({
      seed: 23,
      p0DeckId: 'jinx-zaun-rush',
      p1DeckId: 'viktor-arcane-swarm',
      firstPlayer: 0,
      skipMulligan: true,
    });
    const riven = deployUnitFromCard(
      s0,
      0,
      { uid: 'riven-bb', cardId: 'rad-043a-167', owner: 0, controller: 0 },
      'base-0',
      true
    );
    expect(riven.exhausted).toBe(false);
    // Moving Riven exhausts her -> opens Riven, Broken Blade exhaust choice modal!
    const s1 = apply(s0, { type: 'MOVE_UNITS', unitUids: [riven.uid], destination: 'bf-0' });
    expect(s1.pendingChoice).not.toBeNull();
    expect(s1.pendingChoice!.sourceCardId).toBe('rad-043a-167');
    expect(s1.pendingChoice!.options.some((o) => o.id === 'buff')).toBe(true);
    const s2 = apply(s1, { type: 'CHOOSE', choiceId: s1.pendingChoice!.id, selectedIds: ['buff'] });
    const updated = s2.units.find((u) => u.uid === riven.uid)!;
    expect(updated.buffs).toBe(1);
    expect(updated.usedModesThisTurn).toContain('buff');
  });

  it('Zed, Without a Sound activated ability swaps locations with a friendly Shadow Clone', () => {
    const s0 = createGame({
      seed: 24,
      p0DeckId: 'zed-shadow-clones',
      p1DeckId: 'jinx-zaun-rush',
      firstPlayer: 0,
      skipMulligan: true,
    });
    s0.players[0].runes = [
      { uid: 'rc1', cardId: 'ogn-166-298', domain: 'Chaos', exhausted: false },
      { uid: 'rc2', cardId: 'ogn-166-298', domain: 'Chaos', exhausted: false },
    ];
    const zed = deployUnitFromCard(s0, 0, { uid: 'u-zed', cardId: 'ven-112-166', owner: 0, controller: 0 }, 'bf-0', false);
    const clone = deployUnitFromCard(s0, 0, { uid: 'u-clone', cardId: 'tok-shadow-clone', owner: 0, controller: 0 }, 'base-0', false);
    expect(legalActions(s0).some((a) => a.type === 'ACTIVATE_UNIT' && a.unitUid === zed.uid)).toBe(true);
    const s1 = apply(s0, { type: 'ACTIVATE_UNIT', unitUid: zed.uid });
    expect(s1.pendingChoice?.sourceCardId).toBe('ven-112-166');
    const s2 = apply(s1, { type: 'CHOOSE', choiceId: s1.pendingChoice!.id, selectedIds: [clone.uid] });
    expect(s2.units.find((u) => u.uid === zed.uid)!.location).toBe('base-0');
    expect(s2.units.find((u) => u.uid === clone.uid)!.location).toBe('bf-0');
  });

  it('Bandle Scouts Academy plays a Gold token when hiding there & Gardens of Becoming exhausts units for XP', () => {
    const s0 = createGame({
      seed: 25,
      p0DeckId: 'teemo-bandle-ambush',
      p1DeckId: 'jinx-zaun-rush',
      firstPlayer: 0,
      skipMulligan: true,
    });
    s0.battlefields[0].cardId = 'rad-157-167';
    s0.battlefields[0].controller = 0;
    s0.battlefields[1].cardId = 'unl-213-219';
    s0.battlefields[1].controller = 0;
    s0.players[0].hand.push({ uid: 'h-card', cardId: 'ogn-097-298', owner: 0, controller: 0 });
    const ally = deployUnitFromCard(s0, 0, { uid: 'u-gard', cardId: 'ogn-052-298', owner: 0, controller: 0 }, 'bf-1', true);

    const s1 = apply(s0, { type: 'HIDE_CARD', sourceZone: 'hand', cardUid: 'h-card', battlefieldIndex: 0 });
    expect(s1.players[0].gear.some((g) => g.cardId === 'tok-gold' && g.exhausted)).toBe(true);

    expect(legalActions(s1).some((a) => a.type === 'ACTIVATE_UNIT' && a.unitUid === ally.uid)).toBe(true);
    const s2 = apply(s1, { type: 'ACTIVATE_UNIT', unitUid: ally.uid });
    expect(s2.players[0].xp).toBe(1);
    expect(s2.units.find((u) => u.uid === ally.uid)!.exhausted).toBe(true);
  });

  it('Moonfall & Shadow Dash cannot be cast with no friendly units on a Battlefield, and pull enemies TO your occupied Battlefield', () => {
    const s0 = createGame({
      seed: 26,
      p0DeckId: 'jinx-zaun-rush',
      p1DeckId: 'viktor-arcane-swarm',
      firstPlayer: 0,
      skipMulligan: true,
    });
    s0.players[0].runes = [
      { uid: 'rm1', cardId: 'ogn-089-298', domain: 'Mind', exhausted: false },
      { uid: 'rm2', cardId: 'ogn-089-298', domain: 'Mind', exhausted: false },
      { uid: 'rm3', cardId: 'ogn-089-298', domain: 'Mind', exhausted: false },
      { uid: 'rc1', cardId: 'ogn-166-298', domain: 'Chaos', exhausted: false },
      { uid: 'rc2', cardId: 'ogn-166-298', domain: 'Chaos', exhausted: false },
    ];
    s0.players[0].hand = [
      { uid: 'sp-moon', cardId: 'unl-198-219', owner: 0, controller: 0 },
      { uid: 'sp-dash', cardId: 'ven-148-166', owner: 0, controller: 0 },
    ];
    // Opponent has Vi on BF II, P0 has NO units on any battlefield -> NEITHER Moonfall nor Shadow Dash may be played!
    const foeVi = deployUnitFromCard(s0, 1, { uid: 'foe-vi', cardId: 'ogn-036-298', owner: 1, controller: 1 }, 'bf-1', false);
    const actsNoBf = legalActions(s0);
    expect(actsNoBf.some((a) => a.type === 'PLAY_CARD' && a.cardUid === 'sp-moon')).toBe(false);
    expect(actsNoBf.some((a) => a.type === 'PLAY_CARD' && a.cardUid === 'sp-dash')).toBe(false);

    // Put a friendly unit on BF I -> now Moonfall IS legal, pulls Vi from BF II TO BF I (where P0 has units), and gives Vi -2 Might!
    deployUnitFromCard(s0, 0, { uid: 'my-bf0', cardId: 'ogn-052-298', owner: 0, controller: 0 }, 'bf-0', false);
    expect(legalActions(s0).some((a) => a.type === 'PLAY_CARD' && a.cardUid === 'sp-moon')).toBe(true);
    const s1 = apply(s0, { type: 'PLAY_CARD', sourceZone: 'hand', cardUid: 'sp-moon' });
    expect(s1.pendingChoice?.sourceCardId).toBe('unl-198-219');
    const s2 = apply(s1, { type: 'CHOOSE', choiceId: s1.pendingChoice!.id, selectedIds: [foeVi.uid] });
    const movedVi = s2.units.find((u) => u.uid === foeVi.uid)!;
    expect(movedVi.location).toBe('bf-0');
    expect(movedVi.tempMightTurn).toBe(-2);
  });

  it('every one of the 12 Origins decks creates cleanly and produces legal opening actions', () => {
    for (let i = 0; i < DECKS.length; i++) {
      const s = createGame({
        seed: 1000 + i,
        p0DeckId: DECKS[i].id,
        p1DeckId: DECKS[(i + 1) % DECKS.length].id,
        firstPlayer: 0,
        skipMulligan: true,
      });
      expect(legalActions(s).length).toBeGreaterThan(0);
    }
  });
});
