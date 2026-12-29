import { describe, expect, it } from 'vitest';
import { DECKS } from '../src/data/decks.ts';
import {
  apply,
  createGame,
  deployUnitFromCard,
  HANDLED_CARD_IDS,
  legalActions,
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

  it('Volibear Legend (Relentless Storm) channels 1 exhausted rune when playing a Mighty (5+) unit', () => {
    const s0 = createGame({ seed: 13, p0DeckId: 'volibear-storm-titans', p1DeckId: 'jinx-zaun-rush', firstPlayer: 0, skipMulligan: true });
    const runesBefore = s0.players[0].runes.length;
    deployUnitFromCard(s0, 0, { uid: 'v1', cardId: 'ogn-001-298', owner: 0, controller: 0 }, 'base-0', false); // Blazing Scorcher 5M
    expect(s0.players[0].legendExhausted).toBe(true);
    expect(s0.players[0].runes.length).toBe(runesBefore + 1);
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
    const s2 = apply(s1, { type: 'CHOOSE', choiceId: s1.pendingChoice!.id, selectedIds: [sett.uid] });
    const saved = s2.units.find((u) => u.uid === sett.uid);
    expect(saved).toBeDefined();
    expect(saved!.location).toBe('base-0');
    expect(saved!.buffs).toBe(0);
    expect(s2.players[0].legendExhausted).toBe(true);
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
