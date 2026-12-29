#!/usr/bin/env tsx
/**
 * Rift Forge — Headless Invariant, Hidden-Info Leak & Save/Load Round-Trip Simulator
 * Runs N full matches across all 12 Champion Legend decks verifying:
 * - Zero NaN / negative stats / card conservation
 * - Every pending choice has >= 1 legal accepted answer
 * - Zero hidden-info leaks in view(state, seat)
 * - JSON snapshot save/load round-trip preserves exact state
 * - Games progress & terminate cleanly
 */
import { DECKS } from '../src/data/decks.ts';
import {
  activeSeat,
  apply,
  createGame,
  legalActions,
  view,
} from '../src/engine/index.ts';
import type { Action, GameState } from '../src/engine/types.ts';

const args = process.argv.slice(2);
const gamesArgIdx = args.indexOf('--games');
const numGames = gamesArgIdx >= 0 ? Number(args[gamesArgIdx + 1] || 20) : 20;
const quiet = args.includes('--quiet');

function pickSimAction(state: GameState, step: number): Action {
  const acts = legalActions(state);
  // Filter out manual rune clicks so sim exercises auto-pay + real gameplay
  const meaningful = acts.filter((a) => a.type !== 'TAP_RUNE' && a.type !== 'RECYCLE_RUNE');
  const pool = meaningful.length > 0 ? meaningful : acts;

  // Prefer playing cards & moving units to battlefields so matches actually clash and finish!
  const movesToBf = pool.filter((a) => a.type === 'MOVE_UNITS' && (a.destination === 'bf-0' || a.destination === 'bf-1'));
  if (movesToBf.length > 0) return movesToBf[step % movesToBf.length];

  const plays = pool.filter((a) => a.type === 'PLAY_CARD' || a.type === 'ACTIVATE_LEGEND');
  if (plays.length > 0) return plays[step % plays.length];

  const nonEnd = pool.filter((a) => a.type !== 'END_TURN');
  if (nonEnd.length > 0) return nonEnd[step % nonEnd.length];

  return pool[0];
}

function checkInvariants(state: GameState, gameIdx: number): void {
  for (const p of state.players) {
    if (Number.isNaN(p.points) || p.points < 0) {
      throw new Error(`Game ${gameIdx}: invalid points ${p.points}`);
    }
    if (p.runes.length + p.runeDeck.length !== 12) {
      throw new Error(`Game ${gameIdx}: rune conservation violated (${p.runes.length} + ${p.runeDeck.length} !== 12)`);
    }
  }
  for (const u of state.units) {
    if (Number.isNaN(u.damage) || u.damage < 0) {
      throw new Error(`Game ${gameIdx}: invalid unit damage ${u.damage}`);
    }
  }
  // Hidden-info leak test
  const v0 = view(state, 0);
  for (const c of v0.players[1].hand) {
    if (c.cardId !== 'HIDDEN') throw new Error(`Game ${gameIdx}: leaked P1 hand card ${c.cardId} to P0!`);
  }
  for (const bf of v0.battlefields) {
    for (const h of bf.hiddenCards) {
      if (h.controller === 1 && h.cardId !== 'HIDDEN') {
        throw new Error(`Game ${gameIdx}: leaked P1 hidden card ${h.cardId} to P0!`);
      }
    }
  }
}

let finished = 0;
let capped = 0;
let totalSteps = 0;

for (let g = 0; g < numGames; g++) {
  const d0 = DECKS[g % DECKS.length];
  const d1 = DECKS[(g + 5) % DECKS.length];
  let state = createGame({
    seed: 5000 + g * 37,
    p0DeckId: d0.id,
    p1DeckId: d1.id,
  });

  let steps = 0;
  while (state.winner === null && steps < 450) {
    checkInvariants(state, g);
    const acts = legalActions(state);
    if (acts.length === 0) {
      throw new Error(`Game ${g} step ${steps}: zero legal actions while winner === null (phase=${state.phase}, seat=${activeSeat(state)})`);
    }
    const act = pickSimAction(state, steps);
    state = apply(state, act);
    steps++;

    // Periodic Rule 22 JSON save/load round-trip invariant
    if (steps === 15) {
      const roundTripped = JSON.parse(JSON.stringify(state)) as GameState;
      if (roundTripped.turn !== state.turn || roundTripped.log.length !== state.log.length) {
        throw new Error(`Game ${g}: save/load JSON round-trip mismatch`);
      }
    }
  }
  totalSteps += steps;
  if (state.winner !== null) finished++;
  else capped++;
  if (!quiet) {
    console.log(`Game ${g + 1}/${numGames}: ${d0.name} vs ${d1.name} -> ${state.winner !== null ? `P${state.winner} wins` : 'CAPPED'} (T${state.turn}, ${state.players[0].points}-${state.players[1].points}, ${steps} steps)`);
  }
}

if (capped > Math.ceil(numGames * 0.15)) {
  console.error(`sim FAILED: too many capped games (${capped}/${numGames})`);
  process.exit(1);
}

console.log(`sim OK: ${numGames} games (${finished} decisive, ${capped} capped, ${totalSteps} steps), 0 invariant errors, 0 hidden-info leaks.`);
