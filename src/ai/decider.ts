// Rift Forge — Tactical AI Ladder (Easy / Normal / Hard)
// Follows KB card-games.md §4: scores candidates against do-nothing baseline,
// understands Riftbound Conquer/Hold, 8th-Point rule, Rune recycling cost,
// Showdown Action/Reaction timing, multi-unit Battlefield pushes, and Combat Forecast!
import { CARDS } from '../data/cards.ts';
import {
  activeSeat,
  apply,
  bfLoc,
  isBattlefieldLoc,
  legalActions,
  opponentOf,
  previewCombat,
  queryUnitMight,
  unitsAt,
  view,
} from '../engine/index.ts';
import type { Action, AiDifficulty, GameState, Seat } from '../engine/types.ts';

function deterministicHash(seed: number, step: number): number {
  let h = (seed ^ Math.imul(step + 1, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Rich tactical state evaluator for `seat` from visible information only (view-safe!).
 */
export function evaluateState(state: GameState, seat: Seat): number {
  if (state.winner === seat) return 100_000;
  if (state.winner !== null) return -100_000;

  const opp = opponentOf(seat);
  const me = state.players[seat];
  const foe = state.players[opp];

  let score = 0;

  // 1. Victory Points (exponentially more urgent near Victory Score!)
  score += me.points * 260;
  score -= foe.points * 275;
  if (me.points >= state.victoryScore - 1) score += 220;
  if (foe.points >= state.victoryScore - 1) score -= 320;

  // 2. Battlefield Control (Holds score at start of your next turn!)
  for (const bf of state.battlefields) {
    const loc = bfLoc(bf.index);
    const myHere = unitsAt(state, loc, seat);
    const foeHere = unitsAt(state, loc, opp);
    if (bf.controller === seat) {
      score += 135;
      if (me.points >= state.victoryScore - 1) score += 260; // Holding wins the game!
    } else if (bf.controller === opp) {
      score -= 145;
      if (foe.points >= state.victoryScore - 1) score -= 380; // Must contest enemy Hold-for-win!
    }
    if (myHere.length > 0 && foeHere.length === 0) score += 30;
    if (foeHere.length > 0 && myHere.length === 0) score -= 35;
  }

  // 3. Board presence & Might (prefer strong units on Battlefields, ready units, buffs, Tanks)
  for (const u of state.units) {
    const m = queryUnitMight(state, u);
    const onBf = isBattlefieldLoc(u.location);
    let val = m * 16 + 18 + u.buffs * 14 + (onBf ? 16 : 0) + (!u.exhausted ? 8 : 0);
    if (u.stunned) val -= m * 8;
    if (u.controller === seat) score += val;
    else score -= val * 1.06;
  }

  // 4. Resources & Tempo (Runes on board, Gear, Card Advantage, Champion Zone)
  score += me.runes.length * 22 - foe.runes.length * 20;
  score += me.runes.filter((r) => !r.exhausted).length * 4;
  score += me.gear.length * 24 - foe.gear.length * 24;
  score += Math.min(me.hand.length, 7) * 18 - Math.min(foe.hand.length, 7) * 16;
  if (me.championZone) score += 22;
  if (foe.championZone) score -= 22;

  return score;
}

/**
 * Filter redundant manual rune actions — auto-pay handles all optimal Energy+Power payments cleanly.
 */
function candidateActions(state: GameState): Action[] {
  const all = legalActions(state);
  const filtered = all.filter((a) => a.type !== 'TAP_RUNE' && a.type !== 'RECYCLE_RUNE');
  return filtered.length > 0 ? filtered : all;
}

/**
 * Smart Mulligan heuristic: keep low-curve units/ramp (Energy <= 4), mulligan expensive 6+ cards.
 */
function chooseMulligan(state: GameState, seat: Seat, diff: AiDifficulty): Action {
  const hand = state.players[seat].hand;
  if (diff === 'easy') {
    const high = hand.filter((c) => CARDS[c.cardId].energy >= 6).slice(0, 1);
    return { type: 'MULLIGAN_SUBMIT', cardUids: high.map((c) => c.uid) };
  }
  const scored = hand.map((c) => {
    const d = CARDS[c.cardId];
    let badness = 0;
    if (d.energy >= 6) badness += 40;
    else if (d.energy === 5) badness += 15;
    if (d.cardType === 'Spell' && d.energy >= 4) badness += 18;
    if (d.cardType === 'Unit' && d.energy <= 3) badness -= 30;
    if (d.id === 'ogn-134-298' || d.id === 'ogn-138-298') badness -= 25; // Mobilize / Catalyst
    return { uid: c.uid, badness };
  });
  const toMull = scored.filter((x) => x.badness > 10).sort((a, b) => b.badness - a.badness).slice(0, 2);
  return { type: 'MULLIGAN_SUBMIT', cardUids: toMull.map((x) => x.uid) };
}

/**
 * Quick heuristic pre-scoring to prune and rank candidates accurately.
 */
function quickActionBonus(state: GameState, seat: Seat, act: Action): number {
  const opp = opponentOf(seat);
  const me = state.players[seat];

  if (act.type === 'MOVE_UNITS') {
    const dest = act.destination;
    if (dest === 'bf-0' || dest === 'bf-1') {
      const bfIdx = dest === 'bf-0' ? 0 : 1;
      const bf = state.battlefields[bfIdx];
      const movers = act.unitUids
        .map((uid) => state.units.find((u) => u.uid === uid))
        .filter((x): x is NonNullable<typeof x> => Boolean(x));
      if (movers.length === 0) return -50;
      const foesHere = unitsAt(state, dest, opp);

      // Empty battlefield we don't control: free Conquer! (Huge value unless already scored & controlled)
      if (foesHere.length === 0) {
        if (bf.controller !== seat) {
          // Prefer moving 1 unit (not whole squad) to take an empty battlefield!
          const squadPenalty = movers.length > 1 ? -65 * (movers.length - 1) : 0;
          return 240 + squadPenalty;
        }
        return -40; // Already control empty battlefield
      }

      // Contested battlefield: check Combat Forecast!
      const fc = previewCombat(state, movers, bfIdx);
      if (fc.outcome === 'attacker_wins') {
        let bonus = 260;
        if (fc.willConquer) bonus += 140;
        if (me.points >= state.victoryScore - 1 && !fc.isFinalPointRestricted) bonus += 600;
        return bonus;
      }
      if (fc.outcome === 'mutual_wipe') {
        // Worth trading if enemy threatens Hold-for-win or enemy loses more Might!
        const myLost = fc.attackers.reduce((s, a) => s + (a.willDie ? a.baseMight : 0), 0);
        const foeLost = fc.defenders.reduce((s, d) => s + (d.willDie ? d.baseMight : 0), 0);
        const stopWin = state.players[opp].points >= state.victoryScore - 1 && bf.controller === opp ? 300 : 0;
        return (foeLost - myLost) * 28 + stopWin;
      }
      if (fc.outcome === 'defender_wins') {
        return -240; // Never suicide into stronger defenders!
      }
      return -90; // Stalemate recall wastes unit exhaust
    }
    // Retreating to base is rarely desirable unless leaving a doomed spot
    return -120;
  }

  if (act.type === 'PLAY_CARD') {
    let cardId = '';
    if (act.sourceZone === 'hand') cardId = me.hand.find((c) => c.uid === act.cardUid)?.cardId ?? '';
    else if (act.sourceZone === 'champion') cardId = me.championZone?.cardId ?? '';
    else if (act.sourceZone === 'hidden' && act.battlefieldIndex !== undefined) {
      cardId = state.battlefields[act.battlefieldIndex].hiddenCards.find((h) => h.uid === act.cardUid)?.cardId ?? '';
    }
    const def = CARDS[cardId];
    if (!def) return 0;

    // During a Showdown, revealing Hidden cards or playing combat tricks is high value!
    if (state.showdown) {
      if (act.sourceZone === 'hidden') return 140;
      if (def.cardType === 'Spell') return 90;
    }

    // Prefer deploying Units to controlled Battlefields or Base
    if (def.cardType === 'Unit') {
      let b = 80 + def.might * 12;
      if (act.accelerate) b += 25;
      if (act.location && isBattlefieldLoc(act.location)) b += 20;
      return b;
    }
    if (def.cardType === 'Gear') return 65;
    if (def.cardType === 'Spell') return 55;
  }

  if (act.type === 'HIDE_CARD') return 45;
  if (act.type === 'ACTIVATE_LEGEND') return 65;
  if (act.type === 'ACTIVATE_GEAR' || act.type === 'ACTIVATE_UNIT') return 40;
  if (act.type === 'END_TURN' || act.type === 'PASS_PRIORITY') return -5;

  return 0;
}

/**
 * Evaluate a single action with 1-ply lookahead (and for Hard AI, 2-ply tactical follow-up).
 */
function scoreCandidate(state: GameState, seat: Seat, act: Action, diff: AiDifficulty): number {
  const after = apply(state, act);
  let val = evaluateState(after, seat) + quickActionBonus(state, seat, act) * (diff === 'hard' ? 0.55 : 0.45);

  // If action opened a pendingChoice for us (e.g., spell target), resolve best immediate target so we evaluate the REAL outcome!
  let cur = after;
  let depth = 0;
  while (cur.pendingChoice && cur.pendingChoice.seat === seat && cur.winner === null && depth < 3) {
    const subActs = candidateActions(cur);
    if (subActs.length === 0) break;
    let bestSub = subActs[0];
    let bestSubVal = -Infinity;
    const stepStride = Math.max(1, Math.floor(subActs.length / 8));
    for (let i = 0; i < subActs.length; i += stepStride) {
      const nxt = apply(cur, subActs[i]);
      const sc = evaluateState(nxt, seat);
      if (sc > bestSubVal) {
        bestSubVal = sc;
        bestSub = subActs[i];
      }
    }
    cur = apply(cur, bestSub);
    depth++;
  }
  val = evaluateState(cur, seat) + quickActionBonus(state, seat, act) * (diff === 'hard' ? 0.4 : 0.35);

  // Hard AI: simulate a Showdown resolution or next-move follow-up (e.g., Accelerate unit -> immediate Conquer push!)
  if (diff === 'hard' && cur.winner === null) {
    if (cur.showdown && activeSeat(cur) === opponentOf(seat)) {
      // Simulate opponent's best Showdown reply or pass -> combat resolution
      const oppActs = candidateActions(cur);
      let worstForMe = Infinity;
      const sample = oppActs.slice(0, 6);
      for (const oa of sample) {
        let s2 = apply(cur, oa);
        // Resolve remaining passes to see post-combat board
        let pGuard = 0;
        while (s2.showdown && !s2.pendingChoice && s2.winner === null && pGuard++ < 3) {
          s2 = apply(s2, { type: 'PASS_PRIORITY' });
        }
        const ev = evaluateState(s2, seat);
        if (ev < worstForMe) worstForMe = ev;
      }
      if (worstForMe < Infinity) val = val * 0.35 + worstForMe * 0.65;
    } else if (
      act.type === 'PLAY_CARD' &&
      !cur.showdown &&
      !cur.pendingChoice &&
      activeSeat(cur) === seat &&
      cur.phase === 'MAIN'
    ) {
      // Look 1 move ahead on our own turn (rewards Accelerate/Confront/Ready combos!)
      const followUps = candidateActions(cur).filter(
        (a) => a.type === 'MOVE_UNITS' && (a.destination === 'bf-0' || a.destination === 'bf-1')
      );
      let bestFollow = val;
      for (const fu of followUps.slice(0, 4)) {
        let s2 = apply(cur, fu);
        let pGuard = 0;
        while (s2.showdown && !s2.pendingChoice && s2.winner === null && pGuard++ < 3) {
          s2 = apply(s2, { type: 'PASS_PRIORITY' });
        }
        const ev = evaluateState(s2, seat);
        if (ev > bestFollow) bestFollow = ev;
      }
      val = val * 0.5 + bestFollow * 0.5;
    }
  }

  return val;
}

/**
 * Main AI entry point — strictly consumes `view(state, seat)` so the AI NEVER peeks at hidden info!
 */
export function chooseAiAction(rawState: GameState, seat: Seat, difficulty: AiDifficulty): Action {
  const safeState = view(rawState, seat);

  if (safeState.pendingChoice?.kind === 'mulligan' && safeState.pendingChoice.seat === seat) {
    return chooseMulligan(safeState, seat, difficulty);
  }

  const candidates = candidateActions(safeState);
  if (candidates.length === 0) return { type: 'END_TURN' };
  if (candidates.length === 1) return candidates[0];

  // Easy AI: mixes reasonable plays with deliberate sub-optimal choices (never brain-dead, always beatable!)
  if (difficulty === 'easy') {
    const scored = candidates.map((act, idx) => ({
      act,
      score: quickActionBonus(safeState, seat, act) + deterministicHash(safeState.seed + safeState.turn * 31, idx) * 140,
    }));
    scored.sort((a, b) => b.score - a.score);
    const pickIdx = scored.length >= 2 && deterministicHash(safeState.seed, safeState.actionHistory.length) < 0.35 ? 1 : 0;
    return scored[pickIdx].act;
  }

  // Cap search breadth deterministically with even-stride sampling (KB card-games.md §4)
  const maxEval = difficulty === 'hard' ? 22 : 14;
  // Pre-sort by quickActionBonus so top tactical moves are always evaluated
  const preSorted = [...candidates].sort((a, b) => quickActionBonus(safeState, seat, b) - quickActionBonus(safeState, seat, a));
  const toEval = preSorted.slice(0, maxEval);

  // Compute do-nothing baseline (PASS_PRIORITY / END_TURN) so we never take a value-destroying action over passing!
  const passAct = candidates.find((a) => a.type === 'END_TURN' || a.type === 'PASS_PRIORITY');
  if (passAct && !toEval.includes(passAct)) toEval.push(passAct);

  let bestAct = toEval[0];
  let bestScore = -Infinity;

  for (let i = 0; i < toEval.length; i++) {
    const act = toEval[i];
    // Never pass up an obvious positive play on our Main Phase just to get End-of-Turn windfall;
    // compare state value BEFORE end-of-turn vs after our action!
    let sc: number;
    if (act.type === 'END_TURN' && !safeState.showdown && safeState.chain.length === 0) {
      sc = evaluateState(safeState, seat) - 10;
    } else {
      sc = scoreCandidate(safeState, seat, act, difficulty);
    }
    // Tiny deterministic tiebreaker
    sc += deterministicHash(safeState.seed + safeState.turn * 17, i) * 0.01;
    if (sc > bestScore) {
      bestScore = sc;
      bestAct = act;
    }
  }

  return bestAct;
}
