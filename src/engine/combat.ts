// ONE DOOR FOR SHOWDOWNS, COMBAT, DAMAGE ASSIGNMENT, SCORING & FORECAST (Core Rules 341–348, 461–474)
import { CARDS } from '../data/cards.ts';
import {
  dealDamageToUnit,
  drawCards,
  gainXp,
  killUnit,
  logEvent,
  playGoldToken,
  queueTrigger,
  recallUnit,
  resolveChainEffect,
  seatLabel,
  triggerOnAttackDefend,
  triggerOnConquer,
  triggerOnHold,
} from './effects.ts';
import {
  bfLoc,
  lethalDamageNeeded,
  opponentOf,
  queryUnitKeywords,
  queryUnitMight,
  sortUnitsByDamageTier,
  sumCombatMight,
  unitImmuneToDamage,
  unitsAt,
} from './query.ts';
import { allocUid } from './rng.ts';
import type {
  BoardUnit,
  CombatForecast,
  GameState,
  Seat,
} from './types.ts';

/**
 * Core Rules 469–474: Score a Battlefield (Conquer or Hold) with the official 8th / Final Point Rule!
 * - A player may only Score each Battlefield once per turn (Rule 472).
 * - Final Point Rule (Rule 473.1.b): If gaining a point via Conquer while 1 point away from Victory Score,
 *   the player only gains the winning point if they have Scored EVERY Battlefield this turn;
 *   otherwise they draw 1 card instead!
 */
export function scoreBattlefield(
  state: GameState,
  seat: Seat,
  bfIdx: 0 | 1,
  method: 'conquer' | 'hold',
  excessCombatDamage = 0
): boolean {
  const bf = state.battlefields[bfIdx];
  if (bf.scoredByThisTurn[seat]) return false;

  bf.scoredByThisTurn[seat] = true;
  const player = state.players[seat];
  const bfName = CARDS[bf.cardId].fullName;

  if (method === 'conquer') {
    const needsFinalCheck = player.points >= state.victoryScore - 1;
    const scoredAllBfs = state.battlefields.every((b) => b.scoredByThisTurn[seat]);

    if (needsFinalCheck && !scoredAllBfs) {
      // Core Rules 473.1.b.1: Draw 1 card instead of gaining the Final Point!
      logEvent(
        state,
        seat,
        'FINAL_POINT_DRAW',
        `${seatLabel(seat)} conquered ${bfName}, but the Final Point requires scoring BOTH Battlefields this turn (or Holding) — drew 1 card instead!`,
        { sourceCardId: bf.cardId, battlefieldIndex: bfIdx }
      );
      drawCards(state, seat, 1, bf.cardId);
    } else {
      player.points += 1;
      logEvent(
        state,
        seat,
        'CONQUER',
        `${seatLabel(seat)} CONQUERED ${bfName}! (+1 pt → ${player.points}/${state.victoryScore})`,
        { sourceCardId: bf.cardId, battlefieldIndex: bfIdx, amount: 1 }
      );
    }

    triggerOnConquer(state, seat, bfIdx, excessCombatDamage);
  } else {
    // Hold always gains 1 point (not restricted by Final Point Conquer rule — Core Rules 473.1.a.1)
    player.points += 1;
    logEvent(
      state,
      seat,
      'HOLD',
      `${seatLabel(seat)} HELD ${bfName}! (+1 pt → ${player.points}/${state.victoryScore})`,
      { sourceCardId: bf.cardId, battlefieldIndex: bfIdx, amount: 1 }
    );
    triggerOnHold(state, seat, bfIdx);
  }

  return true;
}

/**
 * Open a Showdown (Combat or Non-Combat) at `bfIdx` (Core Rules 344, 466).
 */
