// Web Worker wrapper for non-blocking AI decisions
import { legalActions } from '../engine/engine.ts';
import type { Action, AiDifficulty, GameState, Seat } from '../engine/types.ts';
import { chooseAiAction } from './decider.ts';

export interface AiWorkerRequest {
  reqId: number;
  state: GameState;
  seat: Seat;
  difficulty: AiDifficulty;
}

export interface AiWorkerResponse {
  reqId: number;
  action: Action;
}

self.onmessage = (ev: MessageEvent<AiWorkerRequest>) => {
  const { reqId, state, seat, difficulty } = ev.data;
  let action: Action;
  try {
    action = chooseAiAction(state, seat, difficulty);
  } catch {
    const acts = legalActions(state);
    action =
      acts.find((a) => a.type === 'PASS_PRIORITY' || a.type === 'END_TURN') ??
      acts[0] ??
      { type: 'END_TURN' };
  }
  const res: AiWorkerResponse = { reqId, action };
  self.postMessage(res);
};
