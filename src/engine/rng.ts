// Deterministic PRNG (Mulberry32) & plain-JSON state helpers
import type { GameState } from './types.ts';

export function nextRand(state: GameState): number {
  let t = (state.rngState + 0x6d2b79f5) | 0;
  state.rngState = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randInt(state: GameState, maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  return Math.floor(nextRand(state) * maxExclusive);
}

export function shuffleInPlace<T>(state: GameState, arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randInt(state, i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function allocUid(state: GameState, prefix: string): string {
  const id = state.nextUid++;
  return `${prefix}-${id}`;
}

export function cloneState(state: GameState): GameState {
  return JSON.parse(JSON.stringify(state)) as GameState;
}