export function openShowdown(state: GameState, bfIdx: 0 | 1): void {
  const bf = state.battlefields[bfIdx];
  const loc = bfLoc(bfIdx);
  const attacker: Seat = bf.contestedBy ?? state.turnPlayer;
  const defender: Seat = opponentOf(attacker);
  const atkUnits = unitsAt(state, loc, attacker);
  const defUnits = unitsAt(state, loc, defender);
  const isCombat = atkUnits.length > 0 && defUnits.length > 0;

  bf.showdownStaged = false;
  bf.combatStaged = false;

  state.showdown = {
    battlefieldIndex: bfIdx,
    isCombat,
    attacker,
    defender,
    focus: attacker,
    priority: attacker,
    consecutivePasses: 0,
    damagePhase: 'none',
    attackerAssignments: {},
    defenderAssignments: {},
  };

  if (isCombat) {
    for (const u of atkUnits) u.combatRole = 'attacker';
    for (const u of defUnits) u.combatRole = 'defender';
    logEvent(
      state,
      attacker,
      'COMBAT_OPEN',
      `COMBAT SHOWDOWN at ${CARDS[bf.cardId].fullName}! (${atkUnits.length} attacker${atkUnits.length > 1 ? 's' : ''} vs ${defUnits.length} defender${defUnits.length > 1 ? 's' : ''})`,
      { sourceCardId: bf.cardId, battlefieldIndex: bfIdx }
    );
    triggerOnAttackDefend(state, bfIdx, attacker, defender);
  } else {
    logEvent(
      state,
      attacker,
      'SHOWDOWN_OPEN',
      `SHOWDOWN at ${CARDS[bf.cardId].fullName} — players may play Action/Reaction spells or Hidden traps.`,
      { sourceCardId: bf.cardId, battlefieldIndex: bfIdx }
    );
  }

  // Diana, Lunari (`unl-079-219`): When a showdown begins here, may pay 1E to Predict + draw top if Spell
  for (const u of unitsAt(state, loc)) {
    if (u.cardId === 'unl-079-219') {
      queueTrigger(state, {
        controller: u.controller,
        sourceUid: u.uid,
        sourceCardId: u.cardId,
        effectId: 'trig-diana-showdown',
        label: 'Diana, Lunari — Showdown Predict',
        targetBattlefield: bfIdx,
      });
    }
  }
}

/**
 * Compute optimal greedy lethal-before-next damage assignment obeying Core Rules 467.2.c:
 * Tank first -> Normal -> Backline last; lethal damage before next unit; excess goes to last unit.
 */
export function computeAutoDamageAssignment(
  state: GameState,
  totalDamage: number,
  targets: BoardUnit[],
  targetRole: 'attacker' | 'defender',
  orderedIds?: string[]
): { assignments: Record<string, number>; excessDamage: number } {
  const assignments: Record<string, number> = {};
  if (totalDamage <= 0 || targets.length === 0) return { assignments, excessDamage: 0 };

  let ordered: BoardUnit[];
  if (orderedIds && orderedIds.length > 0) {
    const byUid = new Map(targets.map((u) => [u.uid, u]));
    ordered = orderedIds.map((id) => byUid.get(id)).filter((x): x is BoardUnit => Boolean(x));
    for (const u of targets) {
      if (!ordered.includes(u)) ordered.push(u);
    }
  } else {
    // Default smart order: Tank (highest Might first) -> Normal (highest Might killable first) -> Backline
    const { tanks, normal, backline } = sortUnitsByDamageTier(state, targets);
    const sortGroup = (arr: BoardUnit[]) =>
      [...arr].sort((a, b) => queryUnitMight(state, b, targetRole) - queryUnitMight(state, a, targetRole));
    ordered = [...sortGroup(tanks), ...sortGroup(normal), ...sortGroup(backline)];
  }

  let rem = totalDamage;
  let excessDamage = 0;
  const damageable = ordered.filter((u) => !unitImmuneToDamage(u));
  for (let i = 0; i < damageable.length && rem > 0; i++) {
    const u = damageable[i];
    const needed = lethalDamageNeeded(state, u, targetRole);
    const isLast = i === damageable.length - 1;
    if (isLast) {
      assignments[u.uid] = rem;
      if (rem > needed) excessDamage += rem - needed;
      rem = 0;
    } else {
      const give = Math.min(rem, needed);
      assignments[u.uid] = give;
      rem -= give;
    }
  }
  return { assignments, excessDamage };
}

