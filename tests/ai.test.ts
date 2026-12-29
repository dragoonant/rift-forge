import { describe, expect, it } from 'vitest';
import { chooseAiAction } from '../src/ai/decider.ts';
import { createGame, deployUnitFromCard } from '../src/engine/index.ts';

describe('Tactical AI Decision Tests', () => {
  it('pushes a ready unit to Conquer an empty Battlefield instead of ending turn', () => {
    const s0 = createGame({
      seed: 42,
      p0DeckId: 'darius-noxian-legion',
      p1DeckId: 'ahri-spirit-control',
      firstPlayer: 1,
      skipMulligan: true,
      fixedBattlefields: ['ogn-275-298', 'ogn-280-298'],
    });
    // Give AI (seat 1) a ready 5M unit in Base and no cards in hand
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
    // P0 guards BOTH battlefields with 5M Darius
    deployUnitFromCard(s0, 0, { uid: 'g0', cardId: 'ogn-027-298', owner: 0, controller: 0 }, 'bf-0', false);
    deployUnitFromCard(s0, 0, { uid: 'g1', cardId: 'ogn-027-298', owner: 0, controller: 0 }, 'bf-1', false);
    s0.battlefields[0].controller = 0;
    s0.battlefields[1].controller = 0;
    // AI only has a 2M unit in base
    deployUnitFromCard(s0, 1, { uid: 'w1', cardId: 'ogn-010-298', owner: 1, controller: 1 }, 'base-1', true);

    const act = chooseAiAction(s0, 1, 'hard');
    expect(act.type).toBe('END_TURN');
  });
});
