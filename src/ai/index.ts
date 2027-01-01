import { legalActions } from '../engine/engine.ts';
import type { Action, AiDifficulty, GameState, Seat } from '../engine/types.ts';
import { chooseAiAction } from './decider.ts';
import type { AiWorkerResponse } from './worker.ts';

export { chooseAiAction, evaluateState } from './decider.ts';

interface PendingAiReq {
  state: GameState;
  seat: Seat;
  difficulty: AiDifficulty;
  resolve: (act: Action) => void;
}

let workerInstance: Worker | null = null;
let workerFailed = false;
let reqCounter = 1;
const pending = new Map<number, PendingAiReq>();

function safeSyncChoose(state: GameState, seat: Seat, difficulty: AiDifficulty): Action {
  try {
    return chooseAiAction(state, seat, difficulty);
  } catch {
    const acts = legalActions(state);
    return (
      acts.find((a) => a.type === 'PASS_PRIORITY' || a.type === 'END_TURN') ??
      acts[0] ??
      { type: 'END_TURN' }
    );
  }
}

function flushPendingSynchronously(): void {
  const entries = Array.from(pending.entries());
  pending.clear();
  for (const [, req] of entries) {
    req.resolve(safeSyncChoose(req.state, req.seat, req.difficulty));
  }
}

function ensureWorker(): Worker | null {
  if (workerFailed || typeof Worker === 'undefined') return null;
  if (!workerInstance) {
    try {
      workerInstance = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
      workerInstance.onmessage = (ev: MessageEvent<AiWorkerResponse>) => {
        const req = pending.get(ev.data.reqId);
        if (req) {
          pending.delete(ev.data.reqId);
          req.resolve(ev.data.action);
        }
      };
      workerInstance.onerror = () => {
        workerFailed = true;
        workerInstance?.terminate();
        workerInstance = null;
        flushPendingSynchronously();
      };
      workerInstance.onmessageerror = () => {
        workerFailed = true;
        workerInstance?.terminate();
        workerInstance = null;
        flushPendingSynchronously();
      };
    } catch {
      workerFailed = true;
      workerInstance = null;
      return null;
    }
  }
  return workerInstance;
}

export function requestAiAction(state: GameState, seat: Seat, difficulty: AiDifficulty): Promise<Action> {
  const w = ensureWorker();
  if (!w) {
    return Promise.resolve(safeSyncChoose(state, seat, difficulty));
  }
  const reqId = reqCounter++;
  return new Promise((resolve) => {
    pending.set(reqId, { state, seat, difficulty, resolve });
    try {
      w.postMessage({ reqId, state, seat, difficulty });
    } catch {
      pending.delete(reqId);
      workerFailed = true;
      workerInstance?.terminate();
      workerInstance = null;
      resolve(safeSyncChoose(state, seat, difficulty));
    }
  });
}