/**
 * Check if `assigningSeat` actually has a meaningful legal choice among multiple targets
 * (i.e. 2+ targets in the same priority tier AND totalDamage is not enough to kill all of them).
 */
function hasDamageOrderChoice(
  state: GameState,
  totalDamage: number,
  targets: BoardUnit[],
  targetRole: 'attacker' | 'defender'
): BoardUnit[] | null {
  if (totalDamage <= 0) return null;
  const { tanks, normal, backline } = sortUnitsByDamageTier(state, targets);
  let rem = totalDamage;
  for (const tier of [tanks, normal, backline]) {
    if (tier.length === 0) continue;
    const tierSum = tier.reduce((s, u) => s + lethalDamageNeeded(state, u, targetRole), 0);
    if (rem >= tierSum) {
      rem -= tierSum;
      continue;
    }
    if (tier.length >= 2 && rem > 0) {
      return tier;
    }
    break;
  }
  return null;
}

/**
 * Begin or continue the Combat Damage Step once both players pass Focus in a Showdown (Core Rules 348, 467).
 */
export function resolveShowdownClose(state: GameState): void {
  const sd = state.showdown;
  if (!sd) return;
  const bfIdx = sd.battlefieldIndex;
  const loc = bfLoc(bfIdx);
  const atkUnits = unitsAt(state, loc, sd.attacker);
  const defUnits = unitsAt(state, loc, sd.defender);

  if (!sd.isCombat || atkUnits.length === 0 || defUnits.length === 0) {
    finishCombatResolution(state, 0);
    return;
  }

  // Step 2a: Attacker assigns damage
  if (sd.damagePhase === 'none') {
    const atkMight = sumCombatMight(state, atkUnits, 'attacker');
    const choiceTier = hasDamageOrderChoice(state, atkMight, defUnits, 'defender');
    if (choiceTier && sd.attacker === 0) {
      // Prompt human attacker which enemy unit in this priority tier to assign lethal damage to first
      sd.damagePhase = 'assign_attacker';
      state.pendingChoice = {
        id: allocUid(state, 'ch'),
        kind: 'assign_damage_order',
        seat: sd.attacker,
        sourceCardId: state.battlefields[bfIdx].cardId,
        prompt: `Combat Damage (${atkMight} Might) — Pick which enemy unit receives lethal damage first`,
        detail: 'You must assign lethal damage to each chosen unit before moving to the next (Tank units first).',
        min: 1,
        max: 1,
        options: choiceTier.map((u) => ({
          id: u.uid,
          label: `${CARDS[u.cardId].fullName} (${queryUnitMight(state, u, 'defender')} Might)`,
          cardId: u.cardId,
          uid: u.uid,
          location: u.location,
          zone: 'board',
          seat: u.controller,
        })),
        resume: { op: 'combat_assign_attacker' },
      };
      return;
    }
    const auto = computeAutoDamageAssignment(state, atkMight, defUnits, 'defender');
    sd.attackerAssignments = auto.assignments;
    sd.damagePhase = 'assign_defender';
  }

  // Step 2b: Defender assigns damage
  if (sd.damagePhase === 'assign_defender') {
    const defMight = sumCombatMight(state, defUnits, 'defender');
    const choiceTier = hasDamageOrderChoice(state, defMight, atkUnits, 'attacker');
    if (choiceTier && sd.defender === 0) {
      state.pendingChoice = {
        id: allocUid(state, 'ch'),
        kind: 'assign_damage_order',
        seat: sd.defender,
        sourceCardId: state.battlefields[bfIdx].cardId,
        prompt: `Defending Damage (${defMight} Might) — Pick which attacking unit receives lethal damage first`,
        detail: 'Assign lethal damage to one attacker before overflow moves to the next (Tank units first).',
        min: 1,
        max: 1,
        options: choiceTier.map((u) => ({
          id: u.uid,
          label: `${CARDS[u.cardId].fullName} (${queryUnitMight(state, u, 'attacker')} Might)`,
          cardId: u.cardId,
          uid: u.uid,
          location: u.location,
          zone: 'board',
          seat: u.controller,
        })),
        resume: { op: 'combat_assign_defender' },
      };
      return;
    }
    const auto = computeAutoDamageAssignment(state, defMight, atkUnits, 'attacker');
    sd.defenderAssignments = auto.assignments;
    sd.damagePhase = 'resolved';
  }

  if (sd.damagePhase === 'resolved') {
    applySimultaneousCombatDamage(state);
  }
}

