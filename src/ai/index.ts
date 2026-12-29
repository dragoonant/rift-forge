import { chooseAiAction } from './decider.ts';
import type { Action, AiDifficulty, GameState, Seat } from '../engine/types.ts';
import type { AiWorkerResponse } from './worker.ts';

export { chooseAiAction, evaluateState } from './decider.ts';

let workerInstance: Worker | null = null;
let reqCounter = 1;
const pending = new Map<number, (act: Action) => void>();

function ensureWorker(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  if (!workerInstance) {
    workerInstance = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    workerInstance.onmessage = (ev: MessageEvent<AiWorkerResponse>) => {
      const cb = pending.get(ev.data.reqId);
      if (cb) {
        pending.delete(ev.data.reqId);
        cb(ev.data.action);
      }
    };
  }
  return workerInstance;
}

export function requestAiAction(state: GameState, seat: Seat, difficulty: AiDifficulty): Promise<Action> {
  const w = ensureWorker();
  if (!w) {
    return Promise.resolve(chooseAiAction(state, seat, difficulty));
  }
  const reqId = reqCounter++;
  return new Promise((resolve) => {
    pending.set(reqId, resolve);
    w.postMessage({ reqId, state, seat, difficulty });
  });
}
