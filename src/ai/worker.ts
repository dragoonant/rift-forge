// Web Worker wrapper for non-blocking AI decisions
import { chooseAiAction } from './decider.ts';
import type { Action, AiDifficulty, GameState, Seat } from '../engine/types.ts';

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
  const action = chooseAiAction(state, seat, difficulty);
  const res: AiWorkerResponse = { reqId, action };
  self.postMessage(res);
};