export function resumeCombatDamageOrder(state: GameState, side: 'attacker' | 'defender', firstUid: string): void {
  const sd = state.showdown;
  if (!sd) return;
  const loc = bfLoc(sd.battlefieldIndex);
  const atkUnits = unitsAt(state, loc, sd.attacker);
  const defUnits = unitsAt(state, loc, sd.defender);

  if (side === 'attacker') {
    const atkMight = sumCombatMight(state, atkUnits, 'attacker');
    const { tanks, normal, backline } = sortUnitsByDamageTier(state, defUnits);
    const ordered = [...tanks, ...normal, ...backline];
    const idx = ordered.findIndex((u) => u.uid === firstUid);
    if (idx > 0) {
      const [chosen] = ordered.splice(idx, 1);
      // Place at front of its tier
      const tierStart = tanks.some((t) => t.uid === chosen.uid)
        ? 0
        : normal.some((n) => n.uid === chosen.uid)
        ? tanks.length
        : tanks.length + normal.length;
      ordered.splice(tierStart, 0, chosen);
    }
    sd.attackerAssignments = computeAutoDamageAssignment(
      state,
      atkMight,
      defUnits,
      'defender',
      ordered.map((u) => u.uid)
    ).assignments;
    sd.damagePhase = 'assign_defender';
    resolveShowdownClose(state);
  } else {
    const defMight = sumCombatMight(state, defUnits, 'defender');
    const { tanks, normal, backline } = sortUnitsByDamageTier(state, atkUnits);
    const ordered = [...tanks, ...normal, ...backline];
    const idx = ordered.findIndex((u) => u.uid === firstUid);
    if (idx > 0) {
      const [chosen] = ordered.splice(idx, 1);
      const tierStart = tanks.some((t) => t.uid === chosen.uid)
        ? 0
        : normal.some((n) => n.uid === chosen.uid)
        ? tanks.length
        : tanks.length + normal.length;
      ordered.splice(tierStart, 0, chosen);
    }
    sd.defenderAssignments = computeAutoDamageAssignment(
      state,
      defMight,
      atkUnits,
      'attacker',
      ordered.map((u) => u.uid)
    ).assignments;
    sd.damagePhase = 'resolved';
    applySimultaneousCombatDamage(state);
  }
}

function applySimultaneousCombatDamage(state: GameState): void {
  const sd = state.showdown;
  if (!sd) return;
  const bfIdx = sd.battlefieldIndex;
  const loc = bfLoc(bfIdx);
  const atkUnits = unitsAt(state, loc, sd.attacker);
  const defUnits = unitsAt(state, loc, sd.defender);

  const atkTotal = sumCombatMight(state, atkUnits, 'attacker');
  const defTotal = sumCombatMight(state, defUnits, 'defender');

  logEvent(
    state,
    sd.attacker,
    'COMBAT_DAMAGE',
    `Combat clash at ${CARDS[state.battlefields[bfIdx].cardId].fullName}: Attackers deal ${atkTotal} vs Defenders deal ${defTotal}.`,
    { battlefieldIndex: bfIdx, amount: atkTotal }
  );

  // Track excess damage dealt by attackers (for Tryndamere, Barbarian)
  let excessAtkDmg = 0;
  const lethalUnits: Array<{ unit: BoardUnit; killer: Seat }> = [];

  for (const d of defUnits) {
    const amt = sd.attackerAssignments[d.uid] || 0;
    if (amt <= 0) continue;
    const needed = lethalDamageNeeded(state, d, 'defender');
    if (amt > needed) excessAtkDmg += amt - needed;
    const res = dealDamageToUnit(state, d, amt, { sourceSeat: sd.attacker, isCombat: true });
    if (res.lethal) lethalUnits.push({ unit: d, killer: sd.attacker });
  }

  for (const a of atkUnits) {
    const amt = sd.defenderAssignments[a.uid] || 0;
    if (amt <= 0) continue;
    const res = dealDamageToUnit(state, a, amt, { sourceSeat: sd.defender, isCombat: true });
    if (res.lethal) lethalUnits.push({ unit: a, killer: sd.defender });
  }

  // Step 3: Combat Special Cleanup (Core Rules 468.1)
  // 3a. Kill all units with lethal damage simultaneously
  for (const { unit, killer } of lethalUnits) {
    const wasDravenAudacious = unit.cardId === 'sfd-148-221';
    const killed = killUnit(state, unit, { sourceSeat: killer });
    if (killed && wasDravenAudacious) {
      // Draven, Audacious (`sfd-148-221`): When I die in combat, opponent scores 1 point
      const opp = opponentOf(unit.controller);
      state.players[opp].points += 1;
      logEvent(state, opp, 'SCORE_POINT', `Draven, Audacious fell in combat — ${seatLabel(opp)} scored 1 point!`, { sourceCardId: 'sfd-148-221', amount: 1 });
    }
  }

  sd.damagePhase = 'post_cleanup';
  sd.excessAtkDmg = excessAtkDmg;
  drainPostCombatCleanupAndFinish(state);
}

