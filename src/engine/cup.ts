// 3-Round Rift Championship Cup Bracket (PLAN D7)
import { DECKS } from '../data/decks.ts';
import type { AiDifficulty, CupState, DeckPreset, Seat } from './types.ts';

const ROUND_DIFFICULTIES: AiDifficulty[] = ['easy', 'normal', 'hard'];

export function createCup(playerDeckId: string, seed: number, playerCustom?: DeckPreset): CupState {
  const pool = DECKS.filter((d) => d.id !== playerDeckId);
  // Deterministic 3-opponent selection from seed
  let s = (seed ^ 0x9e3779b9) >>> 0;
  const pickNext = (): number => {
    s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x297a2d39) >>> 0;
    return s;
  };
  const chosen: string[] = [];
  const remaining = [...pool];
  for (let i = 0; i < 3; i++) {
    const idx = pickNext() % remaining.length;
    const [d] = remaining.splice(idx, 1);
    chosen.push(d.id);
  }

  return {
    version: 1,
    playerDeckId,
    ...(playerCustom ? { playerCustom } : {}),
    currentRound: 0,
    rounds: chosen.map((oppId, i) => ({
      round: i + 1,
      opponentDeckId: oppId,
      difficulty: ROUND_DIFFICULTIES[i],
      winner: null,
      seed: (seed + (i + 1) * 7919) >>> 0,
    })),
    champion: false,
    eliminated: false,
  };
}

export function recordCupResult(cup: CupState, winner: Seat): CupState {
  const next: CupState = JSON.parse(JSON.stringify(cup));
  const cur = next.rounds[next.currentRound];
  if (!cur) return next;
  cur.winner = winner;
  if (winner === 0) {
    if (next.currentRound >= next.rounds.length - 1) {
      next.champion = true;
    } else {
      next.currentRound += 1;
    }
  } else {
    next.eliminated = true;
  }
  return next;
}
