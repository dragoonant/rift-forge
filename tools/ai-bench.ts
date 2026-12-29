#!/usr/bin/env tsx
/**
 * Mirrored AI Ladder Benchmark for Rift Forge (KB card-games.md §4)
 * Tests mirrored seat pairings across all 12 Origins Champion Legend decks:
 * - Normal vs Random
 * - Hard vs Easy
 * - Hard vs Normal
 */
import { DECKS } from '../src/data/decks.ts';
import { activeSeat, apply, createGame, legalActions } from '../src/engine/index.ts';
import { chooseAiAction } from '../src/ai/decider.ts';
import type { Action, AiDifficulty, GameState, Seat } from '../src/engine/types.ts';

type BotKind = AiDifficulty | 'random';

function pickBot(state: GameState, seat: Seat, kind: BotKind, step: number): Action {
  if (kind === 'random') {
    const acts = legalActions(state).filter((a) => a.type !== 'TAP_RUNE' && a.type !== 'RECYCLE_RUNE');
    if (acts.length === 0) return legalActions(state)[0];
    return acts[(state.seed + step * 13) % acts.length];
  }
  return chooseAiAction(state, seat, kind);
}

function runSeries(aKind: BotKind, bKind: BotKind, pairs = 6): { winsA: number; winsB: number; capped: number } {
  let winsA = 0;
  let winsB = 0;
  let capped = 0;

  for (let p = 0; p < pairs; p++) {
    const d0 = DECKS[(p * 2) % DECKS.length];
    const d1 = DECKS[(p * 2 + 1) % DECKS.length];
    for (const swap of [false, true]) {
      let state = createGame({
        seed: 8000 + p * 97 + (swap ? 1 : 0),
        p0DeckId: swap ? d1.id : d0.id,
        p1DeckId: swap ? d0.id : d1.id,
        firstPlayer: swap ? 1 : 0,
      });
      const seatA: Seat = swap ? 1 : 0;
      let steps = 0;
      while (state.winner === null && steps < 380) {
        const seat = activeSeat(state);
        const kind = seat === seatA ? aKind : bKind;
        state = apply(state, pickBot(state, seat, kind, steps));
        steps++;
      }
      if (state.winner === null) capped++;
      else if (state.winner === seatA) winsA++;
      else winsB++;
    }
  }
  return { winsA, winsB, capped };
}

const r1 = runSeries('normal', 'random', 6);
const r2 = runSeries('hard', 'easy', 6);
const r3 = runSeries('hard', 'normal', 6);

const fmt = (label: string, r: { winsA: number; winsB: number; capped: number }) => {
  const dec = r.winsA + r.winsB;
  const pct = dec > 0 ? ((r.winsA / dec) * 100).toFixed(1) : '0.0';
  return `${label}: ${r.winsA}W-${r.winsB}L (${pct}%), ${r.capped} capped`;
};

console.log(fmt('Normal vs Random', r1));
console.log(fmt('Hard vs Easy    ', r2));
console.log(fmt('Hard vs Normal  ', r3));