/**
 * Core Rules 468.1–468.2 -> 468.3–468.5:
 * Drain combat-damage / Deathknell triggers (and any resulting lethal damage)
 * BEFORE Combat Cleanup heals survivors, recalls Attackers, and establishes Control / Conquer!
 */
export function drainPostCombatCleanupAndFinish(state: GameState): void {
  const sd = state.showdown;
  if (!sd || sd.damagePhase !== 'post_cleanup') return;

  let guard = 0;
  while (guard++ < 30) {
    if (state.pendingChoice) return;
    // Kill any units that just took lethal damage from a Deathknell / trigger
    const lethal = state.units.filter((u) => u.damage > 0 && u.damage >= queryUnitMight(state, u));
    if (lethal.length > 0) {
      for (const u of lethal) killUnit(state, u);
      continue;
    }
    if (state.pendingQueue.length > 0) {
      const trig = state.pendingQueue.shift()!;
      resolveChainEffect(state, {
        uid: allocUid(state, 'tr'),
        kind: 'trigger',
        controller: trig.controller,
        sourceUid: trig.sourceUid,
        sourceCardId: trig.sourceCardId,
        label: trig.label,
        effectId: trig.effectId,
        targetUids: [],
        snapshotLocation: trig.snapshotLocation,
        snapshotMight: trig.snapshotMight,
        targetBattlefield: trig.targetBattlefield,
      });
      if (state.pendingChoice) return;
      continue;
    }
    break;
  }

  finishCombatResolution(state, sd.excessAtkDmg ?? 0);
}

