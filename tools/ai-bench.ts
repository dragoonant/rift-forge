#!/usr/bin/env tsx
/**
 * Mirrored AI Ladder & Behavioral Telemetry Benchmark for Rift Forge (KB card-games.md §4)
 * Tests mirrored seat pairings across all 12 Origins Champion Legend decks + holdout seeds,
 * measuring win rate, capped games, empty-turn rate, wasted ephemeral Vi/Sett pumps, and Legion rate.
 */
import { DECKS } from '../src/data/decks.ts';
import { activeSeat, apply, createGame, isLegionActive, legalActions } from '../src/engine/index.ts';
import { chooseAiAction } from '../src/ai/decider.ts';
import type { Action, AiDifficulty, GameState, Seat } from '../src/engine/types.ts';

type BotKind = AiDifficulty | 'random';

const LEGION_PAYOFF_IDS = new Set([
  'ogn-012-298',
  'ogn-218-298',
  'ogn-217-298',
  'ogn-016-298',
  'ogn-243-298',
  'ogn-254-298',
]);

interface Telemetry {
  winsA: number;
  winsB: number;
  capped: number;
  aTurns: number;
  aEmptyTurns: number;
  aWastedPumps: number;
  aLegionActivePlays: number;
  aLegionTotalPlays: number;
}

function pickBot(state: GameState, seat: Seat, kind: BotKind, step: number): Action {
  if (kind === 'random') {
    const acts = legalActions(state).filter((a) => a.type !== 'TAP_RUNE' && a.type !== 'RECYCLE_RUNE');
    if (acts.length === 0) return legalActions(state)[0];
    return acts[(state.seed + step * 13) % acts.length];
  }
  return chooseAiAction(state, seat, kind);
}

function runSeries(aKind: BotKind, bKind: BotKind, pairs = 6, seedBase = 8000): Telemetry {
  const t: Telemetry = {
    winsA: 0,
    winsB: 0,
    capped: 0,
    aTurns: 0,
    aEmptyTurns: 0,
    aWastedPumps: 0,
    aLegionActivePlays: 0,
    aLegionTotalPlays: 0,
  };

  for (let p = 0; p < pairs; p++) {
    const d0 = DECKS[(p * 2) % DECKS.length];
    const d1 = DECKS[(p * 2 + 1) % DECKS.length];
    // True mirror: keep the exact same matchup & seed, swap which bot pilots Seat 0 (d0, 1st) vs Seat 1 (d1, 2nd)
    // so BOTH bots pilot ALL 12 decks and BOTH turn orders equally!
    for (const seatA of [0, 1] as Seat[]) {
      let state = createGame({
        seed: seedBase + p * 97,
        p0DeckId: d0.id,
        p1DeckId: d1.id,
        firstPlayer: 0,
      });
      let steps = 0;
      let lastTrackedTurn = -1;
      let aDidActThisTurn = false;
      let aHadNonPassThisTurn = false;
      const pumpedUnitUidsThisTurn = new Set<string>();
      const attackedUnitUidsThisTurn = new Set<string>();

      while (state.winner === null && steps < 380) {
        const seat = activeSeat(state);
        const kind = seat === seatA ? aKind : bKind;

        // Track turn boundaries for Seat A behavioral telemetry
        if (state.phase === 'MAIN' && state.turnPlayer === seatA && state.turn !== lastTrackedTurn) {
          if (lastTrackedTurn !== -1) {
            t.aTurns++;
            if (aHadNonPassThisTurn && !aDidActThisTurn) t.aEmptyTurns++;
            for (const uid of pumpedUnitUidsThisTurn) {
              if (!attackedUnitUidsThisTurn.has(uid)) t.aWastedPumps++;
            }
          }
          lastTrackedTurn = state.turn;
          aDidActThisTurn = false;
          aHadNonPassThisTurn = false;
          pumpedUnitUidsThisTurn.clear();
          attackedUnitUidsThisTurn.clear();
        }

        if (seat === seatA && state.phase === 'MAIN' && !state.showdown && !state.pendingChoice) {
          const leg = legalActions(state).filter(
            (a) => a.type !== 'TAP_RUNE' && a.type !== 'RECYCLE_RUNE' && a.type !== 'END_TURN'
          );
          if (leg.length > 0) aHadNonPassThisTurn = true;
        }

        const act = pickBot(state, seat, kind, steps);

        if (seat === seatA) {
          if (act.type === 'PLAY_CARD' || act.type === 'MOVE_UNITS' || act.type === 'HIDE_CARD') {
            aDidActThisTurn = true;
          }
          if (act.type === 'PLAY_CARD') {
            const pState = state.players[seatA];
            const cid =
              act.sourceZone === 'hand'
                ? pState.hand.find((c) => c.uid === act.cardUid)?.cardId
                : act.sourceZone === 'champion'
                  ? pState.championZone?.cardId
                  : undefined;
            if (cid && LEGION_PAYOFF_IDS.has(cid)) {
              t.aLegionTotalPlays++;
              if (isLegionActive(state, seatA)) t.aLegionActivePlays++;
            }
          }
          if (act.type === 'ACTIVATE_UNIT') {
            const u = state.units.find((x) => x.uid === act.unitUid);
            if (u && (u.cardId === 'ogn-036-298' || u.cardId === 'ogn-164a-298')) {
              if (u.exhausted) t.aWastedPumps++;
              else pumpedUnitUidsThisTurn.add(u.uid);
            }
          }
          if (act.type === 'MOVE_UNITS' && (act.destination === 'bf-0' || act.destination === 'bf-1')) {
            for (const uid of act.unitUids) attackedUnitUidsThisTurn.add(uid);
          }
        }

        state = apply(state, act);
        steps++;
      }

      if (lastTrackedTurn !== -1) {
        t.aTurns++;
        if (aHadNonPassThisTurn && !aDidActThisTurn) t.aEmptyTurns++;
        for (const uid of pumpedUnitUidsThisTurn) {
          if (!attackedUnitUidsThisTurn.has(uid)) t.aWastedPumps++;
        }
      }

      if (state.winner === null) t.capped++;
      else if (state.winner === seatA) t.winsA++;
      else t.winsB++;
    }
  }
  return t;
}

const r1 = runSeries('normal', 'random', 6, 8000);
const r2 = runSeries('hard', 'easy', 6, 8000);
const r3 = runSeries('hard', 'normal', 6, 8000);
const r4 = runSeries('hard', 'normal', 6, 95000); // Fresh holdout seeds (KB card-games.md §4)

const fmt = (label: string, r: Telemetry) => {
  const dec = r.winsA + r.winsB;
  const pct = dec > 0 ? ((r.winsA / dec) * 100).toFixed(1) : '0.0';
  const emptyPct = r.aTurns > 0 ? ((r.aEmptyTurns / r.aTurns) * 100).toFixed(1) : '0.0';
  const legionStr =
    r.aLegionTotalPlays > 0
      ? `${r.aLegionActivePlays}/${r.aLegionTotalPlays} (${((r.aLegionActivePlays / r.aLegionTotalPlays) * 100).toFixed(0)}%)`
      : 'n/a';
  return `${label}: ${r.winsA}W-${r.winsB}L (${pct}%), ${r.capped} capped | empty=${emptyPct}% | wastedPumps=${r.aWastedPumps} | legion=${legionStr}`;
};

console.log(fmt('Normal vs Random         ', r1));
console.log(fmt('Hard vs Easy             ', r2));
console.log(fmt('Hard vs Normal (main)    ', r3));
console.log(fmt('Hard vs Normal (holdout) ', r4));