function finishCombatResolution(state: GameState, excessAtkDmg: number): void {
  const sd = state.showdown;
  if (!sd) return;
  const bfIdx = sd.battlefieldIndex;
  const loc = bfLoc(bfIdx);
  const bf = state.battlefields[bfIdx];

  // Core Rules 468.1.a.1 & 468.1.a.2 ONLY run after Combat Showdowns (not Non-Combat Showdowns — Core Rules 348.2)!
  if (sd.isCombat) {
    // 3c. Heal all Units (Core Rules 468.1.a.1)
    let healedAny = false;
    for (const u of state.units) {
      if (u.damage > 0) {
        u.damage = 0;
        healedAny = true;
      }
    }
    if (healedAny) {
      logEvent(state, sd.attacker, 'HEAL_ALL', 'Combat Cleanup healed all surviving units.', { battlefieldIndex: bfIdx });
    }

    // 3d. Recall Attackers present at Battlefield if Defenders are still present (Core Rules 468.1.a.2)
    const remAtk = unitsAt(state, loc, sd.attacker);
    const remDef = unitsAt(state, loc, sd.defender);
    if (remAtk.length > 0 && remDef.length > 0) {
      const hasSymbolSolari = state.players[sd.attacker].gear.some((g) => g.cardId === 'ogn-227-298');
      for (const a of [...remAtk]) recallUnit(state, a, 'defenders held the line');
      // Symbol of the Solari (`ogn-227-298`): if combat tie recalls your attackers, recall ALL units there instead!
      if (hasSymbolSolari) {
        for (const d of [...remDef]) recallUnit(state, d, 'Symbol of the Solari');
      }
    }
  }

  // Clear Attacker / Defender designations & combat-only modifiers (Core Rules 468.7)
  for (const u of state.units) {
    u.combatRole = 'none';
    u.tempMightCombat = 0;
    u.tempShieldCombat = 0;
  }

  // Establish Control (Core Rules 468.5)
  bf.contestedBy = null;
  const p0Rem = unitsAt(state, loc, 0);
  const p1Rem = unitsAt(state, loc, 1);

  let winnerSeat: Seat | null = null;
  if (p0Rem.length > 0 && p1Rem.length === 0) winnerSeat = 0;
  else if (p1Rem.length > 0 && p0Rem.length === 0) winnerSeat = 1;

  // Clear Showdown before scoring triggers
  const wasCombat = sd.isCombat;
  state.showdown = null;

  // Spiritforged "When you win a combat" triggers (Draven Legend, Draven Vanquisher, Draven Audacious)
  if (wasCombat && winnerSeat !== null) {
    const wPlayer = state.players[winnerSeat];
    if (wPlayer.legendCardId === 'sfd-185-221') {
      drawCards(state, winnerSeat, 1, 'sfd-185-221');
      logEvent(state, winnerSeat, 'TRIGGER_FIRE', 'Glorious Executioner triggered on combat win — drew 1!', { sourceCardId: 'sfd-185-221', amount: 1 });
    }
    if (wPlayer.legendCardId === 'unl-201-219') {
      gainXp(state, winnerSeat, 1, 'unl-201-219');
    }
    const winnersHere = unitsAt(state, loc, winnerSeat);
    for (const u of winnersHere) {
      if (u.cardId === 'sfd-020-221') {
        playGoldToken(state, winnerSeat, 'sfd-020-221');
      }
      if (u.cardId === 'sfd-148-221' && !wPlayer.dravenAudaciousScoredTurn) {
        wPlayer.dravenAudaciousScoredTurn = true;
        wPlayer.points += 1;
        logEvent(state, winnerSeat, 'SCORE_POINT', `Draven, Audacious won combat — ${seatLabel(winnerSeat)} scored 1 point!`, { sourceCardId: 'sfd-148-221', amount: 1 });
      }
    }
  }

  if (winnerSeat !== null) {
    const prevController = bf.controller;
    bf.controller = winnerSeat;
    // Remove opponent's hidden cards if control changed (Core Rules 468.5.c)
    for (let i = bf.hiddenCards.length - 1; i >= 0; i--) {
      if (bf.hiddenCards[i].controller !== winnerSeat) {
        const [removed] = bf.hiddenCards.splice(i, 1);
        state.players[removed.owner].trash.push({
          uid: allocUid(state, 'c'),
          cardId: removed.cardId,
          owner: removed.owner,
          controller: removed.owner,
        });
      }
    }
    if (prevController !== winnerSeat) {
      scoreBattlefield(state, winnerSeat, bfIdx, 'conquer', winnerSeat === sd.attacker ? excessAtkDmg : 0);
    }
  } else {
    bf.controller = null;
    // Uncontrolled battlefield discards all hidden cards
    while (bf.hiddenCards.length > 0) {
      const removed = bf.hiddenCards.pop()!;
      state.players[removed.owner].trash.push({
        uid: allocUid(state, 'c'),
        cardId: removed.cardId,
        owner: removed.owner,
        controller: removed.owner,
      });
    }
  }
}

/**
 * Pure pre-move Combat Forecast computed directly from engine rules (Gundam Forge M10 standard!).
 * Lets the player see exact Assault/Shield combat Might, Tank order, who dies, and whether
 * the push will Conquer (or trigger the 8th-Point Draw restriction) before committing!
 */
export function previewCombat(
  state: GameState,
  movingUnits: BoardUnit[],
  bfIdx: 0 | 1
): CombatForecast {
  const attackerSeat = movingUnits[0]?.controller ?? state.turnPlayer;
  const defenderSeat = opponentOf(attackerSeat);
  const loc = bfLoc(bfIdx);
  const bf = state.battlefields[bfIdx];

  const existingAllies = unitsAt(state, loc, attackerSeat);
  const allAttackers = [...existingAllies, ...movingUnits.filter((m) => !existingAllies.some((e) => e.uid === m.uid))];
  const defenders = unitsAt(state, loc, defenderSeat);

  const atkTotal = sumCombatMight(state, allAttackers, 'attacker');
  const defTotal = sumCombatMight(state, defenders, 'defender');

  const atkAssign = computeAutoDamageAssignment(state, atkTotal, defenders, 'defender').assignments;
  const defAssign = computeAutoDamageAssignment(state, defTotal, allAttackers, 'attacker').assignments;

  const atkPreview = allAttackers.map((u) => {
    const baseMight = queryUnitMight(state, u, 'none');
    const combatMight = queryUnitMight(state, u, 'attacker');
    const incoming = defAssign[u.uid] || 0;
    const willDie = !unitImmuneToDamage(u) && incoming >= Math.max(1, combatMight - u.damage);
    return {
      uid: u.uid,
      cardId: u.cardId,
      baseMight,
      combatMight,
      stunned: u.stunned,
      willDie,
      keywords: queryUnitKeywords(state, u),
    };
  });

  const defPreview = defenders.map((u) => {
    const baseMight = queryUnitMight(state, u, 'none');
    const combatMight = queryUnitMight(state, u, 'defender');
    const incoming = atkAssign[u.uid] || 0;
    const willDie = !unitImmuneToDamage(u) && incoming >= Math.max(1, combatMight - u.damage);
    return {
      uid: u.uid,
      cardId: u.cardId,
      baseMight,
      combatMight,
      stunned: u.stunned,
      willDie,
      keywords: queryUnitKeywords(state, u),
    };
  });

  const atkSurvive = atkPreview.some((a) => !a.willDie);
  const defSurvive = defPreview.some((d) => !d.willDie);

  let outcome: CombatForecast['outcome'];
  if (atkSurvive && !defSurvive) outcome = 'attacker_wins';
  else if (!atkSurvive && defSurvive) outcome = 'defender_wins';
  else if (!atkSurvive && !defSurvive) outcome = 'mutual_wipe';
  else outcome = 'stalemate_recall';

  const willConquer = outcome === 'attacker_wins' && bf.controller !== attackerSeat && !bf.scoredByThisTurn[attackerSeat];
  const player = state.players[attackerSeat];
  const otherBfIdx: 0 | 1 = bfIdx === 0 ? 1 : 0;
  const isFinalPointRestricted =
    willConquer &&
    player.points >= state.victoryScore - 1 &&
    !state.battlefields[otherBfIdx].scoredByThisTurn[attackerSeat];

  const notes: string[] = [];
  if (bf.hiddenCards.some((h) => h.controller === defenderSeat)) {
    notes.push('Opponent has a face-down Hidden card at this Battlefield!');
  }
  if (state.players[defenderSeat].runes.some((r) => !r.exhausted)) {
    notes.push('Opponent has ready Runes available for Action/Reaction spells during the Showdown.');
  }
  if (isFinalPointRestricted) {
    notes.push('Final Point Rule: Conquering here draws 1 card unless you score BOTH Battlefields this turn (or Hold).');
  }
  if (outcome === 'stalemate_recall') {
    notes.push('Defenders survive — surviving Attackers will be Recalled to Base after Combat Cleanup.');
  }

  return {
    battlefieldIndex: bfIdx,
    attackerSeat,
    defenderSeat,
    attackerTotalMight: atkTotal,
    defenderTotalMight: defTotal,
    attackers: atkPreview,
    defenders: defPreview,
    outcome,
    willConquer,
    isFinalPointRestricted,
    notes,
  };
}
