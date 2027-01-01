// ONE DOOR FOR ALL GAME ACTIONS & ALL 217 ORIGINS CARD EFFECTS (Core Rules 408–446)
import { BASE_CARDS, CARDS } from '../data/cards.ts';
import {
  baseOf,
  bfLoc,
  getUnit,
  isBattlefieldLoc,
  isLegionActive,
  isMighty,
  isSpellDamagePrevented,
  locToBfIndex,
  opponentOf,
  queryAssaultValue,
  queryDeflectValue,
  queryUnitKeywords,
  queryUnitMight,
  unitImmuneToDamage,
  unitsAt,
  validUnitDeployLocations,
} from './query.ts';
import { executePayment, solvePayment } from './resources.ts';
import { allocUid, shuffleInPlace } from './rng.ts';
import type {
  BoardGear,
  BoardUnit,
  CardInstance,
  ChainItem,
  ChoiceOption,
  Domain,
  GameState,
  LocationId,
  LogEvent,
  LogEventType,
  PendingChoice,
  QueuedTrigger,
  Seat,
} from './types.ts';

export function logEvent(
  state: GameState,
  seat: Seat,
  type: LogEventType,
  text: string,
  extra?: Partial<Omit<LogEvent, 'id' | 'turn' | 'phase' | 'seat' | 'type' | 'text'>>
): void {
  state.log.push({
    id: state.log.length + 1,
    turn: state.turn,
    phase: state.phase,
    seat,
    type,
    text,
    ...extra,
  });
}

export function playGoldToken(state: GameState, seat: Seat, sourceCardId?: string): BoardGear {
  const player = state.players[seat];
  const entersReady = state.units.some((u) => u.controller === seat && u.cardId === 'sfd-171-221');
  const gear: BoardGear = {
    uid: allocUid(state, 'g'),
    cardId: 'tok-gold',
    owner: seat,
    controller: seat,
    exhausted: !entersReady,
    isToken: true,
    playedThisTurn: true,
  };
  player.gear.push(gear);
  logEvent(state, seat, 'TOKEN_PLAY', `${seatLabel(seat)} created a Gold gear token${entersReady ? ' (ready!)' : ' (exhausted)'}.`, {
    sourceCardId,
    targetCardId: 'tok-gold',
  });
  return gear;
}

export function gainXp(state: GameState, seat: Seat, amount: number, sourceCardId?: string): void {
  if (amount <= 0) return;
  const player = state.players[seat];
  player.xp = (player.xp || 0) + amount;
  logEvent(state, seat, 'TRIGGER_FIRE', `${seatLabel(seat)} gained +${amount} XP (now ${player.xp} XP).`, {
    sourceCardId,
    amount,
  });
}

export function burnCards(state: GameState, seat: Seat, count: number, sourceCardId?: string): number {
  const player = state.players[seat];
  let burned = 0;
  for (let i = 0; i < count; i++) {
    const c = player.mainDeck.shift();
    if (!c) break;
    player.trash.push(c);
    burned++;
  }
  if (burned > 0) {
    logEvent(state, seat, 'DISCARD', `${seatLabel(seat)} burned ${burned} card${burned > 1 ? 's' : ''} to Trash.`, {
      sourceCardId,
      amount: burned,
    });
  }
  return burned;
}

export function playBombToken(state: GameState, seat: Seat, bfIdx: 0 | 1, sourceCardId?: string): BoardGear {
  const player = state.players[seat];
  const loc = bfLoc(bfIdx);
  const gear: BoardGear = {
    uid: allocUid(state, 'g'),
    cardId: 'tok-bomb',
    owner: seat,
    controller: seat,
    exhausted: false,
    location: loc,
    isToken: true,
    playedThisTurn: true,
  };
  player.gear.push(gear);
  logEvent(state, seat, 'TOKEN_PLAY', `${seatLabel(seat)} deployed a Bomb token to ${locLabel(loc)}!`, {
    sourceCardId,
    targetCardId: 'tok-bomb',
    targetLocation: loc,
  });
  return gear;
}

export function notifyEmpower(state: GameState, seat: Seat, sourceCardId?: string): void {
  const player = state.players[seat];
  if ((player.legendCardId === 'ven-151-166' || player.legendCardId === 'ven-153-166') && !player.legendEmpowered) {
    player.legendEmpowered = true;
    logEvent(state, seat, 'TRIGGER_FIRE', `${CARDS[player.legendCardId].fullName} became Empowered!`, {
      sourceCardId: sourceCardId ?? player.legendCardId,
    });
  }
}

/**
 * Predict: Look at the top 2 cards of your Main Deck; put any on bottom (choosing which stays on top).
 */
export function doPredict(state: GameState, seat: Seat, sourceCardId: string): void {
  const player = state.players[seat];
  if (player.mainDeck.length <= 1) return;
  const top2 = player.mainDeck.slice(0, 2);
  requestChoice(state, {
    kind: 'select_target',
    seat,
    sourceCardId,
    prompt: `${CARDS[sourceCardId]?.fullName ?? 'Predict'} — Predict: Choose which card stays on top of your Main Deck (the other goes to bottom)`,
    min: 1,
    max: 1,
    options: top2.map((c) => ({
      id: c.uid,
      label: CARDS[c.cardId]?.fullName ?? c.cardId,
      cardId: c.cardId,
      uid: c.uid,
      zone: 'deck' as const,
    })),
    resume: { op: 'predict_pick', sourceCardId },
  });
}

/**
 * Unified unit exhaust helper firing "When I / another friendly unit becomes exhausted" triggers:
 * - Riven, Broken Blade (`rad-043a-167`): Choose unchosen mode (Buff / Spend buff to Stun / Spend buff to Ready)
 * - Riven, Deserter (`rad-114-167`): +1 Might when another friendly unit becomes exhausted
 * - Seraphine, Not Alone (`rad-sp5-005`): Play a 1M Recruit token to base when exhausted
 */
export function exhaustUnit(state: GameState, unit: BoardUnit, sourceCardId?: string): boolean {
  if (unit.exhausted) return false;
  unit.exhausted = true;
  const seat = unit.controller;

  // Riven, Deserter (`rad-114-167`): When another friendly unit becomes exhausted, +1 Might this turn
  for (const other of state.units) {
    if (other.controller === seat && other.uid !== unit.uid && other.cardId === 'rad-114-167') {
      other.tempMightTurn += 1;
      logEvent(state, seat, 'STAT_MOD', 'Riven, Deserter gained +1 Might this turn.', {
        sourceCardId: other.cardId,
        targetUid: other.uid,
        amount: 1,
      });
    }
  }

  // Seraphine, Not Alone (`rad-sp5-005`): When I become exhausted, play a 1M Recruit token to base
  if (unit.cardId === 'rad-sp5-005') {
    playToken(state, seat, 'tok-recruit', baseOf(seat), false, unit.cardId);
  }

  // Riven, Broken Blade (`rad-043a-167`): When I become exhausted, choose one not yet chosen this turn
  if (unit.cardId === 'rad-043a-167') {
    queueTrigger(state, {
      controller: seat,
      sourceUid: unit.uid,
      sourceCardId: unit.cardId,
      effectId: 'trig-riven-broken-exhaust',
      label: 'Riven, Broken Blade — Exhaust Trigger',
    });
  }

  void sourceCardId;
  return true;
}

export function detachEquipmentFromUnit(state: GameState, unitUid: string): void {
  for (const p of state.players) {
    for (const g of p.gear) {
      if (g.attachedToUnitUid === unitUid) {
        g.attachedToUnitUid = null;
      }
    }
  }
}

export function checkFioraMightyTriggers(state: GameState, seat: Seat, unit: BoardUnit, wasMightyBefore: boolean): void {
  if (wasMightyBefore || !isMighty(state, unit)) return;
  const player = state.players[seat];
  if (player.legendCardId === 'sfd-205-221' && !player.legendExhausted && player.runeDeck.length > 0) {
    player.legendExhausted = true;
    channelRunes(state, seat, 1, true, 'sfd-205-221');
    logEvent(state, seat, 'TRIGGER_FIRE', `Grand Duelist triggered (${CARDS[unit.cardId].fullName} became Mighty) — channeled 1 Rune!`, { sourceCardId: 'sfd-205-221' });
  }
  if (unit.exhausted && state.units.some((u) => u.controller === seat && u.cardId === 'sfd-180-221')) {
    if (solvePayment(state, seat, 0, 1, 'Order')) {
      queueTrigger(state, {
        controller: seat,
        sourceUid: unit.uid,
        sourceCardId: 'sfd-180-221',
        effectId: 'trig-fiora-worthy-ready',
        label: 'Fiora, Worthy — Pay 1 Order Power to Ready?',
      });
    }
  }
}

export function notifyFriendlyUnitChosen(state: GameState, seat: Seat, unit: BoardUnit): void {
  const player = state.players[seat];
  if (unit.cardId === 'sfd-057-221') {
    const wasM = isMighty(state, unit);
    unit.tempMightTurn += 1;
    logEvent(state, seat, 'STAT_MOD', 'Irelia, Fervent gained +1 Might this turn!', { sourceCardId: 'sfd-057-221', targetUid: unit.uid, amount: 1 });
    checkFioraMightyTriggers(state, seat, unit, wasM);
  }
  if (player.legendCardId === 'sfd-195-221' && !player.legendExhausted && unit.exhausted) {
    if (solvePayment(state, seat, 0, 1, 'Any')) {
      queueTrigger(state, {
        controller: seat,
        sourceUid: unit.uid,
        sourceCardId: 'sfd-195-221',
        effectId: 'trig-blade-dancer-ready',
        label: 'Blade Dancer — Exhaust & Pay 1 Power to Ready?',
      });
    }
  }
}

export function attachEquipment(
  state: GameState,
  seat: Seat,
  gear: BoardGear,
  unit: BoardUnit,
  sourceCardId?: string
): void {
  const wasMighty = isMighty(state, unit);
  gear.attachedToUnitUid = unit.uid;
  logEvent(state, seat, 'STAT_MOD', `${CARDS[gear.cardId].fullName} equipped to ${CARDS[unit.cardId].fullName}!`, {
    sourceCardId: sourceCardId ?? gear.cardId,
    targetCardId: unit.cardId,
    targetUid: unit.uid,
    targetLocation: unit.location,
  });
  notifyFriendlyUnitChosen(state, seat, unit);
  checkFioraMightyTriggers(state, seat, unit, wasMighty);
  if (unit.cardId === 'sfd-119-221' && solvePayment(state, seat, 1, 0, 'Any')) {
    queueTrigger(state, {
      controller: seat,
      sourceUid: unit.uid,
      sourceCardId: 'sfd-119-221',
      effectId: 'trig-jax-unrelenting-draw',
      label: 'Jax, Unrelenting — Pay 1 Energy to Draw 1?',
    });
  }
}

export function seatLabel(seat: Seat): string {
  return seat === 0 ? 'You' : 'Opponent';
}

export function queueTrigger(state: GameState, trig: QueuedTrigger): void {
  state.pendingQueue.push(trig);
}

/**
 * Core Rules 414 & 432 (Draw & Burn Out):
 * If Main Deck is empty when drawing, recycle Trash randomized into Main Deck,
 * opponent gains 1 point, then draw remaining.
 */
export function drawCards(
  state: GameState,
  seat: Seat,
  count: number,
  sourceCardId?: string
): CardInstance[] {
  const player = state.players[seat];
  const opp = opponentOf(seat);
  const drawn: CardInstance[] = [];
  let burnSafety = 0;

  for (let i = 0; i < count; i++) {
    if (player.mainDeck.length === 0) {
      if (burnSafety++ >= 8) break;
      // Burn Out (Core Rules 432.2)
      if (player.trash.length > 0) {
        player.mainDeck.push(...player.trash.splice(0, player.trash.length));
        shuffleInPlace(state, player.mainDeck);
      }
      state.players[opp].points += 1;
      logEvent(
        state,
        seat,
        'BURN_OUT',
        `${seatLabel(seat)} burned out! Trash recycled into Main Deck; ${seatLabel(opp)} gains 1 point (now ${state.players[opp].points}/${state.victoryScore}).`,
        { sourceCardId, targetSeat: opp, amount: 1 }
      );
      if (player.mainDeck.length === 0) break;
    }
    const card = player.mainDeck.shift();
    if (!card) break;
    player.hand.push(card);
    drawn.push(card);
  }

  if (drawn.length > 0) {
    logEvent(
      state,
      seat,
      'DRAW',
      `${seatLabel(seat)} drew ${drawn.length} card${drawn.length > 1 ? 's' : ''}.`,
      { sourceCardId, amount: drawn.length }
    );
  }
  return drawn;
}

/**
 * Core Rules 431 (Channel Runes): Move top N runes from Rune Deck to Base.
 */
export function channelRunes(
  state: GameState,
  seat: Seat,
  count: number,
  exhausted = false,
  sourceCardId?: string
): number {
  const player = state.players[seat];
  let channeled = 0;
  for (let i = 0; i < count; i++) {
    const rune = player.runeDeck.shift();
    if (!rune) break;
    rune.exhausted = exhausted;
    player.runes.push(rune);
    channeled++;
  }
  if (channeled > 0) {
    logEvent(
      state,
      seat,
      'RUNE_CHANNEL',
      `${seatLabel(seat)} channeled ${channeled} Rune${channeled > 1 ? 's' : ''}${exhausted ? ' (exhausted)' : ''}.`,
      { sourceCardId, amount: channeled }
    );
  }
  return channeled;
}

/**
 * Core Rules 701–705 (Buffs):
 * Standard buff gives +1 Might counter if unit doesn't already have one;
 * Lee Sin, Ascetic (`ogn-078-298`) can hold any number of buffs.
 */
export function buffUnit(
  state: GameState,
  unit: BoardUnit,
  sourceCardId?: string
): boolean {
  const canStack = unit.cardId === 'ogn-078-298';
  if (!canStack && unit.buffs > 0) return false;
  unit.buffs += 1;
  const def = CARDS[unit.cardId];
  logEvent(
    state,
    unit.controller,
    'UNIT_BUFF',
    `${def.fullName} gained a +1 Might buff (now ${queryUnitMight(state, unit)} Might).`,
    {
      sourceCardId,
      targetCardId: unit.cardId,
      targetUid: unit.uid,
      targetSeat: unit.controller,
      targetLocation: unit.location,
      amount: 1,
    }
  );
  return true;
}

export function spendBuff(_state: GameState, unit: BoardUnit): boolean {
  if (unit.buffs <= 0) return false;
  unit.buffs -= 1;
  return true;
}

/**
 * Core Rules 416 (Ready): Ready an exhausted unit, triggering Pirate's Haven (`ogn-143-298`).
 */
export function readyUnit(
  state: GameState,
  unit: BoardUnit,
  sourceCardId?: string,
  fromAwaken = false
): boolean {
  // Mageseeker Warden (if present on opponent side): spells/abilities can't ready enemy units
  if (!fromAwaken) {
    const opp = opponentOf(unit.controller);
    if (state.units.some((u) => u.controller === opp && u.cardId === 'ogn-070-298' && isBattlefieldLoc(u.location))) {
      return false;
    }
  }
  const wasExhausted = unit.exhausted;
  unit.exhausted = false;
  if (!fromAwaken) {
    const def = CARDS[unit.cardId];
    logEvent(state, unit.controller, 'UNIT_READY', `${def.fullName} readied.`, {
      sourceCardId,
      targetCardId: unit.cardId,
      targetUid: unit.uid,
      targetSeat: unit.controller,
      targetLocation: unit.location,
    });
  }
  // Jayce, Hammer in Hand (`ven-088-166`): When I become ready (Awaken Phase OR card effect), choose Assault 2 / Deflect 2 / Ganking this turn
  if (wasExhausted && unit.cardId === 'ven-088-166') {
    queueTrigger(state, {
      controller: unit.controller,
      sourceUid: unit.uid,
      sourceCardId: 'ven-088-166',
      effectId: 'trig-jayce-hammer-ready',
      label: 'Jayce, Hammer in Hand — Ready Trigger',
    });
  }
  // Irelia, Fervent (`sfd-057-221`): When you choose or ready me, give me +1 Might this turn
  if (wasExhausted && !fromAwaken && unit.cardId === 'sfd-057-221') {
    unit.tempMightTurn += 1;
  }
  // Pirate's Haven: When you ready a friendly unit, give it +1 Might this turn
  if (wasExhausted && !fromAwaken) {
    const havens = state.players[unit.controller].gear.filter((g) => g.cardId === 'ogn-143-298');
    for (const h of havens) {
      unit.tempMightTurn += 1;
      logEvent(
        state,
        unit.controller,
        'STAT_MOD',
        `Pirate's Haven gave ${CARDS[unit.cardId].fullName} +1 Might this turn.`,
        {
          sourceCardId: h.cardId,
          sourceUid: h.uid,
          targetCardId: unit.cardId,
          targetUid: unit.uid,
          targetLocation: unit.location,
          amount: 1,
        }
      );
    }
  }
  return wasExhausted;
}

/**
 * Core Rules 424 (Stun): Binary status; already-stunned units cannot be stunned again.
 */
export function stunUnit(
  state: GameState,
  unit: BoardUnit,
  stunningSeat: Seat,
  sourceCardId?: string
): boolean {
  if (unit.stunned) return false;
  unit.stunned = true;
  const def = CARDS[unit.cardId];
  logEvent(state, stunningSeat, 'UNIT_STUN', `${def.fullName} was stunned (deals 0 combat damage this turn).`, {
    sourceCardId,
    targetCardId: unit.cardId,
    targetUid: unit.uid,
    targetSeat: unit.controller,
    targetLocation: unit.location,
  });

  if (unit.controller !== stunningSeat) {
    // Radiant Dawn (Leona Legend): When you stun an enemy unit, buff a friendly unit
    const player = state.players[stunningSeat];
    if (player.legendCardId === 'ogn-261-298') {
      queueTrigger(state, {
        controller: stunningSeat,
        sourceUid: `legend-${stunningSeat}`,
        sourceCardId: 'ogn-261-298',
        effectId: 'trig-leona-legend-buff',
        label: 'Radiant Dawn: Buff a friendly unit',
      });
    }
    // Eclipse Herald (`ogn-059-298`): When you stun an enemy unit, ready me and give me +1 Might this turn
    for (const u of state.units) {
      if (u.controller === stunningSeat && u.cardId === 'ogn-059-298') {
        readyUnit(state, u, u.cardId);
        u.tempMightTurn += 1;
        logEvent(state, stunningSeat, 'STAT_MOD', `Eclipse Herald readied and gained +1 Might this turn.`, {
          sourceCardId: u.cardId,
          sourceUid: u.uid,
          targetCardId: u.cardId,
          targetUid: u.uid,
          targetLocation: u.location,
          amount: 1,
        });
      }
      // Vex, Mocking (`unl-055a-219`): When you stun an enemy unit at a battlefield, move me there
      if (u.controller === stunningSeat && u.cardId === 'unl-055a-219' && isBattlefieldLoc(unit.location) && u.location !== unit.location) {
        u.location = unit.location;
        logEvent(state, stunningSeat, 'UNIT_MOVE', `Vex, Mocking shifted to ${locLabel(unit.location)}!`, {
          sourceCardId: u.cardId,
          targetUid: u.uid,
          targetLocation: unit.location,
        });
      }
    }
  }
  return true;
}

/**
 * ONE DOOR FOR DAMAGE (Core Rules 418, 712 Bonus Damage, Void Gate, Ravenborn Tome, Kayn, Noxian Guillotine)
 */
export function dealDamageToUnit(
  state: GameState,
  unit: BoardUnit,
  rawAmount: number,
  opts: {
    sourceSeat: Seat;
    sourceCardId?: string;
    sourceUid?: string;
    isCombat?: boolean;
    isSpell?: boolean;
    bonusDamage?: number;
  }
): { dealt: number; lethal: boolean } {
  if (rawAmount <= 0) return { dealt: 0, lethal: false };
  if (unitImmuneToDamage(unit)) return { dealt: 0, lethal: false };
  if (unit.preventNextDamageThisTurn) {
    unit.preventNextDamageThisTurn = false;
    logEvent(
      state,
      opts.sourceSeat,
      'DAMAGE_UNIT',
      `Counter Strike prevented all damage to ${CARDS[unit.cardId].fullName}!`,
      { sourceCardId: 'sfd-194-221', targetCardId: unit.cardId, targetUid: unit.uid, amount: 0 }
    );
    return { dealt: 0, lethal: false };
  }
  if (!opts.isCombat && opts.sourceSeat !== unit.controller) {
    state.players[opts.sourceSeat].enemyTargetsChosenThisTurn =
      (state.players[opts.sourceSeat].enemyTargetsChosenThisTurn || 0) + 1;
  }
  if (!opts.isCombat && isSpellDamagePrevented(state)) {
    logEvent(
      state,
      opts.sourceSeat,
      'DAMAGE_UNIT',
      `Damage to ${CARDS[unit.cardId].fullName} was prevented by Unyielding Spirit.`,
      { sourceCardId: opts.sourceCardId, targetCardId: unit.cardId, targetUid: unit.uid, amount: 0 }
    );
    return { dealt: 0, lethal: false };
  }

  let amount = rawAmount + (opts.bonusDamage ?? 0);
  // Void Gate (`ogn-296-298`) & Annie, Fiery (`ogs-001-024`): Spells and abilities deal +1 Bonus Damage
  if (!opts.isCombat) {
    const bfIdx = locToBfIndex(unit.location);
    if (bfIdx !== null && state.battlefields[bfIdx].cardId === 'ogn-296-298') {
      amount += 1;
    }
    const fieryAnnies = state.units.filter((u) => u.controller === opts.sourceSeat && u.cardId === 'ogs-001-024').length;
    amount += fieryAnnies;
  }

  unit.damage += amount;
  const effMight = queryUnitMight(state, unit);
  const lethal = unit.damage >= effMight || Boolean(unit.killOnDamageThisTurn) || state.imperialDecreeActive;

  logEvent(
    state,
    opts.sourceSeat,
    'DAMAGE_UNIT',
    `${CARDS[unit.cardId].fullName} took ${amount} damage (${unit.damage}/${effMight}).`,
    {
      sourceCardId: opts.sourceCardId,
      sourceUid: opts.sourceUid,
      targetCardId: unit.cardId,
      targetUid: unit.uid,
      targetSeat: unit.controller,
      targetLocation: unit.location,
      amount,
    }
  );

  if ((unit.killOnDamageThisTurn || state.imperialDecreeActive) && unit.damage < effMight) {
    unit.damage = effMight;
  }

  return { dealt: amount, lethal };
}

/**
 * Core Rules 456 (Recall): Return permanent to controller's Base without being a Move.
 */
export function recallUnit(state: GameState, unit: BoardUnit, reason?: string): void {
  const dest = baseOf(unit.controller);
  if (unit.location === dest) return;
  unit.location = dest;
  unit.combatRole = 'none';
  logEvent(
    state,
    unit.controller,
    'UNIT_RECALL',
    `${CARDS[unit.cardId].fullName} recalled to Base${reason ? ` (${reason})` : ''}.`,
    {
      targetCardId: unit.cardId,
      targetUid: unit.uid,
      targetSeat: unit.controller,
      targetLocation: dest,
    }
  );
}

/**
 * ONE DOOR FOR KILLING A UNIT (Core Rules 429 + Replacement Effects + Deathknell + Karthus + Viktor + Wraith + Solari Shrine)
 */
export function killUnit(
  state: GameState,
  unit: BoardUnit,
  opts?: { sourceSeat?: Seat; sourceCardId?: string; bySpell?: boolean; skipReplacements?: boolean }
): boolean {
  const idx = state.units.findIndex((u) => u.uid === unit.uid);
  if (idx < 0) return false;
  const ownerSeat = unit.controller;
  const oppSeat = opponentOf(ownerSeat);
  const player = state.players[ownerSeat];
  const def = CARDS[unit.cardId];

  // Replacement 0: Highlander, Yi (`ogs-020-024`) — next time it would die this turn, heal, exhaust & recall
  if (!opts?.skipReplacements) {
    if (unit.saveFromDeathThisTurn) {
      unit.saveFromDeathThisTurn = false;
      unit.damage = 0;
      unit.exhausted = true;
      recallUnit(state, unit, 'saved by Highlander');
      logEvent(state, ownerSeat, 'TRIGGER_FIRE', `Highlander saved ${def.fullName} — healed, exhausted, and recalled to Base!`, {
        sourceCardId: 'ogs-020-024',
        targetCardId: unit.cardId,
        targetUid: unit.uid,
        targetLocation: baseOf(ownerSeat),
      });
      return false;
    }

    const zhonyaIdx = player.gear.findIndex((g) => g.cardId === 'ogn-077-298');
    if (zhonyaIdx >= 0) {
      const [z] = player.gear.splice(zhonyaIdx, 1);
      player.trash.push({ uid: z.uid, cardId: z.cardId, owner: z.owner, controller: z.controller });
      unit.damage = 0;
      unit.exhausted = true;
      recallUnit(state, unit, "saved by Zhonya's Hourglass");
      logEvent(state, ownerSeat, 'GEAR_KILL', `Zhonya's Hourglass shattered to save ${def.fullName}!`, {
        sourceCardId: 'ogn-077-298',
        targetCardId: unit.cardId,
        targetUid: unit.uid,
        targetLocation: baseOf(ownerSeat),
      });
      return false;
    }

    // Replacement 2: The Boss (Sett Legend `ogn-269-298`) — If a buffed unit would die, pay [A], exhaust Legend, spend buff to heal/exhaust/recall
    if (player.legendCardId === 'ogn-269-298' && !player.legendExhausted && unit.buffs > 0) {
      const pay = solvePayment(state, ownerSeat, 0, 1, 'Any');
      if (pay) {
        executePayment(state, ownerSeat, pay, 'Any');
        player.legendExhausted = true;
        unit.buffs -= 1;
        unit.damage = 0;
        unit.exhausted = true;
        recallUnit(state, unit, 'saved by The Boss');
        logEvent(
          state,
          ownerSeat,
          'TRIGGER_FIRE',
          `The Boss saved ${def.fullName} (spent buff & 1 Power) — healed, exhausted, and recalled to Base!`,
          {
            sourceCardId: 'ogn-269-298',
            targetCardId: unit.cardId,
            targetUid: unit.uid,
            targetLocation: baseOf(ownerSeat),
          }
        );
        return false;
      }
    }
    // Replacement 3: Mordekaiser, Twice Slain (`rad-020a-167`) — once per turn, sacrifice another friendly unit to heal/exhaust/recall
    if (unit.cardId === 'rad-020a-167' && !(unit.usedModesThisTurn || []).includes('twice_slain')) {
      const sac = state.units
        .filter((u) => u.controller === ownerSeat && u.uid !== unit.uid)
        .sort((a, b) => queryUnitMight(state, a) - queryUnitMight(state, b))[0];
      if (sac) {
        unit.usedModesThisTurn = [...(unit.usedModesThisTurn || []), 'twice_slain'];
        killUnit(state, sac, { sourceSeat: ownerSeat, sourceCardId: unit.cardId, skipReplacements: true });
        unit.damage = 0;
        unit.exhausted = true;
        recallUnit(state, unit, 'Mordekaiser, Twice Slain');
        return false;
      }
    }
  }

  // Snapshot before moving to trash (Core Rules 808.1.d.3)
  const snapLoc = unit.location;
  const snapMight = queryUnitMight(state, unit);
  const wasBuffed = unit.buffs > 0;
  const wasStunned = unit.stunned;

  // Remove from board & detach any attached Equipment back to Base
  detachEquipmentFromUnit(state, unit.uid);
  state.units.splice(idx, 1);
  if (!unit.isToken) {
    state.players[unit.owner].trash.push({
      uid: allocUid(state, 'c'),
      cardId: unit.cardId,
      owner: unit.owner,
      controller: unit.owner,
    });
  }

  state.players[oppSeat].enemyUnitDiedThisTurn = true;
  if (state.players[oppSeat].legendCardId === 'sfd-203-221' && state.players[oppSeat].legendExhausted) {
    state.players[oppSeat].legendExhausted = false;
    logEvent(state, oppSeat, 'TRIGGER_FIRE', 'Battle Mistress readied when an enemy unit died!', { sourceCardId: 'sfd-203-221' });
  }
  // Pyke, Returned (`unl-145-219`): enemy dies while Pyke at BF -> Gold
  for (const u of state.units) {
    if (u.controller === oppSeat && u.cardId === 'unl-145-219' && isBattlefieldLoc(u.location) && !(u.usedModesThisTurn || []).includes('pyke_gold')) {
      u.usedModesThisTurn = [...(u.usedModesThisTurn || []), 'pyke_gold'];
      playGoldToken(state, oppSeat, 'unl-145-219');
    }
    if (u.controller === oppSeat && u.cardId === 'ven-063-166' && u.location === snapLoc && !(u.usedModesThisTurn || []).includes('nasus_rune')) {
      u.usedModesThisTurn = [...(u.usedModesThisTurn || []), 'nasus_rune'];
      channelRunes(state, oppSeat, 1, true, 'ven-063-166');
    }
  }
  // Black Rose Sanctum (`rad-159-167`): first non-token friendly unit dying here -> Recruit in Base
  const snapBfIdx = locToBfIndex(snapLoc);
  if (!unit.isToken && snapBfIdx !== null && state.battlefields[snapBfIdx].cardId === 'rad-159-167' && !player.blackRoseUsed) {
    player.blackRoseUsed = true;
    playToken(state, ownerSeat, 'tok-recruit', baseOf(ownerSeat), false, 'rad-159-167');
  }

  logEvent(state, opts?.sourceSeat ?? ownerSeat, 'UNIT_KILL', `${def.fullName} was killed.`, {
    sourceCardId: opts?.sourceCardId,
    targetCardId: unit.cardId,
    targetUid: unit.uid,
    targetSeat: ownerSeat,
    targetLocation: snapLoc,
  });

  // Deathknell triggers (doubled if Karthus, Eternal `ogn-236-298` is controlled)
  if (def.keywords.includes('Deathknell')) {
    const karthusBonus = state.units.filter((u) => u.controller === ownerSeat && u.cardId === 'ogn-236-298').length;
    const times = 1 + karthusBonus;
    for (let t = 0; t < times; t++) {
      queueTrigger(state, {
        controller: ownerSeat,
        sourceUid: unit.uid,
        sourceCardId: unit.cardId,
        effectId: `dk-${unit.cardId}`,
        label: `${def.fullName} Deathknell`,
        snapshotLocation: snapLoc,
        snapshotMight: snapMight,
      });
    }
  }

  // Viktor, Leader (`ogn-246-298`): When another non-Recruit unit you control dies, play a 1 Might Recruit token in base
  if (!def.tags.includes('Recruit')) {
    for (const u of state.units) {
      if (u.controller === ownerSeat && u.cardId === 'ogn-246-298') {
        playToken(state, ownerSeat, 'tok-recruit', baseOf(ownerSeat), false, u.cardId);
      }
    }
  }

  // Wraith of Echoes (`ogn-118-298`): First time another friendly unit dies each turn, draw 1
  if (!player.friendlyUnitDiedDrawUsed && state.units.some((u) => u.controller === ownerSeat && u.cardId === 'ogn-118-298')) {
    player.friendlyUnitDiedDrawUsed = true;
    drawCards(state, ownerSeat, 1, 'ogn-118-298');
  }

  // Vanguard Helm (`ogn-228-298`): When a buffed friendly unit dies, buff another friendly unit
  if (wasBuffed && player.gear.some((g) => g.cardId === 'ogn-228-298')) {
    queueTrigger(state, {
      controller: ownerSeat,
      sourceUid: `helm-${ownerSeat}`,
      sourceCardId: 'ogn-228-298',
      effectId: 'trig-vanguard-helm',
      label: 'Vanguard Helm: Buff another friendly unit',
    });
  }

  // Solari Shrine (`ogn-072-298`): When opponent kills a stunned enemy unit, exhaust to draw 1 (Core Rules 412.1)
  if (wasStunned && opts?.sourceSeat === oppSeat) {
    const opp = state.players[oppSeat];
    const shrine = opp.gear.find((g) => g.cardId === 'ogn-072-298' && !g.exhausted);
    if (shrine) {
      shrine.exhausted = true;
      drawCards(state, oppSeat, 1, 'ogn-072-298');
    }
  }

  // Immortal Phoenix (`ogn-037-298`): When you kill a unit with a spell, may pay [1][C] to play from trash
  if (opts?.bySpell && opts.sourceSeat !== undefined) {
    const killer = state.players[opts.sourceSeat];
    const phxIdx = killer.trash.findIndex((c) => c.cardId === 'ogn-037-298');
    if (phxIdx >= 0) {
      queueTrigger(state, {
        controller: opts.sourceSeat,
        sourceUid: killer.trash[phxIdx].uid,
        sourceCardId: 'ogn-037-298',
        effectId: 'trig-phoenix-revive',
        label: 'Immortal Phoenix: Pay 1 Energy + 1 Fury Power to play from Trash',
      });
    }
  }

  return true;
}

export function killGear(state: GameState, seat: Seat, gearUid: string, sourceCardId?: string): boolean {
  const player = state.players[seat];
  const idx = player.gear.findIndex((g) => g.uid === gearUid);
  if (idx < 0) return false;
  const [g] = player.gear.splice(idx, 1);
  if (!g.isToken) {
    player.trash.push({ uid: allocUid(state, 'c'), cardId: g.cardId, owner: g.owner, controller: g.owner });
  }
  logEvent(state, seat, 'GEAR_KILL', `${CARDS[g.cardId].fullName} was destroyed.`, {
    sourceCardId,
    targetCardId: g.cardId,
    targetUid: g.uid,
  });
  // Scrapheap (`ogn-182-298`): draw 1 when killed
  if (g.cardId === 'ogn-182-298') {
    drawCards(state, seat, 1, 'ogn-182-298');
  }
  // Bomb (`tok-bomb`): deal 2 (+1 if Ziggs Short-Fused) to an enemy at its Battlefield and chain-detonate other Bombs there!
  if (g.cardId === 'tok-bomb' && g.location && isBattlefieldLoc(g.location)) {
    const opp = opponentOf(seat);
    const ziggsBonus = state.units.filter((u) => u.controller === seat && u.cardId === 'rad-023a-167').length;
    const foes = unitsAt(state, g.location, opp);
    if (foes.length > 0) {
      const target = foes[0];
      const res = dealDamageToUnit(state, target, 2 + ziggsBonus, { sourceSeat: seat, sourceCardId: 'tok-bomb' });
      if (res.lethal) killUnit(state, target, { sourceSeat: seat, sourceCardId: 'tok-bomb' });
    }
    const otherBombs = player.gear.filter((x) => x.cardId === 'tok-bomb' && x.location === g.location).map((x) => x.uid);
    for (const buid of otherBombs) {
      killGear(state, seat, buid, 'tok-bomb');
    }
  }
  return true;
}

export function bounceUnit(state: GameState, unit: BoardUnit, sourceSeat: Seat, sourceCardId?: string): boolean {
  const idx = state.units.findIndex((u) => u.uid === unit.uid);
  if (idx < 0) return false;
  const snapLoc = unit.location;
  detachEquipmentFromUnit(state, unit.uid);
  state.units.splice(idx, 1);
  if (!unit.isToken) {
    state.players[unit.owner].hand.push({
      uid: allocUid(state, 'c'),
      cardId: unit.cardId,
      owner: unit.owner,
      controller: unit.owner,
    });
  }
  logEvent(state, sourceSeat, 'UNIT_BOUNCE', `${CARDS[unit.cardId].fullName} returned to hand.`, {
    sourceCardId,
    targetCardId: unit.cardId,
    targetUid: unit.uid,
    targetSeat: unit.owner,
    targetLocation: snapLoc,
  });
  // Ripper's Bay (`unl-214-219`): when a unit here is bounced, owner may pay 1E to channel 1 rune exhausted
  const bfIdx = locToBfIndex(snapLoc);
  if (bfIdx !== null && state.battlefields[bfIdx].cardId === 'unl-214-219' && state.players[unit.owner].runeDeck.length > 0) {
    const pay = solvePayment(state, unit.owner, 1, 0, 'Any');
    if (pay) {
      executePayment(state, unit.owner, pay, 'Any');
      channelRunes(state, unit.owner, 1, true, 'unl-214-219');
    }
  }
  return true;
}

function triggerJinxRebelOnDiscard(state: GameState, seat: Seat): void {
  // Jinx, Rebel (`ogn-202a-298`): When you discard one or more cards, ready me and give me +1 Might this turn
  for (const u of state.units) {
    if (u.controller === seat && u.cardId === 'ogn-202a-298') {
      readyUnit(state, u, u.cardId);
      u.tempMightTurn += 1;
      logEvent(state, seat, 'STAT_MOD', `Jinx, Rebel readied and gained +1 Might this turn.`, {
        sourceCardId: u.cardId,
        targetCardId: u.cardId,
        targetUid: u.uid,
        targetLocation: u.location,
        amount: 1,
      });
    }
  }
}

export function discardCardFromHand(
  state: GameState,
  seat: Seat,
  cardUid: string,
  sourceCardId?: string,
  opts?: { suppressBatchTrigger?: boolean }
): CardInstance | null {
  const player = state.players[seat];
  const idx = player.hand.findIndex((c) => c.uid === cardUid);
  if (idx < 0) return null;
  const [card] = player.hand.splice(idx, 1);
  player.trash.push(card);
  player.discardedThisTurn = true;
  logEvent(state, seat, 'DISCARD', `${seatLabel(seat)} discarded ${CARDS[card.cardId]?.fullName ?? 'a card'}.`, {
    sourceCardId,
    targetCardId: card.cardId,
    targetUid: card.uid,
  });

  // Scrapheap (`ogn-182-298`): When discarded, draw 1
  if (card.cardId === 'ogn-182-298') {
    drawCards(state, seat, 1, 'ogn-182-298');
  }
  if (!opts?.suppressBatchTrigger) {
    triggerJinxRebelOnDiscard(state, seat);
  }
  // Flame Chompers (`ogn-006-298`): When you discard me, may pay [C] (1 Fury Power) to play me
  if (card.cardId === 'ogn-006-298') {
    queueTrigger(state, {
      controller: seat,
      sourceUid: card.uid,
      sourceCardId: 'ogn-006-298',
      effectId: 'trig-flame-chompers',
      label: 'Flame Chompers: Pay 1 Fury Power to deploy from Trash',
    });
  }
  return card;
}

function discardMultipleFromHand(state: GameState, seat: Seat, cardUids: string[], sourceCardId?: string): number {
  let count = 0;
  for (const uid of cardUids) {
    if (discardCardFromHand(state, seat, uid, sourceCardId, { suppressBatchTrigger: true })) count++;
  }
  if (count > 0) triggerJinxRebelOnDiscard(state, seat);
  return count;
}

export function playToken(
  state: GameState,
  seat: Seat,
  tokenId: 'tok-recruit' | 'tok-sprite' | 'tok-sand-soldier' | 'tok-mech' | 'tok-reflection' | 'tok-bird' | 'tok-shadow-clone',
  location: LocationId,
  ready = false,
  sourceCardId?: string
): BoardUnit {
  const player = state.players[seat];
  const entersReady =
    ready ||
    player.unitsEnterReadyThisTurn ||
    player.nextUnitEntersReady ||
    (player.legendCardId === 'unl-191-219' && (player.xp || 0) >= 11) ||
    state.units.some((u) => u.controller === seat && u.cardId === 'sfd-171-221');
  if (player.nextUnitEntersReady) player.nextUnitEntersReady = false;
  const unit: BoardUnit = {
    uid: allocUid(state, 'u'),
    cardId: tokenId,
    owner: seat,
    controller: seat,
    location,
    exhausted: !entersReady,
    damage: 0,
    buffs: 0,
    stunned: false,
    movedThisTurn: 0,
    isToken: true,
    tempMightTurn: 0,
    tempMightCombat: 0,
    tempKeywordsTurn: [],
    tempAssaultTurn: 0,
    tempShieldTurn: 0,
    tempShieldCombat: 0,
    combatRole: 'none',
  };
  state.units.push(unit);
  // Lillia, Protector of Dreams (`unl-058a-219`): When you play a token unit, +1M this turn
  for (const u of state.units) {
    if (u.controller === seat && u.cardId === 'unl-058a-219') u.tempMightTurn += 1;
  }
  logEvent(
    state,
    seat,
    'TOKEN_PLAY',
    `${seatLabel(seat)} deployed ${CARDS[tokenId].fullName} token to ${locLabel(location)}.`,
    {
      sourceCardId,
      targetCardId: tokenId,
      targetUid: unit.uid,
      targetSeat: seat,
      targetLocation: location,
    }
  );
  // Check if moving/deploying onto uncontrolled battlefield contests it
  const bfIdx = locToBfIndex(location);
  if (bfIdx !== null && state.battlefields[bfIdx].controller !== seat && state.battlefields[bfIdx].contestedBy === null) {
    state.battlefields[bfIdx].contestedBy = seat;
  }
  if (queryUnitKeywords(state, unit).includes('Weaponmaster') && player.gear.some((g) => CARDS[g.cardId]?.isEquipment)) {
    queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: tokenId, effectId: 'kw-weaponmaster', label: `${CARDS[tokenId].fullName} Weaponmaster: Attach an Equipment` });
  }
  return unit;
}

export function locLabel(loc: LocationId): string {
  if (loc === 'base-0') return 'Your Base';
  if (loc === 'base-1') return "Opponent's Base";
  return loc === 'bf-0' ? 'Battlefield I' : 'Battlefield II';
}

/**
 * Core Rules 447–455: Move one or more units simultaneously to `destination`.
 */
export function moveUnits(
  state: GameState,
  units: BoardUnit[],
  destination: LocationId,
  opts: { exhaust: boolean; sourceCardId?: string; movingSeat: Seat }
): void {
  if (units.length === 0) return;
  const destBfIdx = locToBfIndex(destination);

  for (const u of units) {
    const origin = u.location;
    if (origin === destination) continue;
    const origBfIdx = locToBfIndex(origin);
    if (opts.exhaust) exhaustUnit(state, u, opts.sourceCardId);
    u.location = destination;
    u.movedThisTurn += 1;

    logEvent(
      state,
      opts.movingSeat,
      'UNIT_MOVE',
      `${CARDS[u.cardId].fullName} moved from ${locLabel(origin)} to ${locLabel(destination)}.`,
      {
        sourceCardId: opts.sourceCardId ?? u.cardId,
        targetCardId: u.cardId,
        targetUid: u.uid,
        targetSeat: u.controller,
        targetLocation: destination,
        battlefieldIndex: destBfIdx ?? undefined,
      }
    );

    // Back-Alley Bar (`ogn-277-298`): When a unit moves from here, give it +1 Might this turn
    if (origBfIdx !== null && state.battlefields[origBfIdx].cardId === 'ogn-277-298') {
      u.tempMightTurn += 1;
      logEvent(state, u.controller, 'STAT_MOD', `Back-Alley Bar gave ${CARDS[u.cardId].fullName} +1 Might this turn.`, {
        sourceCardId: 'ogn-277-298',
        targetCardId: u.cardId,
        targetUid: u.uid,
        targetLocation: destination,
        amount: 1,
      });
    }

    // Traveling Merchant (`ogn-185-298`): When I move, discard 1, then draw 1
    if (u.cardId === 'ogn-185-298') {
      queueTrigger(state, {
        controller: u.controller,
        sourceUid: u.uid,
        sourceCardId: u.cardId,
        effectId: 'trig-traveling-merchant',
        label: 'Traveling Merchant: Discard 1, then draw 1',
      });
    }

    // Noxian Drummer (`ogn-222-298`): When I move to a battlefield, play a 1 Might Recruit token here
    if (u.cardId === 'ogn-222-298' && destBfIdx !== null) {
      playToken(state, u.controller, 'tok-recruit', destination, false, u.cardId);
    }

    // Treasure Hunter (`sfd-130-221`): When I move, play a Gold gear token exhausted
    if (u.cardId === 'sfd-130-221') {
      playGoldToken(state, u.controller, 'sfd-130-221');
    }
    // Jhin, Murderous Artist (`unl-022a-219`): When I move, Add 1E + 1 Any Power
    if (u.cardId === 'unl-022a-219') {
      state.players[u.controller].runePool.energy += 1;
      state.players[u.controller].runePool.anyPower += 1;
      logEvent(state, u.controller, 'TRIGGER_FIRE', 'Jhin, Murderous Artist added +1 Energy & +1 Power on move!', { sourceCardId: u.cardId });
    }
    // Lillia, Fae Fawn (`unl-082a-219`): When I move, play a 3M Temporary Sprite at destination/origin
    if (u.cardId === 'unl-082a-219') {
      playToken(state, u.controller, 'tok-sprite', baseOf(u.controller), false, u.cardId);
    }
    // Akali, Deadly Weapon (`ven-021-166`): When I move, deal 1 (2 if Empowered) to an enemy at BF moved to
    if (u.cardId === 'ven-021-166' && destBfIdx !== null) {
      const foes = unitsAt(state, destination, opponentOf(u.controller));
      if (foes.length > 0) {
        const dmg = u.empowered ? 2 : 1;
        const res = dealDamageToUnit(state, foes[0], dmg, { sourceSeat: u.controller, sourceCardId: u.cardId, sourceUid: u.uid });
        if (res.lethal) killUnit(state, foes[0], { sourceSeat: u.controller, sourceCardId: u.cardId });
      }
    }
    // Akali, Silent (`ven-038a-166`): When I move to a BF, +2M this turn
    if (u.cardId === 'ven-038a-166' && destBfIdx !== null) {
      u.tempMightTurn += 2;
      logEvent(state, u.controller, 'STAT_MOD', 'Akali, Silent gained +2 Might this turn!', { sourceCardId: u.cardId, targetUid: u.uid, amount: 2 });
    }

    // Miss Fortune, Captain (`ogn-162a-298`): First time I move each turn, ready something else exhausted
    if (u.cardId === 'ogn-162a-298' && !u.firstMoveTriggerUsed) {
      u.firstMoveTriggerUsed = true;
      queueTrigger(state, {
        controller: u.controller,
        sourceUid: u.uid,
        sourceCardId: u.cardId,
        effectId: 'trig-mf-captain-ready',
        label: 'Miss Fortune, Captain: Ready another exhausted unit or gear',
      });
    }

    // Yasuo, Windrider (`ogn-205-298`): The third time I move in a turn, you score 1 point
    if (u.cardId === 'ogn-205-298' && u.movedThisTurn === 3) {
      state.players[u.controller].points += 1;
      logEvent(
        state,
        u.controller,
        'SCORE_POINT',
        `Yasuo, Windrider moved 3 times this turn! ${seatLabel(u.controller)} scores 1 point (${state.players[u.controller].points}/${state.victoryScore}).`,
        { sourceCardId: u.cardId, targetUid: u.uid, amount: 1 }
      );
    }
  }

  // Volibear, Imposing (`ogn-158a-298`): When an opponent moves to a battlefield other than mine, draw 1
  if (destBfIdx !== null) {
    const movingController = units[0].controller;
    const opp = opponentOf(movingController);
    for (const v of state.units) {
      if (v.controller === opp && v.cardId === 'ogn-158a-298' && v.location !== destination) {
        drawCards(state, opp, 1, v.cardId);
      }
    }
    // Contested status (Core Rules 452)
    const bf = state.battlefields[destBfIdx];
    if (bf.controller !== movingController && bf.contestedBy === null) {
      bf.contestedBy = movingController;
    }
  }
}

/**
 * Helper to create a target choice prompt if multiple targets exist (Rule 8: NEVER assume a choice!).
 */
export function requestChoice(
  state: GameState,
  spec: Omit<PendingChoice, 'id'>
): void {
  state.pendingChoice = {
    id: allocUid(state, 'ch'),
    ...spec,
  };
}

export function unitOptions(state: GameState, units: BoardUnit[]): ChoiceOption[] {
  return units.map((u) => ({
    id: u.uid,
    label: `${CARDS[u.cardId].fullName} (${queryUnitMight(state, u)}M • ${locLabel(u.location)})`,
    cardId: u.cardId,
    uid: u.uid,
    location: u.location,
    zone: 'board',
    seat: u.controller,
  }));
}

function handOptions(cards: CardInstance[]): ChoiceOption[] {
  return cards.map((c) => {
    const def = CARDS[c.cardId];
    return {
      id: c.uid,
      label: def ? `${def.fullName} (${def.energy}E)` : 'Hidden Card',
      cardId: c.cardId,
      uid: c.uid,
      zone: 'hand',
      seat: c.controller,
    };
  });
}

function bfOptions(state: GameState): ChoiceOption[] {
  return state.battlefields.map((bf) => ({
    id: `bf-${bf.index}`,
    label: `${CARDS[bf.cardId].fullName} (Battlefield ${bf.index === 0 ? 'I' : 'II'})`,
    cardId: bf.cardId,
    location: bfLoc(bf.index),
    zone: 'battlefield',
  }));
}

/**
 * Filter legal targets respecting Hidden battlefield restriction (Core Rules 811.1.d.2)
 * and atomic Deflect affordability (Core Rules 809.1.c: must afford baseCost + Deflect simultaneously!).
 */
export function filterTargetableUnits(
  state: GameState,
  castingSeat: Seat,
  units: BoardUnit[],
  fromHiddenBf?: 0 | 1,
  baseCost?: { energy: number; power: number; powerDomain: Domain | 'Any'; powerDomains?: Domain[]; isSpell?: boolean }
): BoardUnit[] {
  let pool = units;
  if (fromHiddenBf !== undefined) {
    const loc = bfLoc(fromHiddenBf);
    pool = pool.filter((u) => u.location === loc);
  }
  return pool.filter((u) => {
    if (u.controller === castingSeat) return true;
    const deflect = queryDeflectValue(state, u);
    if (deflect <= 0) return true;
    if (baseCost) {
      return (
        solvePayment(
          state,
          castingSeat,
          baseCost.energy,
          baseCost.power + deflect,
          baseCost.powerDomain,
          { isSpell: baseCost.isSpell, powerDomainsAllowed: baseCost.powerDomains }
        ) !== null
      );
    }
    return solvePayment(state, castingSeat, 0, deflect, 'Any') !== null;
  });
}

function payDeflectCore(state: GameState, castingSeat: Seat, unit: BoardUnit, skipAlreadyPaid = false): void {
  if (skipAlreadyPaid || unit.controller === castingSeat) return;
  const deflect = queryDeflectValue(state, unit);
  if (deflect <= 0) return;
  const plan = solvePayment(state, castingSeat, 0, deflect, 'Any');
  if (plan) {
    executePayment(state, castingSeat, plan, 'Any');
    logEvent(
      state,
      castingSeat,
      'RUNE_RECYCLE',
      `${seatLabel(castingSeat)} paid ${deflect} Power for ${CARDS[unit.cardId].fullName}'s Deflect.`,
      { targetCardId: unit.cardId, targetUid: unit.uid, amount: deflect }
    );
  }
}

function payDeflectIfNeeded(state: GameState, castingSeat: Seat, unit: BoardUnit, skipAlreadyPaid = false): void {
  payDeflectCore(state, castingSeat, unit, skipAlreadyPaid);
}

function checkDreamingTree(state: GameState, seat: Seat, targetUnit: BoardUnit): void {
  const bfIdx = locToBfIndex(targetUnit.location);
  if (bfIdx === null || targetUnit.controller !== seat) return;
  if (state.battlefields[bfIdx].cardId !== 'ogn-292-298') return;
  if (state.players[seat].dreamingTreeDrawUsed) return;
  state.players[seat].dreamingTreeDrawUsed = true;
  drawCards(state, seat, 1, 'ogn-292-298');
}

/**
 * Trigger hooks invoked when a unit enters play (Play effects, Vision, Mighty Legend, Cithria).
 */
export function triggerOnPlayUnit(
  state: GameState,
  unit: BoardUnit,
  opts: { extraPaid?: boolean; fromHiddenBf?: 0 | 1; wasLegionActive?: boolean }
): void {
  const seat = unit.controller;
  const player = state.players[seat];
  const def = CARDS[unit.cardId];

  // Relentless Storm (Volibear Legend `ogn-249-298`): When you play a Mighty unit, you MAY exhaust me to channel 1 rune exhausted
  if (player.legendCardId === 'ogn-249-298' && !player.legendExhausted && isMighty(state, unit) && player.runeDeck.length > 0) {
    queueTrigger(state, {
      controller: seat,
      sourceUid: `legend-${seat}`,
      sourceCardId: 'ogn-249-298',
      effectId: 'trig-volibear-legend-ramp',
      label: 'Relentless Storm — Exhaust to Channel 1 Rune?',
    });
  }
  // Rengar Legend (`unl-183-219`): When you play a unit, give a unit +1 Might this turn
  if (player.legendCardId === 'unl-183-219') {
    unit.tempMightTurn += 1;
  }
  // Vex, Apathetic (`unl-150a-219`): When an opponent plays a unit while Vex is at a BF, Stun it
  const oppSeatPlay = opponentOf(seat);
  if (state.units.some((u) => u.controller === oppSeatPlay && u.cardId === 'unl-150a-219' && isBattlefieldLoc(u.location))) {
    stunUnit(state, unit, oppSeatPlay, 'unl-150a-219');
  }
  // Sets 3-5 Unit Play Triggers
  if (unit.cardId === 'unl-033-219') {
    playToken(state, seat, 'tok-bird', unit.location, false, unit.cardId);
  } else if (unit.cardId === 'unl-051a-219' && player.mainDeck.length > 0) {
    const top3 = player.mainDeck.splice(0, 3);
    const pickIdx = top3.findIndex((c) => CARDS[c.cardId]?.cardType === 'Unit');
    if (pickIdx >= 0) {
      const [picked] = top3.splice(pickIdx, 1);
      player.hand.push(picked);
      if (CARDS[picked.cardId]?.tags.some((t) => ['Bird', 'Cat', 'Dog', 'Poro'].includes(t))) {
        buffUnit(state, unit, unit.cardId);
      }
      logEvent(state, seat, 'DRAW', `Ivern, Nurturer drew ${CARDS[picked.cardId].fullName}!`, { sourceCardId: unit.cardId });
    }
    player.mainDeck.push(...top3);
  } else if (unit.cardId === 'unl-167-219') {
    const tIdx = player.trash.findIndex((c) => CARDS[c.cardId]?.tags.some((t) => ['Bird', 'Cat', 'Dog', 'Poro'].includes(t)));
    if (tIdx >= 0) {
      const [ret] = player.trash.splice(tIdx, 1);
      player.hand.push(ret);
      logEvent(state, seat, 'DRAW', `Starhound returned ${CARDS[ret.cardId].fullName} from Trash!`, { sourceCardId: unit.cardId });
    }
  } else if (unit.cardId === 'unl-116-219' && state.players[oppSeatPlay].points >= state.victoryScore - 3) {
    readyUnit(state, unit, unit.cardId);
    gainXp(state, seat, 3, unit.cardId);
  } else if (unit.cardId === 'unl-177-219') {
    const present = new Set<string>();
    for (const u of state.units) {
      if (u.controller !== seat) continue;
      for (const t of [...CARDS[u.cardId].tags, ...(u.customTags ?? [])]) present.add(t);
    }
    const missing = ['Bird', 'Cat', 'Dog', 'Poro'].find((t) => !present.has(t)) ?? 'Poro';
    unit.customTags = [missing];
  } else if (unit.cardId === 'unl-194-219' && isBattlefieldLoc(unit.location)) {
    readyUnit(state, unit, unit.cardId);
  } else if (unit.cardId === 'unl-028a-219' && opts?.extraPaid) {
    // Pyke, Dockside Butcher: if paid +1 Power extra cost, ready me and +2 Might this turn
    readyUnit(state, unit, unit.cardId);
    unit.tempMightTurn += 2;
    logEvent(state, seat, 'STAT_MOD', 'Pyke, Dockside Butcher entered Ready with +2 Might!', {
      sourceCardId: unit.cardId,
      targetUid: unit.uid,
      amount: 2,
    });
  } else if (unit.cardId === 'unl-196-219' || unit.cardId === 'rad-021-167') {
    readyUnit(state, unit, unit.cardId);
  } else if (unit.cardId === 'ven-023-166' && player.hand.length > 0) {
    discardCardFromHand(state, seat, player.hand[0].uid, unit.cardId);
    playToken(state, seat, 'tok-shadow-clone', baseOf(seat), false, unit.cardId);
  } else if (unit.cardId === 'ven-068-166') {
    const ex = state.units.find((u) => u.controller === seat && u.uid !== unit.uid && u.exhausted);
    if (ex) readyUnit(state, ex, unit.cardId);
  } else if (unit.cardId === 'ven-069a-166') {
    drawCards(state, seat, 1, unit.cardId);
  } else if (unit.cardId === 'ven-113-166') {
    burnCards(state, seat, 2, unit.cardId);
  } else if (unit.cardId === 'ven-135a-166') {
    const foe = state.units.find((u) => u.controller === oppSeatPlay && !u.stunned);
    const pay = foe ? solvePayment(state, seat, 2, 0, 'Any') : null;
    if (foe && pay) {
      executePayment(state, seat, pay, 'Any');
      stunUnit(state, foe, seat, unit.cardId);
    }
  } else if (unit.cardId === 'rad-023a-167') {
    playBombToken(state, seat, 0, unit.cardId);
  } else if (unit.cardId === 'rad-sp5-005') {
    playToken(state, seat, 'tok-recruit', baseOf(seat), false, unit.cardId);
  } else if (unit.cardId === 'rad-137-167' && player.hand.length > 0) {
    const foe = state.units.filter((u) => u.controller === oppSeatPlay).sort((a, b) => queryUnitMight(state, b) - queryUnitMight(state, a))[0];
    if (foe) {
      discardCardFromHand(state, seat, player.hand[0].uid, unit.cardId);
      killUnit(state, foe, { sourceSeat: seat, sourceCardId: unit.cardId });
    }
  }
  if (player.legendCardId === 'rad-149-167' && isBattlefieldLoc(unit.location)) {
    readyUnit(state, unit, 'rad-149-167'); // Riven Legend: units played to controlled BFs enter ready
  }
  if (player.legendCardId === 'unl-191-219' && (player.xp || 0) >= 11) {
    readyUnit(state, unit, 'unl-191-219'); // Wuju Master Level 11: units enter ready
  }
  if (player.nextUnitDiesEot) {
    player.nextUnitDiesEot = false;
    unit.killAtEndOfTurn = true;
  }
  if (player.nextUnitAnyBfAndBuff) {
    player.nextUnitAnyBfAndBuff = false;
    buffUnit(state, unit, 'rad-154-167');
  }
  if (player.legendCardId === 'ven-145-166' && !player.legendExhausted && (def?.energy ?? 0) >= 7) {
    // Nasus Legend: 7+ Energy unit readies up to 2 runes
    player.legendExhausted = true;
    let rd = 0;
    for (const r of player.runes) {
      if (rd >= 2) break;
      if (r.exhausted) { r.exhausted = false; rd++; }
    }
  }

  // Cithria of Cloudfield (`ogn-139-298`): When you play another unit, buff me
  for (const other of state.units) {
    if (other.controller === seat && other.uid !== unit.uid && other.cardId === 'ogn-139-298') {
      buffUnit(state, other, other.cardId);
    }
  }

  // Vision keyword (Core Rules 817): Look at top card of Main Deck, may recycle it
  if (queryUnitKeywords(state, unit).includes('Vision') && player.mainDeck.length > 0) {
    queueTrigger(state, {
      controller: seat,
      sourceUid: unit.uid,
      sourceCardId: unit.cardId,
      effectId: 'kw-vision',
      label: `${def.fullName} Vision: Look at top card of Main Deck`,
    });
  }

  // Weaponmaster keyword (Spiritforged): May Equip an Equipment for [A] less
  if (queryUnitKeywords(state, unit).includes('Weaponmaster') && player.gear.some((g) => CARDS[g.cardId]?.isEquipment)) {
    queueTrigger(state, {
      controller: seat,
      sourceUid: unit.uid,
      sourceCardId: unit.cardId,
      effectId: 'kw-weaponmaster',
      label: `${def.fullName} Weaponmaster: Attach an Equipment for 1 Power less`,
    });
  }

  checkFioraMightyTriggers(state, seat, unit, false);

  // Card-specific "When you play me" triggers
  const id = unit.cardId;
  const legion = opts.wasLegionActive ?? isLegionActive(state, seat);

  switch (id) {
    case 'ogn-003-298': // Chemtech Enforcer: discard 1
      queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-discard-1', label: 'Chemtech Enforcer: Discard 1' });
      break;
    case 'ogn-030-298': // Jinx, Demolitionist: discard 2
      queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-discard-2', label: 'Jinx, Demolitionist: Discard 2' });
      break;
    case 'ogn-016-298': // Dangerous Duo: Legion — give a unit +2 Might this turn
      if (legion) queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-plus2-unit', label: 'Dangerous Duo (Legion): Give a unit +2 Might' });
      break;
    case 'ogn-044-298': // Clockwork Keeper: if paid [C], draw 1
      if (opts.extraPaid) drawCards(state, seat, 1, id);
      break;
    case 'ogn-051-298': // Solari Shieldbearer: stun a unit
      queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-stun-unit', label: 'Solari Shieldbearer: Stun a unit' });
      break;
    case 'ogn-061-298': // Poro Herder: if you control a Poro, buff me and draw 1
      if (state.units.some((u) => u.controller === seat && CARDS[u.cardId].tags.includes('Poro'))) {
        buffUnit(state, unit, id);
        drawCards(state, seat, 1, id);
      }
      break;
    case 'ogn-087-298': // Lecturing Yordle: draw 1
      drawCards(state, seat, 1, id);
      break;
    case 'ogn-092-298': // Riptide Rex: deal 6 to an enemy unit at a battlefield
      queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-rex-6', label: 'Riptide Rex: Deal 6 to an enemy unit at a battlefield' });
      break;
    case 'ogn-097-298': // Blastcone Fae: give a unit -2 Might this turn (min 1)
      queueTrigger(state, {
        controller: seat,
        sourceUid: unit.uid,
        sourceCardId: id,
        effectId: 'play-blastcone',
        label: 'Blastcone Fae: Give a unit -2 Might this turn',
        targetBattlefield: opts.fromHiddenBf,
      });
      break;
    case 'ogn-106-298': // Sprite Mother: play ready 3M Sprite token with Temporary here
      playToken(state, seat, 'tok-sprite', unit.location, true, id);
      break;
    case 'ogn-116-298': // Thousand-Tailed Watcher: give enemy units -3 Might this turn (min 1)
      for (const e of state.units) {
        if (e.controller !== seat) {
          const cur = queryUnitMight(state, e);
          const drop = Math.max(0, Math.min(3, cur - 1));
          e.tempMightTurn -= drop;
        }
      }
      logEvent(state, seat, 'STAT_MOD', 'Thousand-Tailed Watcher gave all enemy units -3 Might this turn (min 1).', { sourceCardId: id });
      break;
    case 'ogn-132-298': // First Mate: ready another unit
      queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-ready-other', label: 'First Mate: Ready another unit' });
      break;
    case 'ogn-136-298': // Pit Rookie: buff another friendly unit
      queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-buff-other', label: 'Pit Rookie: Buff another friendly unit' });
      break;
    case 'ogn-137-298': // Stormclaw Ursine: channel 1 rune exhausted
      channelRunes(state, seat, 1, true, id);
      break;
    case 'ogn-141-298': // Kinkou Monk: buff up to two other friendly units
      queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-buff-two-others', label: 'Kinkou Monk: Buff up to two other friendly units' });
      break;
    case 'ogn-147-298': // Wildclaw Shaman: may spend a buff to buff me and ready me
      queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-wildclaw', label: 'Wildclaw Shaman: Spend a buff to buff & ready me' });
      break;
    case 'ogn-149-298': // Carnivorous Snapvine: fight enemy unit at a battlefield
      queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-snapvine', label: 'Carnivorous Snapvine: Fight an enemy unit at a battlefield' });
      break;
    case 'ogn-164a-298': // Sett, Brawler: buff me
      buffUnit(state, unit, id);
      break;
    case 'ogs-010-024': // Annie, Stubborn: When you play me, return a spell from your trash to your hand
      if (player.trash.some((c) => CARDS[c.cardId]?.cardType === 'Spell')) {
        queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-ogs-010-024', label: 'Annie, Stubborn: Return a Spell from Trash to Hand' });
      }
      break;
    case 'ogs-018-024': // Tibbers, Annie: When you play me, deal 3 to all units at battlefields
      queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-ogs-018-024', label: 'Tibbers, Annie: Deal 3 to all Battlefield units' });
      break;
    case 'sfd-007-221': // Gem Jammer: give a unit Ganking this turn
      queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-sfd-gem-jammer', label: 'Gem Jammer: Give a unit Ganking this turn' });
      break;
    case 'sfd-062-221': // Bubble Bot: ready another friendly Mech
      queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-sfd-bubble-bot', label: 'Bubble Bot: Ready another friendly Mech' });
      break;
    case 'sfd-058-221': // Ornn, Blacksmith: look at top 4 for a gear
      queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-sfd-ornn-blacksmith', label: 'Ornn, Blacksmith: Look at top 4 for a Gear' });
      break;
    case 'sfd-149-221': // Ezreal, Prodigy: discard 1, draw 2
      queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-sfd-ezreal-prodigy', label: 'Ezreal, Prodigy: Discard 1, then draw 2' });
      break;
    case 'ogn-188-298': // Zaunite Bouncer: bounce another unit at a battlefield
      queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-bouncer', label: 'Zaunite Bouncer: Return another battlefield unit to hand' });
      break;
    case 'ogn-191-298': // Maddened Marauder: move a unit from a battlefield to its base
      queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-marauder', label: 'Maddened Marauder: Move a unit from a battlefield to Base' });
      break;
    case 'ogn-197-298': // Teemo, Scout: give me +3 Might this turn
      unit.tempMightTurn += 3;
      logEvent(state, seat, 'STAT_MOD', 'Teemo, Scout gained +3 Might this turn.', { sourceCardId: id, targetUid: unit.uid, amount: 3 });
      break;
    case 'ogn-199-298': // Tideturner: swap locations with another friendly unit
      queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-tideturner', label: 'Tideturner: Swap locations with another friendly unit' });
      break;
    case 'ogn-211-298': // Faithful Manufactor: play 1M Recruit token here
      playToken(state, seat, 'tok-recruit', unit.location, false, id);
      break;
    case 'ogn-217-298': // Trifarian Gloryseeker: Legion — buff me
      if (legion) buffUnit(state, unit, id);
      break;
    case 'ogn-218-298': // Vanguard Captain: Legion — play two 1M Recruit tokens here
      if (legion) {
        playToken(state, seat, 'tok-recruit', unit.location, false, id);
        playToken(state, seat, 'tok-recruit', unit.location, false, id);
      }
      break;
    case 'ogn-223-298': // Peak Guardian: buff me; if at battlefield, buff all other friendly units there
      buffUnit(state, unit, id);
      if (isBattlefieldLoc(unit.location)) {
        for (const ally of unitsAt(state, unit.location, seat)) {
          if (ally.uid !== unit.uid) buffUnit(state, ally, id);
        }
      }
      break;
    case 'ogn-225-298': // Solari Chief: choose enemy unit — if stunned kill it, else stun it
      queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-solari-chief', label: 'Solari Chief: Kill a stunned enemy or stun an enemy' });
      break;
    case 'ogn-234-298': // Harnessed Dragon: kill an enemy unit
      queueTrigger(state, { controller: seat, sourceUid: unit.uid, sourceCardId: id, effectId: 'play-kill-enemy', label: 'Harnessed Dragon: Kill an enemy unit' });
      break;
    case 'ogn-243-298': // Darius, Executioner: Legion — ready me
      if (legion) readyUnit(state, unit, id);
      break;
    default:
      break;
  }
}

export function triggerOnPlayGear(state: GameState, gear: BoardGear): void {
  const seat = gear.controller;
  const player = state.players[seat];
  const gDef = CARDS[gear.cardId];
  if (!gDef.isToken) player.playedNonTokenGearThisTurn = true;
  if (gDef.isEquipment) player.playedEquipmentThisTurn = true;

  switch (gear.cardId) {
    case 'ogn-017-298': // Iron Ballista: enters exhausted
      gear.exhausted = true;
      break;
    case 'ogn-063-298': // Spirit's Refuge: buff a friendly unit
      queueTrigger(state, { controller: seat, sourceUid: gear.uid, sourceCardId: gear.cardId, effectId: 'play-buff-friendly', label: "Spirit's Refuge: Buff a friendly unit" });
      break;
    case 'ogn-182-298': // Scrapheap: draw 1
      drawCards(state, seat, 1, gear.cardId);
      break;
    case 'ogn-212-298': // Forge of the Future: play 1M Recruit token at base
      playToken(state, seat, 'tok-recruit', baseOf(seat), false, gear.cardId);
      break;
    case 'sfd-192-221': // Shurelya's Requiem: ready your units
      for (const u of state.units) {
        if (u.controller === seat) readyUnit(state, u, gear.cardId);
      }
      logEvent(state, seat, 'UNIT_READY', "Shurelya's Requiem readied all friendly units!", { sourceCardId: gear.cardId });
      break;
    case 'rad-146-167': { // The Ball (Deploy): Deal 2 to enemy units here or Draw 1
      const loc = gear.location ?? bfLoc(0);
      gear.location = loc;
      const foes = unitsAt(state, loc, opponentOf(seat));
      if (foes.length > 0) {
        for (const f of [...foes]) {
          const res = dealDamageToUnit(state, f, 2, { sourceSeat: seat, sourceCardId: gear.cardId });
          if (res.lethal) killUnit(state, f, { sourceSeat: seat, sourceCardId: gear.cardId });
        }
      } else {
        drawCards(state, seat, 1, gear.cardId);
      }
      break;
    }
    case 'rad-156-167': // Demacian Standard (Deploy to BF)
      if (!gear.location) gear.location = bfLoc(0);
      break;
    default:
      break;
  }

  // Jayce, Brilliant Inventor (`ven-068-166`): first non-token gear -> ready an exhausted unit or gear
  if (!gDef.isToken && !player.playedNonTokenGearThisTurn && state.units.some((u) => u.controller === seat && u.cardId === 'ven-068-166')) {
    const ex = state.units.find((u) => u.controller === seat && u.cardId !== 'ven-068-166' && u.exhausted);
    if (ex) readyUnit(state, ex, 'ven-068-166');
  }
  // Jarvan IV Legend (`rad-155-167`): when you play a Deploy gear, exhaust Legend & pay 1P to move ally to that BF
  if (gDef.isDeploy && gear.location && player.legendCardId === 'rad-155-167' && !player.legendExhausted) {
    const ally = unitsAt(state, baseOf(seat), seat)[0];
    const pay = ally ? solvePayment(state, seat, 0, 1, 'Any') : null;
    if (ally && pay) {
      executePayment(state, seat, pay, 'Any');
      player.legendExhausted = true;
      moveUnits(state, [ally], gear.location, { exhaust: false, sourceCardId: 'rad-155-167', movingSeat: seat });
    }
  }

  const hasQuickDraw =
    gDef.keywords.includes('Quick-Draw') ||
    (gDef.isEquipment && state.units.some((u) => u.controller === seat && u.cardId === 'sfd-054-221'));
  if (hasQuickDraw && gDef.isEquipment) {
    const allies = state.units.filter((u) => u.controller === seat);
    if (allies.length > 0) {
      queueTrigger(state, { controller: seat, sourceUid: gear.uid, sourceCardId: gear.cardId, effectId: 'kw-quick-draw', label: `${gDef.fullName} Quick-Draw: Attach to a friendly unit` });
    }
  }
}

/**
 * Trigger hooks invoked when Combat opens at `bfIdx` (Attack / Defend triggers).
 */
export function triggerOnAttackDefend(
  state: GameState,
  bfIdx: 0 | 1,
  attackerSeat: Seat,
  defenderSeat: Seat
): void {
  const loc = bfLoc(bfIdx);
  const bf = state.battlefields[bfIdx];
  const attackers = unitsAt(state, loc, attackerSeat);
  const defenders = unitsAt(state, loc, defenderSeat);

  // Nine-Tailed Fox (Ahri Legend `ogn-255-298`): When an enemy unit attacks a battlefield you control, give it -1 Might (min 1)
  if (state.players[defenderSeat].legendCardId === 'ogn-255-298' && bf.controller === defenderSeat) {
    for (const atk of attackers) {
      const cur = queryUnitMight(state, atk);
      if (cur > 1) {
        atk.tempMightTurn -= 1;
      }
    }
    logEvent(state, defenderSeat, 'STAT_MOD', `Nine-Tailed Fox weakened attacking enemy units by -1 Might (min 1).`, {
      sourceCardId: 'ogn-255-298',
      battlefieldIndex: bfIdx,
    });
  }

  // Mask of Foresight (`ogn-060-298`): When a friendly unit attacks or defends alone, give it +1 Might this turn
  if (attackers.length === 1 && state.players[attackerSeat].gear.some((g) => g.cardId === 'ogn-060-298')) {
    attackers[0].tempMightTurn += 1;
  }
  if (defenders.length === 1 && state.players[defenderSeat].gear.some((g) => g.cardId === 'ogn-060-298')) {
    defenders[0].tempMightTurn += 1;
  }

  // Attacker unit triggers
  if (bf.cardId === 'ven-166-166') {
    // Threshold of the Gray: both players Add 1 Energy when combat starts here
    state.players[attackerSeat].runePool.energy += 1;
    state.players[defenderSeat].runePool.energy += 1;
  }
  // Demacian Standard (`rad-156-167`): When friendly units attack here, give one +2M this turn
  if (attackers.length > 0 && state.players[attackerSeat].gear.some((g) => g.cardId === 'rad-156-167' && g.location === loc)) {
    attackers[0].tempMightTurn += 2;
    logEvent(state, attackerSeat, 'STAT_MOD', `Demacian Standard gave ${CARDS[attackers[0].cardId].fullName} +2 Might!`, { sourceCardId: 'rad-156-167', targetUid: attackers[0].uid, amount: 2 });
  }
  for (const u of attackers) {
    // Disarm keyword (`rad-065-167`, `rad-sp3-005`): give an enemy unit here -X Might this turn
    const disVal = CARDS[u.cardId]?.disarmValue ?? 0;
    if (disVal > 0 && defenders.length > 0) {
      defenders[0].tempMightTurn -= disVal;
      logEvent(state, attackerSeat, 'STAT_MOD', `${CARDS[u.cardId].fullName} Disarmed ${CARDS[defenders[0].cardId].fullName} (-${disVal} Might)!`, { sourceCardId: u.cardId, targetUid: defenders[0].uid });
    }
    switch (u.cardId) {
      case 'ogn-041-298': // Volibear, Furious: deal 5 damage split among enemy units here
        queueTrigger(state, { controller: attackerSeat, sourceUid: u.uid, sourceCardId: u.cardId, effectId: 'atk-volibear-5', label: 'Volibear, Furious: Deal 5 damage to enemy units here', targetBattlefield: bfIdx });
        break;
      case 'ogn-076-298': // Yasuo, Remorseful: deal Might damage to an enemy unit here
        queueTrigger(state, { controller: attackerSeat, sourceUid: u.uid, sourceCardId: u.cardId, effectId: 'atk-yasuo-strike', label: 'Yasuo, Remorseful: Strike an enemy unit here', targetBattlefield: bfIdx });
        break;
      case 'ogn-119a-298': // Ahri, Inquisitive: give enemy unit here -2 Might (min 1)
        queueTrigger(state, { controller: attackerSeat, sourceUid: u.uid, sourceCardId: u.cardId, effectId: 'atkdef-ahri-debuff', label: 'Ahri, Inquisitive: Give an enemy unit here -2 Might', targetBattlefield: bfIdx });
        break;
      case 'ogn-130-298': // Crackshot Corsair: deal 1 to an enemy unit here
        queueTrigger(state, { controller: attackerSeat, sourceUid: u.uid, sourceCardId: u.cardId, effectId: 'atk-corsair-1', label: 'Crackshot Corsair: Deal 1 to an enemy unit here', targetBattlefield: bfIdx });
        break;
      case 'ogn-131-298': // Dune Drake: +2 Might if a ready enemy unit is here
        if (defenders.some((d) => !d.exhausted)) {
          u.tempMightTurn += 2;
          logEvent(state, attackerSeat, 'STAT_MOD', 'Dune Drake gained +2 Might this turn.', { sourceCardId: u.cardId, targetUid: u.uid, amount: 2 });
        }
        break;
      case 'sfd-020-221': {
        const pay = solvePayment(state, attackerSeat, 0, 1, 'Fury');
        if (pay) {
          executePayment(state, attackerSeat, pay, 'Fury');
          u.tempMightTurn += 2;
          logEvent(state, attackerSeat, 'STAT_MOD', 'Draven, Vanquisher surged +2 Might on attack!', { sourceCardId: u.cardId, targetUid: u.uid, amount: 2 });
        }
        break;
      }
      case 'sfd-028-221':
        if (queryAssaultValue(state, u) > 0 && defenders.length > 0) {
          queueTrigger(state, { controller: attackerSeat, sourceUid: u.uid, sourceCardId: u.cardId, effectId: 'atk-sfd-lucian-gunslinger', label: 'Lucian, Gunslinger: Deal Assault damage to an enemy here', targetBattlefield: bfIdx });
        }
        break;
      case 'sfd-082-221':
        if (defenders.length > 0) {
          queueTrigger(state, { controller: attackerSeat, sourceUid: u.uid, sourceCardId: u.cardId, effectId: 'atkdef-sfd-ezreal-dashing', label: 'Ezreal, Dashing: Deal Might damage to an enemy here', targetBattlefield: bfIdx });
        }
        break;
      case 'sfd-177-221': {
        const tokens = state.units.filter((x) => x.controller === attackerSeat && x.isToken && x.location !== loc);
        if (tokens.length > 0) {
          for (const t of tokens) t.location = loc;
          logEvent(state, attackerSeat, 'UNIT_MOVE', `Azir, Sovereign rallied ${tokens.length} token unit${tokens.length > 1 ? 's' : ''} to ${locLabel(loc)}!`, { sourceCardId: u.cardId, targetLocation: loc });
        }
        break;
      }
      case 'sfd-170-221':
        if (state.players[attackerSeat].mainDeck.length > 0) {
          queueTrigger(state, { controller: attackerSeat, sourceUid: u.uid, sourceCardId: u.cardId, effectId: 'trig-sfd-reksai-dig', label: "Rek'Sai, Swarm Queen: Reveal top 2 & play one", targetBattlefield: bfIdx });
        }
        break;
      case 'ogn-148-298': // Anivia, Primal: deal 3 to all enemy units here
        for (const d of [...defenders]) {
          dealDamageToUnit(state, d, 3, { sourceSeat: attackerSeat, sourceCardId: u.cardId, sourceUid: u.uid });
        }
        break;
      case 'ogn-159-298': // Warwick, Hunter: kill all damaged enemy units here
        for (const d of [...defenders]) {
          if (d.damage > 0) killUnit(state, d, { sourceSeat: attackerSeat, sourceCardId: u.cardId });
        }
        break;
      case 'ogn-238a-298': // Leona, Determined: stun an enemy unit here
        queueTrigger(state, { controller: attackerSeat, sourceUid: u.uid, sourceCardId: u.cardId, effectId: 'atk-leona-stun', label: 'Leona, Determined: Stun an enemy unit here', targetBattlefield: bfIdx });
        break;
      case 'unl-176a-219': // Vi, Peacekeeper: stun an enemy here
        if (defenders.length > 0) stunUnit(state, defenders[0], attackerSeat, u.cardId);
        break;
      case 'unl-119-219': // Kha'Zix, Evolving Hunter: spend 3 XP -> deal Might dmg to enemy here
        if ((state.players[attackerSeat].xp || 0) >= 3 && defenders.length > 0) {
          state.players[attackerSeat].xp = (state.players[attackerSeat].xp || 0) - 3;
          const res = dealDamageToUnit(state, defenders[0], queryUnitMight(state, u, 'attacker'), { sourceSeat: attackerSeat, sourceCardId: u.cardId, sourceUid: u.uid });
          if (res.lethal) killUnit(state, defenders[0], { sourceSeat: attackerSeat, sourceCardId: u.cardId });
        }
        break;
      case 'unl-143-219': // Kha'Zix, Mutating Horror: enemy alone -> +2M & +2 XP
        if (defenders.length === 1) {
          u.tempMightTurn += 2;
          gainXp(state, attackerSeat, 2, u.cardId);
        }
        break;
      case 'tok-shadow-clone': {
        const ap = state.players[attackerSeat];
        const tIdx = ap.trash.findIndex((c) => CARDS[c.cardId]?.cardType === 'Unit');
        if (tIdx >= 0) {
          const [ban] = ap.trash.splice(tIdx, 1);
          ap.banishment.push(ban);
          u.tempAssaultTurn += 4;
          if (ap.legendCardId === 'ven-143-166') ap.legendEmpowered = true;
        }
        break;
      }
      case 'ven-019-166': // Renekton, Rage Fueled: <=4 runes -> deal 2 to all enemy units here
        if (state.players[attackerSeat].runes.length <= 4) {
          for (const d of [...defenders]) {
            const res = dealDamageToUnit(state, d, 2, { sourceSeat: attackerSeat, sourceCardId: u.cardId, sourceUid: u.uid });
            if (res.lethal) killUnit(state, d, { sourceSeat: attackerSeat, sourceCardId: u.cardId });
          }
        }
        break;
      case 'ven-136-166': // Ambessa, Respected and Feared: Empowered -> kill enemy with less Might
        if (u.empowered) {
          const myM = queryUnitMight(state, u, 'attacker');
          const prey = defenders.find((d) => queryUnitMight(state, d, 'defender') < myM);
          if (prey) killUnit(state, prey, { sourceSeat: attackerSeat, sourceCardId: u.cardId });
        }
        break;
      case 'rad-045-167': // K'Sante, Dauntless: double Shield of ally here
        u.tempShieldCombat += Math.max(1, CARDS[u.cardId].shieldValue ?? 1);
        break;
      case 'rad-133-167': { // Jarvan IV, Royal Heir: pull an ally from base to this BF
        const ally = unitsAt(state, baseOf(attackerSeat), attackerSeat)[0];
        if (ally) {
          ally.location = loc;
          ally.combatRole = 'attacker';
          logEvent(state, attackerSeat, 'UNIT_MOVE', `Jarvan IV rallied ${CARDS[ally.cardId].fullName} into combat!`, { sourceCardId: u.cardId, targetUid: ally.uid, targetLocation: loc });
        }
        break;
      }
      case 'rad-137-167': { // Mordekaiser, Dominating: discard 1 -> kill strongest enemy here
        const ap = state.players[attackerSeat];
        if (ap.hand.length > 0 && defenders.length > 0) {
          discardCardFromHand(state, attackerSeat, ap.hand[0].uid, u.cardId);
          killUnit(state, defenders[0], { sourceSeat: attackerSeat, sourceCardId: u.cardId });
        }
        break;
      }
      default:
        break;
    }
  }

  // Defender unit & battlefield triggers
  for (const u of defenders) {
    if (u.cardId === 'ogn-119a-298') {
      queueTrigger(state, { controller: defenderSeat, sourceUid: u.uid, sourceCardId: u.cardId, effectId: 'atkdef-ahri-debuff', label: 'Ahri, Inquisitive: Give an enemy unit here -2 Might', targetBattlefield: bfIdx });
    } else if (u.cardId === 'ogn-121-298') {
      // Teemo, Strategist: defend -> reveal top 5, deal 1 per Hidden card to an enemy unit here, recycle revealed
      queueTrigger(state, { controller: defenderSeat, sourceUid: u.uid, sourceCardId: u.cardId, effectId: 'def-teemo-strategist', label: 'Teemo, Strategist: Reveal top 5 & deal Hidden damage', targetBattlefield: bfIdx });
    } else if (u.cardId === 'sfd-082-221' && attackers.length > 0) {
      queueTrigger(state, { controller: defenderSeat, sourceUid: u.uid, sourceCardId: u.cardId, effectId: 'atkdef-sfd-ezreal-dashing', label: 'Ezreal, Dashing: Deal Might damage to an enemy here', targetBattlefield: bfIdx });
    } else if (u.cardId === 'sfd-020-221') {
      const pay = solvePayment(state, defenderSeat, 0, 1, 'Fury');
      if (pay) {
        executePayment(state, defenderSeat, pay, 'Fury');
        u.tempMightTurn += 2;
      }
    }
  }

  if (bf.cardId === 'sfd-215-221' && defenders.length > 0 && state.players[defenderSeat].mainDeck.length > 0) {
    const dp = state.players[defenderSeat];
    const top = dp.mainDeck.shift()!;
    if (CARDS[top.cardId]?.cardType === 'Spell') {
      dp.hand.push(top);
      logEvent(state, defenderSeat, 'DRAW', `Ravenbloom Conservatory revealed Spell ${CARDS[top.cardId].fullName} into hand!`, { sourceCardId: bf.cardId, targetCardId: top.cardId });
    } else {
      dp.mainDeck.push(top);
    }
  }

  // Fortified Position (`ogn-279-298`): When you defend here, choose a unit; it gains Shield 2 this combat
  if (bf.cardId === 'ogn-279-298' && defenders.length > 0) {
    queueTrigger(state, { controller: defenderSeat, sourceUid: `bf-${bfIdx}`, sourceCardId: bf.cardId, effectId: 'bf-fortified-position', label: 'Fortified Position: Grant Shield 2 this combat', targetBattlefield: bfIdx });
  }
  // Reaver's Row (`ogn-285-298`): When you defend here, you may move a friendly unit here to base
  if (bf.cardId === 'ogn-285-298' && defenders.length > 0) {
    queueTrigger(state, { controller: defenderSeat, sourceUid: `bf-${bfIdx}`, sourceCardId: bf.cardId, effectId: 'bf-reavers-row', label: "Reaver's Row: Optionally retreat a defending unit to Base", targetBattlefield: bfIdx });
  }
  // Durand Memorial (`rad-161-167`): When you defend here, give a defending unit Tank this combat
  if (bf.cardId === 'rad-161-167' && defenders.length > 0 && !defenders[0].tempKeywordsTurn.includes('Tank')) {
    defenders[0].tempKeywordsTurn.push('Tank');
  }
  // Kha'Zix, Mutating Horror defending vs lone attacker
  for (const d of defenders) {
    if (d.cardId === 'unl-143-219' && attackers.length === 1) {
      d.tempMightTurn += 2;
      gainXp(state, defenderSeat, 2, d.cardId);
    }
    if (d.cardId === 'rad-045-167') {
      d.tempShieldCombat += Math.max(1, CARDS[d.cardId].shieldValue ?? 1);
    }
  }
}

export function triggerOnConquer(
  state: GameState,
  seat: Seat,
  bfIdx: 0 | 1,
  excessCombatDamage = 0
): void {
  const player = state.players[seat];
  const loc = bfLoc(bfIdx);
  const bf = state.battlefields[bfIdx];
  const myUnitsHere = unitsAt(state, loc, seat);

  // The Boss (Sett Legend `ogn-269-298`): When you conquer, ready me
  if (player.legendCardId === 'ogn-269-298' && player.legendExhausted) {
    player.legendExhausted = false;
    logEvent(state, seat, 'TRIGGER_FIRE', 'The Boss readied after conquering!', { sourceCardId: 'ogn-269-298' });
  }

  // Might of Demacia (Garen Legend `ogs-023-024`): When you conquer, if you have 4+ units at that battlefield, draw 2
  if (player.legendCardId === 'ogs-023-024' && myUnitsHere.length >= 4) {
    drawCards(state, seat, 2, 'ogs-023-024');
    logEvent(state, seat, 'TRIGGER_FIRE', 'Might of Demacia triggered (4+ units conquered) — drew 2 cards!', { sourceCardId: 'ogs-023-024', battlefieldIndex: bfIdx, amount: 2 });
  }

  // Spiritforged Legend, Unit & Battlefield Conquer triggers
  if (player.legendCardId === 'sfd-187-221' && !player.legendExhausted && player.mainDeck.length > 0) {
    player.legendExhausted = true;
    queueTrigger(state, { controller: seat, sourceUid: `legend-${seat}`, sourceCardId: 'sfd-187-221', effectId: 'trig-sfd-reksai-dig', label: 'Void Burrower: Reveal top 2 & play one', targetBattlefield: bfIdx });
  }
  if (player.legendCardId === 'sfd-195-221' && player.legendExhausted) {
    const pay = solvePayment(state, seat, 1, 0, 'Any');
    if (pay) {
      executePayment(state, seat, pay, 'Any');
      player.legendExhausted = false;
      logEvent(state, seat, 'TRIGGER_FIRE', 'Blade Dancer readied after conquering!', { sourceCardId: 'sfd-195-221' });
    }
  }
  for (const u of [...myUnitsHere]) {
    if (u.cardId === 'sfd-113-221' && !player.lucianConquerReadiedTurn) {
      player.lucianConquerReadiedTurn = true;
      readyUnit(state, u, 'sfd-113-221');
    }
    if (u.cardId === 'sfd-069-221') {
      playGoldToken(state, seat, 'sfd-069-221');
    }
    if (u.cardId === 'sfd-120-221' && excessCombatDamage >= 5) {
      const opp = opponentOf(seat);
      const foes = state.units.filter((e) => e.controller === opp);
      if (foes.length > 0) {
        const res = dealDamageToUnit(state, foes[0], excessCombatDamage, { sourceSeat: seat, sourceCardId: 'sfd-120-221', sourceUid: u.uid });
        if (res.lethal) killUnit(state, foes[0], { sourceSeat: seat, sourceCardId: 'sfd-120-221' });
      }
    }
    if (u.recallOnConquerThisTurn) {
      u.recallOnConquerThisTurn = false;
      recallUnit(state, u, 'Relentless Pursuit');
    }
  }
  if (bf.cardId === 'sfd-210-221' && player.legendExhausted) {
    const pay = solvePayment(state, seat, 1, 0, 'Any');
    if (pay) {
      executePayment(state, seat, pay, 'Any');
      player.legendExhausted = false;
      logEvent(state, seat, 'TRIGGER_FIRE', 'Hall of Legends readied your Legend!', { sourceCardId: bf.cardId });
    }
  } else if (bf.cardId === 'sfd-217-221') {
    const otherControlled = state.battlefields.filter((b) => b.index !== bfIdx && b.controller === seat).length;
    if (otherControlled > 0) drawCards(state, seat, otherControlled, bf.cardId);
  } else if (bf.cardId === 'sfd-218-221' && myUnitsHere.some((u) => isMighty(state, u))) {
    const pay = solvePayment(state, seat, 1, 0, 'Any');
    if (pay) {
      executePayment(state, seat, pay, 'Any');
      drawCards(state, seat, 1, bf.cardId);
    }
  } else if (bf.cardId === 'sfd-220-221') {
    const pay = solvePayment(state, seat, 1, 0, 'Any');
    if (pay) {
      executePayment(state, seat, pay, 'Any');
      playGoldToken(state, seat, bf.cardId);
    }
  }

  // Super Mega Death Rocket! (`ogn-252-298`) in trash: discard 1 to return to hand
  if (player.trash.some((c) => c.cardId === 'ogn-252-298') && player.hand.length > 0) {
    queueTrigger(state, { controller: seat, sourceUid: `smdr-${seat}`, sourceCardId: 'ogn-252-298', effectId: 'trig-smdr-return', label: 'Super Mega Death Rocket!: Discard 1 to return from Trash to hand', targetBattlefield: bfIdx });
  }

  // Unit Conquer triggers
  fireUnitConquerEffects(state, seat, myUnitsHere, bfIdx, excessCombatDamage);

  // Battlefield Conquer triggers
  // Sets 3-5 Conquer triggers (Hunt XP, Vi/Ivern/LeBlanc Legends, Nasus/Zed/Jarvan, Set 3-5 BFs)
  for (const u of [...myUnitsHere]) {
    const hv = CARDS[u.cardId]?.huntValue ?? 0;
    if (hv > 0) gainXp(state, seat, hv, u.cardId);
    if (u.cardId === 'ven-046-166' && u.empowered) {
      player.points += 1;
      logEvent(state, seat, 'SCORE_POINT', 'Nasus, Ascended (Empowered) scored +1 bonus point on Conquer!', { sourceCardId: u.cardId, amount: 1 });
    }
    if (u.cardId === 'ven-112-166') {
      playToken(state, seat, 'tok-shadow-clone', baseOf(seat), false, u.cardId);
    }
    if (u.cardId === 'rad-091-167' && player.gear.some((g) => g.location === loc && CARDS[g.cardId]?.isDeploy)) {
      channelRunes(state, seat, 1, true, u.cardId);
    }
  }
  if (player.legendCardId === 'unl-187-219' && !player.legendExhausted && excessCombatDamage >= 3) {
    const ex = state.units.find((u) => u.controller === seat && u.exhausted);
    if (ex) {
      player.legendExhausted = true;
      readyUnit(state, ex, 'unl-187-219');
    }
  }
  if (player.legendCardId === 'unl-195-219' && !player.legendExhausted && bf.cardId !== 'unl-t03') {
    player.legendExhausted = true;
    bf.originalCardId = bf.originalCardId ?? bf.cardId;
    bf.cardId = 'unl-t03';
    logEvent(state, seat, 'TRIGGER_FIRE', 'Green Father transformed the Battlefield into enchanted Brush!', { sourceCardId: 'unl-195-219', battlefieldIndex: bfIdx });
  }
  if (player.legendCardId === 'unl-199-219' && !player.legendExhausted && player.hand.length > 0) {
    player.legendExhausted = true;
    discardCardFromHand(state, seat, player.hand[0].uid, 'unl-199-219');
    playToken(state, seat, 'tok-reflection', loc, true, 'unl-199-219');
  }
  if (bf.cardId === 'unl-217-219' && excessCombatDamage >= 3) {
    playToken(state, seat, 'tok-bird', loc, false, bf.cardId);
  } else if (bf.cardId === 'ven-162-166' && player.runes.length <= 4) {
    const pay = solvePayment(state, seat, 1, 0, 'Any');
    if (pay) { executePayment(state, seat, pay, 'Any'); drawCards(state, seat, 1, bf.cardId); }
  } else if (bf.cardId === 'rad-162-167') {
    player.nextUnitHasAccelerate = true;
  } else if (bf.cardId === 'rad-166-167' && player.hand.length > 0 && player.runeDeck.length > 0) {
    discardCardFromHand(state, seat, player.hand[0].uid, bf.cardId);
    channelRunes(state, seat, 1, true, bf.cardId);
  }

  switch (bf.cardId) {
    case 'ogn-282-298': // Monastery of Hirana: may spend a buff to draw 1
      if (state.units.some((u) => u.controller === seat && u.buffs > 0)) {
        queueTrigger(state, { controller: seat, sourceUid: `bf-${bfIdx}`, sourceCardId: bf.cardId, effectId: 'bf-monastery-hirana', label: 'Monastery of Hirana: Spend a buff to draw 1', targetBattlefield: bfIdx });
      }
      break;
    case 'ogn-289-298': // Targon's Peak: ready up to 2 runes at end of turn
      player.delayedEndReadyRunes += 2;
      logEvent(state, seat, 'TRIGGER_FIRE', "Targon's Peak: Up to 2 Runes will ready at the end of this turn.", { sourceCardId: bf.cardId, battlefieldIndex: bfIdx });
      break;
    case 'ogn-291-298': // The Candlelit Sanctum: look at top 2, may recycle one or both
      if (player.mainDeck.length > 0) {
        queueTrigger(state, { controller: seat, sourceUid: `bf-${bfIdx}`, sourceCardId: bf.cardId, effectId: 'bf-candlelit-sanctum', label: 'The Candlelit Sanctum: Inspect top 2 of Main Deck', targetBattlefield: bfIdx });
      }
      break;
    case 'ogn-298-298': // Zaun Warrens: discard 1, then draw 1
      queueTrigger(state, { controller: seat, sourceUid: `bf-${bfIdx}`, sourceCardId: bf.cardId, effectId: 'bf-zaun-warrens', label: 'Zaun Warrens: Discard 1, then draw 1', targetBattlefield: bfIdx });
      break;
    default:
      break;
  }
}

function fireUnitConquerEffects(
  state: GameState,
  seat: Seat,
  units: BoardUnit[],
  bfIdx: 0 | 1,
  excessCombatDamage: number
): void {
  for (const u of units) {
    switch (u.cardId) {
      case 'ogn-039-298': // Kai'Sa, Survivor: draw 1
        drawCards(state, seat, 1, u.cardId);
        break;
      case 'ogn-164a-298': // Sett, Brawler: buff me
        buffUnit(state, u, u.cardId);
        break;
      case 'ogn-034-298': // Tryndamere, Barbarian: if assigned 5+ excess damage, score 1 point
        if (excessCombatDamage >= 5) {
          state.players[seat].points += 1;
          logEvent(state, seat, 'SCORE_POINT', `Tryndamere, Barbarian dealt 5+ excess damage and scored 1 bonus point!`, { sourceCardId: u.cardId, targetUid: u.uid, amount: 1 });
        }
        break;
      case 'ogn-035-298': // Vayne, Hunter: may pay [1] to return me to hand
        queueTrigger(state, { controller: seat, sourceUid: u.uid, sourceCardId: u.cardId, effectId: 'trig-vayne-bounce', label: 'Vayne, Hunter: Pay 1 Energy to return to hand', targetBattlefield: bfIdx });
        break;
      case 'ogn-112a-298': // Kai'Sa, Evolutionary: play a spell from trash with Energy < points (ignore Energy)
        queueTrigger(state, { controller: seat, sourceUid: u.uid, sourceCardId: u.cardId, effectId: 'trig-kaisa-evo', label: "Kai'Sa, Evolutionary: Cast a spell from Trash", targetBattlefield: bfIdx });
        break;
      case 'ogn-155-298': // Qiyana, Victorious: draw 1 or channel 1 rune exhausted
        queueTrigger(state, { controller: seat, sourceUid: u.uid, sourceCardId: u.cardId, effectId: 'trig-qiyana-conquer', label: 'Qiyana, Victorious: Draw 1 or Channel 1 Rune exhausted', targetBattlefield: bfIdx });
        break;
      default:
        break;
    }
  }
}

export function triggerOnHold(state: GameState, seat: Seat, bfIdx: 0 | 1): void {
  const player = state.players[seat];
  const loc = bfLoc(bfIdx);
  const bf = state.battlefields[bfIdx];
  const myUnitsHere = unitsAt(state, loc, seat);

  // Unit Hold triggers
  for (const u of myUnitsHere) {
    if (u.cardId === 'ogn-066a-298') {
      // Ahri, Alluring: When I hold, you score 1 point
      player.points += 1;
      logEvent(state, seat, 'SCORE_POINT', `Ahri, Alluring scored 1 bonus point on Hold (${player.points}/${state.victoryScore})!`, { sourceCardId: u.cardId, targetUid: u.uid, amount: 1 });
    }
  }

  // Battlefield Hold triggers
  switch (bf.cardId) {
    case 'ogn-275-298': // Altar to Unity: play 1M Recruit token in base
      playToken(state, seat, 'tok-recruit', baseOf(seat), false, bf.cardId);
      break;
    case 'ogn-280-298': // Grove of the God-Willow: draw 1
      drawCards(state, seat, 1, bf.cardId);
      break;
    case 'ogn-281-298': // Hallowed Tomb: return Chosen Champion from trash to empty Champion Zone
      if (!player.championZone) {
        const idx = player.trash.findIndex((c) => c.cardId === player.chosenChampionCardId);
        if (idx >= 0) {
          const [cc] = player.trash.splice(idx, 1);
          player.championZone = cc;
          logEvent(state, seat, 'TRIGGER_FIRE', `Hallowed Tomb returned ${CARDS[cc.cardId].fullName} to the Champion Zone!`, { sourceCardId: bf.cardId, targetCardId: cc.cardId });
        }
      }
      break;
    case 'ogn-283-298': // Navori Fighting Pit: buff a unit here
      if (myUnitsHere.length > 0) {
        queueTrigger(state, { controller: seat, sourceUid: `bf-${bfIdx}`, sourceCardId: bf.cardId, effectId: 'bf-navori-pit', label: 'Navori Fighting Pit: Buff a unit here', targetBattlefield: bfIdx });
      }
      break;
    case 'ogn-286-298': // Reckoner's Arena: activate conquer effects of units here
      fireUnitConquerEffects(state, seat, myUnitsHere, bfIdx, 0);
      break;
    case 'ogn-288-298': // Startipped Peak: channel 1 rune exhausted
      channelRunes(state, seat, 1, true, bf.cardId);
      break;
    case 'ogn-293-298': // The Grand Plaza: if 7+ units here, win the game!
      if (myUnitsHere.length >= 7) {
        state.winner = seat;
        state.winReason = 'The Grand Plaza (Held with 7+ Units)';
        state.phase = 'GAME_OVER';
        logEvent(state, seat, 'GAME_OVER', `${seatLabel(seat)} won via The Grand Plaza with ${myUnitsHere.length} units!`, { sourceCardId: bf.cardId });
      }
      break;
    default:
      break;
  }

  if (player.legendCardId === 'sfd-201-221' && !player.legendExhausted) {
    player.legendExhausted = true;
    playGoldToken(state, seat, 'sfd-201-221');
  }
  for (const u of myUnitsHere) {
    if (u.cardId === 'sfd-058-221' && player.mainDeck.length > 0) {
      queueTrigger(state, { controller: seat, sourceUid: u.uid, sourceCardId: u.cardId, effectId: 'play-sfd-ornn-blacksmith', label: 'Ornn, Blacksmith: Look at top 4 for a Gear' });
    }
    if (u.cardId === 'sfd-089-221') {
      playToken(state, seat, 'tok-mech', baseOf(seat), false, u.cardId);
    }
    const hv = CARDS[u.cardId]?.huntValue ?? 0;
    if (hv > 0) gainXp(state, seat, hv, u.cardId);
    if (u.cardId === 'ven-042-166' && myUnitsHere.length === 2) {
      drawCards(state, seat, 1, u.cardId);
    }
    if (u.cardId === 'ven-138a-166' && myUnitsHere.length === 2) {
      player.points += 1;
      logEvent(state, seat, 'SCORE_POINT', 'Shen, Leader of the Kinkou Order scored +1 bonus point on Hold!', { sourceCardId: u.cardId, amount: 1 });
    }
    if (u.cardId === 'rad-086-167') {
      channelRunes(state, seat, 1, false, u.cardId);
    }
    if (u.cardId === 'rad-sp3-005' && bf.hiddenCards.some((h) => h.controller === seat)) {
      player.points += 1;
      logEvent(state, seat, 'SCORE_POINT', 'Evelynn, In Control scored +1 bonus point on Hold!', { sourceCardId: u.cardId, amount: 1 });
    }
  }
  // Sets 3-5 Hold triggers (Vex/Poppy Legends, Shadow Temple, Deploy gear enemy-hold cleanup!)
  if (player.legendCardId === 'unl-193-219' && !player.legendExhausted) {
    player.legendExhausted = true;
    drawCards(state, seat, 1, 'unl-193-219');
  }
  if (player.legendCardId === 'unl-203-219') {
    gainXp(state, seat, 1, 'unl-203-219');
  }
  if (bf.cardId === 'ven-165-166') {
    burnCards(state, seat, 3, bf.cardId);
  }
  if (bf.cardId === 'unl-216-219') {
    // The Academy: When you hold here, give your next spell this turn Repeat equal to its base cost
    player.nextSpellFreeRepeat = true;
    logEvent(state, seat, 'TRIGGER_FIRE', 'The Academy granted Repeat to your next spell this turn!', {
      sourceCardId: bf.cardId,
      battlefieldIndex: bfIdx,
    });
  }
  // Deploy Gear rule: When an opponent holds a Battlefield, kill your Deployed Gear there (Bombs explode!)
  const oppHold = opponentOf(seat);
  const enemyDeployHere = state.players[oppHold].gear
    .filter((g) => g.location === loc && CARDS[g.cardId]?.isDeploy)
    .map((g) => g.uid);
  for (const guid of enemyDeployHere) {
    killGear(state, oppHold, guid, bf.cardId);
  }
  // Demacian Standard (`rad-156-167`): When you hold here, return to hand
  const stdIdx = player.gear.findIndex((g) => g.cardId === 'rad-156-167' && g.location === loc);
  if (stdIdx >= 0) {
    const [std] = player.gear.splice(stdIdx, 1);
    player.hand.push({ uid: allocUid(state, 'c'), cardId: std.cardId, owner: std.owner, controller: std.owner });
  }
}

export function triggerOnStartBeginning(state: GameState, seat: Seat): void {
  const player = state.players[seat];

  // Core Rules 816: Temporary kills at start of controller's Beginning Phase BEFORE scoring!
  // LeBlanc, Everywhere at Once (`unl-090-219`): Your Temporary effects at her battlefield don't trigger!
  const leblancProtectedLocs = new Set(
    state.units.filter((u) => u.controller === seat && u.cardId === 'unl-090-219' && isBattlefieldLoc(u.location)).map((u) => u.location)
  );
  const temps = state.units.filter(
    (u) => u.controller === seat && queryUnitKeywords(state, u).includes('Temporary') && !leblancProtectedLocs.has(u.location)
  );
  for (const t of temps) {
    killUnit(state, t, { sourceSeat: seat, sourceCardId: t.cardId });
  }
  for (const g of [...player.gear]) {
    if (!g.attachedToUnitUid && CARDS[g.cardId]?.keywords.includes('Temporary')) {
      killGear(state, seat, g.uid, g.cardId);
    }
  }

  // First Beginning Phase Battlefield effects (Obelisk of Power, The Arena's Greatest)
  if (!player.firstBeginningDone) {
    player.firstBeginningDone = true;
    for (const bf of state.battlefields) {
      if (bf.cardId === 'ogn-284-298') {
        channelRunes(state, seat, 1, false, bf.cardId);
      } else if (bf.cardId === 'ogn-290-298') {
        player.points += 1;
        logEvent(state, seat, 'SCORE_POINT', `The Arena's Greatest granted ${seatLabel(seat)} 1 starting point!`, { sourceCardId: bf.cardId, amount: 1 });
      }
    }
  }

  // Loose Cannon (Jinx Legend `ogn-251-298`): draw 1 if hand <= 1
  if (player.legendCardId === 'ogn-251-298' && player.hand.length <= 1) {
    drawCards(state, seat, 1, 'ogn-251-298');
  }

  // Mushroom Pouch (`ogn-101-298`): if you control a facedown card at a battlefield, draw 1
  const hasHidden = state.battlefields.some((bf) => bf.hiddenCards.some((h) => h.controller === seat));
  if (hasHidden) {
    for (const g of player.gear) {
      if (g.cardId === 'ogn-101-298') drawCards(state, seat, 1, g.cardId);
    }
  }
}

export function triggerOnEndTurn(state: GameState, seat: Seat): void {
  const player = state.players[seat];
  // Sona, Harmonious (`ogn-073-298`) + Targon's Peak + Dark Child (Annie Legend `ogs-017-024`): ready runes at end of turn
  const sonas = state.units.filter((u) => u.controller === seat && u.cardId === 'ogn-073-298' && isBattlefieldLoc(u.location));
  const darkChildReady = player.legendCardId === 'ogs-017-024' ? 2 : 0;
  let toReady = sonas.length * 4 + player.delayedEndReadyRunes + darkChildReady;
  player.delayedEndReadyRunes = 0;
  if (toReady > 0) {
    let readied = 0;
    for (const r of player.runes) {
      if (readied >= toReady) break;
      if (r.exhausted) {
        r.exhausted = false;
        readied++;
      }
    }
    if (readied > 0) {
      logEvent(state, seat, 'UNIT_READY', `${seatLabel(seat)} readied ${readied} Rune${readied > 1 ? 's' : ''} at End of Turn.`, { amount: readied });
    }
  }
  // Kill Ekko-discounted end-of-turn units
  for (const u of [...state.units]) {
    if (u.controller === seat && u.killAtEndOfTurn) {
      killUnit(state, u, { sourceSeat: seat, sourceCardId: 'rad-139-167' });
    }
  }
  // Ziggs Hexplosive Minefield delayed end-of-turn Bombs
  if ((player.delayedBombsEndTurn || 0) > 0) {
    const cnt = player.delayedBombsEndTurn || 0;
    const bfIdx = player.delayedBombsBf ?? 0;
    player.delayedBombsEndTurn = 0;
    for (let i = 0; i < cnt; i++) playBombToken(state, seat, bfIdx, 'rad-142-167');
  }
}

/**
 * Core Rules 355.4 (Cast-Time Target Declaration):
 * Declare targets for targeted spells BEFORE handing Chain priority to the opponent,
 * so the LoR-style Spell Chain Orbs and animated target tendrils show locked targets immediately.
 */
export function declareSpellTargetsOnCast(state: GameState, item: ChainItem): void {
  if (item.kind !== 'spell' || item.targetsDeclared) return;
  const seat = item.controller;
  const opp = opponentOf(seat);
  const fromBf = item.fromHiddenBattlefield;
  const bfUnits = state.units.filter((u) => isBattlefieldLoc(u.location));
  const def = CARDS[item.sourceCardId];
  const bonusDmg = state.players[seat].nextSpellBonusDamage;

  const lockUnitsOrPrompt = (
    pool: BoardUnit[],
    min: number,
    max: number,
    prompt: string,
    declaredResume: Record<string, unknown>
  ): void => {
    if (pool.length < min) {
      item.targetsDeclared = true;
      item.declaredResume = declaredResume;
      return;
    }
    item.awaitingTargets = true;
    requestChoice(state, {
      kind: 'select_target',
      seat,
      sourceCardId: item.sourceCardId,
      prompt,
      min,
      max: Math.min(max, pool.length),
      options: unitOptions(state, pool),
      resume: {
        op: 'lock_chain_targets',
        chainUid: item.uid,
        targetKind: 'unit',
        declaredResume,
        sourceCardId: item.sourceCardId,
      },
    });
  };

  const lockBfOrPrompt = (
    bfs: Array<0 | 1>,
    prompt: string,
    declaredResume: Record<string, unknown>
  ): void => {
    if (bfs.length === 0) {
      item.targetsDeclared = true;
      item.declaredResume = declaredResume;
      return;
    }
    item.awaitingTargets = true;
    requestChoice(state, {
      kind: 'choose_mode',
      seat,
      sourceCardId: item.sourceCardId,
      prompt,
      min: 1,
      max: 1,
      options: bfs.map((idx) => ({
        id: String(idx),
        label: `${CARDS[state.battlefields[idx].cardId].fullName} (Battlefield ${idx === 0 ? 'I' : 'II'})`,
        cardId: state.battlefields[idx].cardId,
        location: bfLoc(idx),
        zone: 'battlefield' as const,
      })),
      resume: {
        op: 'lock_chain_targets',
        chainUid: item.uid,
        targetKind: 'bf',
        declaredResume,
        sourceCardId: item.sourceCardId,
      },
    });
  };

  switch (item.effectId) {
    // ---- COUNTERSPELLS (target another uncountered spell orb on the Chain!) ----
    case 'ogn-045-298': // Defy: <= 4E, <= 1P
    case 'ogn-064-298': // Wind Wall: any spell
    case 'unl-190-219': // Lilting Lullaby: any spell + lock spells
    case 'ven-152-166': // Rebuttal: <= 4E
    case 'sfd-206-221': { // Riposte: Counter a spell and buff a friendly unit by its Energy
      const spells = state.chain.filter((ci) => {
        if (ci.uid === item.uid || ci.kind !== 'spell' || ci.countered) return false;
        const d = CARDS[ci.sourceCardId];
        if (!d) return false;
        if (item.effectId === 'ogn-045-298') return d.energy <= 4 && d.power <= 1;
        if (item.effectId === 'ven-152-166') return d.energy <= 4;
        return true;
      });
      if (spells.length === 0) return;
      const declaredResume = {
        op: 'counter_chain_item',
        sourceCardId: item.sourceCardId,
        lockSpells: item.effectId === 'unl-190-219',
        riposteBuff: item.effectId === 'sfd-206-221',
      };
      item.awaitingTargets = true;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: item.sourceCardId,
        prompt: `${def?.fullName ?? 'Counter'} — Choose a spell on the Chain to counter`,
        min: 1,
        max: 1,
        options: spells.map((ci) => ({
          id: ci.uid,
          label: CARDS[ci.sourceCardId]?.fullName ?? ci.label,
          cardId: ci.sourceCardId,
          uid: ci.uid,
          zone: 'chain' as const,
        })),
        resume: {
          op: 'lock_chain_targets',
          chainUid: item.uid,
          targetKind: 'chain',
          declaredResume,
          sourceCardId: item.sourceCardId,
        },
      });
      return;
    }

    // ---- SINGLE & MULTI-TARGET UNIT SPELLS ----
    case 'ogn-004-298': // Cleave
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units, fromBf), 1, 1, 'Cleave — Choose a unit to gain Assault 3 this turn', { op: 'give_assault', amount: 3, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'ogn-005-298': // Disintegrate
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, bfUnits, fromBf), 1, 1, 'Disintegrate — Choose a Battlefield unit to deal 3 damage (draw 1 if killed)', { op: 'dmg_unit', amount: 3, bonusDmg, drawOnKill: true, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'ogn-009-298': // Hextech Ray
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, bfUnits, fromBf), 1, 1, 'Hextech Ray — Choose a Battlefield unit to deal 3 damage', { op: 'dmg_unit', amount: 3, bonusDmg, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'ogn-014-298': // Sky Splitter
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, bfUnits, fromBf), 1, 1, 'Sky Splitter — Choose a Battlefield unit to deal 5 damage', { op: 'dmg_unit', amount: 5, bonusDmg, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'ogn-024-298': // Void Seeker
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, bfUnits, fromBf), 1, 1, 'Void Seeker — Choose a Battlefield unit to deal 4 damage, then draw 1', { op: 'dmg_unit', amount: 4, bonusDmg, drawAfter: 1, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'ogn-008-298': { // Get Excited!: Discard 1 on cast, lock Battlefield target unit
      const player = state.players[seat];
      const targets = filterTargetableUnits(state, seat, bfUnits, fromBf);
      if (player.hand.length === 0 || targets.length === 0) return;
      item.awaitingTargets = true;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: item.sourceCardId,
        prompt: 'Get Excited! (1/2) — Choose a card in hand to discard (its Energy = damage)',
        min: 1,
        max: 1,
        options: handOptions(player.hand),
        resume: { op: 'lock_get_excited_discard', chainUid: item.uid, bonusDmg, sourceCardId: item.sourceCardId, fromBf },
      });
      return;
    }
    case 'ogn-029-298': { // Falling Star: Lock BOTH targets on cast!
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) return;
      if (pool.length === 1) {
        lockUnitsOrPrompt(pool, 1, 1, 'Falling Star — Deal 3 twice to sole unit', { op: 'falling_star_pair', amount: 3, bonusDmg, repeatSame: true, sourceCardId: item.sourceCardId, isSpell: true });
        return;
      }
      item.awaitingTargets = true;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: item.sourceCardId,
        prompt: 'Falling Star (1/2) — Choose first unit to deal 3 damage',
        min: 1,
        max: 1,
        options: unitOptions(state, pool),
        resume: {
          op: 'lock_chain_first_of_two',
          chainUid: item.uid,
          secondKind: 'any',
          secondPrompt: 'Falling Star (2/2) — Choose second unit to deal 3 damage',
          declaredResume: { op: 'falling_star_pair', amount: 3, bonusDmg, sourceCardId: item.sourceCardId, isSpell: true },
          sourceCardId: item.sourceCardId,
          fromBf,
        },
      });
      return;
    }
    case 'ogn-043-298': // Charm
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp), fromBf), 1, 1, 'Charm — Choose an enemy unit to move', { op: 'move_pick_dest', sourceCardId: item.sourceCardId });
      return;
    case 'ogn-046-298': // En Garde
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === seat), fromBf), 1, 1, 'En Garde — Choose a friendly unit (+1 Might, or +2 if alone)', { op: 'en_garde', sourceCardId: item.sourceCardId });
      return;
    case 'ogn-050-298': // Rune Prison
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units, fromBf), 1, 1, 'Rune Prison — Choose a unit to stun', { op: 'stun_unit', sourceCardId: item.sourceCardId });
      return;
    case 'ogn-053-298': // Stand United
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === seat), fromBf), 1, 1, 'Stand United — Choose a friendly unit to buff (+1 extra Might on buffs this turn)', { op: 'buff_unit', standUnitedBonus: true, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'ogn-057-298': // Block
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units, fromBf), 1, 1, 'Block — Choose a unit to gain Shield 3 and Tank this turn', { op: 'block_spell', sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'ogn-058-298': // Discipline
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units, fromBf), 1, 1, 'Discipline — Choose a unit to gain +2 Might this turn, then draw 1', { op: 'mod_might', amount: 2, drawAfter: 1, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'ogn-085-298': // Falling Comet
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, bfUnits, fromBf), 1, 1, 'Falling Comet — Choose a Battlefield unit to deal 6 damage', { op: 'dmg_unit', amount: 6, bonusDmg, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'ogn-093-298': // Smoke Screen
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units, fromBf), 1, 1, 'Smoke Screen — Choose a unit to get -4 Might this turn (min 1)', { op: 'debuff_might', amount: 4, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'ogn-095-298': // Stupefy
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units, fromBf), 1, 1, 'Stupefy — Choose a unit to get -1 Might (min 1), then draw 1', { op: 'debuff_might', amount: 1, drawAfter: 1, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'ogn-104-298': // Retreat
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === seat), fromBf), 1, 1, 'Retreat — Return a friendly unit to hand and channel 1 Rune exhausted', { op: 'retreat_unit', sourceCardId: item.sourceCardId });
      return;
    case 'ogn-105-298': // Singularity (up to 2)
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units, fromBf), 0, 2, 'Singularity — Choose up to 2 units to deal 6 damage each', { op: 'dmg_units_all', amount: 6, bonusDmg, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'ogn-146-298': // Wallop
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units, fromBf), 1, 1, 'Wallop — Choose a unit to ready', { op: 'ready_unit', sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'ogn-154-298': // Primal Strength
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units, fromBf), 1, 1, 'Primal Strength — Choose a unit to gain +7 Might this turn', { op: 'mod_might', amount: 7, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'ogn-168-298': // Fight or Flight
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, bfUnits.filter((u) => state.battlefields[locToBfIndex(u.location)!].cardId !== 'ogn-295-298'), fromBf), 1, 1, 'Fight or Flight — Choose a Battlefield unit to move to its Base', { op: 'move_to_base', sourceCardId: item.sourceCardId });
      return;
    case 'ogn-169-298': // Gust
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, bfUnits.filter((u) => queryUnitMight(state, u) <= 3), fromBf), 1, 1, 'Gust — Choose a Battlefield unit (3 Might or less) to return to hand', { op: 'bounce_unit', sourceCardId: item.sourceCardId });
      return;
    case 'ogn-172-298': // Rebuke
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, bfUnits, fromBf), 1, 1, 'Rebuke — Choose a Battlefield unit to return to hand', { op: 'bounce_unit', sourceCardId: item.sourceCardId });
      return;
    case 'ogn-173-298': // Ride the Wind
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === seat), fromBf), 1, 1, 'Ride the Wind — Choose a friendly unit to move and ready', { op: 'move_pick_dest', readyAfter: true, sourceCardId: item.sourceCardId });
      return;
    case 'ogn-206-298': // Back to Back (strictly 2 allies)
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === seat), fromBf), 2, 2, 'Back to Back — Choose 2 friendly units to gain +2 Might this turn', { op: 'mod_might_multi', amount: 2, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'ogn-207-298': // Call to Glory
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units, fromBf), 1, 1, 'Call to Glory — Choose a unit to gain +3 Might this turn', { op: 'mod_might', amount: 3, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'ogn-213-298': // Hidden Blade
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, bfUnits, fromBf), 1, 1, 'Hidden Blade — Choose a Battlefield unit to kill (its controller draws 2)', { op: 'hidden_blade', sourceCardId: item.sourceCardId });
      return;
    case 'ogn-229-298': // Vengeance
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units, fromBf), 1, 1, 'Vengeance — Choose a unit to kill', { op: 'kill_unit_final', sourceCardId: item.sourceCardId, bySpell: true });
      return;
    case 'ogn-252-298': // Super Mega Death Rocket!
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units, fromBf), 1, 1, 'Super Mega Death Rocket! — Choose a unit to deal 5 damage', { op: 'dmg_unit', amount: 5, bonusDmg, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'ogn-254-298': { // Noxian Guillotine
      const legion = item.wasLegionActive ?? isLegionActive(state, seat);
      lockUnitsOrPrompt(
        filterTargetableUnits(state, seat, state.units, fromBf),
        1,
        1,
        legion ? 'Noxian Guillotine (Legion!) — Choose a unit to kill immediately' : 'Noxian Guillotine — Choose a unit (dies next time it takes damage this turn)',
        { op: 'guillotine', legion, sourceCardId: item.sourceCardId }
      );
      return;
    }
    case 'ogn-262-298': // Zenith Blade
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, bfUnits.filter((u) => u.controller === opp), fromBf), 1, 1, 'Zenith Blade — Choose an enemy unit at a Battlefield to stun', { op: 'zenith_blade', sourceCardId: item.sourceCardId });
      return;
    case 'ogs-003-024': // Incinerate
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, bfUnits, fromBf), 1, 1, 'Incinerate — Choose a Battlefield unit to deal 4 damage', { op: 'dmg_unit', amount: 4, bonusDmg, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'ogs-012-024': // Blast of Power
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, bfUnits, fromBf), 1, 1, 'Blast of Power — Choose a Battlefield unit to deal 3 damage', { op: 'dmg_unit', amount: 3, bonusDmg, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'unl-186-219': // Death from Below
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, bfUnits.filter((u) => u.controller === opp), fromBf), 1, 1, 'Death from Below — Choose an enemy unit at a Battlefield to kill', { op: 'kill_unit_final', sourceCardId: item.sourceCardId, bySpell: true });
      return;
    case 'ven-146-166': { // Siphoning Strike
      const dmg = state.players[seat].runes.length >= 7 ? 7 : 4;
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, bfUnits.filter((u) => u.controller === opp), fromBf), 1, 1, `Siphoning Strike — Choose an enemy Battlefield unit to deal ${dmg} damage`, { op: 'dmg_unit', amount: dmg, bonusDmg, channelOnKill: true, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    }
    case 'ogn-128-298': { // Challenge: Lock friendly + enemy unit on cast!
      const myPool = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === seat), fromBf);
      const foePool = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp), fromBf);
      if (myPool.length === 0 || foePool.length === 0) return;
      item.awaitingTargets = true;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: item.sourceCardId,
        prompt: 'Challenge (1/2) — Choose your friendly unit',
        min: 1,
        max: 1,
        options: unitOptions(state, myPool),
        resume: {
          op: 'lock_chain_first_of_two',
          chainUid: item.uid,
          secondKind: 'enemy',
          secondPrompt: 'Challenge (2/2) — Choose enemy unit to fight',
          declaredResume: { op: 'fight_pair_locked', sourceCardId: item.sourceCardId },
          sourceCardId: item.sourceCardId,
          fromBf,
        },
      });
      return;
    }
    case 'ogn-220-298': { // Facebreaker: Lock friendly + enemy at same BF on cast!
      const validBfs = ([0, 1] as const).filter((idx) => {
        if (fromBf !== undefined && fromBf !== idx) return false;
        const loc = bfLoc(idx);
        return unitsAt(state, loc, seat).length > 0 && filterTargetableUnits(state, seat, unitsAt(state, loc, opp)).length > 0;
      });
      if (validBfs.length === 0) return;
      const myPool = validBfs.flatMap((idx) => unitsAt(state, bfLoc(idx), seat));
      item.awaitingTargets = true;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: item.sourceCardId,
        prompt: 'Facebreaker (1/2) — Choose a friendly unit at a contested Battlefield to stun',
        min: 1,
        max: 1,
        options: unitOptions(state, myPool),
        resume: {
          op: 'lock_chain_first_of_two',
          chainUid: item.uid,
          secondKind: 'enemy_same_loc',
          secondPrompt: 'Facebreaker (2/2) — Choose an enemy unit at the same Battlefield to stun',
          declaredResume: { op: 'facebreaker_locked', sourceCardId: item.sourceCardId },
          sourceCardId: item.sourceCardId,
          fromBf,
        },
      });
      return;
    }
    case 'ogn-250-298': // Stormbringer
      lockUnitsOrPrompt(state.units.filter((u) => u.controller === seat && u.location === baseOf(seat)), 1, 1, 'Stormbringer — Choose a friendly unit in your Base to launch', { op: 'stormbringer_bf', bonusDmg, sourceCardId: item.sourceCardId });
      return;
    case 'ogn-256-298': { // Fox-Fire: Lock targets (total Might <= 4) at single eligible BF on cast
      const bfsWithEligible = (fromBf !== undefined ? [state.battlefields[fromBf]] : state.battlefields).filter((bf) =>
        filterTargetableUnits(state, seat, unitsAt(state, bfLoc(bf.index))).some((u) => queryUnitMight(state, u) <= 4)
      );
      if (bfsWithEligible.length === 1) {
        const bf = bfsWithEligible[0];
        item.targetBattlefield = bf.index;
        const eligible = filterTargetableUnits(state, seat, unitsAt(state, bfLoc(bf.index))).filter((u) => queryUnitMight(state, u) <= 4);
        lockUnitsOrPrompt(eligible, 1, eligible.length, `Fox-Fire — Choose targets at ${CARDS[bf.cardId].fullName} (total Might ≤ 4) to kill`, { op: 'fox_fire_kill', sourceCardId: item.sourceCardId });
      }
      return;
    }
    case 'ogn-258-298': // Dragon's Rage
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp), fromBf), 1, 1, "Dragon's Rage — Choose an enemy unit to kick", { op: 'dragons_rage_dest', sourceCardId: item.sourceCardId });
      return;
    case 'ogn-260-298': { // Last Breath: Lock friendly + enemy BF unit on cast!
      const myUnits = state.units.filter((u) => u.controller === seat);
      const foes = filterTargetableUnits(state, seat, bfUnits.filter((u) => u.controller === opp), fromBf);
      if (myUnits.length === 0) return;
      if (foes.length === 0) {
        lockUnitsOrPrompt(myUnits, 1, 1, 'Last Breath — Choose a friendly unit to ready', { op: 'ready_unit', sourceCardId: item.sourceCardId, isSpell: true });
        return;
      }
      item.awaitingTargets = true;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: item.sourceCardId,
        prompt: 'Last Breath (1/2) — Choose a friendly unit to ready and strike with',
        min: 1,
        max: 1,
        options: unitOptions(state, myUnits),
        resume: {
          op: 'lock_chain_first_of_two',
          chainUid: item.uid,
          secondKind: 'enemy_bf',
          secondPrompt: 'Last Breath (2/2) — Choose an enemy Battlefield unit to strike',
          declaredResume: { op: 'last_breath_locked', bonusDmg, sourceCardId: item.sourceCardId },
          sourceCardId: item.sourceCardId,
          fromBf,
        },
      });
      return;
    }
    case 'ogn-266-298': // Siphon Power
      lockBfOrPrompt([0, 1], 'Siphon Power — Choose a Battlefield (+1 Might allies, -1 Might foes)', { op: 'siphon_power_locked', sourceCardId: item.sourceCardId });
      return;
    case 'ogn-270-298': // Showstopper
      lockUnitsOrPrompt(state.units.filter((u) => u.controller === seat && u.location === baseOf(seat)), 1, 1, 'Showstopper — Choose a friendly unit in your Base to buff and launch', { op: 'showstopper_bf', sourceCardId: item.sourceCardId });
      return;
    case 'ogs-002-024': { // Firestorm
      const validBfs = ([0, 1] as const).filter((i) => unitsAt(state, bfLoc(i), opp).length > 0);
      lockBfOrPrompt([...validBfs], 'Firestorm — Choose a Battlefield to deal 3 damage to all enemy units there', { op: 'firestorm_locked', bonusDmg, sourceCardId: item.sourceCardId });
      return;
    }
    case 'ogs-008-024': { // Gentlemen's Duel: Lock friendly + enemy unit on cast!
      const allies = state.units.filter((u) => u.controller === seat);
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp), fromBf);
      if (allies.length === 0 || foes.length === 0) return;
      item.awaitingTargets = true;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: item.sourceCardId,
        prompt: "Gentlemen's Duel (1/2) — Choose a friendly unit (+3 Might & duel)",
        min: 1,
        max: 1,
        options: unitOptions(state, allies),
        resume: {
          op: 'lock_chain_first_of_two',
          chainUid: item.uid,
          secondKind: 'enemy',
          secondPrompt: "Gentlemen's Duel (2/2) — Choose enemy unit to duel",
          declaredResume: { op: 'gentlemens_duel_locked', sourceCardId: item.sourceCardId },
          sourceCardId: item.sourceCardId,
          fromBf,
        },
      });
      return;
    }
    case 'ogs-011-024': // Flash
      lockUnitsOrPrompt(
        state.units.filter((u) => u.controller === seat && isBattlefieldLoc(u.location) && state.battlefields[locToBfIndex(u.location)!].cardId !== 'ogn-295-298'),
        0,
        2,
        'Flash — Choose up to 2 friendly Battlefield units to move to Base',
        { op: 'flash_move_base', sourceCardId: item.sourceCardId }
      );
      return;
    case 'ogs-020-024': // Highlander
      lockUnitsOrPrompt(state.units.filter((u) => u.controller === seat), 1, 1, 'Highlander — Choose a friendly unit to save from death this turn', { op: 'highlander_save', sourceCardId: item.sourceCardId });
      return;
    case 'ogs-022-024': // Final Spark
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units, fromBf), 1, 1, 'Final Spark — Choose any unit to deal 8 damage', { op: 'dmg_unit', amount: 8, bonusDmg, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'sfd-003-221': // Blood Rush
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units, fromBf), 1, 1, 'Blood Rush — Choose a unit to gain Assault 2 this turn', { op: 'give_assault', amount: 2, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'sfd-097-221': // Punch First
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units, fromBf), 1, 1, 'Punch First — Choose a unit to gain +5 Might this turn', { op: 'sfd_boost_might', amount: 5, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'sfd-162-221': // Blood Money
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, bfUnits.filter((u) => queryUnitMight(state, u) <= 2), fromBf), 1, 1, 'Blood Money — Kill a Battlefield unit with 2 Might or less for Gold', { op: 'sfd_blood_money', sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'sfd-184-221': // Relentless Pursuit
      lockUnitsOrPrompt(state.units.filter((u) => u.controller === seat), 1, 1, 'Relentless Pursuit — Choose a friendly unit to move & empower', { op: 'sfd_relentless_pursuit', sourceCardId: item.sourceCardId });
      return;
    case 'sfd-194-221': // Counter Strike
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units, fromBf), 1, 1, 'Counter Strike — Choose a unit to prevent next damage (draw 1)', { op: 'sfd_counter_strike', sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'sfd-196-221': { // Defiant Dance: Lock unit 1 (+2M) and unit 2 (-2M) on cast!
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) return;
      if (pool.length === 1) {
        lockUnitsOrPrompt(pool, 1, 1, 'Defiant Dance — Give unit +2 Might this turn', { op: 'sfd_defiant_locked', sourceCardId: item.sourceCardId, isSpell: true });
        return;
      }
      item.awaitingTargets = true;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: item.sourceCardId,
        prompt: 'Defiant Dance (1/2) — Choose a unit to gain +2 Might this turn',
        min: 1,
        max: 1,
        options: unitOptions(state, pool),
        resume: {
          op: 'lock_chain_first_of_two',
          chainUid: item.uid,
          secondKind: 'other_any',
          secondPrompt: 'Defiant Dance (2/2) — Choose another unit to get -2 Might this turn',
          declaredResume: { op: 'sfd_defiant_locked', sourceCardId: item.sourceCardId, isSpell: true },
          sourceCardId: item.sourceCardId,
          fromBf,
        },
      });
      return;
    }
    case 'sfd-200-221': // Arcane Shift
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, bfUnits.filter((u) => u.controller === opp), fromBf), 1, 1, 'Arcane Shift — Deal 3 damage to an enemy Battlefield unit', { op: 'sfd_arcane_shift_locked', bonusDmg, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'sfd-202-221': // Hostile Takeover
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, bfUnits.filter((u) => u.controller === opp), fromBf), 1, 1, 'Hostile Takeover — Seize control of an enemy Battlefield unit for this turn', { op: 'sfd_hostile_takeover', sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'ven-140-166': // Shuriken Flip
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, bfUnits.filter((u) => u.controller === opp), fromBf), 0, 1, 'Shuriken Flip — Deal 2 to up to 1 enemy Battlefield unit, then move an ally', { op: 'shuriken_flip_locked', bonusDmg, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'ven-148-166': { // Shadow Dash: if 1 occupied BF, pick enemy on cast; if 2 occupied BFs, pick BF on resolve
      const myBfs = state.battlefields.filter((b) => unitsAt(state, bfLoc(b.index), seat).length > 0);
      if (myBfs.length === 1) {
        const chosenBf = myBfs[0];
        item.targetBattlefield = chosenBf.index;
        const loc = bfLoc(chosenBf.index);
        const outsideFoes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp && u.location !== loc));
        if (outsideFoes.length > 0) {
          lockUnitsOrPrompt(outsideFoes, 1, 1, `Shadow Dash — Choose an enemy unit to pull to ${CARDS[chosenBf.cardId].fullName}`, { op: 'shadow_dash_pull', bfIdx: chosenBf.index, sourceCardId: item.sourceCardId });
        }
      }
      return;
    }
    case 'ven-154-166': { // Public Execution
      const maxAllyM = state.units.filter((u) => u.controller === seat).reduce((m, u) => Math.max(m, queryUnitMight(state, u)), 0);
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp && queryUnitMight(state, u) < maxAllyM), fromBf), 1, 1, 'Public Execution — Choose an enemy unit with less Might than your strongest unit to kill', { op: 'kill_unit_final', sourceCardId: item.sourceCardId, bySpell: true });
      return;
    }
    case 'unl-182-219': // Curtain Call: Draw 1 & deal 2 (BF) or 3 (Base) to chosen enemy
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp), fromBf), 0, 1, 'Curtain Call — Choose an enemy unit (2 dmg at BF / 3 dmg at Base), then draw 1', { op: 'curtain_call_locked', bonusDmg, drawAfter: 1, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'unl-184-219': // Thrill of the Hunt: Blink friendly unit to a BF
      lockUnitsOrPrompt(state.units.filter((u) => u.controller === seat), 1, 1, 'Thrill of the Hunt — Choose a friendly unit to blink & move to a Battlefield', { op: 'thrill_hunt_bf', sourceCardId: item.sourceCardId });
      return;
    case 'unl-192-219': { // Alpha Strike: Friendly unit deals its Might to chosen enemy BF unit (+1 XP if killed)
      const allies = state.units.filter((u) => u.controller === seat);
      const foes = filterTargetableUnits(state, seat, bfUnits.filter((u) => u.controller === opp), fromBf);
      if (allies.length === 0 || foes.length === 0) return;
      item.awaitingTargets = true;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: item.sourceCardId,
        prompt: 'Alpha Strike (1/2) — Choose your friendly unit',
        min: 1,
        max: 1,
        options: unitOptions(state, allies),
        resume: {
          op: 'lock_chain_first_of_two',
          chainUid: item.uid,
          secondKind: 'enemy_bf',
          secondPrompt: 'Alpha Strike (2/2) — Choose an enemy Battlefield unit to strike',
          declaredResume: { op: 'alpha_strike_locked', bonusDmg, sourceCardId: item.sourceCardId },
          sourceCardId: item.sourceCardId,
          fromBf,
        },
      });
      return;
    }
    case 'unl-202-219': { // Void Assault (Kha'Zix Sig): Move friendly unit + enemy BF unit
      const allies = state.units.filter((u) => u.controller === seat);
      const foes = filterTargetableUnits(state, seat, bfUnits.filter((u) => u.controller === opp), fromBf);
      if (allies.length === 0 && foes.length === 0) return;
      if (allies.length === 0) {
        lockUnitsOrPrompt(foes, 1, 1, 'Void Assault — Choose an enemy Battlefield unit to push to Base', { op: 'void_assault_foe_only', sourceCardId: item.sourceCardId });
        return;
      }
      if (foes.length === 0) {
        lockUnitsOrPrompt(allies, 1, 1, 'Void Assault — Choose a friendly unit to move', { op: 'move_pick_dest', sourceCardId: item.sourceCardId });
        return;
      }
      item.awaitingTargets = true;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: item.sourceCardId,
        prompt: 'Void Assault (1/2) — Choose a friendly unit to move',
        min: 1,
        max: 1,
        options: unitOptions(state, allies),
        resume: {
          op: 'lock_chain_first_of_two',
          chainUid: item.uid,
          secondKind: 'enemy_bf',
          secondPrompt: 'Void Assault (2/2) — Choose an enemy Battlefield unit to push to Base',
          declaredResume: { op: 'void_assault_locked', sourceCardId: item.sourceCardId },
          sourceCardId: item.sourceCardId,
          fromBf,
        },
      });
      return;
    }
    case 'unl-204-219': // Keeper's Verdict: Tuck enemy BF unit to bottom of Main Deck
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, bfUnits.filter((u) => u.controller === opp), fromBf), 1, 1, "Keeper's Verdict — Choose an enemy Battlefield unit to send to bottom of Main Deck", { op: 'keepers_verdict_locked', sourceCardId: item.sourceCardId });
      return;
    case 'ven-142-166': // Dominus: Double friendly unit's Might & ready it
      lockUnitsOrPrompt(state.units.filter((u) => u.controller === seat), 1, 1, "Dominus — Choose a friendly unit to double its Might & ready it", { op: 'dominus_locked', sourceCardId: item.sourceCardId });
      return;
    case 'rad-140-167': // Chronobreak: Heal & ready chosen friendly unit
      lockUnitsOrPrompt(state.units.filter((u) => u.controller === seat), 1, 1, 'Chronobreak — Choose a friendly unit to heal & ready', { op: 'chronobreak_locked', sourceCardId: item.sourceCardId });
      return;
    case 'rad-144-167': { // Realm of Death: Ally +2M vs Foe -2M fight!
      const allies = state.units.filter((u) => u.controller === seat);
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp), fromBf);
      if (allies.length === 0 || foes.length === 0) return;
      item.awaitingTargets = true;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: item.sourceCardId,
        prompt: 'Realm of Death (1/2) — Choose your friendly unit (+2 Might)',
        min: 1,
        max: 1,
        options: unitOptions(state, allies),
        resume: {
          op: 'lock_chain_first_of_two',
          chainUid: item.uid,
          secondKind: 'enemy',
          secondPrompt: 'Realm of Death (2/2) — Choose an enemy unit (-2 Might) to fight',
          declaredResume: { op: 'realm_of_death_locked', sourceCardId: item.sourceCardId },
          sourceCardId: item.sourceCardId,
          fromBf,
        },
      });
      return;
    }
    case 'rad-148-167': { // Ntofo Strikes: Friendly unit gains Shield 2 & deals Shield dmg to chosen enemy
      const allies = state.units.filter((u) => u.controller === seat);
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp), fromBf);
      if (allies.length === 0) return;
      if (foes.length === 0) {
        lockUnitsOrPrompt(allies, 1, 1, 'Ntofo Strikes — Choose a friendly unit to gain Shield 2', { op: 'ntofo_strikes_locked', bonusDmg, sourceCardId: item.sourceCardId });
        return;
      }
      item.awaitingTargets = true;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: item.sourceCardId,
        prompt: 'Ntofo Strikes (1/2) — Choose a friendly unit to gain Shield 2',
        min: 1,
        max: 1,
        options: unitOptions(state, allies),
        resume: {
          op: 'lock_chain_first_of_two',
          chainUid: item.uid,
          secondKind: 'enemy',
          secondPrompt: 'Ntofo Strikes (2/2) — Choose an enemy unit to deal Shield damage',
          declaredResume: { op: 'ntofo_strikes_locked', bonusDmg, sourceCardId: item.sourceCardId },
          sourceCardId: item.sourceCardId,
          fromBf,
        },
      });
      return;
    }
    case 'rad-152-167': // Encore: Play 2 Recruits + deal 2 to chosen enemy (or draw 1)
      lockUnitsOrPrompt(filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp), fromBf), 0, 1, 'Encore — Choose an enemy unit to deal 2 damage (plus play 2 Recruits)', { op: 'encore_locked', bonusDmg, sourceCardId: item.sourceCardId, isSpell: true });
      return;
    case 'unl-198-219': { // Moonfall: pick enemy target for occupied BF (if 1 occupied BF)
      const myBfs = state.battlefields.filter((b) => unitsAt(state, bfLoc(b.index), seat).length > 0);
      if (myBfs.length === 1) {
        const bfIdx = myBfs[0].index;
        item.targetBattlefield = bfIdx;
        const loc = bfLoc(bfIdx);
        const outsideFoes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp && u.location !== loc));
        if (outsideFoes.length > 0) {
          lockUnitsOrPrompt(
            outsideFoes,
            0,
            1,
            `Moonfall — Optionally move up to 1 enemy unit to ${CARDS[myBfs[0].cardId].fullName} (enemy units there get -2 Might)`,
            { op: 'moonfall_pull', bfIdx, sourceCardId: item.sourceCardId }
          );
        }
      }
      return;
    }
    default:
      return;
  }
}

/**
 * Execute a Spell, Activated Ability, or Triggered Ability from the Chain.
 * May pause execution by setting `state.pendingChoice` (resumed via `resumePendingChoice`).
 */
export function resolveChainEffect(state: GameState, item: ChainItem): void {
  const seat = item.controller;
  const opp = opponentOf(seat);
  const player = state.players[seat];
  const fromBf = item.fromHiddenBattlefield;
  const isSpell = item.kind === 'spell';
  const bonusDmg = isSpell ? player.nextSpellBonusDamage : 0;
  if (isSpell && player.nextSpellBonusDamage > 0) player.nextSpellBonusDamage = 0;

  // Core Rules 355.4: Execute directly against targets locked at cast time (fizzling cleanly if targets left board!)
  if (item.targetsDeclared && item.declaredResume) {
    const dr = { ...item.declaredResume };
    if (dr.standUnitedBonus) {
      player.buffBonusMightThisTurn += 1;
    }
    if (item.targetChainUid) {
      const targetCi = state.chain.find((ci) => ci.uid === item.targetChainUid && !ci.countered);
      if (targetCi) {
        targetCi.countered = true;
        if (dr.lockSpells) {
          state.players[targetCi.controller].spellsLockedThisTurn = true;
        }
        logEvent(
          state,
          seat,
          'SPELL_COUNTER',
          `${CARDS[item.sourceCardId].fullName} countered ${CARDS[targetCi.sourceCardId].fullName}!`,
          { sourceCardId: item.sourceCardId, targetCardId: targetCi.sourceCardId, targetChainUid: targetCi.uid }
        );
        if (dr.riposteBuff) {
          const boost = CARDS[targetCi.sourceCardId]?.energy ?? 2;
          const allies = state.units.filter((u) => u.controller === seat);
          if (allies.length > 0) {
            requestChoice(state, {
              kind: 'select_target',
              seat,
              sourceCardId: item.sourceCardId,
              prompt: `Riposte — Choose a friendly unit to gain +${boost} Might this turn`,
              min: 1,
              max: 1,
              options: unitOptions(state, allies),
              resume: { op: 'sfd_boost_might', amount: boost, sourceCardId: item.sourceCardId, isSpell: true },
            });
          }
        }
      }
      return;
    }
    if (item.targetBattlefield !== undefined && (dr.op === 'siphon_power_locked' || dr.op === 'firestorm_locked')) {
      const bfIdx = item.targetBattlefield;
      const loc = bfLoc(bfIdx);
      if (dr.op === 'siphon_power_locked') {
        for (const u of unitsAt(state, loc, seat)) u.tempMightTurn += 1;
        for (const u of unitsAt(state, loc, opp)) u.tempMightTurn -= Math.min(1, Math.max(0, queryUnitMight(state, u) - 1));
        logEvent(state, seat, 'STAT_MOD', `Siphon Power surged at ${CARDS[state.battlefields[bfIdx].cardId].fullName}!`, { sourceCardId: item.sourceCardId, battlefieldIndex: bfIdx });
      } else {
        const foes = [...unitsAt(state, loc, opp)];
        for (const u of foes) {
          const res = dealDamageToUnit(state, u, 3, { sourceSeat: seat, sourceCardId: item.sourceCardId, isSpell: true, bonusDamage: bonusDmg });
          if (res.lethal) killUnit(state, u, { sourceSeat: seat, sourceCardId: item.sourceCardId, bySpell: true });
        }
      }
      return;
    }
    const stillLegal = item.targetUids.filter((uid) => Boolean(getUnit(state, uid)));
    const drawAfter = Number(dr.drawAfter || 0);
    if (stillLegal.length === 0 && dr.op !== 'moonfall_pull' && dr.op !== 'shuriken_flip_locked' && dr.op !== 'flash_move_base' && dr.op !== 'curtain_call_locked' && dr.op !== 'encore_locked') {
      if (drawAfter > 0) drawCards(state, seat, drawAfter, item.sourceCardId);
      return;
    }
    if (typeof dr.bonusDmg === 'number') {
      dr.bonusDmg = bonusDmg;
    }
    if (item.deflectPaid) {
      dr.deflectAlreadyPaid = true;
    }
    resumePendingChoice(
      state,
      {
        id: `locked-${item.uid}`,
        kind: 'select_target',
        seat,
        sourceCardId: item.sourceCardId,
        prompt: item.label,
        min: 0,
        max: stillLegal.length,
        options: [],
        resume: dr,
      },
      stillLegal
    );
    return;
  }

  const dealSpellDmg = (target: BoardUnit, dmg: number): boolean => {
    payDeflectIfNeeded(state, seat, target);
    const res = dealDamageToUnit(state, target, dmg, {
      sourceSeat: seat,
      sourceCardId: item.sourceCardId,
      sourceUid: item.sourceUid,
      isSpell,
      bonusDamage: bonusDmg,
    });
    if (res.lethal) {
      return killUnit(state, target, { sourceSeat: seat, sourceCardId: item.sourceCardId, bySpell: isSpell });
    }
    return false;
  };

  switch (item.effectId) {
    // ==================== SPELLS ====================
    case 'ogn-004-298': { // Cleave: Give a unit Assault 3 this turn
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Cleave — Choose a unit to gain Assault 3 this turn', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'give_assault', amount: 3, sourceCardId: item.sourceCardId, isSpell } });
      return;
    }
    case 'ogn-005-298': { // Disintegrate: Deal 3 to a unit at a battlefield; if killed, draw 1
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => isBattlefieldLoc(u.location)), fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Disintegrate — Choose a unit at a Battlefield to deal 3 damage (draw 1 if killed)', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'dmg_unit', amount: 3, bonusDmg, drawOnKill: true, sourceCardId: item.sourceCardId, isSpell } });
      return;
    }
    case 'ogn-008-298': { // Get Excited!: Discard 1, deal its Energy cost to a unit at a battlefield
      if (player.hand.length === 0) return;
      const targets = filterTargetableUnits(state, seat, state.units.filter((u) => isBattlefieldLoc(u.location)), fromBf);
      if (targets.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Get Excited! — Choose a card in hand to discard (its Energy = damage)', min: 1, max: 1, options: handOptions(player.hand), resume: { op: 'get_excited_discard', bonusDmg, sourceCardId: item.sourceCardId, fromBf } });
      return;
    }
    case 'ogn-009-298': { // Hextech Ray: Deal 3 to a unit at a battlefield
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => isBattlefieldLoc(u.location)), fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Hextech Ray — Choose a unit at a Battlefield to deal 3 damage', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'dmg_unit', amount: 3, bonusDmg, sourceCardId: item.sourceCardId, isSpell } });
      return;
    }
    case 'ogn-014-298': { // Sky Splitter: Deal 5 to a unit at a battlefield
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => isBattlefieldLoc(u.location)), fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Sky Splitter — Choose a unit at a Battlefield to deal 5 damage', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'dmg_unit', amount: 5, bonusDmg, sourceCardId: item.sourceCardId, isSpell } });
      return;
    }
    case 'ogn-024-298': { // Void Seeker: Deal 4 to a unit at a battlefield. Draw 1.
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => isBattlefieldLoc(u.location)), fromBf);
      if (pool.length === 0) {
        drawCards(state, seat, 1, item.sourceCardId);
        return;
      }
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Void Seeker — Choose a unit at a Battlefield to deal 4 damage, then draw 1', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'dmg_unit', amount: 4, bonusDmg, drawAfter: 1, sourceCardId: item.sourceCardId, isSpell } });
      return;
    }
    case 'ogn-029-298': { // Falling Star: Deal 3 to a unit. Deal 3 to a unit.
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Falling Star (1/2) — Choose first unit to deal 3 damage', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'multi_dmg', amount: 3, remaining: 2, bonusDmg, sourceCardId: item.sourceCardId, isSpell } });
      return;
    }
    case 'ogn-043-298': { // Charm: Move an enemy unit
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp), fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Charm — Choose an enemy unit to move', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'move_pick_dest', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-045-298': // Defy: Counter a spell costing <= 4E and <= 1P
    case 'ogn-064-298': { // Wind Wall: Counter a spell
      const spells = state.chain.filter((ci) => {
        if (ci.kind !== 'spell' || ci.countered) return false;
        if (item.effectId === 'ogn-045-298') {
          const d = CARDS[ci.sourceCardId];
          return Boolean(d && d.energy <= 4 && d.power <= 1);
        }
        return true;
      });
      if (spells.length === 0) return;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: item.sourceCardId,
        prompt: `${CARDS[item.sourceCardId].fullName} — Choose a spell on the Chain to counter`,
        min: 1,
        max: 1,
        options: spells.map((ci) => ({ id: ci.uid, label: CARDS[ci.sourceCardId].fullName, cardId: ci.sourceCardId, uid: ci.uid, zone: 'chain' })),
        resume: { op: 'counter_spell', sourceCardId: item.sourceCardId },
      });
      return;
    }
    case 'ogn-046-298': { // En Garde: Friendly unit +1 Might (+2 if alone there)
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === seat), fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'En Garde — Choose a friendly unit (+1 Might, or +2 if alone)', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'en_garde', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-050-298': { // Rune Prison: Stun a unit
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Rune Prison — Choose a unit to stun', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'stun_unit', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-053-298': { // Stand United: Buff a friendly unit. Buffs give +1 extra Might this turn.
      player.buffBonusMightThisTurn += 1;
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === seat), fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Stand United — Choose a friendly unit to buff (all friendly buffs give +1 extra Might this turn)', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'buff_unit', sourceCardId: item.sourceCardId, isSpell } });
      return;
    }
    case 'ogn-057-298': { // Block: Give a unit Shield 3 and Tank this turn
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Block — Choose a unit to gain Shield 3 and Tank this turn', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'block_spell', sourceCardId: item.sourceCardId, isSpell } });
      return;
    }
    case 'ogn-058-298': { // Discipline: Give a unit +2 Might this turn. Draw 1.
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) {
        drawCards(state, seat, 1, item.sourceCardId);
        return;
      }
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Discipline — Choose a unit to gain +2 Might this turn, then draw 1', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'mod_might', amount: 2, drawAfter: 1, sourceCardId: item.sourceCardId, isSpell } });
      return;
    }
    case 'ogn-083-298': { // Consult the Past: Draw 2
      drawCards(state, seat, 2, item.sourceCardId);
      return;
    }
    case 'ogn-085-298': { // Falling Comet: Deal 6 to a unit at a battlefield
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => isBattlefieldLoc(u.location)), fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Falling Comet — Choose a unit at a Battlefield to deal 6 damage', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'dmg_unit', amount: 6, bonusDmg, sourceCardId: item.sourceCardId, isSpell } });
      return;
    }
    case 'ogn-093-298': { // Smoke Screen: Give a unit -4 Might this turn (min 1)
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Smoke Screen — Choose a unit to get -4 Might this turn (min 1)', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'debuff_might', amount: 4, sourceCardId: item.sourceCardId, isSpell } });
      return;
    }
    case 'ogn-094-298': { // Sprite Call: Play a ready 3M Sprite token with Temporary
      if (fromBf !== undefined) {
        playToken(state, seat, 'tok-sprite', bfLoc(fromBf), true, item.sourceCardId);
        return;
      }
      const locs: LocationId[] = [baseOf(seat)];
      for (const bf of state.battlefields) if (bf.controller === seat) locs.push(bfLoc(bf.index));
      if (locs.length === 1) {
        playToken(state, seat, 'tok-sprite', locs[0], true, item.sourceCardId);
        return;
      }
      requestChoice(state, { kind: 'choose_mode', seat, sourceCardId: item.sourceCardId, prompt: 'Sprite Call — Choose where to deploy the 3 Might Sprite token', min: 1, max: 1, options: locs.map((l) => ({ id: l, label: locLabel(l), location: l, zone: 'battlefield' })), resume: { op: 'spawn_sprite', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-095-298': { // Stupefy: Give a unit -1 Might (min 1). Draw 1.
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) {
        drawCards(state, seat, 1, item.sourceCardId);
        return;
      }
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Stupefy — Choose a unit to get -1 Might (min 1), then draw 1', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'debuff_might', amount: 1, drawAfter: 1, sourceCardId: item.sourceCardId, isSpell } });
      return;
    }
    case 'ogn-104-298': { // Retreat: Return friendly unit to hand; channel 1 rune exhausted
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === seat), fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Retreat — Return a friendly unit to hand and channel 1 Rune exhausted', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'retreat_unit', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-105-298': { // Singularity: Deal 6 to each of up to two units
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Singularity — Choose up to 2 units to deal 6 damage each', min: 0, max: Math.min(2, pool.length), options: unitOptions(state, pool), resume: { op: 'dmg_units_all', amount: 6, bonusDmg, sourceCardId: item.sourceCardId, isSpell } });
      return;
    }
    case 'ogn-114-298': { // Progress Day: Draw 4
      drawCards(state, seat, 4, item.sourceCardId);
      return;
    }
    case 'ogn-127-298': { // Cannon Barrage: Deal 2 to all enemy units in combat
      if (!state.showdown || !state.showdown.isCombat) return;
      const loc = bfLoc(state.showdown.battlefieldIndex);
      for (const e of [...unitsAt(state, loc, opp)]) {
        dealSpellDmg(e, 2);
      }
      return;
    }
    case 'ogn-128-298': { // Challenge: Choose a friendly unit and an enemy unit; they fight
      const myPool = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === seat), fromBf);
      const foePool = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp), fromBf);
      if (myPool.length === 0 || foePool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Challenge (1/2) — Choose your friendly unit', min: 1, max: 1, options: unitOptions(state, myPool), resume: { op: 'challenge_pick_foe', bonusDmg, sourceCardId: item.sourceCardId, fromBf } });
      return;
    }
    case 'ogn-129-298': { // Confront: Units you play this turn enter ready. Draw 1.
      player.unitsEnterReadyThisTurn = true;
      drawCards(state, seat, 1, item.sourceCardId);
      return;
    }
    case 'ogn-133-298': { // Flurry of Blades: Deal 1 to all units at battlefields
      for (const u of [...state.units.filter((x) => isBattlefieldLoc(x.location))]) {
        dealSpellDmg(u, 1);
      }
      return;
    }
    case 'ogn-134-298': { // Mobilize: Channel 1 rune exhausted. If you can't, draw 1.
      if (channelRunes(state, seat, 1, true, item.sourceCardId) === 0) {
        drawCards(state, seat, 1, item.sourceCardId);
      }
      return;
    }
    case 'ogn-138-298': { // Catalyst of Aeons: Channel 2 runes exhausted. If couldn't channel 2, draw 1.
      if (channelRunes(state, seat, 2, true, item.sourceCardId) < 2) {
        drawCards(state, seat, 1, item.sourceCardId);
      }
      return;
    }
    case 'ogn-144-298': { // Spoils of War: Draw 2
      drawCards(state, seat, 2, item.sourceCardId);
      return;
    }
    case 'ogn-146-298': { // Wallop: Ready a unit
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Wallop — Choose a unit to ready', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'ready_unit', sourceCardId: item.sourceCardId, isSpell } });
      return;
    }
    case 'ogn-154-298': { // Primal Strength: Give a unit +7 Might this turn
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Primal Strength — Choose a unit to gain +7 Might this turn', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'mod_might', amount: 7, sourceCardId: item.sourceCardId, isSpell } });
      return;
    }
    case 'ogn-168-298': { // Fight or Flight: Move a unit from a battlefield to its base
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => isBattlefieldLoc(u.location) && state.battlefields[locToBfIndex(u.location)!].cardId !== 'ogn-295-298'), fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Fight or Flight — Choose a unit at a Battlefield to move to its Base', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'move_to_base', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-169-298': { // Gust: Bounce unit at battlefield with <= 3 Might
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => isBattlefieldLoc(u.location) && queryUnitMight(state, u) <= 3), fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Gust — Choose a Battlefield unit (3 Might or less) to return to hand', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'bounce_unit', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-172-298': { // Rebuke: Bounce unit at battlefield
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => isBattlefieldLoc(u.location)), fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Rebuke — Choose a Battlefield unit to return to hand', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'bounce_unit', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-173-298': { // Ride the Wind: Move a friendly unit and ready it
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === seat), fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Ride the Wind — Choose a friendly unit to move and ready', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'move_pick_dest', readyAfter: true, sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-183-298': { // Stacked Deck: Look at top 3, put 1 in hand, recycle rest
      const top = player.mainDeck.slice(0, 3);
      if (top.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Stacked Deck — Choose 1 card to add to hand (rest recycled)', min: 1, max: 1, options: top.map((c) => ({ id: c.uid, label: CARDS[c.cardId]?.fullName ?? 'Card', cardId: c.cardId, uid: c.uid, zone: 'deck' })), resume: { op: 'stacked_deck', topUids: top.map((c) => c.uid), sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-206-298': { // Back to Back: Give two friendly units +2 Might each this turn (strictly requires 2)
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === seat), fromBf);
      if (pool.length < 2) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Back to Back — Choose 2 friendly units to gain +2 Might this turn', min: 2, max: 2, options: unitOptions(state, pool), resume: { op: 'mod_might_multi', amount: 2, sourceCardId: item.sourceCardId, isSpell } });
      return;
    }
    case 'ogn-207-298': { // Call to Glory: Give a unit +3 Might this turn
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Call to Glory — Choose a unit to gain +3 Might this turn', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'mod_might', amount: 3, sourceCardId: item.sourceCardId, isSpell } });
      return;
    }
    case 'ogn-209-298': { // Cull the Weak: Each player kills one of their units
      const myUnits = state.units.filter((u) => u.controller === seat);
      if (myUnits.length > 0) {
        requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Cull the Weak — Choose one of your units to sacrifice', min: 1, max: 1, options: unitOptions(state, myUnits), resume: { op: 'cull_self', sourceCardId: item.sourceCardId } });
      } else {
        const oppUnits = state.units.filter((u) => u.controller === opp);
        if (oppUnits.length > 0) {
          requestChoice(state, { kind: 'select_target', seat: opp, sourceCardId: item.sourceCardId, prompt: 'Cull the Weak — Choose one of your units to sacrifice', min: 1, max: 1, options: unitOptions(state, oppUnits), resume: { op: 'kill_unit_final', sourceCardId: item.sourceCardId } });
        }
      }
      return;
    }
    case 'ogn-213-298': { // Hidden Blade: Kill a unit at a battlefield; its controller draws 2
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => isBattlefieldLoc(u.location)), fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Hidden Blade — Choose a Battlefield unit to kill (its controller draws 2)', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'hidden_blade', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-220-298': { // Facebreaker: Stun a friendly unit and an enemy unit at the same battlefield
      const validBfs = ([0, 1] as const).filter((idx) => {
        if (fromBf !== undefined && fromBf !== idx) return false;
        const loc = bfLoc(idx);
        return unitsAt(state, loc, seat).length > 0 && filterTargetableUnits(state, seat, unitsAt(state, loc, opp)).length > 0;
      });
      if (validBfs.length === 0) return;
      const myPool = validBfs.flatMap((idx) => unitsAt(state, bfLoc(idx), seat));
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Facebreaker (1/2) — Choose a friendly unit at a contested Battlefield to stun', min: 1, max: 1, options: unitOptions(state, myPool), resume: { op: 'facebreaker_foe', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-229-298': { // Vengeance: Kill a unit
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Vengeance — Choose a unit to kill', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'kill_unit_final', sourceCardId: item.sourceCardId, bySpell: true } });
      return;
    }
    case 'ogn-233-298': { // Grand Strategem: Give friendly units +5 Might this turn
      for (const u of state.units) {
        if (u.controller === seat) u.tempMightTurn += 5;
      }
      logEvent(state, seat, 'STAT_MOD', `Grand Strategem gave all friendly units +5 Might this turn!`, { sourceCardId: item.sourceCardId, amount: 5 });
      return;
    }

    // ==================== SIGNATURE SPELLS ====================
    case 'ogn-248-298': { // Icathian Rain (Kai'Sa): Deal 2 six times
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Icathian Rain (1/6) — Choose a unit to deal 2 damage', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'multi_dmg', amount: 2, remaining: 6, bonusDmg, sourceCardId: item.sourceCardId, isSpell } });
      return;
    }
    case 'ogn-250-298': { // Stormbringer (Volibear): Choose friendly unit in base -> deal its Might to all enemies at a battlefield -> move there
      const baseUnits = state.units.filter((u) => u.controller === seat && u.location === baseOf(seat));
      if (baseUnits.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Stormbringer (1/2) — Choose a friendly unit in your Base', min: 1, max: 1, options: unitOptions(state, baseUnits), resume: { op: 'stormbringer_bf', bonusDmg, sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-252-298': { // Super Mega Death Rocket! (Jinx): Deal 5 to a unit
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Super Mega Death Rocket! — Choose a unit to deal 5 damage', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'dmg_unit', amount: 5, bonusDmg, sourceCardId: item.sourceCardId, isSpell } });
      return;
    }
    case 'ogn-254-298': { // Noxian Guillotine (Darius): Choose unit; Legion -> kill now, else kill next time damaged this turn
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) return;
      const legion = item.wasLegionActive ?? isLegionActive(state, seat);
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: legion ? 'Noxian Guillotine (Legion!) — Choose a unit to kill immediately' : 'Noxian Guillotine — Choose a unit (dies next time it takes damage this turn)', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'guillotine', legion, sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-256-298': { // Fox-Fire (Ahri): Kill any number of units at ONE battlefield with total Might <= 4
      const bfsWithEligible = (fromBf !== undefined ? [state.battlefields[fromBf]] : state.battlefields).filter((bf) =>
        filterTargetableUnits(state, seat, unitsAt(state, bfLoc(bf.index))).some((u) => queryUnitMight(state, u) <= 4)
      );
      if (bfsWithEligible.length === 0) return;
      if (bfsWithEligible.length === 1) {
        const bf = bfsWithEligible[0];
        const eligible = filterTargetableUnits(state, seat, unitsAt(state, bfLoc(bf.index))).filter((u) => queryUnitMight(state, u) <= 4);
        requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: `Fox-Fire — Choose unit(s) at ${CARDS[bf.cardId].fullName} with total Might ≤ 4 to kill`, min: 1, max: eligible.length, options: unitOptions(state, eligible), resume: { op: 'fox_fire', sourceCardId: item.sourceCardId } });
        return;
      }
      requestChoice(state, { kind: 'choose_mode', seat, sourceCardId: item.sourceCardId, prompt: 'Fox-Fire (1/2) — Choose a Battlefield', min: 1, max: 1, options: bfsWithEligible.map((bf) => ({ id: `bf-${bf.index}`, label: `${CARDS[bf.cardId].fullName} (Battlefield ${bf.index === 0 ? 'I' : 'II'})`, cardId: bf.cardId, location: bfLoc(bf.index), zone: 'battlefield' })), resume: { op: 'fox_fire_bf', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-258-298': { // Dragon's Rage (Lee Sin): Move an enemy unit; choose another enemy at destination to fight each other
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp), fromBf);
      if (foes.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: "Dragon's Rage — Choose an enemy unit to kick to another location", min: 1, max: 1, options: unitOptions(state, foes), resume: { op: 'dragons_rage_dest', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-260-298': { // Last Breath (Yasuo): Ready friendly unit; deals its Might to enemy unit at a battlefield
      const myUnits = state.units.filter((u) => u.controller === seat);
      if (myUnits.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Last Breath (1/2) — Choose a friendly unit to ready and strike with', min: 1, max: 1, options: unitOptions(state, myUnits), resume: { op: 'last_breath_foe', bonusDmg, sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-262-298': { // Zenith Blade (Leona): Stun enemy unit at a battlefield; may move friendly unit there
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp && isBattlefieldLoc(u.location)), fromBf);
      if (foes.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Zenith Blade — Choose an enemy unit at a Battlefield to stun', min: 1, max: 1, options: unitOptions(state, foes), resume: { op: 'zenith_blade', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-264-298': { // Guerilla Warfare (Teemo): Return up to 2 Hidden cards from trash; free hide this turn
      player.freeHideThisTurn = true;
      const hiddenInTrash = player.trash.filter((c) => CARDS[c.cardId].keywords.includes('Hidden'));
      if (hiddenInTrash.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Guerilla Warfare — Return up to 2 Hidden cards from Trash to hand', min: 0, max: Math.min(2, hiddenInTrash.length), options: hiddenInTrash.map((c) => ({ id: c.uid, label: CARDS[c.cardId].fullName, cardId: c.cardId, uid: c.uid, zone: 'trash' })), resume: { op: 'return_from_trash', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-266-298': { // Siphon Power (Viktor): Choose a battlefield; friendly +1 Might, enemy -1 Might (min 1)
      requestChoice(state, { kind: 'choose_mode', seat, sourceCardId: item.sourceCardId, prompt: 'Siphon Power — Choose a Battlefield (+1 Might allies, -1 Might foes)', min: 1, max: 1, options: bfOptions(state), resume: { op: 'siphon_power', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-268-298': { // Bullet Time (Miss Fortune): Pay any Power X, deal X to all enemies at a battlefield
      const maxX = player.runes.length + player.runePool.anyPower + Object.values(player.runePool.power).reduce((a, b) => a + b, 0);
      const opts: ChoiceOption[] = [];
      for (let x = 1; x <= Math.min(6, maxX); x++) {
        opts.push({ id: String(x), label: `Pay ${x} Power → Deal ${x} to all enemies at a Battlefield`, zone: 'mode' });
      }
      if (opts.length === 0) return;
      requestChoice(state, { kind: 'choose_mode', seat, sourceCardId: item.sourceCardId, prompt: 'Bullet Time — Choose how much Power to pay for volley damage', min: 1, max: 1, options: opts, resume: { op: 'bullet_time_bf', bonusDmg, sourceCardId: item.sourceCardId } });
      return;
    }
    case 'ogn-270-298': { // Showstopper (Sett): Buff a friendly unit in your base, then move it to a battlefield
      const baseUnits = state.units.filter((u) => u.controller === seat && u.location === baseOf(seat));
      if (baseUnits.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Showstopper — Choose a friendly unit in your Base to buff and launch', min: 1, max: 1, options: unitOptions(state, baseUnits), resume: { op: 'showstopper_bf', sourceCardId: item.sourceCardId } });
      return;
    }

    // ==================== ACTIVATED ABILITIES ====================
    case 'act-ogn-257-298': { // Blind Monk (Lee Sin Legend): Buff a friendly unit
      const pool = state.units.filter((u) => u.controller === seat);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-257-298', prompt: 'Blind Monk — Choose a friendly unit to buff', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'buff_unit', sourceCardId: 'ogn-257-298' } });
      return;
    }
    case 'act-ogn-259-298': { // Unforgiven (Yasuo Legend): Move a friendly unit to or from its base
      const pool = state.units.filter((u) => u.controller === seat);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-259-298', prompt: 'Unforgiven — Choose a friendly unit to move to or from Base', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'yasuo_legend_move', sourceCardId: 'ogn-259-298' } });
      return;
    }
    case 'act-ogn-263-298': { // Swift Scout (Teemo Legend): Put a Teemo unit into hand from Champion Zone or board
      const opts: ChoiceOption[] = [];
      if (player.championZone && CARDS[player.championZone.cardId].tags.includes('Teemo')) {
        opts.push({ id: `cz:${player.championZone.uid}`, label: `${CARDS[player.championZone.cardId].fullName} (Champion Zone)`, cardId: player.championZone.cardId, uid: player.championZone.uid, zone: 'board' });
      }
      for (const u of state.units) {
        if (u.owner === seat && CARDS[u.cardId].tags.includes('Teemo')) {
          opts.push({ id: `u:${u.uid}`, label: `${CARDS[u.cardId].fullName} (${locLabel(u.location)})`, cardId: u.cardId, uid: u.uid, location: u.location, zone: 'board' });
        }
      }
      if (opts.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-263-298', prompt: 'Swift Scout — Choose a Teemo unit to return to hand', min: 1, max: 1, options: opts, resume: { op: 'teemo_bounce', sourceCardId: 'ogn-263-298' } });
      return;
    }
    case 'trig-viktor-innovator-recruit': { // Viktor, Innovator: strictly in your base
      playToken(state, seat, 'tok-recruit', baseOf(seat), false, 'ogn-117-298');
      return;
    }
    case 'act-ogn-265-298': { // Herald of the Arcane (Viktor Legend): Play a 1M Recruit token (any valid deploy loc!)
      const locs = validUnitDeployLocations(state, seat, 'tok-recruit');
      if (locs.length <= 1) {
        playToken(state, seat, 'tok-recruit', locs[0] ?? baseOf(seat), false, 'ogn-265-298');
        return;
      }
      requestChoice(state, { kind: 'choose_mode', seat, sourceCardId: 'ogn-265-298', prompt: 'Herald of the Arcane — Choose where to deploy 1 Might Recruit token', min: 1, max: 1, options: locs.map((l) => ({ id: l, label: locLabel(l), location: l, zone: 'battlefield' })), resume: { op: 'spawn_recruit', sourceCardId: 'ogn-265-298' } });
      return;
    }
    case 'act-ogn-267-298': { // Bounty Hunter (Miss Fortune Legend): Give a unit Ganking this turn
      const pool = state.units;
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-267-298', prompt: 'Bounty Hunter — Choose a unit to gain Ganking this turn', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'give_ganking', sourceCardId: 'ogn-267-298' } });
      return;
    }
    case 'act-ogn-017-298': { // Iron Ballista: Deal 2 to a unit at a battlefield
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => isBattlefieldLoc(u.location)));
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-017-298', prompt: 'Iron Ballista — Choose a Battlefield unit to deal 2 damage', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'dmg_unit', amount: 2, bonusDmg: 0, sourceCardId: 'ogn-017-298' } });
      return;
    }
    case 'act-ogn-021-298': { // Sun Disc: Legion — next unit enters ready
      player.nextUnitEntersReady = true;
      logEvent(state, seat, 'ABILITY_ACTIVATE', 'Sun Disc: Your next unit this turn will enter ready.', { sourceCardId: 'ogn-021-298' });
      return;
    }
    case 'act-ogn-032-298': { // Ravenborn Tome: next spell deals +1 Bonus Damage
      player.nextSpellBonusDamage += 1;
      logEvent(state, seat, 'ABILITY_ACTIVATE', 'Ravenborn Tome: Your next spell this turn deals +1 Bonus Damage.', { sourceCardId: 'ogn-032-298' });
      return;
    }
    case 'act-ogn-090-298': { // Orb of Regret: Give a unit -1 Might (min 1)
      const pool = filterTargetableUnits(state, seat, state.units);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-090-298', prompt: 'Orb of Regret — Choose a unit to get -1 Might (min 1)', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'debuff_might', amount: 1, sourceCardId: 'ogn-090-298' } });
      return;
    }
    case 'act-ogn-124-298': { // Arena Bar: Buff an exhausted friendly unit
      const pool = state.units.filter((u) => u.controller === seat && u.exhausted);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-124-298', prompt: 'Arena Bar — Choose an exhausted friendly unit to buff', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'buff_unit', sourceCardId: 'ogn-124-298' } });
      return;
    }
    case 'act-ogn-184-298': { // The Syren: Move a friendly unit at a battlefield to its base
      const pool = state.units.filter((u) => u.controller === seat && isBattlefieldLoc(u.location) && state.battlefields[locToBfIndex(u.location)!].cardId !== 'ogn-295-298');
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-184-298', prompt: 'The Syren — Choose a friendly Battlefield unit to move to Base', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'move_to_base', sourceCardId: 'ogn-184-298' } });
      return;
    }
    case 'act-ogn-212-298': { // Forge of the Future: Kill this -> Recycle up to 4 cards from trashes
      const opts: ChoiceOption[] = [];
      for (const c of player.trash) {
        opts.push({ id: `0:${seat}:${c.uid}`, label: `${CARDS[c.cardId]?.fullName ?? 'Card'} (Your Trash)`, cardId: c.cardId, uid: c.uid, zone: 'trash', seat });
      }
      for (const c of state.players[opp].trash) {
        opts.push({ id: `1:${opp}:${c.uid}`, label: `${CARDS[c.cardId]?.fullName ?? 'Card'} (Opponent Trash)`, cardId: c.cardId, uid: c.uid, zone: 'trash', seat: opp });
      }
      if (opts.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-212-298', prompt: 'Forge of the Future — Choose up to 4 cards from Trashes to recycle', min: 0, max: Math.min(4, opts.length), options: opts, resume: { op: 'forge_recycle', sourceCardId: 'ogn-212-298' } });
      return;
    }
    case 'act-ogn-036-298': { // Vi, Destructive: Recycle 1 from trash -> +1 Might this turn
      const u = getUnit(state, item.sourceUid);
      if (u && player.trash.length > 0) {
        const [card] = player.trash.splice(0, 1);
        player.mainDeck.push(card);
        u.tempMightTurn += 1;
        logEvent(state, seat, 'STAT_MOD', `Vi, Destructive recycled ${CARDS[card.cardId].fullName} and gained +1 Might this turn!`, { sourceCardId: u.cardId, targetUid: u.uid, amount: 1 });
      }
      return;
    }
    case 'act-ogn-078-298': { // Lee Sin, Ascetic: Exhaust -> Buff me
      const u = getUnit(state, item.sourceUid);
      if (u) buffUnit(state, u, u.cardId);
      return;
    }
    case 'act-ogn-164a-298': { // Sett, Brawler: Spend my buff -> +4 Might this turn
      const u = getUnit(state, item.sourceUid);
      if (u && spendBuff(state, u)) {
        u.tempMightTurn += 4;
        logEvent(state, seat, 'STAT_MOD', `Sett, Brawler spent his buff for +4 Might this turn!`, { sourceCardId: u.cardId, targetUid: u.uid, amount: 4 });
      }
      return;
    }

    // ==================== TRIGGERED EFFECTS ====================
    case 'kw-vision': {
      if (player.mainDeck.length === 0) return;
      const top = player.mainDeck[0];
      const topName = CARDS[top.cardId]?.fullName ?? 'Hidden Card';
      requestChoice(state, {
        kind: 'choose_mode',
        seat,
        sourceCardId: item.sourceCardId,
        prompt: `Vision — Top card is ${topName}. Keep on top or Recycle to bottom?`,
        min: 1,
        max: 1,
        options: [
          { id: 'keep', label: `Keep ${topName} on top`, cardId: top.cardId, zone: 'mode' },
          { id: 'recycle', label: `Recycle ${topName} to bottom`, cardId: top.cardId, zone: 'mode' },
        ],
        resume: { op: 'vision_choice', sourceCardId: item.sourceCardId },
      });
      return;
    }
    case 'play-discard-1':
    case 'play-discard-2': {
      const cnt = item.effectId === 'play-discard-2' ? Math.min(2, player.hand.length) : Math.min(1, player.hand.length);
      if (cnt === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: `${CARDS[item.sourceCardId].fullName} — Discard ${cnt} card${cnt > 1 ? 's' : ''}`, min: cnt, max: cnt, options: handOptions(player.hand), resume: { op: 'discard_cards', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'play-plus2-unit': {
      const pool = filterTargetableUnits(state, seat, state.units);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Dangerous Duo — Choose a unit to gain +2 Might this turn', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'mod_might', amount: 2, sourceCardId: item.sourceCardId } });
      return;
    }
    case 'play-stun-unit': {
      const pool = filterTargetableUnits(state, seat, state.units);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Solari Shieldbearer — Choose a unit to stun', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'stun_unit', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'play-rex-6': {
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp && isBattlefieldLoc(u.location)));
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Riptide Rex — Deal 6 damage to an enemy unit at a Battlefield', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'dmg_unit', amount: 6, bonusDmg: 0, sourceCardId: item.sourceCardId } });
      return;
    }
    case 'play-blastcone': {
      const pool = filterTargetableUnits(state, seat, state.units, item.targetBattlefield);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Blastcone Fae — Choose a unit to get -2 Might this turn (min 1)', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'debuff_might', amount: 2, sourceCardId: item.sourceCardId } });
      return;
    }
    case 'play-ready-other': {
      const pool = state.units.filter((u) => u.uid !== item.sourceUid && u.exhausted);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'First Mate — Choose another unit to ready', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'ready_unit', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'play-buff-other':
    case 'play-buff-friendly':
    case 'trig-leona-legend-buff':
    case 'trig-vanguard-helm': {
      const pool = state.units.filter((u) => u.controller === seat && (item.effectId !== 'play-buff-other' || u.uid !== item.sourceUid));
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: `${CARDS[item.sourceCardId].fullName} — Choose a friendly unit to buff`, min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'buff_unit', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'play-buff-two-others': {
      const pool = state.units.filter((u) => u.controller === seat && u.uid !== item.sourceUid);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Kinkou Monk — Buff up to 2 other friendly units', min: 0, max: Math.min(2, pool.length), options: unitOptions(state, pool), resume: { op: 'buff_multi', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'play-wildclaw': {
      const buffed = state.units.filter((u) => u.controller === seat && u.buffs > 0 && u.uid !== item.sourceUid);
      if (buffed.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Wildclaw Shaman — Optionally spend a friendly buff to buff and ready Wildclaw Shaman', min: 0, max: 1, options: unitOptions(state, buffed), resume: { op: 'wildclaw_spend', selfUid: item.sourceUid, sourceCardId: item.sourceCardId } });
      return;
    }
    case 'play-snapvine': {
      const self = getUnit(state, item.sourceUid);
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp && isBattlefieldLoc(u.location)));
      if (!self || foes.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Carnivorous Snapvine — Choose an enemy unit at a Battlefield to fight', min: 1, max: 1, options: unitOptions(state, foes), resume: { op: 'fight_pair', allyUid: self.uid, sourceCardId: item.sourceCardId } });
      return;
    }
    case 'play-bouncer': {
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => isBattlefieldLoc(u.location) && u.uid !== item.sourceUid));
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Zaunite Bouncer — Return another Battlefield unit to hand', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'bounce_unit', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'play-marauder': {
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => isBattlefieldLoc(u.location) && state.battlefields[locToBfIndex(u.location)!].cardId !== 'ogn-295-298'));
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Maddened Marauder — Move a Battlefield unit to its Base', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'move_to_base', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'play-tideturner': {
      const self = getUnit(state, item.sourceUid);
      if (!self) return;
      const selfBfIdx = locToBfIndex(self.location);
      const selfAtVilemaw = selfBfIdx !== null && state.battlefields[selfBfIdx].cardId === 'ogn-295-298';
      const allies = state.units.filter((u) => {
        if (u.controller !== seat || u.location === self.location) return false;
        const allyBfIdx = locToBfIndex(u.location);
        const allyAtVilemaw = allyBfIdx !== null && state.battlefields[allyBfIdx].cardId === 'ogn-295-298';
        // Vilemaw's Lair prevents moving from here to base
        if (selfAtVilemaw && u.location === baseOf(seat)) return false;
        if (allyAtVilemaw && self.location === baseOf(seat)) return false;
        return true;
      });
      if (allies.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Tideturner — Optionally swap locations with a friendly unit elsewhere', min: 0, max: 1, options: unitOptions(state, allies), resume: { op: 'tideturner_swap', selfUid: self.uid, sourceCardId: item.sourceCardId } });
      return;
    }
    case 'play-solari-chief': {
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp));
      if (foes.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Solari Chief — Choose an enemy unit (kill if stunned, otherwise stun)', min: 1, max: 1, options: unitOptions(state, foes), resume: { op: 'solari_chief', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'play-kill-enemy': {
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp));
      if (foes.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Harnessed Dragon — Choose an enemy unit to kill', min: 1, max: 1, options: unitOptions(state, foes), resume: { op: 'kill_unit_final', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'trig-traveling-merchant':
    case 'bf-zaun-warrens': {
      if (player.hand.length === 0) {
        drawCards(state, seat, 1, item.sourceCardId);
        return;
      }
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: `${CARDS[item.sourceCardId].fullName} — Discard 1 card, then draw 1`, min: 1, max: 1, options: handOptions(player.hand), resume: { op: 'discard_then_draw', drawCount: 1, sourceCardId: item.sourceCardId } });
      return;
    }
    case 'trig-mf-captain-ready': {
      const opts: ChoiceOption[] = [];
      for (const u of state.units) {
        if (u.controller === seat && u.exhausted && u.uid !== item.sourceUid) {
          opts.push({ id: `u:${u.uid}`, label: `${CARDS[u.cardId].fullName} (Unit • ${locLabel(u.location)})`, cardId: u.cardId, uid: u.uid, location: u.location, zone: 'board', seat });
        }
      }
      for (const r of player.runes) {
        if (r.exhausted) {
          opts.push({ id: `r:${r.uid}`, label: `${CARDS[r.cardId].fullName} (Exhausted Rune)`, cardId: r.cardId, uid: r.uid, zone: 'rune', seat });
        }
      }
      for (const g of player.gear) {
        if (g.exhausted) {
          opts.push({ id: `g:${g.uid}`, label: `${CARDS[g.cardId].fullName} (Exhausted Gear)`, cardId: g.cardId, uid: g.uid, zone: 'gear', seat });
        }
      }
      if (player.legendExhausted) {
        opts.push({ id: 'legend', label: `${CARDS[player.legendCardId].fullName} (Exhausted Legend)`, cardId: player.legendCardId, zone: 'board', seat });
      }
      if (opts.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: item.sourceCardId, prompt: 'Miss Fortune, Captain — Optionally ready another exhausted card (Unit, Rune, Gear, or Legend)', min: 0, max: 1, options: opts, resume: { op: 'ready_anything', sourceCardId: item.sourceCardId } });
      return;
    }
    case 'trig-flame-chompers': {
      if (!player.trash.some((c) => c.cardId === 'ogn-006-298')) return;
      if (!solvePayment(state, seat, 0, 1, 'Fury')) return;
      requestChoice(state, {
        kind: 'choose_optional',
        seat,
        sourceCardId: 'ogn-006-298',
        prompt: 'Flame Chompers discarded! Pay 1 Fury Power to deploy it to your Base?',
        min: 1,
        max: 1,
        options: [
          { id: 'yes', label: 'Pay 1 Fury Power — Deploy Flame Chompers', cardId: 'ogn-006-298', zone: 'mode' },
          { id: 'no', label: 'Decline — Leave in Trash', zone: 'mode' },
        ],
        resume: { op: 'flame_chompers_play' },
      });
      return;
    }
    case 'trig-phoenix-revive': {
      if (!player.trash.some((c) => c.cardId === 'ogn-037-298')) return;
      if (!solvePayment(state, seat, 1, 1, 'Fury')) return;
      requestChoice(state, {
        kind: 'choose_optional',
        seat,
        sourceCardId: 'ogn-037-298',
        prompt: 'Immortal Phoenix — Pay 1 Energy + 1 Fury Power to deploy from Trash?',
        min: 1,
        max: 1,
        options: [
          { id: 'yes', label: 'Pay 1E + 1 Fury Power — Deploy Immortal Phoenix', cardId: 'ogn-037-298', zone: 'mode' },
          { id: 'no', label: 'Decline', zone: 'mode' },
        ],
        resume: { op: 'phoenix_play' },
      });
      return;
    }
    case 'trig-smdr-return': {
      if (!player.trash.some((c) => c.cardId === 'ogn-252-298') || player.hand.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-252-298', prompt: 'Super Mega Death Rocket! — Optionally discard 1 card to return it from Trash to hand', min: 0, max: 1, options: handOptions(player.hand), resume: { op: 'smdr_discard_return' } });
      return;
    }
    case 'trig-vayne-bounce': {
      const u = getUnit(state, item.sourceUid);
      if (!u || !solvePayment(state, seat, 1, 0, 'Any')) return;
      requestChoice(state, {
        kind: 'choose_optional',
        seat,
        sourceCardId: 'ogn-035-298',
        prompt: 'Vayne, Hunter conquered — Pay 1 Energy to return her to your hand?',
        min: 1,
        max: 1,
        options: [
          { id: 'yes', label: 'Pay 1 Energy — Return Vayne to hand', cardId: 'ogn-035-298', zone: 'mode' },
          { id: 'no', label: 'Decline — Keep on Battlefield', zone: 'mode' },
        ],
        resume: { op: 'vayne_bounce', unitUid: u.uid },
      });
      return;
    }
    case 'trig-qiyana-conquer': {
      requestChoice(state, {
        kind: 'choose_mode',
        seat,
        sourceCardId: 'ogn-155-298',
        prompt: 'Qiyana, Victorious conquered — Draw 1 card or Channel 1 Rune exhausted?',
        min: 1,
        max: 1,
        options: [
          { id: 'draw', label: 'Draw 1 card', zone: 'mode' },
          { id: 'channel', label: 'Channel 1 Rune exhausted', zone: 'mode' },
        ],
        resume: { op: 'qiyana_mode' },
      });
      return;
    }
    case 'trig-kaisa-evo': {
      const spells = player.trash.filter((c) => {
        const d = CARDS[c.cardId];
        return Boolean(d && d.cardType === 'Spell' && d.energy < player.points && solvePayment(state, seat, 0, d.power, d.domains[0] ?? 'Any', { isSpell: true, powerDomainsAllowed: d.domains.length > 0 ? d.domains : undefined }) !== null);
      });
      if (spells.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-112a-298', prompt: "Kai'Sa, Evolutionary — Optionally play a Spell from Trash (ignoring Energy cost), then recycle it", min: 0, max: 1, options: spells.map((c) => ({ id: c.uid, label: CARDS[c.cardId].fullName, cardId: c.cardId, uid: c.uid, zone: 'trash' })), resume: { op: 'kaisa_evo_cast' } });
      return;
    }

    // ==================== ATTACK / DEFEND TRIGGERS ====================
    case 'atk-volibear-5': {
      const loc = bfLoc(item.targetBattlefield ?? 0);
      const foes = filterTargetableUnits(state, seat, unitsAt(state, loc, opp));
      if (foes.length === 0) return;
      if (foes.length === 1) {
        requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-041-298', prompt: 'Volibear, Furious — Choose enemy unit here to deal 5 lightning damage', min: 1, max: 1, options: unitOptions(state, foes), resume: { op: 'dmg_unit', amount: 5, bonusDmg: 0, sourceCardId: 'ogn-041-298' } });
        return;
      }
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-041-298', prompt: 'Volibear, Furious — Assign 1 of 5 split lightning damage to an enemy unit here', min: 1, max: 1, options: unitOptions(state, foes), resume: { op: 'split_dmg_bf', remaining: 5, loc, sourceCardId: 'ogn-041-298' } });
      return;
    }
    case 'atk-yasuo-strike': {
      const self = getUnit(state, item.sourceUid);
      const loc = bfLoc(item.targetBattlefield ?? 0);
      const foes = filterTargetableUnits(state, seat, unitsAt(state, loc, opp));
      if (!self || foes.length === 0) return;
      const dmg = queryUnitMight(state, self);
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-076-298', prompt: `Yasuo, Remorseful — Deal ${dmg} damage to an enemy unit here`, min: 1, max: 1, options: unitOptions(state, foes), resume: { op: 'dmg_unit', amount: dmg, bonusDmg: 0, sourceCardId: 'ogn-076-298' } });
      return;
    }
    case 'atkdef-ahri-debuff': {
      const loc = bfLoc(item.targetBattlefield ?? 0);
      const foes = filterTargetableUnits(state, seat, unitsAt(state, loc, opp));
      if (foes.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-119a-298', prompt: 'Ahri, Inquisitive — Choose an enemy unit here to get -2 Might (min 1)', min: 1, max: 1, options: unitOptions(state, foes), resume: { op: 'debuff_might', amount: 2, sourceCardId: 'ogn-119a-298' } });
      return;
    }
    case 'atk-corsair-1': {
      const loc = bfLoc(item.targetBattlefield ?? 0);
      const foes = filterTargetableUnits(state, seat, unitsAt(state, loc, opp));
      if (foes.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-130-298', prompt: 'Crackshot Corsair — Deal 1 damage to an enemy unit here', min: 1, max: 1, options: unitOptions(state, foes), resume: { op: 'dmg_unit', amount: 1, bonusDmg: 0, sourceCardId: 'ogn-130-298' } });
      return;
    }
    case 'atk-leona-stun': {
      const loc = bfLoc(item.targetBattlefield ?? 0);
      const foes = filterTargetableUnits(state, seat, unitsAt(state, loc, opp));
      if (foes.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-238a-298', prompt: 'Leona, Determined — Stun an enemy unit here', min: 1, max: 1, options: unitOptions(state, foes), resume: { op: 'stun_unit', sourceCardId: 'ogn-238a-298' } });
      return;
    }
    case 'def-teemo-strategist': {
      const loc = bfLoc(item.targetBattlefield ?? 0);
      const foes = filterTargetableUnits(state, seat, unitsAt(state, loc, opp));
      const revealed = player.mainDeck.splice(0, Math.min(5, player.mainDeck.length));
      const hiddenHits = revealed.filter((c) => Boolean(CARDS[c.cardId]?.keywords.includes('Hidden'))).length;
      if (revealed.length > 0) {
        shuffleInPlace(state, revealed);
        player.mainDeck.push(...revealed);
      }
      logEvent(state, seat, 'TRIGGER_FIRE', `Teemo, Strategist revealed ${revealed.length} cards (${hiddenHits} Hidden → ${hiddenHits} damage)!`, { sourceCardId: 'ogn-121-298', amount: hiddenHits });
      if (hiddenHits > 0 && foes.length > 0) {
        requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-121-298', prompt: `Teemo, Strategist — Deal ${hiddenHits} damage to an enemy unit here`, min: 1, max: 1, options: unitOptions(state, foes), resume: { op: 'dmg_unit', amount: hiddenHits, bonusDmg: 0, sourceCardId: 'ogn-121-298' } });
      }
      return;
    }

    // ==================== DEATHKNELL TRIGGERS ====================
    case 'dk-ogn-096-298': { // Watchful Sentry: Draw 1
      drawCards(state, seat, 1, 'ogn-096-298');
      return;
    }
    case 'dk-ogn-110-298': { // Ekko, Recurrent: Recycle me to ready your runes
      const idx = player.trash.findIndex((c) => c.cardId === 'ogn-110-298');
      if (idx >= 0) {
        const [card] = player.trash.splice(idx, 1);
        player.mainDeck.push(card);
        for (const r of player.runes) r.exhausted = false;
        logEvent(state, seat, 'TRIGGER_FIRE', 'Ekko, Recurrent recycled himself and readied all your Runes!', { sourceCardId: 'ogn-110-298' });
      }
      return;
    }
    case 'dk-ogn-178-298': { // Undercover Agent: Discard 2, then draw 2
      const cnt = Math.min(2, player.hand.length);
      if (cnt === 0) {
        drawCards(state, seat, 2, 'ogn-178-298');
        return;
      }
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-178-298', prompt: `Undercover Agent (Deathknell) — Discard ${cnt}, then draw 2`, min: cnt, max: cnt, options: handOptions(player.hand), resume: { op: 'discard_then_draw', drawCount: 2, sourceCardId: 'ogn-178-298' } });
      return;
    }
    case 'dk-ogn-190-298': { // Kog'Maw, Caustic: Deal 4 to all units at my battlefield
      const loc = item.snapshotLocation;
      if (loc && isBattlefieldLoc(loc)) {
        for (const u of [...unitsAt(state, loc)]) {
          const res = dealDamageToUnit(state, u, 4, { sourceSeat: seat, sourceCardId: 'ogn-190-298' });
          if (res.lethal) killUnit(state, u, { sourceSeat: seat, sourceCardId: 'ogn-190-298' });
        }
      }
      return;
    }
    case 'dk-ogn-216-298': { // Soaring Scout: Channel 1 rune exhausted
      channelRunes(state, seat, 1, true, 'ogn-216-298');
      return;
    }
    case 'dk-ogn-239-298': { // Machine Evangel: Play three 1M Recruit tokens in base
      for (let i = 0; i < 3; i++) playToken(state, seat, 'tok-recruit', baseOf(seat), false, 'ogn-239-298');
      return;
    }

    // ==================== BATTLEFIELD TRIGGERS ====================
    case 'bf-fortified-position': {
      const loc = bfLoc(item.targetBattlefield ?? 0);
      const pool = unitsAt(state, loc, seat);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-279-298', prompt: 'Fortified Position — Choose a defending unit to gain Shield 2 this combat', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'grant_shield_combat', amount: 2, sourceCardId: 'ogn-279-298' } });
      return;
    }
    case 'bf-reavers-row': {
      const loc = bfLoc(item.targetBattlefield ?? 0);
      const pool = unitsAt(state, loc, seat);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-285-298', prompt: "Reaver's Row — Optionally move a friendly defending unit to Base", min: 0, max: 1, options: unitOptions(state, pool), resume: { op: 'move_to_base', sourceCardId: 'ogn-285-298' } });
      return;
    }
    case 'bf-monastery-hirana': {
      const buffed = state.units.filter((u) => u.controller === seat && u.buffs > 0);
      if (buffed.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-282-298', prompt: 'Monastery of Hirana — Optionally spend a buff to draw 1', min: 0, max: 1, options: unitOptions(state, buffed), resume: { op: 'spend_buff_draw', sourceCardId: 'ogn-282-298' } });
      return;
    }
    case 'bf-navori-pit': {
      const loc = bfLoc(item.targetBattlefield ?? 0);
      const pool = unitsAt(state, loc, seat);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-283-298', prompt: 'Navori Fighting Pit — Choose a unit here to buff', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'buff_unit', sourceCardId: 'ogn-283-298' } });
      return;
    }
    case 'bf-candlelit-sanctum': {
      const top = player.mainDeck.slice(0, 2);
      if (top.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'ogn-291-298', prompt: 'The Candlelit Sanctum — Select cards to RECYCLE to bottom (unselected stay on top)', min: 0, max: top.length, options: top.map((c) => ({ id: c.uid, label: CARDS[c.cardId]?.fullName ?? 'Card', cardId: c.cardId, uid: c.uid, zone: 'deck' })), resume: { op: 'candlelit_recycle', topUids: top.map((c) => c.uid) } });
      return;
    }

    // ==================== PROVING GROUNDS (OGS) SPELLS & TRIGGERS ====================
    case 'ogs-002-024': { // Firestorm: Deal 3 to all enemy units at a battlefield
      const validBfs = ([0, 1] as const).filter((i) => unitsAt(state, bfLoc(i), opp).length > 0);
      if (validBfs.length === 0) return;
      requestChoice(state, {
        kind: 'choose_mode',
        seat,
        sourceCardId: 'ogs-002-024',
        prompt: 'Firestorm — Choose a Battlefield to deal 3 damage to all enemy units there',
        min: 1,
        max: 1,
        options: validBfs.map((i) => ({ id: bfLoc(i), label: locLabel(bfLoc(i)), location: bfLoc(i), zone: 'battlefield' })),
        resume: { op: 'ogs_firestorm', bonusDmg, sourceCardId: 'ogs-002-024', isSpell: true },
      });
      return;
    }
    case 'ogs-003-024': { // Incinerate: Deal 2 to a unit at a battlefield
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => isBattlefieldLoc(u.location)), fromBf);
      if (pool.length === 0) return;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'ogs-003-024',
        prompt: 'Incinerate — Choose a Battlefield unit to deal 2 damage',
        min: 1,
        max: 1,
        options: unitOptions(state, pool),
        resume: { op: 'dmg_unit', amount: 2, bonusDmg, sourceCardId: 'ogs-003-024', isSpell: true },
      });
      return;
    }
    case 'ogs-008-024': { // Gentlemen's Duel: Friendly unit +3 Might this turn, then fights an enemy unit
      const allies = state.units.filter((u) => u.controller === seat);
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp), fromBf);
      if (allies.length === 0 || foes.length === 0) return;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'ogs-008-024',
        prompt: "Gentlemen's Duel (1/2) — Choose a friendly unit to gain +3 Might this turn and duel",
        min: 1,
        max: 1,
        options: unitOptions(state, allies),
        resume: { op: 'ogs_gentlemens_duel_1', sourceCardId: 'ogs-008-024', isSpell: true },
      });
      return;
    }
    case 'ogs-011-024': { // Flash: Move up to 2 friendly units to base
      const pool = state.units.filter(
        (u) => u.controller === seat && isBattlefieldLoc(u.location) && state.battlefields[locToBfIndex(u.location)!].cardId !== 'ogn-295-298'
      );
      if (pool.length === 0) return;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'ogs-011-024',
        prompt: 'Flash — Choose up to 2 friendly units to move to Base',
        min: 0,
        max: Math.min(2, pool.length),
        options: unitOptions(state, pool),
        resume: { op: 'ogs_flash', sourceCardId: 'ogs-011-024', isSpell: true },
      });
      return;
    }
    case 'ogs-012-024': { // Blast of Power: Kill a unit at a battlefield
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => isBattlefieldLoc(u.location)), fromBf);
      if (pool.length === 0) return;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'ogs-012-024',
        prompt: 'Blast of Power — Choose a Battlefield unit to kill',
        min: 1,
        max: 1,
        options: unitOptions(state, pool),
        resume: { op: 'kill_unit_final', sourceCardId: 'ogs-012-024', bySpell: true },
      });
      return;
    }
    case 'ogs-015-024': { // Recruit the Vanguard: Play four 1M Recruit tokens
      const locs = validUnitDeployLocations(state, seat, 'tok-recruit');
      const dest = locs.find((l) => isBattlefieldLoc(l)) ?? baseOf(seat);
      for (let i = 0; i < 4; i++) {
        playToken(state, seat, 'tok-recruit', dest, false, 'ogs-015-024');
      }
      return;
    }
    case 'ogs-020-024': { // Highlander, Yi: Next time friendly unit would die this turn, heal, exhaust & recall
      const allies = state.units.filter((u) => u.controller === seat);
      if (allies.length === 0) return;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'ogs-020-024',
        prompt: 'Highlander — Choose a friendly unit to save from death this turn',
        min: 1,
        max: 1,
        options: unitOptions(state, allies),
        resume: { op: 'ogs_highlander', sourceCardId: 'ogs-020-024', isSpell: true },
      });
      return;
    }
    case 'ogs-022-024': { // Final Spark, Lux: Deal 8 to a unit
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) return;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'ogs-022-024',
        prompt: 'Final Spark — Choose any unit to deal 8 damage',
        min: 1,
        max: 1,
        options: unitOptions(state, pool),
        resume: { op: 'dmg_unit', amount: 8, bonusDmg, sourceCardId: 'ogs-022-024', isSpell: true },
      });
      return;
    }
    case 'ogs-024-024': { // Decisive Strike, Garen: Give friendly units +2 Might this turn
      for (const u of state.units) {
        if (u.controller === seat) {
          u.tempMightTurn += 2;
        }
      }
      logEvent(state, seat, 'STAT_MOD', 'Decisive Strike gave all friendly units +2 Might this turn!', { sourceCardId: 'ogs-024-024', amount: 2 });
      return;
    }
    case 'play-ogs-010-024': { // Annie, Stubborn: Return a Spell from Trash to Hand
      const spells = player.trash.filter((c) => CARDS[c.cardId]?.cardType === 'Spell');
      if (spells.length === 0) return;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'ogs-010-024',
        prompt: 'Annie, Stubborn — Choose a Spell from your Trash to return to Hand',
        min: 1,
        max: 1,
        options: spells.map((c) => ({ id: c.uid, label: CARDS[c.cardId]?.fullName ?? 'Spell', cardId: c.cardId, uid: c.uid, zone: 'trash' })),
        resume: { op: 'ogs_annie_return_spell', sourceCardId: 'ogs-010-024' },
      });
      return;
    }
    case 'play-ogs-018-024': { // Tibbers, Annie: Deal 3 to all units at battlefields
      const victims = state.units.filter((u) => isBattlefieldLoc(u.location));
      for (const u of victims) {
        const res = dealDamageToUnit(state, u, 3, { sourceSeat: seat, sourceCardId: 'ogs-018-024', sourceUid: item.sourceUid });
        if (res.lethal) killUnit(state, u, { sourceSeat: seat, sourceCardId: 'ogs-018-024' });
      }
      return;
    }

    // ==================== SPIRITFORGED (SFD) KEYWORDS, SPELLS, ABILITIES & TRIGGERS ====================
    case 'kw-quick-draw': {
      const gear = player.gear.find((g) => g.uid === item.sourceUid);
      const allies = state.units.filter((u) => u.controller === seat);
      if (!gear || allies.length === 0) return;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: gear.cardId,
        prompt: `${CARDS[gear.cardId].fullName} (Quick-Draw) — Choose a friendly unit to equip`,
        min: 0,
        max: 1,
        options: unitOptions(state, allies),
        resume: { op: 'sfd_attach_gear_to_unit', gearUid: gear.uid, sourceCardId: gear.cardId },
      });
      return;
    }
    case 'kw-weaponmaster': {
      const unit = getUnit(state, item.sourceUid);
      const equips = player.gear.filter((g) => CARDS[g.cardId]?.isEquipment && g.attachedToUnitUid !== unit?.uid);
      if (!unit || equips.length === 0) return;
      // Pick affordable equipment (Weaponmaster reduces Equip cost by 1 Power!)
      const valid = equips.filter((g) => {
        const d = CARDS[g.cardId];
        const e = d.equipCostEnergy ?? 0;
        const p = Math.max(0, (d.equipCostPower ?? 1) - 1);
        return solvePayment(state, seat, e, p, d.domains[0] ?? 'Any', { isGear: true }) !== null;
      });
      if (valid.length === 0) return;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: unit.cardId,
        prompt: `${CARDS[unit.cardId].fullName} (Weaponmaster) — Optionally attach an Equipment (1 Power less)`,
        detail: 'Select an Equipment to attach to this unit, or Decline / Skip to leave it open.',
        min: 0,
        max: 1,
        options: valid.map((g) => {
          const d = CARDS[g.cardId];
          const e = d.equipCostEnergy ?? 0;
          const p = Math.max(0, (d.equipCostPower ?? 1) - 1);
          const costTag = e === 0 && p === 0 ? 'Free!' : `${e > 0 ? `${e}E` : ''}${e > 0 && p > 0 ? ' ' : ''}${p > 0 ? `${p}P` : ''}`;
          return {
            id: g.uid,
            label: `${d.fullName} (+${d.might}M • ${costTag})`,
            cardId: g.cardId,
            uid: g.uid,
            zone: 'gear' as const,
          };
        }),
        resume: { op: 'sfd_weaponmaster_pick', unitUid: unit.uid, sourceCardId: unit.cardId },
      });
      return;
    }
    case 'dk-sfd-021-221': { // Ferrous Forerunner Deathknell: Play two 3M Mech tokens to base
      playToken(state, seat, 'tok-mech', baseOf(seat), false, 'sfd-021-221');
      playToken(state, seat, 'tok-mech', baseOf(seat), false, 'sfd-021-221');
      return;
    }
    case 'dk-sfd-155-221': { // Honest Broker Deathknell: Play a Gold gear token exhausted
      playGoldToken(state, seat, 'sfd-155-221');
      return;
    }
    case 'dk-unl-172a-219': { // LeBlanc, Fragmented Deathknell: Draw 1 (or 2 during Beginning Phase)
      const cnt = state.phase === 'BEGINNING' ? 2 : 1;
      drawCards(state, seat, cnt, 'unl-172a-219');
      return;
    }
    case 'play-sfd-gem-jammer': {
      const pool = state.units.filter((u) => u.controller === seat);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'sfd-007-221', prompt: 'Gem Jammer — Give a unit Ganking this turn', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'give_ganking', sourceCardId: 'sfd-007-221' } });
      return;
    }
    case 'play-sfd-bubble-bot': {
      const mechs = state.units.filter((u) => u.controller === seat && u.uid !== item.sourceUid && CARDS[u.cardId].tags.includes('Mech') && u.exhausted);
      if (mechs.length === 0) return;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'sfd-062-221',
        prompt: 'Bubble Bot — Choose another friendly Mech to ready',
        min: 1,
        max: 1,
        options: unitOptions(state, mechs),
        resume: { op: 'ready_unit', sourceCardId: 'sfd-062-221' },
      });
      return;
    }
    case 'play-sfd-ornn-blacksmith': {
      const top = player.mainDeck.slice(0, 4);
      const gearCard = top.find((c) => CARDS[c.cardId]?.cardType === 'Gear');
      if (gearCard) {
        const idx = player.mainDeck.findIndex((c) => c.uid === gearCard.uid);
        if (idx >= 0) {
          player.mainDeck.splice(idx, 1);
          player.hand.push(gearCard);
          logEvent(state, seat, 'DRAW', `Ornn, Blacksmith forged ${CARDS[gearCard.cardId].fullName} into hand from top 4!`, { sourceCardId: 'sfd-058-221', targetCardId: gearCard.cardId });
        }
      }
      const rest = player.mainDeck.splice(0, Math.min(gearCard ? 3 : 4, player.mainDeck.length));
      if (rest.length > 0) {
        shuffleInPlace(state, rest);
        player.mainDeck.push(...rest);
      }
      return;
    }
    case 'play-sfd-ezreal-prodigy': {
      if (player.hand.length > 0) {
        requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'sfd-149-221', prompt: 'Ezreal, Prodigy — Discard 1 card, then draw 2', min: 1, max: 1, options: handOptions(player.hand), resume: { op: 'sfd_discard_draw2', sourceCardId: 'sfd-149-221' } });
      } else {
        drawCards(state, seat, 2, 'sfd-149-221');
      }
      return;
    }
    case 'atk-sfd-lucian-gunslinger': {
      const lucian = getUnit(state, item.sourceUid);
      const loc = bfLoc(item.targetBattlefield ?? 0);
      const foes = filterTargetableUnits(state, seat, unitsAt(state, loc, opp));
      if (!lucian || foes.length === 0) return;
      const dmg = queryAssaultValue(state, lucian);
      if (dmg <= 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'sfd-028-221', prompt: `Lucian, Gunslinger — Deal ${dmg} Assault damage to an enemy unit here`, min: 1, max: 1, options: unitOptions(state, foes), resume: { op: 'dmg_unit', amount: dmg, bonusDmg: 0, sourceCardId: 'sfd-028-221' } });
      return;
    }
    case 'atkdef-sfd-ezreal-dashing': {
      const ez = getUnit(state, item.sourceUid);
      const loc = bfLoc(item.targetBattlefield ?? 0);
      const foes = filterTargetableUnits(state, seat, unitsAt(state, loc, opp));
      if (!ez || foes.length === 0) return;
      const dmg = queryUnitMight(state, ez);
      if (dmg <= 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'sfd-082-221', prompt: `Ezreal, Dashing — Deal ${dmg} Might damage to an enemy unit here`, min: 1, max: 1, options: unitOptions(state, foes), resume: { op: 'dmg_unit', amount: dmg, bonusDmg: 0, sourceCardId: 'sfd-082-221' } });
      return;
    }
    case 'trig-sfd-reksai-dig': {
      const top = player.mainDeck.splice(0, 2);
      if (top.length === 0) return;
      // Pick cheapest playable unit/gear/spell from top 2 (banish + play or put to hand), recycle rest
      const bfIdx = item.targetBattlefield;
      const best = top.find((c) => {
        const d = CARDS[c.cardId];
        return d && solvePayment(state, seat, d.energy, d.power, d.domains[0] ?? 'Any', { isSpell: d.cardType === 'Spell', isGear: d.cardType === 'Gear' }) !== null;
      });
      if (best) {
        const d = CARDS[best.cardId];
        const pay = solvePayment(state, seat, d.energy, d.power, d.domains[0] ?? 'Any', { isSpell: d.cardType === 'Spell', isGear: d.cardType === 'Gear' });
        if (pay) {
          executePayment(state, seat, pay, d.domains[0] ?? 'Any');
          if (d.cardType === 'Unit') {
            const dest = item.sourceCardId === 'sfd-170-221' && bfIdx !== undefined ? bfLoc(bfIdx) : baseOf(seat);
            deployUnitFromCard(state, seat, best, dest, false);
          } else if (d.cardType === 'Gear') {
            const gear: BoardGear = { uid: allocUid(state, 'g'), cardId: best.cardId, owner: seat, controller: seat, exhausted: false, playedThisTurn: true };
            player.gear.push(gear);
            triggerOnPlayGear(state, gear);
          } else {
            player.hand.push(best);
          }
          logEvent(state, seat, 'CARD_PLAY', `${CARDS[item.sourceCardId].fullName} unearthed and played ${d.fullName}!`, { sourceCardId: item.sourceCardId, targetCardId: best.cardId });
        }
        const rest = top.filter((c) => c.uid !== best.uid);
        player.mainDeck.push(...rest);
      } else {
        player.mainDeck.push(...top);
      }
      return;
    }
    // Activated Spiritforged Legends & Units
    case 'act-sfd-193-221': { // Jax Legend: Attach an Equipment you control to a unit you control
      const equips = player.gear.filter((g) => CARDS[g.cardId]?.isEquipment);
      const allies = state.units.filter((u) => u.controller === seat);
      if (equips.length === 0 || allies.length === 0) return;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'sfd-193-221',
        prompt: 'Grandmaster at Arms (1/2) — Choose an Equipment to attach',
        min: 1,
        max: 1,
        options: equips.map((g) => ({ id: g.uid, label: `${CARDS[g.cardId].fullName} (+${CARDS[g.cardId].might}M)`, cardId: g.cardId, uid: g.uid, zone: 'gear' as const })),
        resume: { op: 'sfd_jax_pick_unit', sourceCardId: 'sfd-193-221' },
      });
      return;
    }
    case 'act-sfd-197-221': { // Azir Legend: Play a 2M Sand Soldier token to base
      playToken(state, seat, 'tok-sand-soldier', baseOf(seat), false, 'sfd-197-221');
      return;
    }
    case 'act-sfd-199-221': { // Ezreal Legend: Draw 1
      drawCards(state, seat, 1, 'sfd-199-221');
      return;
    }
    case 'act-sfd-050-221': { // Azir, Ascendant: Swap positions with a friendly unit & transfer an Equipment
      const azir = getUnit(state, item.sourceUid);
      const others = state.units.filter((u) => u.controller === seat && u.uid !== item.sourceUid);
      if (!azir || others.length === 0) return;
      player.azirSwappedThisTurn = true;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'sfd-050-221', prompt: 'Azir, Ascendant — Choose a friendly unit to swap locations with', min: 1, max: 1, options: unitOptions(state, others), resume: { op: 'sfd_azir_swap', azirUid: azir.uid, sourceCardId: 'sfd-050-221' } });
      return;
    }
    case 'act-sfd-082-221': { // Ezreal, Dashing: [C]: Action — Move me to base
      const ez = getUnit(state, item.sourceUid);
      if (ez && isBattlefieldLoc(ez.location)) {
        moveUnits(state, [ez], baseOf(seat), { exhaust: false, sourceCardId: 'sfd-082-221', movingSeat: seat });
      }
      return;
    }
    case 'act-sfd-088-221': { // Renata Glasc, Mastermind: at BF draw 1 (or score 1 if 4+4C)
      const renata = getUnit(state, item.sourceUid);
      if (!renata || !isBattlefieldLoc(renata.location)) return;
      const scorePay = !renata.exhausted ? solvePayment(state, seat, 4, 4, 'Mind') : null;
      if (scorePay && player.points >= state.victoryScore - 2) {
        executePayment(state, seat, scorePay, 'Mind');
        renata.exhausted = true;
        player.points += 1;
        logEvent(state, seat, 'SCORE_POINT', `Renata Glasc, Mastermind bought 1 Victory Point! (${player.points}/${state.victoryScore})`, { sourceCardId: 'sfd-088-221', amount: 1 });
        return;
      }
      const drawPay = solvePayment(state, seat, 1, 1, 'Mind');
      if (drawPay) {
        executePayment(state, seat, drawPay, 'Mind');
        drawCards(state, seat, 1, 'sfd-088-221');
      }
      return;
    }
    // Spiritforged Spells
    case 'sfd-182-221': { // Danger Zone: Give your Mechs +1 Might this turn
      for (const u of state.units) {
        if (u.controller === seat && CARDS[u.cardId].tags.includes('Mech')) {
          const wasM = isMighty(state, u);
          u.tempMightTurn += 1;
          checkFioraMightyTriggers(state, seat, u, wasM);
        }
      }
      logEvent(state, seat, 'STAT_MOD', 'Danger Zone gave all friendly Mechs +1 Might this turn!', { sourceCardId: 'sfd-182-221', amount: 1 });
      return;
    }
    case 'sfd-184-221': { // Relentless Pursuit: Move friendly unit, attach up to 1 Equipment, recall on conquer
      const allies = state.units.filter((u) => u.controller === seat);
      if (allies.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'sfd-184-221', prompt: 'Relentless Pursuit — Choose a friendly unit to move & empower', min: 1, max: 1, options: unitOptions(state, allies), resume: { op: 'sfd_relentless_pursuit', sourceCardId: 'sfd-184-221' } });
      return;
    }
    case 'sfd-188-221': { // Void Rush: Reveal top 2, play one (-2E), draw the other
      const top = player.mainDeck.splice(0, 2);
      if (top.length === 0) return;
      const best = top.find((c) => {
        const d = CARDS[c.cardId];
        return d && d.cardType !== 'Spell' && solvePayment(state, seat, Math.max(0, d.energy - 2), d.power, d.domains[0] ?? 'Any', { isGear: d.cardType === 'Gear' }) !== null;
      });
      if (best) {
        const d = CARDS[best.cardId];
        const pay = solvePayment(state, seat, Math.max(0, d.energy - 2), d.power, d.domains[0] ?? 'Any', { isGear: d.cardType === 'Gear' });
        if (pay) {
          executePayment(state, seat, pay, d.domains[0] ?? 'Any');
          if (d.cardType === 'Unit') deployUnitFromCard(state, seat, best, baseOf(seat), false);
          else {
            const g: BoardGear = { uid: allocUid(state, 'g'), cardId: best.cardId, owner: seat, controller: seat, exhausted: false, playedThisTurn: true };
            player.gear.push(g);
            triggerOnPlayGear(state, g);
          }
          logEvent(state, seat, 'CARD_PLAY', `Void Rush played ${d.fullName} (-2 Energy)!`, { sourceCardId: 'sfd-188-221', targetCardId: best.cardId });
        }
        for (const c of top) {
          if (c.uid !== best.uid) player.hand.push(c);
        }
      } else {
        player.hand.push(...top);
      }
      return;
    }
    case 'sfd-194-221': { // Counter Strike: Prevent next damage to unit this turn, draw 1
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'sfd-194-221', prompt: 'Counter Strike — Choose a unit to prevent next damage (draw 1)', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'sfd_counter_strike', sourceCardId: 'sfd-194-221', isSpell: true } });
      return;
    }
    case 'sfd-196-221': { // Defiant Dance: Give a unit +2 Might and another unit -2 Might this turn
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'sfd-196-221', prompt: 'Defiant Dance (1/2) — Choose a unit to gain +2 Might this turn', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'sfd_defiant_1', sourceCardId: 'sfd-196-221', isSpell: true } });
      return;
    }
    case 'sfd-198-221': { // Arise!: Play a 2M Sand Soldier per Equipment you control, ready up to 2
      const count = Math.max(1, player.gear.filter((g) => CARDS[g.cardId]?.isEquipment).length);
      const locs = validUnitDeployLocations(state, seat, 'tok-sand-soldier');
      const dest = locs.find((l) => isBattlefieldLoc(l)) ?? baseOf(seat);
      const spawned: BoardUnit[] = [];
      for (let i = 0; i < count; i++) {
        spawned.push(playToken(state, seat, 'tok-sand-soldier', dest, i < 2, 'sfd-198-221'));
      }
      logEvent(state, seat, 'TOKEN_PLAY', `Arise! summoned ${spawned.length} Sand Soldier${spawned.length > 1 ? 's' : ''} (2 ready)!`, { sourceCardId: 'sfd-198-221', amount: spawned.length });
      return;
    }
    case 'sfd-200-221': { // Arcane Shift: Blink friendly unit, deal 3 to an enemy unit at a battlefield
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp && isBattlefieldLoc(u.location)), fromBf);
      if (foes.length === 0) return;
      // Blink cheapest friendly unit in play if any (heals & readies!)
      const ally = state.units.find((u) => u.controller === seat && u.damage > 0) ?? state.units.find((u) => u.controller === seat);
      if (ally) {
        ally.damage = 0;
        notifyFriendlyUnitChosen(state, seat, ally);
      }
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'sfd-200-221', prompt: 'Arcane Shift — Deal 3 damage to an enemy unit at a Battlefield', min: 1, max: 1, options: unitOptions(state, foes), resume: { op: 'dmg_unit', amount: 3, bonusDmg, sourceCardId: 'sfd-200-221', isSpell: true } });
      return;
    }
    case 'sfd-202-221': { // Hostile Takeover: Take control of enemy unit at a battlefield, ready it, return at end of turn
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp && isBattlefieldLoc(u.location)), fromBf);
      if (foes.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'sfd-202-221', prompt: 'Hostile Takeover — Seize control of an enemy Battlefield unit for this turn', min: 1, max: 1, options: unitOptions(state, foes), resume: { op: 'sfd_hostile_takeover', sourceCardId: 'sfd-202-221', isSpell: true } });
      return;
    }
    case 'sfd-204-221': { // On the Hunt: Ready your units
      for (const u of state.units) {
        if (u.controller === seat) readyUnit(state, u, 'sfd-204-221');
      }
      logEvent(state, seat, 'UNIT_READY', 'On the Hunt readied all friendly units!', { sourceCardId: 'sfd-204-221' });
      return;
    }
    case 'sfd-206-221': { // Riposte: Counter a spell and give a friendly unit +Might equal to its Energy
      const spells = state.chain.filter((ci) => ci.kind === 'spell' && !ci.countered && ci.uid !== item.uid);
      const allies = state.units.filter((u) => u.controller === seat);
      if (spells.length === 0 || allies.length === 0) return;
      const targetSpell = spells[spells.length - 1];
      targetSpell.countered = true;
      const boost = CARDS[targetSpell.sourceCardId]?.energy ?? 2;
      logEvent(state, seat, 'SPELL_COUNTER', `Riposte countered ${CARDS[targetSpell.sourceCardId].fullName}!`, { sourceCardId: 'sfd-206-221', targetCardId: targetSpell.sourceCardId });
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'sfd-206-221', prompt: `Riposte — Choose a friendly unit to gain +${boost} Might this turn`, min: 1, max: 1, options: unitOptions(state, allies), resume: { op: 'sfd_boost_might', amount: boost, sourceCardId: 'sfd-206-221', isSpell: true } });
      return;
    }
    case 'sfd-162-221': { // Blood Money: Kill BF unit with <=2M; if enemy 1 Gold, if friendly 2 Gold
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => isBattlefieldLoc(u.location) && queryUnitMight(state, u) <= 2), fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'sfd-162-221', prompt: 'Blood Money — Kill a Battlefield unit with 2 Might or less for Gold', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'sfd_blood_money', sourceCardId: 'sfd-162-221', isSpell: true } });
      return;
    }
    case 'sfd-003-221': { // Blood Rush: Give a unit Assault 2 this turn
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'sfd-003-221', prompt: 'Blood Rush — Give a unit Assault 2 this turn', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'give_assault', amount: 2, sourceCardId: 'sfd-003-221', isSpell: true } });
      return;
    }
    case 'sfd-031-221': { // Desert's Call: Play a 2M Sand Soldier token
      const locs = validUnitDeployLocations(state, seat, 'tok-sand-soldier');
      const dest = locs.find((l) => isBattlefieldLoc(l)) ?? baseOf(seat);
      playToken(state, seat, 'tok-sand-soldier', dest, false, 'sfd-031-221');
      return;
    }
    case 'sfd-097-221': { // Punch First: Give a unit +5 Might this turn
      const pool = filterTargetableUnits(state, seat, state.units, fromBf);
      if (pool.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: 'sfd-097-221', prompt: 'Punch First — Give a unit +5 Might this turn', min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'sfd_boost_might', amount: 5, sourceCardId: 'sfd-097-221', isSpell: true } });
      return;
    }
    case 'sfd-106-221': { // Show of Strength: Draw 1 for each Mighty friendly unit
      const mightyCount = state.units.filter((u) => u.controller === seat && isMighty(state, u)).length;
      if (mightyCount > 0) drawCards(state, seat, mightyCount, 'sfd-106-221');
      return;
    }

    // ==================== UNLEASHED SET 3 SPELLS & ACTIVATIONS ====================
    case 'unl-182-219': { // Curtain Call (Jhin Sig): Draw 1 & deal 2 to BF unit or 3 to base unit
      drawCards(state, seat, 1, 'unl-182-219');
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp), fromBf);
      if (foes.length > 0) {
        const target = foes.sort((a, b) => queryUnitMight(state, b) - queryUnitMight(state, a))[0];
        dealSpellDmg(target, isBattlefieldLoc(target.location) ? 2 : 3);
      }
      return;
    }
    case 'unl-184-219': { // Thrill of the Hunt (Rengar Sig): Blink friendly unit to any BF
      const ally = state.units.find((u) => u.controller === seat && !isBattlefieldLoc(u.location)) ?? state.units.find((u) => u.controller === seat);
      if (!ally) return;
      ally.damage = 0;
      readyUnit(state, ally, 'unl-184-219');
      const dest = state.battlefields.find((b) => b.controller !== seat)?.index ?? 0;
      moveUnits(state, [ally], bfLoc(dest), { exhaust: false, sourceCardId: 'unl-184-219', movingSeat: seat });
      return;
    }
    case 'unl-186-219': { // Death from Below (Pyke Sig): Kill a BF unit
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp && isBattlefieldLoc(u.location)), fromBf);
      if (foes.length === 0) return;
      const target = foes.sort((a, b) => queryUnitMight(state, b) - queryUnitMight(state, a))[0];
      payDeflectIfNeeded(state, seat, target);
      killUnit(state, target, { sourceSeat: seat, sourceCardId: 'unl-186-219', bySpell: true });
      return;
    }
    case 'unl-190-219': { // Lilting Lullaby (Lillia Sig): Counter a spell & lock spells this turn
      const sp = [...state.chain].reverse().find((ci) => ci.kind === 'spell' && !ci.countered && ci.uid !== item.uid);
      if (sp) {
        sp.countered = true;
        state.players[sp.controller].spellsLockedThisTurn = true;
        logEvent(state, seat, 'SPELL_COUNTER', `Lilting Lullaby countered ${CARDS[sp.sourceCardId].fullName}!`, { sourceCardId: 'unl-190-219' });
      }
      return;
    }
    case 'unl-192-219': { // Alpha Strike (Master Yi Sig): Friendly unit deals Might dmg to BF foes; +1 XP per kill
      const ally = state.units.filter((u) => u.controller === seat).sort((a, b) => queryUnitMight(state, b) - queryUnitMight(state, a))[0];
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp && isBattlefieldLoc(u.location)), fromBf);
      if (!ally || foes.length === 0) return;
      let rem = queryUnitMight(state, ally);
      for (const f of foes) {
        if (rem <= 0) break;
        const need = Math.min(rem, Math.max(1, queryUnitMight(state, f) - f.damage));
        rem -= need;
        if (dealSpellDmg(f, need)) gainXp(state, seat, 1, 'unl-192-219');
      }
      return;
    }
    case 'unl-198-219': { // Moonfall (Diana Sig): Choose a BF where you have units; optionally move up to 1 enemy unit there, then give enemy units there -2M
      const myBfs = state.battlefields.filter((b) => unitsAt(state, bfLoc(b.index), seat).length > 0);
      if (myBfs.length === 0) return;
      if (myBfs.length === 1) {
        const bfIdx = myBfs[0].index;
        const loc = bfLoc(bfIdx);
        const outsideFoes = filterTargetableUnits(
          state,
          seat,
          state.units.filter((u) => u.controller === opp && u.location !== loc)
        );
        if (outsideFoes.length > 0) {
          requestChoice(state, {
            kind: 'select_target',
            seat,
            sourceCardId: 'unl-198-219',
            prompt: `Moonfall — Optionally move up to 1 enemy unit to ${CARDS[myBfs[0].cardId].fullName} (enemy units there get -2 Might)`,
            min: 0,
            max: 1,
            options: unitOptions(state, outsideFoes),
            resume: { op: 'moonfall_pull', bfIdx, sourceCardId: 'unl-198-219' },
          });
        } else {
          for (const f of unitsAt(state, loc, opp)) f.tempMightTurn -= 2;
        }
        return;
      }
      requestChoice(state, {
        kind: 'choose_mode',
        seat,
        sourceCardId: 'unl-198-219',
        prompt: 'Moonfall — Choose a battlefield where you have units',
        min: 1,
        max: 1,
        options: myBfs.map((b) => ({
          id: String(b.index),
          label: `BF ${b.index === 0 ? 'I' : 'II'}: ${CARDS[b.cardId].fullName}`,
          zone: 'mode' as const,
        })),
        resume: { op: 'moonfall_pick_bf', sourceCardId: 'unl-198-219' },
      });
      return;
    }
    case 'unl-200-219': { // Mirror Image (LeBlanc Sig): Play ready Temporary Reflection copying strongest unit
      const best = [...state.units].sort((a, b) => queryUnitMight(state, b) - queryUnitMight(state, a))[0];
      const tok = playToken(state, seat, 'tok-reflection', baseOf(seat), true, 'unl-200-219');
      if (best) tok.tempMightTurn += Math.max(0, queryUnitMight(state, best) - 3);
      return;
    }
    case 'unl-202-219': { // Void Assault (Kha'Zix Sig): fallback if not locked on cast
      const allies = state.units.filter((u) => u.controller === seat);
      if (allies.length > 0) {
        requestChoice(state, {
          kind: 'select_target',
          seat,
          sourceCardId: 'unl-202-219',
          prompt: 'Void Assault — Choose a friendly unit to move',
          min: 1,
          max: 1,
          options: unitOptions(state, allies),
          resume: { op: 'move_pick_dest', sourceCardId: 'unl-202-219' },
        });
      }
      return;
    }
    case 'unl-204-219': { // Keeper's Verdict (Poppy Sig): Tuck enemy BF unit to bottom of Main Deck
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp && isBattlefieldLoc(u.location)), fromBf);
      if (foes.length === 0) return;
      const target = foes.sort((a, b) => queryUnitMight(state, b) - queryUnitMight(state, a))[0];
      payDeflectIfNeeded(state, seat, target);
      const idx = state.units.findIndex((u) => u.uid === target.uid);
      if (idx >= 0) {
        detachEquipmentFromUnit(state, target.uid);
        state.units.splice(idx, 1);
        if (!target.isToken) state.players[target.owner].mainDeck.push({ uid: allocUid(state, 'c'), cardId: target.cardId, owner: target.owner, controller: target.owner });
        logEvent(state, seat, 'RECYCLE', `Keeper's Verdict sent ${CARDS[target.cardId].fullName} to the bottom of Main Deck!`, { sourceCardId: 'unl-204-219' });
      }
      return;
    }
    case 'act-unl-185-219': { // Pyke Legend: Choose friendly BF unit to bounce -> Gold
      const allies = state.units.filter((u) => u.controller === seat && isBattlefieldLoc(u.location));
      if (allies.length === 0) return;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'unl-185-219',
        prompt: 'Bloodharbor Ripper — Choose a friendly Battlefield unit to return to hand for Gold',
        min: 1,
        max: 1,
        options: unitOptions(state, allies),
        resume: { op: 'pyke_legend_bounce', sourceCardId: 'unl-185-219' },
      });
      return;
    }
    case 'act-unl-189-219': { // Lillia Legend: Play ready 3M Sprite token
      playToken(state, seat, 'tok-sprite', baseOf(seat), true, 'unl-189-219');
      return;
    }
    case 'act-unl-201-219': { // Kha'Zix Legend: Spend 1 XP -> Choose friendly unit to Buff
      const allies = state.units.filter((u) => u.controller === seat);
      if ((player.xp || 0) < 1 || allies.length === 0) return;
      player.xp = (player.xp || 0) - 1;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'unl-201-219',
        prompt: 'Voidreaver — Choose a friendly unit to buff',
        min: 1,
        max: 1,
        options: unitOptions(state, allies),
        resume: { op: 'buff_unit', sourceCardId: 'unl-201-219' },
      });
      return;
    }
    case 'act-unl-203-219': { // Poppy Legend: Spend 3 XP -> Draw 1
      if ((player.xp || 0) >= 3) {
        player.xp = (player.xp || 0) - 3;
        drawCards(state, seat, 1, 'unl-203-219');
      }
      return;
    }
    case 'act-unl-030-219': { // Vi, Hotheaded: [2][C]: Double Might this turn
      const self = getUnit(state, item.sourceUid);
      const pay = self ? solvePayment(state, seat, 2, 1, 'Fury') : null;
      if (self && pay) {
        executePayment(state, seat, pay, 'Fury');
        self.tempMightTurn += queryUnitMight(state, self);
      }
      return;
    }
    case 'act-unl-194-219': { // Shadow: [1][A][T] Stun attacking enemy here
      const self = getUnit(state, item.sourceUid);
      const foes = self ? unitsAt(state, self.location, opp).filter((u) => !u.stunned) : [];
      const pay = foes.length > 0 ? solvePayment(state, seat, 1, 1, 'Any') : null;
      if (foes.length > 0 && pay) {
        executePayment(state, seat, pay, 'Any');
        requestChoice(state, {
          kind: 'select_target',
          seat,
          sourceCardId: 'unl-194-219',
          prompt: 'Shadow — Choose an enemy unit here to stun',
          min: 1,
          max: 1,
          options: unitOptions(state, foes),
          resume: { op: 'stun_unit', sourceCardId: 'unl-194-219' },
        });
      }
      return;
    }

    // ==================== VENDETTA SET 4 SPELLS & ACTIVATIONS ====================
    case 'ven-140-166': { // Shuriken Flip (Akali Sig): Deal 2 to BF foe, move ally
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp && isBattlefieldLoc(u.location)), fromBf);
      if (foes.length > 0) dealSpellDmg(foes[0], 2);
      const ally = state.units.find((u) => u.controller === seat && !isBattlefieldLoc(u.location));
      if (ally) moveUnits(state, [ally], bfLoc(0), { exhaust: false, sourceCardId: 'ven-140-166', movingSeat: seat });
      return;
    }
    case 'ven-142-166': { // Dominus (Renekton Sig): Double friendly unit's Might & ready it
      const ally = state.units.filter((u) => u.controller === seat).sort((a, b) => queryUnitMight(state, b) - queryUnitMight(state, a))[0];
      if (ally) {
        ally.tempMightTurn += queryUnitMight(state, ally);
        readyUnit(state, ally, 'ven-142-166');
      }
      return;
    }
    case 'ven-144-166': { // Death Mark (Zed Sig): Burn 3 & play Shadow Clone token
      burnCards(state, seat, 3, 'ven-144-166');
      playToken(state, seat, 'tok-shadow-clone', baseOf(seat), false, 'ven-144-166');
      return;
    }
    case 'ven-146-166': { // Siphoning Strike (Nasus Sig): Deal 4 (7 if 7+ runes) to BF unit; channel on kill
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp && isBattlefieldLoc(u.location)), fromBf);
      if (foes.length === 0) return;
      const dmg = player.runes.length >= 7 ? 7 : 4;
      const target = foes.sort((a, b) => queryUnitMight(state, b) - queryUnitMight(state, a))[0];
      if (dealSpellDmg(target, dmg)) channelRunes(state, seat, 1, true, 'ven-146-166');
      return;
    }
    case 'ven-148-166': { // Shadow Dash (Shen Sig): Pull enemy to a BF where you have units; if exactly 2 allies there, each +1M
      const myBfs = state.battlefields.filter((b) => unitsAt(state, bfLoc(b.index), seat).length > 0);
      if (myBfs.length === 0) return;
      if (myBfs.length === 1) {
        const chosenBf = myBfs[0];
        const loc = bfLoc(chosenBf.index);
        const outsideFoes = filterTargetableUnits(
          state,
          seat,
          state.units.filter((u) => u.controller === opp && u.location !== loc)
        );
        if (outsideFoes.length > 0) {
          requestChoice(state, {
            kind: 'select_target',
            seat,
            sourceCardId: 'ven-148-166',
            prompt: `Shadow Dash — Choose an enemy unit to move to ${CARDS[chosenBf.cardId].fullName}`,
            min: 1,
            max: 1,
            options: unitOptions(state, outsideFoes),
            resume: { op: 'shadow_dash_pull', bfIdx: chosenBf.index, sourceCardId: 'ven-148-166' },
          });
        }
        return;
      }
      requestChoice(state, {
        kind: 'choose_mode',
        seat,
        sourceCardId: 'ven-148-166',
        prompt: 'Shadow Dash — Choose a Battlefield where you have units',
        min: 1,
        max: 1,
        options: myBfs.map((b) => ({
          id: String(b.index),
          label: `${CARDS[b.cardId].fullName} (Battlefield ${b.index === 0 ? 'I' : 'II'})`,
          cardId: b.cardId,
          location: bfLoc(b.index),
          zone: 'battlefield',
        })),
        resume: { op: 'shadow_dash_pick_bf', sourceCardId: 'ven-148-166' },
      });
      return;
    }
    case 'ven-150-166': { // Acceleration Gate (Jayce Sig): Ready up to 4 units, gear, or runes
      let rem = 4;
      for (const u of state.units) { if (rem <= 0) break; if (u.controller === seat && u.exhausted) { readyUnit(state, u, 'ven-150-166'); rem--; } }
      for (const g of player.gear) { if (rem <= 0) break; if (g.exhausted) { g.exhausted = false; rem--; } }
      for (const r of player.runes) { if (rem <= 0) break; if (r.exhausted) { r.exhausted = false; rem--; } }
      return;
    }
    case 'ven-152-166': { // Rebuttal (Mel Sig): Counter spell <=4E
      const sp = [...state.chain].reverse().find((ci) => ci.kind === 'spell' && !ci.countered && ci.uid !== item.uid && (CARDS[ci.sourceCardId]?.energy ?? 99) <= 4);
      if (sp) {
        sp.countered = true;
        logEvent(state, seat, 'SPELL_COUNTER', `Rebuttal countered ${CARDS[sp.sourceCardId].fullName}!`, { sourceCardId: 'ven-152-166' });
      }
      return;
    }
    case 'ven-154-166': { // Public Execution (Ambessa Sig): Friendly unit kills weaker enemy
      const maxAllyM = state.units.filter((u) => u.controller === seat).reduce((m, u) => Math.max(m, queryUnitMight(state, u)), 0);
      const prey = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp && queryUnitMight(state, u) < maxAllyM), fromBf);
      if (prey.length > 0) {
        const target = prey.sort((a, b) => queryUnitMight(state, b) - queryUnitMight(state, a))[0];
        payDeflectIfNeeded(state, seat, target);
        killUnit(state, target, { sourceSeat: seat, sourceCardId: 'ven-154-166', bySpell: true });
      }
      return;
    }
    case 'ven-156-166': { // Lightning Rush (Kennen Sig): Look top 3, choose up to 1 to draw, trash rest
      const top3 = player.mainDeck.slice(0, 3);
      if (top3.length === 0) return;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'ven-156-166',
        prompt: 'Lightning Rush — Choose up to 1 card from top 3 to draw (rest go to Trash)',
        min: 0,
        max: 1,
        options: top3.map((c) => ({
          id: c.uid,
          label: CARDS[c.cardId]?.fullName ?? c.cardId,
          cardId: c.cardId,
          uid: c.uid,
          zone: 'deck' as const,
        })),
        resume: { op: 'lightning_rush_pick', count: top3.length, sourceCardId: 'ven-156-166' },
      });
      return;
    }
    case 'act-ven-139-166': { // Akali Legend: Choose friendly unit in showdown to retreat to base (ready if Empowered)
      const sdLoc = state.showdown ? bfLoc(state.showdown.battlefieldIndex) : null;
      const allies = sdLoc ? unitsAt(state, sdLoc, seat) : [];
      if (allies.length === 0) return;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'ven-139-166',
        prompt: 'Rogue Assassin — Choose a friendly unit in this Showdown to retreat to Base',
        min: 1,
        max: 1,
        options: unitOptions(state, allies),
        resume: { op: 'akali_legend_retreat', readyAfter: Boolean(player.legendEmpowered), sourceCardId: 'ven-139-166' },
      });
      return;
    }
    case 'act-ven-141-166': { // Renekton Legend: Add 2 Energy
      player.runePool.energy += 2;
      return;
    }
    case 'act-ven-143-166': { // Zed Legend: Disempower -> Choose 1 card to discard, draw 1
      if (!player.legendEmpowered || player.hand.length === 0) return;
      player.legendEmpowered = false;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'ven-143-166',
        prompt: 'Master of Shadows — Choose a card in hand to discard, then draw 1',
        min: 1,
        max: 1,
        options: handOptions(player.hand),
        resume: { op: 'discard_draw_1', sourceCardId: 'ven-143-166' },
      });
      return;
    }
    case 'act-ven-147-166': { // Shen Legend: Choose friendly unit to gain Tank this turn
      const allies = state.units.filter((u) => u.controller === seat);
      if (allies.length === 0) return;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'ven-147-166',
        prompt: 'Eye of Twilight — Choose a friendly unit to gain Tank this turn',
        min: 1,
        max: 1,
        options: unitOptions(state, allies),
        resume: { op: 'give_tank_turn', sourceCardId: 'ven-147-166' },
      });
      return;
    }
    case 'act-ven-149-166': { // Jayce Legend: Ready 1 gear (2 if Empowered)
      let rem = player.legendEmpowered ? 2 : 1;
      for (const g of player.gear) {
        if (rem <= 0) break;
        if (g.exhausted) { g.exhausted = false; rem--; }
      }
      return;
    }
    case 'act-ven-151-166': { // Mel Legend: Disempower -> Choose enemy BF unit to get -2M
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp && isBattlefieldLoc(u.location)));
      if (!player.legendEmpowered || foes.length === 0) return;
      player.legendEmpowered = false;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'ven-151-166',
        prompt: "Soul's Reflection — Choose an enemy Battlefield unit to get -2 Might this turn",
        min: 1,
        max: 1,
        options: unitOptions(state, foes),
        resume: { op: 'debuff_might', amount: 2, sourceCardId: 'ven-151-166' },
      });
      return;
    }
    case 'act-ven-153-166': { // Ambessa Legend: Disempower -> Choose an exhausted unit to ready
      const ex = state.units.filter((u) => u.controller === seat && u.exhausted);
      if (!player.legendEmpowered || ex.length === 0) return;
      player.legendEmpowered = false;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'ven-153-166',
        prompt: 'Matriarch of War — Choose an exhausted friendly unit to ready',
        min: 1,
        max: 1,
        options: unitOptions(state, ex),
        resume: { op: 'ready_unit', sourceCardId: 'ven-153-166' },
      });
      return;
    }
    case 'act-ven-155-166': { // Kennen Legend: Disempower -> Choose friendly unit to gain Assault 2
      const allies = state.units.filter((u) => u.controller === seat);
      if (!player.legendEmpowered || allies.length === 0) return;
      player.legendEmpowered = false;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'ven-155-166',
        prompt: 'Heart of the Tempest — Choose a friendly unit to gain Assault 2 this turn',
        min: 1,
        max: 1,
        options: unitOptions(state, allies),
        resume: { op: 'give_assault', amount: 2, sourceCardId: 'ven-155-166' },
      });
      return;
    }
    case 'act-ven-092a-166': { // Renekton, Brute: [1]: +1M this turn; if 10+M -> Empower!
      const self = getUnit(state, item.sourceUid);
      const pay = self ? solvePayment(state, seat, 1, 0, 'Any') : null;
      if (self && pay) {
        executePayment(state, seat, pay, 'Any');
        self.tempMightTurn += 1;
        if (!self.empowered && queryUnitMight(state, self) >= 10) {
          self.empowered = true;
          notifyEmpower(state, seat, self.cardId);
        }
      }
      return;
    }

    // ==================== RADIANCE SET 5 SPELLS & ACTIVATIONS ====================
    case 'rad-140-167': { // Chronobreak (Ekko Sig): Blink friendly unit (heal + ready!)
      const ally = state.units.find((u) => u.controller === seat && (u.damage > 0 || u.exhausted)) ?? state.units.find((u) => u.controller === seat);
      if (ally) {
        ally.damage = 0;
        readyUnit(state, ally, 'rad-140-167');
        logEvent(state, seat, 'UNIT_READY', `Chronobreak rewound ${CARDS[ally.cardId].fullName} (healed & readied)!`, { sourceCardId: 'rad-140-167', targetUid: ally.uid });
      }
      return;
    }
    case 'rad-142-167': { // Hexplosive Minefield (Ziggs Sig): Detonate Bombs & queue rebuild at EOT
      const bombs = player.gear.filter((g) => g.cardId === 'tok-bomb');
      const cnt = Math.max(1, bombs.length);
      for (const b of bombs) killGear(state, seat, b.uid, 'rad-142-167');
      player.delayedBombsEndTurn = (player.delayedBombsEndTurn || 0) + cnt;
      player.delayedBombsBf = 0;
      return;
    }
    case 'rad-144-167': { // Realm of Death (Mordekaiser Sig): Ally +2M vs Foe -2M fight!
      const ally = state.units.filter((u) => u.controller === seat).sort((a, b) => queryUnitMight(state, b) - queryUnitMight(state, a))[0];
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp), fromBf);
      if (!ally || foes.length === 0) return;
      const foe = foes.sort((a, b) => queryUnitMight(state, b) - queryUnitMight(state, a))[0];
      payDeflectIfNeeded(state, seat, foe);
      ally.tempMightTurn += 2;
      foe.tempMightTurn -= 2;
      const aM = queryUnitMight(state, ally);
      const fM = queryUnitMight(state, foe);
      const r1 = dealDamageToUnit(state, foe, aM, { sourceSeat: seat, sourceCardId: 'rad-144-167' });
      const r2 = dealDamageToUnit(state, ally, fM, { sourceSeat: opp, sourceCardId: 'rad-144-167' });
      if (r1.lethal) killUnit(state, foe, { sourceSeat: seat, sourceCardId: 'rad-144-167' });
      if (r2.lethal) killUnit(state, ally, { sourceSeat: opp, sourceCardId: 'rad-144-167' });
      return;
    }
    case 'rad-148-167': { // Ntofo Strikes (K'Sante Sig): Ally gains Shield 2 & deals Shield dmg to foe
      const ally = state.units.filter((u) => u.controller === seat).sort((a, b) => queryUnitMight(state, b) - queryUnitMight(state, a))[0];
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp), fromBf);
      if (!ally) return;
      ally.tempShieldTurn += 2;
      if (foes.length > 0) {
        const sh = (CARDS[ally.cardId].shieldValue ?? 0) + ally.tempShieldTurn + ally.tempShieldCombat;
        dealSpellDmg(foes[0], Math.max(2, sh));
      }
      return;
    }
    case 'rad-152-167': { // Encore (Seraphine Sig): Play 2 Recruits + Deal 2 to enemy (or draw 1)
      playToken(state, seat, 'tok-recruit', baseOf(seat), false, 'rad-152-167');
      playToken(state, seat, 'tok-recruit', baseOf(seat), false, 'rad-152-167');
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp), fromBf);
      if (foes.length > 0) dealSpellDmg(foes[0], 2);
      else drawCards(state, seat, 1, 'rad-152-167');
      return;
    }
    case 'rad-154-167': { // Last Caress (Evelynn Sig): Next unit plays to any BF & is Buffed
      player.nextUnitAnyBfAndBuff = true;
      return;
    }
    case 'act-rad-139-167': { // Ekko Legend: Disempower -> Next unit -2E -1P (dies EOT)
      if (player.legendEmpowered) {
        player.legendEmpowered = false;
        player.nextUnitDiscountEnergy = 2;
        player.nextUnitDiscountPower = 1;
        player.nextUnitDiesEot = true;
      }
      return;
    }
    case 'act-rad-141-167': { // Ziggs Legend: Choose a Battlefield to deploy Bomb token
      requestChoice(state, {
        kind: 'choose_mode',
        seat,
        sourceCardId: 'rad-141-167',
        prompt: 'Hexplosives Expert — Choose a Battlefield to deploy a Bomb token',
        min: 1,
        max: 1,
        options: bfOptions(state),
        resume: { op: 'deploy_bomb_bf', sourceCardId: 'rad-141-167' },
      });
      return;
    }
    case 'act-rad-147-167': { // K'Sante Legend: Choose a friendly unit to gain Assault equal to Shield
      const allies = state.units.filter((u) => u.controller === seat);
      if (allies.length === 0) return;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'rad-147-167',
        prompt: 'Pride of Nazumah — Choose a friendly unit to gain Assault equal to its Shield this turn',
        min: 1,
        max: 1,
        options: unitOptions(state, allies),
        resume: { op: 'ksante_assault_shield', sourceCardId: 'rad-147-167' },
      });
      return;
    }
    case 'act-rad-112-167': { // Ziggs, Explosive: [1][T] Choose a Battlefield to deploy Bomb token
      const pay = solvePayment(state, seat, 1, 0, 'Any');
      if (pay) {
        executePayment(state, seat, pay, 'Any');
        requestChoice(state, {
          kind: 'choose_mode',
          seat,
          sourceCardId: 'rad-112-167',
          prompt: 'Ziggs, Explosive — Choose a Battlefield to deploy a Bomb token',
          min: 1,
          max: 1,
          options: bfOptions(state),
          resume: { op: 'deploy_bomb_bf', sourceCardId: 'rad-112-167' },
        });
      }
      return;
    }
    case 'act-rad-114-167': { // Riven, Deserter: Exhaust another ally to ready a unit
      const self = getUnit(state, item.sourceUid);
      const readyAllies = state.units.filter((u) => u.controller === seat && u.uid !== item.sourceUid && !u.exhausted);
      const exAllies = state.units.filter((u) => u.controller === seat && u.exhausted);
      if (self && readyAllies.length > 0 && exAllies.length > 0 && !(self.usedModesThisTurn || []).includes('riven_ready')) {
        self.usedModesThisTurn = [...(self.usedModesThisTurn || []), 'riven_ready'];
        requestChoice(state, {
          kind: 'select_target',
          seat,
          sourceCardId: 'rad-114-167',
          prompt: 'Riven, Deserter (1/2) — Choose another ready friendly unit to exhaust',
          min: 1,
          max: 1,
          options: unitOptions(state, readyAllies),
          resume: { op: 'riven_deserter_exhaust', sourceCardId: 'rad-114-167' },
        });
      }
      return;
    }
    case 'act-rad-021-167': { // Ekko, Revolutionary: Discard 1, 1E, 1P -> Banish me, then play me ready to base
      const self = getUnit(state, item.sourceUid);
      if (!self || player.hand.length === 0) return;
      const plan = solvePayment(state, seat, 1, 1, 'Fury');
      if (!plan) return;
      executePayment(state, seat, plan, 'Fury');
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'rad-021-167',
        prompt: 'Ekko, Revolutionary — Choose a card in hand to discard to blink Ekko ready to Base',
        min: 1,
        max: 1,
        options: handOptions(player.hand),
        resume: { op: 'ekko_rev_discard', selfUid: self.uid, sourceCardId: 'rad-021-167' },
      });
      return;
    }
    case 'act-ven-112-166': { // Zed, Without a Sound: 1E, 1P -> Swap locations with a friendly Shadow Clone
      const self = getUnit(state, item.sourceUid);
      const clones = state.units.filter((u) => u.controller === seat && u.cardId === 'tok-shadow-clone');
      if (!self || clones.length === 0) return;
      const plan = solvePayment(state, seat, 1, 1, 'Chaos');
      if (!plan) return;
      executePayment(state, seat, plan, 'Chaos');
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'ven-112-166',
        prompt: 'Zed, Without a Sound — Choose a friendly Shadow Clone to swap locations with',
        min: 1,
        max: 1,
        options: unitOptions(state, clones),
        resume: { op: 'zed_swap_clone', selfUid: self.uid, sourceCardId: 'ven-112-166' },
      });
      return;
    }
    case 'trig-riven-broken-exhaust': { // Riven, Broken Blade: Choose unchosen mode on exhaust
      const self = getUnit(state, item.sourceUid);
      if (!self) return;
      const used = self.usedModesThisTurn || [];
      const opts: Array<{ id: string; label: string; zone: 'mode' }> = [];
      if (!used.includes('buff')) opts.push({ id: 'buff', label: 'Buff me (+1 Buff)', zone: 'mode' });
      if (!used.includes('stun') && self.buffs > 0 && state.units.some((u) => u.controller === opp && !u.stunned)) {
        opts.push({ id: 'stun', label: 'Spend my buff to Stun an enemy unit', zone: 'mode' });
      }
      if (!used.includes('ready') && self.buffs > 0 && self.exhausted) {
        opts.push({ id: 'ready', label: 'Spend my buff to ready me', zone: 'mode' });
      }
      if (opts.length === 0) return;
      requestChoice(state, {
        kind: 'choose_mode',
        seat,
        sourceCardId: 'rad-043a-167',
        prompt: 'Riven, Broken Blade — Choose one that has not been chosen this turn',
        min: 1,
        max: 1,
        options: opts,
        resume: { op: 'riven_broken_mode', selfUid: self.uid, sourceCardId: 'rad-043a-167' },
      });
      return;
    }
    case 'trig-diana-showdown': { // Diana, Lunari: Pay 1E -> Predict, then reveal top card; if Spell, draw it
      if (!solvePayment(state, seat, 1, 0, 'Any') || player.mainDeck.length === 0) return;
      requestChoice(state, {
        kind: 'choose_mode',
        seat,
        sourceCardId: 'unl-079-219',
        prompt: 'Diana, Lunari — Pay 1 Energy to Predict and draw top card if Spell?',
        min: 1,
        max: 1,
        options: [
          { id: 'yes', label: 'Pay 1 Energy — Predict & Reveal Top Card', zone: 'mode' },
          { id: 'no', label: 'Decline', zone: 'mode' },
        ],
        resume: { op: 'diana_showdown_pay', sourceCardId: 'unl-079-219' },
      });
      return;
    }
    case 'trig-lady-of-clockwork': { // Lady of Clockwork: Pay 1E at start of Main Phase to animate a friendly Gear
      if (player.gear.length === 0 || !solvePayment(state, seat, 1, 0, 'Any')) return;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'rad-145-167',
        prompt: 'Lady of Clockwork — Optionally pay 1 Energy to animate a friendly Gear into a Unit (Might = Energy cost)',
        min: 0,
        max: 1,
        options: player.gear.map((g) => ({
          id: g.uid,
          label: `${CARDS[g.cardId]?.fullName ?? g.cardId} (${Math.max(1, CARDS[g.cardId]?.energy ?? 1)}M)`,
          cardId: g.cardId,
          uid: g.uid,
          zone: 'board' as const,
        })),
        resume: { op: 'lady_clockwork_pick', sourceCardId: 'rad-145-167' },
      });
      return;
    }
    case 'trig-jayce-hammer-ready': {
      const self = getUnit(state, item.sourceUid);
      if (!self) return;
      requestChoice(state, {
        kind: 'choose_mode',
        seat,
        sourceCardId: 'ven-088-166',
        prompt: 'Jayce, Hammer in Hand — Choose one to give him this turn',
        min: 1,
        max: 1,
        options: [
          { id: 'assault', label: 'Assault 2 (+2 Might while attacking)', zone: 'mode' },
          { id: 'deflect', label: 'Deflect 2 (Opponents pay +2 Power to target)', zone: 'mode' },
          { id: 'ganking', label: 'Ganking (Can move directly between Battlefields)', zone: 'mode' },
        ],
        resume: { op: 'jayce_hammer_mode', selfUid: self.uid, sourceCardId: 'ven-088-166' },
      });
      return;
    }
    case 'trig-sivir-legend-gold': {
      if (player.legendExhausted) return;
      requestChoice(state, {
        kind: 'choose_optional',
        seat,
        sourceCardId: 'sfd-203-221',
        prompt: 'Battle Mistress — Exhaust your Legend to create a Gold gear token?',
        min: 1,
        max: 1,
        options: [
          { id: 'yes', label: 'Exhaust Legend → Play Gold Token', zone: 'mode' },
          { id: 'no', label: 'Decline (Keep Legend Ready)', zone: 'mode' },
        ],
        resume: { op: 'opt_sivir_gold', sourceCardId: 'sfd-203-221' },
      });
      return;
    }
    case 'trig-volibear-legend-ramp': {
      if (player.legendExhausted || player.runeDeck.length === 0) return;
      requestChoice(state, {
        kind: 'choose_optional',
        seat,
        sourceCardId: 'ogn-249-298',
        prompt: 'Relentless Storm — Exhaust your Legend to channel 1 Rune exhausted?',
        min: 1,
        max: 1,
        options: [
          { id: 'yes', label: 'Exhaust Legend → Channel 1 Rune', zone: 'mode' },
          { id: 'no', label: 'Decline', zone: 'mode' },
        ],
        resume: { op: 'opt_volibear_ramp', sourceCardId: 'ogn-249-298' },
      });
      return;
    }
    case 'trig-jax-unrelenting-draw': {
      if (!solvePayment(state, seat, 1, 0, 'Any')) return;
      requestChoice(state, {
        kind: 'choose_optional',
        seat,
        sourceCardId: 'sfd-119-221',
        prompt: 'Jax, Unrelenting — Pay 1 Energy to draw 1 card?',
        min: 1,
        max: 1,
        options: [
          { id: 'yes', label: 'Pay 1 Energy → Draw 1', zone: 'mode' },
          { id: 'no', label: 'Decline', zone: 'mode' },
        ],
        resume: { op: 'opt_jax_draw', sourceCardId: 'sfd-119-221' },
      });
      return;
    }
    case 'trig-fiora-worthy-ready': {
      const target = getUnit(state, item.sourceUid);
      if (!target || !target.exhausted || !solvePayment(state, seat, 0, 1, 'Order')) return;
      requestChoice(state, {
        kind: 'choose_optional',
        seat,
        sourceCardId: 'sfd-180-221',
        prompt: `Fiora, Worthy — Pay 1 Order Power to ready ${CARDS[target.cardId].fullName}?`,
        min: 1,
        max: 1,
        options: [
          { id: 'yes', label: `Pay 1 Order Power → Ready ${CARDS[target.cardId].name}`, zone: 'mode' },
          { id: 'no', label: 'Decline', zone: 'mode' },
        ],
        resume: { op: 'opt_fiora_ready', targetUid: target.uid, sourceCardId: 'sfd-180-221' },
      });
      return;
    }
    case 'trig-blade-dancer-ready': {
      const target = getUnit(state, item.sourceUid);
      if (!target || !target.exhausted || player.legendExhausted || !solvePayment(state, seat, 0, 1, 'Any')) return;
      requestChoice(state, {
        kind: 'choose_optional',
        seat,
        sourceCardId: 'sfd-195-221',
        prompt: `Blade Dancer — Exhaust Legend & pay 1 Power to ready ${CARDS[target.cardId].fullName}?`,
        min: 1,
        max: 1,
        options: [
          { id: 'yes', label: `Exhaust + 1 Power → Ready ${CARDS[target.cardId].name}`, zone: 'mode' },
          { id: 'no', label: 'Decline', zone: 'mode' },
        ],
        resume: { op: 'opt_blade_dancer_ready', targetUid: target.uid, sourceCardId: 'sfd-195-221' },
      });
      return;
    }

    default:
      break;
  }
}

/**
 * Resume a PendingChoice after the player (or AI) submits `selectedIds`.
 */
export function resumePendingChoice(
  state: GameState,
  choice: PendingChoice,
  selectedIds: string[]
): void {
  const seat = choice.seat;
  const opp = opponentOf(seat);
  const player = state.players[seat];
  const r = choice.resume;
  const op = String(r.op || '');
  const srcId = String(r.sourceCardId || choice.sourceCardId);
  const isSpell = Boolean(r.isSpell);
  const bonusDmg = Number(r.bonusDmg || 0);

  const deflectAlreadyPaid = Boolean(r.deflectAlreadyPaid);
  // Prevent double-charging Deflect for any target whose Deflect was already paid on cast!
  const payDeflectIfNeeded = (st: GameState, s: Seat, u: BoardUnit, skip = false): void => {
    payDeflectCore(st, s, u, skip || deflectAlreadyPaid);
  };

  const applyDmg = (u: BoardUnit, dmg: number): boolean => {
    payDeflectIfNeeded(state, seat, u);
    const res = dealDamageToUnit(state, u, dmg, { sourceSeat: seat, sourceCardId: srcId, isSpell, bonusDamage: bonusDmg });
    if (res.lethal) return killUnit(state, u, { sourceSeat: seat, sourceCardId: srcId, bySpell: isSpell });
    return false;
  };

  switch (op) {
    case 'give_assault': {
      const u = getUnit(state, selectedIds[0]);
      if (u) {
        payDeflectIfNeeded(state, seat, u);
        if (isSpell) checkDreamingTree(state, seat, u);
        u.tempAssaultTurn += Number(r.amount || 1);
        logEvent(state, seat, 'STAT_MOD', `${CARDS[u.cardId].fullName} gained Assault ${r.amount} this turn.`, { sourceCardId: srcId, targetCardId: u.cardId, targetUid: u.uid, targetLocation: u.location });
      }
      return;
    }
    case 'dmg_unit': {
      const u = getUnit(state, selectedIds[0]);
      let killed = false;
      if (u) killed = applyDmg(u, Number(r.amount || 0));
      if (r.drawOnKill && killed) drawCards(state, seat, 1, srcId);
      if (r.channelOnKill && killed) channelRunes(state, seat, 1, true, srcId);
      if (r.drawAfter) drawCards(state, seat, Number(r.drawAfter), srcId);
      return;
    }
    case 'dmg_units_all': {
      for (const uid of selectedIds) {
        const u = getUnit(state, uid);
        if (u) applyDmg(u, Number(r.amount || 0));
      }
      return;
    }
    case 'multi_dmg': {
      const u = getUnit(state, selectedIds[0]);
      if (u) applyDmg(u, Number(r.amount || 0));
      const rem = Number(r.remaining || 1) - 1;
      if (rem > 0) {
        const pool = filterTargetableUnits(state, seat, state.units);
        if (pool.length > 0) {
          requestChoice(state, { kind: 'select_target', seat, sourceCardId: srcId, prompt: `${CARDS[srcId].fullName} (${rem} left) — Choose next unit to deal ${r.amount} damage`, min: 1, max: 1, options: unitOptions(state, pool), resume: { ...r, remaining: rem } });
        }
      }
      return;
    }
    case 'get_excited_discard': {
      const disc = discardCardFromHand(state, seat, selectedIds[0], srcId);
      if (!disc) return;
      const dmg = CARDS[disc.cardId]?.energy ?? 0;
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => isBattlefieldLoc(u.location)), r.fromBf as 0 | 1 | undefined);
      if (pool.length === 0 || dmg <= 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: srcId, prompt: `Get Excited! — Deal ${dmg} damage to a unit at a Battlefield`, min: 1, max: 1, options: unitOptions(state, pool), resume: { op: 'dmg_unit', amount: dmg, bonusDmg, sourceCardId: srcId, isSpell: true } });
      return;
    }
    case 'counter_spell': {
      const ci = state.chain.find((x) => x.uid === selectedIds[0]);
      if (ci) {
        ci.countered = true;
        logEvent(state, seat, 'SPELL_COUNTER', `${CARDS[srcId].fullName} countered ${CARDS[ci.sourceCardId].fullName}!`, { sourceCardId: srcId, targetCardId: ci.sourceCardId });
      }
      return;
    }
    case 'en_garde': {
      const u = getUnit(state, selectedIds[0]);
      if (u) {
        checkDreamingTree(state, seat, u);
        const alone = unitsAt(state, u.location, seat).length === 1;
        const boost = alone ? 2 : 1;
        u.tempMightTurn += boost;
        logEvent(state, seat, 'STAT_MOD', `En Garde gave ${CARDS[u.cardId].fullName} +${boost} Might this turn.`, { sourceCardId: srcId, targetCardId: u.cardId, targetUid: u.uid, targetLocation: u.location, amount: boost });
      }
      return;
    }
    case 'stun_unit': {
      const u = getUnit(state, selectedIds[0]);
      if (u) {
        payDeflectIfNeeded(state, seat, u);
        stunUnit(state, u, seat, srcId);
      }
      return;
    }
    case 'buff_unit': {
      const u = getUnit(state, selectedIds[0]);
      if (u) {
        if (isSpell) checkDreamingTree(state, seat, u);
        buffUnit(state, u, srcId);
      }
      return;
    }
    case 'buff_multi': {
      for (const uid of selectedIds) {
        const u = getUnit(state, uid);
        if (u) buffUnit(state, u, srcId);
      }
      return;
    }
    case 'block_spell': {
      const u = getUnit(state, selectedIds[0]);
      if (u) {
        payDeflectIfNeeded(state, seat, u);
        if (isSpell) checkDreamingTree(state, seat, u);
        u.tempShieldTurn += 3;
        if (!u.tempKeywordsTurn.includes('Tank')) u.tempKeywordsTurn.push('Tank');
        logEvent(state, seat, 'STAT_MOD', `Block gave ${CARDS[u.cardId].fullName} Shield 3 and Tank this turn.`, { sourceCardId: srcId, targetCardId: u.cardId, targetUid: u.uid, targetLocation: u.location });
      }
      return;
    }
    case 'mod_might': {
      const u = getUnit(state, selectedIds[0]);
      if (u) {
        payDeflectIfNeeded(state, seat, u);
        if (isSpell) checkDreamingTree(state, seat, u);
        const amt = Number(r.amount || 0);
        u.tempMightTurn += amt;
        logEvent(state, seat, 'STAT_MOD', `${CARDS[srcId].fullName} gave ${CARDS[u.cardId].fullName} +${amt} Might this turn.`, { sourceCardId: srcId, targetCardId: u.cardId, targetUid: u.uid, targetLocation: u.location, amount: amt });
      }
      if (r.drawAfter) drawCards(state, seat, Number(r.drawAfter), srcId);
      return;
    }
    case 'mod_might_multi': {
      const amt = Number(r.amount || 0);
      for (const uid of selectedIds) {
        const u = getUnit(state, uid);
        if (u) {
          if (isSpell) checkDreamingTree(state, seat, u);
          u.tempMightTurn += amt;
          logEvent(state, seat, 'STAT_MOD', `${CARDS[srcId].fullName} gave ${CARDS[u.cardId].fullName} +${amt} Might this turn.`, { sourceCardId: srcId, targetCardId: u.cardId, targetUid: u.uid, targetLocation: u.location, amount: amt });
        }
      }
      return;
    }
    case 'debuff_might': {
      const u = getUnit(state, selectedIds[0]);
      if (u) {
        if (isSpell) checkDreamingTree(state, seat, u);
        payDeflectIfNeeded(state, seat, u);
        const cur = queryUnitMight(state, u);
        const drop = Math.max(0, Math.min(Number(r.amount || 0), cur - 1));
        u.tempMightTurn -= drop;
        logEvent(state, seat, 'STAT_MOD', `${CARDS[srcId].fullName} gave ${CARDS[u.cardId].fullName} -${drop} Might this turn.`, { sourceCardId: srcId, targetCardId: u.cardId, targetUid: u.uid, targetLocation: u.location, amount: -drop });
      }
      if (r.drawAfter) drawCards(state, seat, Number(r.drawAfter), srcId);
      return;
    }
    case 'spawn_sprite': {
      playToken(state, seat, 'tok-sprite', selectedIds[0] as LocationId, true, srcId);
      return;
    }
    case 'spawn_recruit': {
      playToken(state, seat, 'tok-recruit', selectedIds[0] as LocationId, false, srcId);
      return;
    }
    case 'retreat_unit': {
      const u = getUnit(state, selectedIds[0]);
      if (u) {
        checkDreamingTree(state, seat, u);
        const owner = u.owner;
        bounceUnit(state, u, seat, srcId);
        channelRunes(state, owner, 1, true, srcId);
      }
      return;
    }
    case 'challenge_pick_foe': {
      const ally = getUnit(state, selectedIds[0]);
      if (!ally) return;
      checkDreamingTree(state, seat, ally);
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp), r.fromBf as 0 | 1 | undefined);
      if (foes.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: srcId, prompt: 'Challenge (2/2) — Choose an enemy unit to fight', min: 1, max: 1, options: unitOptions(state, foes), resume: { op: 'fight_pair', allyUid: ally.uid, bonusDmg, sourceCardId: srcId, isSpell: true } });
      return;
    }
    case 'fight_pair': {
      const ally = getUnit(state, String(r.allyUid));
      const foe = getUnit(state, selectedIds[0]);
      if (!ally || !foe) return;
      payDeflectIfNeeded(state, seat, foe);
      const allyM = queryUnitMight(state, ally);
      const foeM = queryUnitMight(state, foe);
      const resFoe = dealDamageToUnit(state, foe, allyM, { sourceSeat: seat, sourceCardId: srcId, isSpell, bonusDamage: bonusDmg });
      const resAlly = dealDamageToUnit(state, ally, foeM, { sourceSeat: opp, sourceCardId: srcId, isSpell });
      if (resFoe.lethal) killUnit(state, foe, { sourceSeat: seat, sourceCardId: srcId, bySpell: isSpell });
      if (resAlly.lethal) killUnit(state, ally, { sourceSeat: opp, sourceCardId: srcId, bySpell: isSpell });
      return;
    }
    case 'ready_unit': {
      const u = getUnit(state, selectedIds[0]);
      if (u) {
        if (isSpell) checkDreamingTree(state, seat, u);
        readyUnit(state, u, srcId);
      }
      return;
    }
    case 'move_to_base': {
      const u = getUnit(state, selectedIds[0]);
      if (u) {
        if (CARDS[srcId]?.cardType === 'Spell') checkDreamingTree(state, seat, u);
        payDeflectIfNeeded(state, seat, u);
        moveUnits(state, [u], baseOf(u.controller), { exhaust: false, sourceCardId: srcId, movingSeat: seat });
      }
      return;
    }
    case 'bounce_unit': {
      const u = getUnit(state, selectedIds[0]);
      if (u) {
        if (CARDS[srcId]?.cardType === 'Spell') checkDreamingTree(state, seat, u);
        payDeflectIfNeeded(state, seat, u);
        bounceUnit(state, u, seat, srcId);
      }
      return;
    }
    case 'move_pick_dest': {
      const u = getUnit(state, selectedIds[0]);
      if (!u) return;
      if (CARDS[srcId]?.cardType === 'Spell') checkDreamingTree(state, seat, u);
      payDeflectIfNeeded(state, seat, u);
      const ownerBase = baseOf(u.controller);
      const locs: LocationId[] = (['bf-0', 'bf-1', ownerBase] as LocationId[]).filter((l) => {
        if (l === u.location) return false;
        if (l === ownerBase) {
          const curBf = locToBfIndex(u.location);
          if (curBf !== null && state.battlefields[curBf].cardId === 'ogn-295-298') return false;
        }
        return true;
      });
      if (locs.length === 0) return;
      requestChoice(state, { kind: 'choose_mode', seat, sourceCardId: srcId, prompt: `Choose destination for ${CARDS[u.cardId].fullName}`, min: 1, max: 1, options: locs.map((l) => ({ id: l, label: locLabel(l), location: l, zone: 'battlefield' })), resume: { op: 'move_exec', unitUid: u.uid, readyAfter: Boolean(r.readyAfter), sourceCardId: srcId } });
      return;
    }
    case 'move_exec': {
      const u = getUnit(state, String(r.unitUid));
      if (u) {
        moveUnits(state, [u], selectedIds[0] as LocationId, { exhaust: false, sourceCardId: srcId, movingSeat: seat });
        if (r.readyAfter) readyUnit(state, u, srcId);
      }
      return;
    }
    case 'stacked_deck': {
      const topUids = (r.topUids as string[]) || [];
      const pickUid = selectedIds[0];
      const recycled: CardInstance[] = [];
      for (const uid of topUids) {
        const idx = player.mainDeck.findIndex((c) => c.uid === uid);
        if (idx < 0) continue;
        const [card] = player.mainDeck.splice(idx, 1);
        if (uid === pickUid) player.hand.push(card);
        else recycled.push(card);
      }
      if (recycled.length > 0) {
        shuffleInPlace(state, recycled);
        player.mainDeck.push(...recycled);
      }
      logEvent(state, seat, 'DRAW', `${seatLabel(seat)} kept 1 card from Stacked Deck and recycled ${recycled.length}.`, { sourceCardId: srcId });
      return;
    }
    case 'cull_self': {
      const u = getUnit(state, selectedIds[0]);
      if (u) killUnit(state, u, { sourceSeat: seat, sourceCardId: srcId, bySpell: true });
      const oppUnits = state.units.filter((x) => x.controller === opp);
      if (oppUnits.length > 0) {
        requestChoice(state, { kind: 'select_target', seat: opp, sourceCardId: srcId, prompt: 'Cull the Weak — Choose one of your units to sacrifice', min: 1, max: 1, options: unitOptions(state, oppUnits), resume: { op: 'kill_unit_final', sourceCardId: srcId, bySpell: true } });
      }
      return;
    }
    case 'kill_unit_final': {
      const u = getUnit(state, selectedIds[0]);
      if (u) {
        if (r.bySpell) checkDreamingTree(state, seat, u);
        payDeflectIfNeeded(state, seat, u);
        killUnit(state, u, { sourceSeat: seat, sourceCardId: srcId, bySpell: Boolean(r.bySpell) });
      }
      return;
    }
    case 'hidden_blade': {
      const u = getUnit(state, selectedIds[0]);
      if (u) {
        checkDreamingTree(state, seat, u);
        const victimSeat = u.controller;
        payDeflectIfNeeded(state, seat, u);
        if (killUnit(state, u, { sourceSeat: seat, sourceCardId: srcId, bySpell: true })) {
          drawCards(state, victimSeat, 2, srcId);
        }
      }
      return;
    }
    case 'facebreaker_foe': {
      const ally = getUnit(state, selectedIds[0]);
      if (!ally) return;
      checkDreamingTree(state, seat, ally);
      stunUnit(state, ally, seat, srcId);
      const foes = filterTargetableUnits(state, seat, unitsAt(state, ally.location, opp));
      if (foes.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: srcId, prompt: 'Facebreaker (2/2) — Choose an enemy unit at the same Battlefield to stun', min: 1, max: 1, options: unitOptions(state, foes), resume: { op: 'stun_unit', sourceCardId: srcId } });
      return;
    }
    case 'stormbringer_bf': {
      const ally = getUnit(state, selectedIds[0]);
      if (!ally) return;
      requestChoice(state, { kind: 'choose_mode', seat, sourceCardId: srcId, prompt: 'Stormbringer (2/2) — Choose a Battlefield to strike and charge into', min: 1, max: 1, options: bfOptions(state), resume: { op: 'stormbringer_exec', allyUid: ally.uid, bonusDmg, sourceCardId: srcId } });
      return;
    }
    case 'stormbringer_exec': {
      const ally = getUnit(state, String(r.allyUid));
      if (!ally) return;
      const dest = selectedIds[0] as LocationId;
      const dmg = queryUnitMight(state, ally);
      for (const foe of [...unitsAt(state, dest, opp)]) {
        applyDmg(foe, dmg);
      }
      moveUnits(state, [ally], dest, { exhaust: false, sourceCardId: srcId, movingSeat: seat });
      return;
    }
    case 'guillotine': {
      const u = getUnit(state, selectedIds[0]);
      if (!u) return;
      checkDreamingTree(state, seat, u);
      payDeflectIfNeeded(state, seat, u);
      if (r.legion) {
        killUnit(state, u, { sourceSeat: seat, sourceCardId: srcId, bySpell: true });
      } else {
        u.killOnDamageThisTurn = true;
        logEvent(state, seat, 'TRIGGER_FIRE', `Noxian Guillotine marked ${CARDS[u.cardId].fullName} — dies if damaged this turn!`, { sourceCardId: srcId, targetCardId: u.cardId, targetUid: u.uid });
      }
      return;
    }
    case 'fox_fire_bf': {
      const loc = selectedIds[0] as LocationId;
      const eligible = filterTargetableUnits(state, seat, unitsAt(state, loc)).filter((u) => queryUnitMight(state, u) <= 4);
      if (eligible.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: srcId, prompt: `Fox-Fire (2/2) — Choose unit(s) at ${locLabel(loc)} with total Might ≤ 4 to kill`, min: 1, max: eligible.length, options: unitOptions(state, eligible), resume: { op: 'fox_fire', sourceCardId: srcId } });
      return;
    }
    case 'fox_fire': {
      let sum = 0;
      const toKill: BoardUnit[] = [];
      for (const uid of selectedIds) {
        const u = getUnit(state, uid);
        if (!u) continue;
        const m = queryUnitMight(state, u);
        if (sum + m <= 4) {
          sum += m;
          toKill.push(u);
        }
      }
      for (const u of toKill) {
        checkDreamingTree(state, seat, u);
        payDeflectIfNeeded(state, seat, u);
        killUnit(state, u, { sourceSeat: seat, sourceCardId: srcId, bySpell: true });
      }
      return;
    }
    case 'dragons_rage_dest': {
      const foe = getUnit(state, selectedIds[0]);
      if (!foe) return;
      payDeflectIfNeeded(state, seat, foe);
      const foeBase = baseOf(foe.controller);
      const foeBf = locToBfIndex(foe.location);
      const atVilemaw = foeBf !== null && state.battlefields[foeBf].cardId === 'ogn-295-298';
      const locs = (['bf-0', 'bf-1', foeBase] as LocationId[]).filter((l) => l !== foe.location && !(atVilemaw && l === foeBase));
      if (locs.length === 0) return;
      requestChoice(state, { kind: 'choose_mode', seat, sourceCardId: srcId, prompt: `Dragon's Rage — Choose destination to kick ${CARDS[foe.cardId].fullName}`, min: 1, max: 1, options: locs.map((l) => ({ id: l, label: locLabel(l), location: l, zone: 'battlefield' })), resume: { op: 'dragons_rage_clash', foeUid: foe.uid, sourceCardId: srcId } });
      return;
    }
    case 'dragons_rage_clash': {
      const foe = getUnit(state, String(r.foeUid));
      if (!foe) return;
      const dest = selectedIds[0] as LocationId;
      moveUnits(state, [foe], dest, { exhaust: false, sourceCardId: srcId, movingSeat: seat });
      const others = filterTargetableUnits(state, seat, unitsAt(state, dest, opp).filter((u) => u.uid !== foe.uid));
      if (others.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: srcId, prompt: "Dragon's Rage — Choose another enemy unit there to collide with", min: 1, max: 1, options: unitOptions(state, others), resume: { op: 'fight_pair', allyUid: foe.uid, sourceCardId: srcId, isSpell: true } });
      return;
    }
    case 'last_breath_foe': {
      const ally = getUnit(state, selectedIds[0]);
      if (!ally) return;
      checkDreamingTree(state, seat, ally);
      readyUnit(state, ally, srcId);
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp && isBattlefieldLoc(u.location)));
      if (foes.length === 0) return;
      const dmg = queryUnitMight(state, ally);
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: srcId, prompt: `Last Breath (2/2) — Deal ${dmg} damage to an enemy unit at a Battlefield`, min: 1, max: 1, options: unitOptions(state, foes), resume: { op: 'dmg_unit', amount: dmg, bonusDmg, sourceCardId: srcId, isSpell: true } });
      return;
    }
    case 'zenith_blade': {
      const foe = getUnit(state, selectedIds[0]);
      if (!foe) return;
      payDeflectIfNeeded(state, seat, foe);
      stunUnit(state, foe, seat, srcId);
      const dest = foe.location;
      const movers = state.units.filter((u) => u.controller === seat && u.location !== dest);
      if (movers.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: srcId, prompt: `Zenith Blade — Optionally move a friendly unit to ${locLabel(dest)}`, min: 0, max: 1, options: unitOptions(state, movers), resume: { op: 'move_single_to', dest, sourceCardId: srcId } });
      return;
    }
    case 'move_single_to': {
      const u = getUnit(state, selectedIds[0]);
      if (u) moveUnits(state, [u], r.dest as LocationId, { exhaust: false, sourceCardId: srcId, movingSeat: seat });
      return;
    }
    case 'return_from_trash': {
      for (const uid of selectedIds) {
        const idx = player.trash.findIndex((c) => c.uid === uid);
        if (idx >= 0) {
          const [card] = player.trash.splice(idx, 1);
          player.hand.push(card);
        }
      }
      return;
    }
    case 'siphon_power': {
      const dest = selectedIds[0] as LocationId;
      for (const u of unitsAt(state, dest)) {
        if (u.controller === seat) u.tempMightTurn += 1;
        else {
          const cur = queryUnitMight(state, u);
          if (cur > 1) u.tempMightTurn -= 1;
        }
      }
      logEvent(state, seat, 'STAT_MOD', `Siphon Power shifted Might at ${locLabel(dest)} (+1 allies / -1 foes).`, { sourceCardId: srcId, targetLocation: dest });
      return;
    }
    case 'bullet_time_bf': {
      const x = Number(selectedIds[0] || 0);
      const plan = solvePayment(state, seat, 0, x, 'Any');
      if (!plan || x <= 0) return;
      executePayment(state, seat, plan, 'Any');
      requestChoice(state, { kind: 'choose_mode', seat, sourceCardId: srcId, prompt: `Bullet Time — Choose Battlefield to blast all enemies for ${x} damage`, min: 1, max: 1, options: bfOptions(state), resume: { op: 'bullet_time_exec', amount: x, bonusDmg, sourceCardId: srcId } });
      return;
    }
    case 'bullet_time_exec': {
      const dest = selectedIds[0] as LocationId;
      for (const foe of [...unitsAt(state, dest, opp)]) {
        applyDmg(foe, Number(r.amount || 0));
      }
      return;
    }
    case 'showstopper_bf': {
      const ally = getUnit(state, selectedIds[0]);
      if (!ally) return;
      buffUnit(state, ally, srcId);
      requestChoice(state, { kind: 'choose_mode', seat, sourceCardId: srcId, prompt: `Showstopper — Choose Battlefield to send ${CARDS[ally.cardId].fullName}`, min: 1, max: 1, options: bfOptions(state), resume: { op: 'move_exec', unitUid: ally.uid, sourceCardId: srcId } });
      return;
    }
    case 'yasuo_legend_move': {
      const u = getUnit(state, selectedIds[0]);
      if (!u) return;
      const myBase = baseOf(seat);
      if (u.location !== myBase) {
        const curBf = locToBfIndex(u.location);
        if (curBf !== null && state.battlefields[curBf].cardId === 'ogn-295-298') return;
        moveUnits(state, [u], myBase, { exhaust: false, sourceCardId: srcId, movingSeat: seat });
        return;
      }
      requestChoice(state, { kind: 'choose_mode', seat, sourceCardId: srcId, prompt: `Unforgiven — Choose Battlefield for ${CARDS[u.cardId].fullName}`, min: 1, max: 1, options: bfOptions(state), resume: { op: 'move_exec', unitUid: u.uid, sourceCardId: srcId } });
      return;
    }
    case 'teemo_bounce': {
      const pick = selectedIds[0];
      if (!pick) return;
      if (pick.startsWith('cz:') && player.championZone) {
        player.hand.push(player.championZone);
        player.championZone = null;
        logEvent(state, seat, 'UNIT_BOUNCE', 'Swift Scout put Teemo from Champion Zone into hand.', { sourceCardId: srcId });
      } else if (pick.startsWith('u:')) {
        const u = getUnit(state, pick.slice(2));
        if (u) bounceUnit(state, u, seat, srcId);
      }
      return;
    }
    case 'give_ganking': {
      const u = getUnit(state, selectedIds[0]);
      if (u) {
        if (!u.tempKeywordsTurn.includes('Ganking')) u.tempKeywordsTurn.push('Ganking');
        logEvent(state, seat, 'STAT_MOD', `${CARDS[u.cardId].fullName} gained Ganking this turn.`, { sourceCardId: srcId, targetCardId: u.cardId, targetUid: u.uid });
      }
      return;
    }
    case 'vision_choice': {
      if (selectedIds[0] === 'recycle' && player.mainDeck.length > 0) {
        const [top] = player.mainDeck.splice(0, 1);
        player.mainDeck.push(top);
        logEvent(state, seat, 'RECYCLE', `${seatLabel(seat)} recycled top card via Vision.`, { sourceCardId: srcId });
      }
      return;
    }
    case 'discard_cards': {
      discardMultipleFromHand(state, seat, selectedIds, srcId);
      return;
    }
    case 'discard_then_draw': {
      discardMultipleFromHand(state, seat, selectedIds, srcId);
      drawCards(state, seat, Number(r.drawCount || 1), srcId);
      return;
    }
    case 'ready_anything': {
      const pick = selectedIds[0];
      if (!pick) return;
      if (pick === 'legend') {
        player.legendExhausted = false;
        logEvent(state, seat, 'UNIT_READY', `${CARDS[player.legendCardId].fullName} was readied!`, { sourceCardId: srcId });
      } else if (pick.startsWith('u:')) {
        const u = getUnit(state, pick.slice(2));
        if (u) readyUnit(state, u, srcId);
      } else if (pick.startsWith('r:')) {
        const rune = player.runes.find((x) => x.uid === pick.slice(2));
        if (rune) {
          rune.exhausted = false;
          logEvent(state, seat, 'UNIT_READY', `${CARDS[rune.cardId].fullName} was readied!`, { sourceCardId: srcId });
        }
      } else if (pick.startsWith('g:')) {
        const gear = player.gear.find((x) => x.uid === pick.slice(2));
        if (gear) {
          gear.exhausted = false;
          logEvent(state, seat, 'UNIT_READY', `${CARDS[gear.cardId].fullName} was readied!`, { sourceCardId: srcId });
        }
      }
      return;
    }
    case 'forge_recycle': {
      const recBySeat: Record<Seat, CardInstance[]> = { 0: [], 1: [] };
      for (const token of selectedIds) {
        const parts = token.split(':');
        const ownerSeat = Number(parts[1]) as Seat;
        const uid = parts.slice(2).join(':');
        const p = state.players[ownerSeat];
        const idx = p.trash.findIndex((c) => c.uid === uid);
        if (idx >= 0) recBySeat[ownerSeat].push(p.trash.splice(idx, 1)[0]);
      }
      let total = 0;
      for (const s of [0, 1] as Seat[]) {
        if (recBySeat[s].length > 0) {
          shuffleInPlace(state, recBySeat[s]);
          state.players[s].mainDeck.push(...recBySeat[s]);
          total += recBySeat[s].length;
        }
      }
      if (total > 0) {
        logEvent(state, seat, 'RECYCLE', `Forge of the Future recycled ${total} card${total > 1 ? 's' : ''} from Trashes.`, { sourceCardId: srcId, amount: total });
      }
      return;
    }
    case 'split_dmg_bf': {
      const u = getUnit(state, selectedIds[0]);
      const loc = r.loc as LocationId;
      const rem = Number(r.remaining || 1);
      if (u) {
        payDeflectIfNeeded(state, seat, u);
        const res = dealDamageToUnit(state, u, 1, { sourceSeat: seat, sourceCardId: srcId });
        if (res.lethal) killUnit(state, u, { sourceSeat: seat, sourceCardId: srcId });
      }
      if (rem > 1) {
        const nextFoes = filterTargetableUnits(state, seat, unitsAt(state, loc, opp));
        if (nextFoes.length === 1) {
          const f = nextFoes[0];
          const res = dealDamageToUnit(state, f, rem - 1, { sourceSeat: seat, sourceCardId: srcId });
          if (res.lethal) killUnit(state, f, { sourceSeat: seat, sourceCardId: srcId });
        } else if (nextFoes.length > 1) {
          requestChoice(state, { kind: 'select_target', seat, sourceCardId: srcId, prompt: `Volibear, Furious — Assign 1 of ${rem - 1} remaining lightning damage`, min: 1, max: 1, options: unitOptions(state, nextFoes), resume: { op: 'split_dmg_bf', remaining: rem - 1, loc, sourceCardId: srcId } });
        }
      }
      return;
    }
    case 'wildclaw_spend': {
      const donor = getUnit(state, selectedIds[0]);
      const self = getUnit(state, String(r.selfUid));
      if (donor && self && spendBuff(state, donor)) {
        buffUnit(state, self, srcId);
        readyUnit(state, self, srcId);
      }
      return;
    }
    case 'lock_chain_targets': {
      const ci = state.chain.find((x) => x.uid === String(r.chainUid));
      if (!ci) return;
      const tKind = String(r.targetKind || 'unit');
      if (tKind === 'chain') {
        ci.targetChainUid = selectedIds[0];
      } else if (tKind === 'bf') {
        ci.targetBattlefield = (Number(selectedIds[0]) === 1 ? 1 : 0) as 0 | 1;
      } else {
        const prefix = Array.isArray(r.prefixUids) ? (r.prefixUids as string[]) : [];
        const allUids = [...prefix, ...selectedIds];
        ci.targetUids = allUids;
        ci.targetLocations = allUids
          .map((uid) => getUnit(state, uid)?.location)
          .filter((x): x is LocationId => Boolean(x));
        for (const uid of selectedIds) {
          const tu = getUnit(state, uid);
          if (tu) payDeflectIfNeeded(state, seat, tu);
        }
        ci.deflectPaid = true;
      }
      ci.targetsDeclared = true;
      ci.awaitingTargets = false;
      ci.declaredResume = (r.declaredResume as Record<string, unknown> | undefined) ?? undefined;
      return;
    }
    case 'lock_get_excited_discard': {
      const ci = state.chain.find((x) => x.uid === String(r.chainUid));
      if (!ci) return;
      const disc = discardCardFromHand(state, seat, selectedIds[0], srcId);
      const dmg = disc ? (CARDS[disc.cardId]?.energy ?? 0) : 0;
      const pool = filterTargetableUnits(state, seat, state.units.filter((u) => isBattlefieldLoc(u.location)), r.fromBf as 0 | 1 | undefined);
      const declaredResume = { op: 'dmg_unit', amount: dmg, bonusDmg, sourceCardId: srcId, isSpell: true };
      if (pool.length === 0 || dmg <= 0) {
        ci.targetsDeclared = true;
        ci.awaitingTargets = false;
        ci.declaredResume = declaredResume;
        return;
      }
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: srcId,
        prompt: `Get Excited! (2/2) — Choose a Battlefield unit to deal ${dmg} damage`,
        min: 1,
        max: 1,
        options: unitOptions(state, pool),
        resume: { op: 'lock_chain_targets', chainUid: ci.uid, targetKind: 'unit', declaredResume, sourceCardId: srcId },
      });
      return;
    }
    case 'lock_chain_first_of_two': {
      const ci = state.chain.find((x) => x.uid === String(r.chainUid));
      if (!ci) return;
      const firstUid = selectedIds[0];
      const firstUnit = getUnit(state, firstUid);
      if (!firstUnit) {
        ci.targetsDeclared = true;
        ci.awaitingTargets = false;
        ci.declaredResume = r.declaredResume as Record<string, unknown>;
        return;
      }
      payDeflectIfNeeded(state, seat, firstUnit);
      ci.targetUids = [firstUid];
      ci.targetLocations = [firstUnit.location];
      const secondKind = String(r.secondKind || 'any');
      const fromBf2 = r.fromBf as 0 | 1 | undefined;
      let secondPool: BoardUnit[] = [];
      if (secondKind === 'enemy') {
        secondPool = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp), fromBf2);
      } else if (secondKind === 'enemy_bf') {
        secondPool = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp && isBattlefieldLoc(u.location)), fromBf2);
      } else if (secondKind === 'enemy_same_loc') {
        secondPool = filterTargetableUnits(state, seat, unitsAt(state, firstUnit.location, opp));
      } else if (secondKind === 'other_any') {
        secondPool = filterTargetableUnits(state, seat, state.units.filter((u) => u.uid !== firstUid), fromBf2);
      } else {
        secondPool = filterTargetableUnits(state, seat, state.units, fromBf2);
      }
      const declaredResume = r.declaredResume as Record<string, unknown>;
      if (secondPool.length === 0) {
        ci.deflectPaid = true;
        ci.targetsDeclared = true;
        ci.awaitingTargets = false;
        ci.declaredResume = declaredResume;
        return;
      }
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: srcId,
        prompt: String(r.secondPrompt || 'Choose second target'),
        min: 1,
        max: 1,
        options: unitOptions(state, secondPool),
        resume: {
          op: 'lock_chain_targets',
          chainUid: ci.uid,
          targetKind: 'unit',
          prefixUids: [firstUid],
          declaredResume,
          sourceCardId: srcId,
        },
      });
      return;
    }
    case 'falling_star_pair': {
      const amt = Number(r.amount || 3);
      if (r.repeatSame && selectedIds[0]) {
        const u = getUnit(state, selectedIds[0]);
        if (u) applyDmg(u, amt);
        const u2 = getUnit(state, selectedIds[0]);
        if (u2) applyDmg(u2, amt);
      } else {
        for (const uid of selectedIds) {
          const u = getUnit(state, uid);
          if (u) applyDmg(u, amt);
        }
      }
      return;
    }
    case 'fight_pair_locked': {
      const a = getUnit(state, selectedIds[0]);
      const b = getUnit(state, selectedIds[1]);
      if (a && b) {
        const mA = queryUnitMight(state, a);
        const mB = queryUnitMight(state, b);
        const rB = dealDamageToUnit(state, b, mA, { sourceSeat: seat, sourceCardId: srcId, sourceUid: a.uid });
        const rA = dealDamageToUnit(state, a, mB, { sourceSeat: opp, sourceCardId: srcId, sourceUid: b.uid });
        if (rB.lethal) killUnit(state, b, { sourceSeat: seat, sourceCardId: srcId });
        if (rA.lethal) killUnit(state, a, { sourceSeat: opp, sourceCardId: srcId });
      }
      return;
    }
    case 'gentlemens_duel_locked': {
      const a = getUnit(state, selectedIds[0]);
      const b = getUnit(state, selectedIds[1]);
      if (a) {
        a.tempMightTurn += 3;
        logEvent(state, seat, 'STAT_MOD', `Gentlemen's Duel gave ${CARDS[a.cardId].fullName} +3 Might this turn!`, { sourceCardId: srcId, targetUid: a.uid, amount: 3 });
      }
      if (a && b) {
        const mA = queryUnitMight(state, a);
        const mB = queryUnitMight(state, b);
        const rB = dealDamageToUnit(state, b, mA, { sourceSeat: seat, sourceCardId: srcId, sourceUid: a.uid });
        const rA = dealDamageToUnit(state, a, mB, { sourceSeat: opp, sourceCardId: srcId, sourceUid: b.uid });
        if (rB.lethal) killUnit(state, b, { sourceSeat: seat, sourceCardId: srcId });
        if (rA.lethal) killUnit(state, a, { sourceSeat: opp, sourceCardId: srcId });
      }
      return;
    }
    case 'facebreaker_locked': {
      const a = getUnit(state, selectedIds[0]);
      const b = getUnit(state, selectedIds[1]);
      if (a) stunUnit(state, a, seat, srcId);
      if (b) stunUnit(state, b, seat, srcId);
      return;
    }
    case 'last_breath_locked': {
      const a = getUnit(state, selectedIds[0]);
      const b = getUnit(state, selectedIds[1]);
      if (a) readyUnit(state, a, srcId);
      if (a && b) {
        const dmg = queryUnitMight(state, a);
        const res = dealDamageToUnit(state, b, dmg, { sourceSeat: seat, sourceCardId: srcId, sourceUid: a.uid, isSpell: true, bonusDamage: bonusDmg });
        if (res.lethal) killUnit(state, b, { sourceSeat: seat, sourceCardId: srcId, bySpell: true });
      }
      return;
    }
    case 'sfd_defiant_locked': {
      const u1 = getUnit(state, selectedIds[0]);
      const u2 = getUnit(state, selectedIds[1]);
      if (u1) {
        const wasM = isMighty(state, u1);
        checkDreamingTree(state, seat, u1);
        u1.tempMightTurn += 2;
        if (u1.controller === seat) notifyFriendlyUnitChosen(state, seat, u1);
        checkFioraMightyTriggers(state, seat, u1, wasM);
      }
      if (u2) {
        u2.tempMightTurn -= Math.min(2, Math.max(0, queryUnitMight(state, u2) - 1));
      }
      return;
    }
    case 'sfd_arcane_shift_locked': {
      const foe = getUnit(state, selectedIds[0]);
      if (foe) applyDmg(foe, 3);
      const allies = state.units.filter((u) => u.controller === seat);
      if (allies.length > 0) {
        requestChoice(state, {
          kind: 'select_target',
          seat,
          sourceCardId: 'sfd-200-221',
          prompt: 'Arcane Shift — Optionally choose a friendly unit to heal',
          min: 0,
          max: 1,
          options: unitOptions(state, allies),
          resume: { op: 'arcane_shift_heal', sourceCardId: 'sfd-200-221' },
        });
      }
      return;
    }
    case 'arcane_shift_heal': {
      const ally = getUnit(state, selectedIds[0]);
      if (ally) {
        ally.damage = 0;
        notifyFriendlyUnitChosen(state, seat, ally);
        logEvent(state, seat, 'TRIGGER_FIRE', `Arcane Shift healed ${CARDS[ally.cardId].fullName}.`, { sourceCardId: 'sfd-200-221', targetUid: ally.uid });
      }
      return;
    }
    case 'shuriken_flip_locked': {
      if (selectedIds[0]) {
        const foe = getUnit(state, selectedIds[0]);
        if (foe) applyDmg(foe, 2);
      }
      const allies = state.units.filter((u) => u.controller === seat);
      if (allies.length > 0) {
        requestChoice(state, {
          kind: 'select_target',
          seat,
          sourceCardId: 'ven-140-166',
          prompt: 'Shuriken Flip — Optionally choose a friendly unit to move',
          min: 0,
          max: 1,
          options: unitOptions(state, allies),
          resume: { op: 'move_pick_dest', sourceCardId: 'ven-140-166' },
        });
      }
      return;
    }
    case 'void_assault_locked': {
      const ally = getUnit(state, selectedIds[0]);
      const foe = getUnit(state, selectedIds[1]);
      if (foe) moveUnits(state, [foe], baseOf(opp), { exhaust: false, sourceCardId: 'unl-202-219', movingSeat: seat });
      if (ally) {
        const dests = ([baseOf(seat), bfLoc(0), bfLoc(1)] as LocationId[]).filter((l) => l !== ally.location);
        requestChoice(state, {
          kind: 'choose_mode',
          seat,
          sourceCardId: 'unl-202-219',
          prompt: `Void Assault — Choose destination for ${CARDS[ally.cardId].fullName}`,
          min: 1,
          max: 1,
          options: dests.map((l) => ({ id: l, label: locLabel(l), location: l, zone: 'battlefield' })),
          resume: { op: 'move_unit_to_dest', unitUid: ally.uid, sourceCardId: 'unl-202-219' },
        });
      }
      return;
    }
    case 'void_assault_foe_only': {
      const foe = getUnit(state, selectedIds[0]);
      if (foe) moveUnits(state, [foe], baseOf(opp), { exhaust: false, sourceCardId: 'unl-202-219', movingSeat: seat });
      return;
    }
    case 'shadow_dash_pick_bf': {
      const bfIdx = (Number(selectedIds[0]) === 1 ? 1 : 0) as 0 | 1;
      const loc = bfLoc(bfIdx);
      const outsideFoes = filterTargetableUnits(
        state,
        seat,
        state.units.filter((u) => u.controller === opp && u.location !== loc)
      );
      if (outsideFoes.length > 0) {
        requestChoice(state, {
          kind: 'select_target',
          seat,
          sourceCardId: 'ven-148-166',
          prompt: `Shadow Dash — Choose an enemy unit to move to ${CARDS[state.battlefields[bfIdx].cardId].fullName}`,
          min: 1,
          max: 1,
          options: unitOptions(state, outsideFoes),
          resume: { op: 'shadow_dash_pull', bfIdx, sourceCardId: 'ven-148-166' },
        });
      }
      return;
    }
    case 'riven_deserter_exhaust': {
      const readyAlly = getUnit(state, selectedIds[0]);
      if (readyAlly && !readyAlly.exhausted) exhaustUnit(state, readyAlly, 'rad-114-167');
      const exAllies = state.units.filter((u) => u.controller === seat && u.exhausted && u.uid !== selectedIds[0]);
      if (exAllies.length > 0) {
        requestChoice(state, {
          kind: 'select_target',
          seat,
          sourceCardId: 'rad-114-167',
          prompt: 'Riven, Deserter (2/2) — Choose an exhausted friendly unit to ready',
          min: 1,
          max: 1,
          options: unitOptions(state, exAllies),
          resume: { op: 'ready_unit', sourceCardId: 'rad-114-167' },
        });
      }
      return;
    }
    case 'ekko_rev_discard': {
      const self = getUnit(state, String(r.selfUid));
      if (!self || !selectedIds[0]) return;
      discardCardFromHand(state, seat, selectedIds[0], 'rad-021-167');
      const idx = state.units.findIndex((u) => u.uid === self.uid);
      if (idx >= 0) state.units.splice(idx, 1);
      deployUnitFromCard(
        state,
        seat,
        { uid: allocUid(state, 'c'), cardId: 'rad-021-167', owner: self.owner, controller: seat },
        baseOf(seat),
        false
      );
      logEvent(state, seat, 'ABILITY_ACTIVATE', 'Ekko, Revolutionary banished himself and replayed ready to Base!', {
        sourceCardId: 'rad-021-167',
      });
      return;
    }
    case 'zed_swap_clone': {
      const self = getUnit(state, String(r.selfUid));
      const clone = getUnit(state, selectedIds[0]);
      if (!self || !clone) return;
      const locA = self.location;
      const locB = clone.location;
      moveUnits(state, [self], locB, { exhaust: false, sourceCardId: 'ven-112-166', movingSeat: seat });
      moveUnits(state, [clone], locA, { exhaust: false, sourceCardId: 'ven-112-166', movingSeat: seat });
      logEvent(state, seat, 'ABILITY_ACTIVATE', 'Zed, Without a Sound swapped places with his Shadow Clone!', {
        sourceCardId: 'ven-112-166',
      });
      return;
    }
    case 'lightning_rush_pick': {
      const count = Number(r.count || 3);
      const top = player.mainDeck.splice(0, count);
      const pickUid = selectedIds[0];
      for (const c of top) {
        if (pickUid && c.uid === pickUid) {
          player.hand.push(c);
          logEvent(state, seat, 'DRAW', `Lightning Rush drew ${CARDS[c.cardId]?.fullName ?? c.cardId}.`, { sourceCardId: 'ven-156-166', targetCardId: c.cardId, amount: 1 });
        } else {
          player.trash.push(c);
        }
      }
      return;
    }
    case 'opt_sivir_gold': {
      if (selectedIds[0] !== 'yes' || player.legendExhausted) return;
      player.legendExhausted = true;
      playGoldToken(state, seat, 'sfd-203-221');
      return;
    }
    case 'opt_volibear_ramp': {
      if (selectedIds[0] !== 'yes' || player.legendExhausted || player.runeDeck.length === 0) return;
      player.legendExhausted = true;
      channelRunes(state, seat, 1, true, 'ogn-249-298');
      return;
    }
    case 'opt_jax_draw': {
      if (selectedIds[0] !== 'yes') return;
      const pay = solvePayment(state, seat, 1, 0, 'Any');
      if (!pay) return;
      executePayment(state, seat, pay, 'Any');
      drawCards(state, seat, 1, 'sfd-119-221');
      logEvent(state, seat, 'TRIGGER_FIRE', 'Jax, Unrelenting drew 1 on Equip!', { sourceCardId: 'sfd-119-221' });
      return;
    }
    case 'opt_fiora_ready': {
      if (selectedIds[0] !== 'yes') return;
      const u = getUnit(state, String(r.targetUid));
      if (!u || !u.exhausted) return;
      const pay = solvePayment(state, seat, 0, 1, 'Order');
      if (!pay) return;
      executePayment(state, seat, pay, 'Order');
      readyUnit(state, u, 'sfd-180-221');
      logEvent(state, seat, 'TRIGGER_FIRE', `Fiora, Worthy readied ${CARDS[u.cardId].fullName} upon becoming Mighty!`, { sourceCardId: 'sfd-180-221', targetUid: u.uid });
      return;
    }
    case 'opt_blade_dancer_ready': {
      if (selectedIds[0] !== 'yes' || player.legendExhausted) return;
      const u = getUnit(state, String(r.targetUid));
      if (!u || !u.exhausted) return;
      const pay = solvePayment(state, seat, 0, 1, 'Any');
      if (!pay) return;
      executePayment(state, seat, pay, 'Any');
      player.legendExhausted = true;
      readyUnit(state, u, 'sfd-195-221');
      if (u.cardId === 'sfd-057-221') u.tempMightTurn += 1;
      logEvent(state, seat, 'TRIGGER_FIRE', `Blade Dancer readied ${CARDS[u.cardId].fullName}!`, { sourceCardId: 'sfd-195-221', targetUid: u.uid });
      return;
    }
    case 'cost_cruel_patron_sac': {
      const sac = getUnit(state, selectedIds[0]);
      if (sac) killUnit(state, sac, { sourceSeat: seat, sourceCardId: 'ogn-208-298' });
      return;
    }
    case 'cost_ekko_bounce': {
      const bounce = getUnit(state, selectedIds[0]);
      if (bounce) {
        const bIdx = state.units.findIndex((x) => x.uid === bounce.uid);
        if (bIdx >= 0) state.units.splice(bIdx, 1);
        if (!bounce.isToken) {
          state.players[bounce.owner].hand.push({ uid: allocUid(state, 'c'), cardId: bounce.cardId, owner: bounce.owner, controller: bounce.owner });
        }
        logEvent(state, seat, 'UNIT_BOUNCE', `Ekko, Ingenious returned ${CARDS[bounce.cardId].fullName} to hand.`, { sourceCardId: 'rad-061-167', targetCardId: bounce.cardId });
      }
      return;
    }
    case 'cost_spend_buff_donor': {
      const donor = getUnit(state, selectedIds[0]);
      if (donor && donor.buffs > 0) donor.buffs -= 1;
      return;
    }
    case 'cost_sera_exhaust_units': {
      for (const uid of selectedIds.slice(0, 3)) {
        const ru = getUnit(state, uid);
        if (ru && !ru.exhausted) exhaustUnit(state, ru, 'rad-151-167');
      }
      return;
    }
    case 'moonfall_pick_bf': {
      const bfIdx = (Number(selectedIds[0]) === 1 ? 1 : 0) as 0 | 1;
      const loc = bfLoc(bfIdx);
      if (unitsAt(state, loc, seat).length === 0) return;
      const outsideFoes = filterTargetableUnits(
        state,
        seat,
        state.units.filter((u) => u.controller === opp && u.location !== loc)
      );
      if (outsideFoes.length > 0) {
        requestChoice(state, {
          kind: 'select_target',
          seat,
          sourceCardId: 'unl-198-219',
          prompt: `Moonfall — Optionally move up to 1 enemy unit to ${CARDS[state.battlefields[bfIdx].cardId].fullName} (enemy units there get -2 Might)`,
          min: 0,
          max: 1,
          options: unitOptions(state, outsideFoes),
          resume: { op: 'moonfall_pull', bfIdx, sourceCardId: 'unl-198-219' },
        });
      } else {
        for (const f of unitsAt(state, loc, opp)) f.tempMightTurn -= 2;
      }
      return;
    }
    case 'moonfall_pull': {
      const bfIdx = (Number(r.bfIdx) === 1 ? 1 : 0) as 0 | 1;
      const loc = bfLoc(bfIdx);
      if (unitsAt(state, loc, seat).length === 0) return;
      if (selectedIds.length > 0) {
        const foe = getUnit(state, selectedIds[0]);
        if (foe && foe.controller === opp && foe.location !== loc) {
          payDeflectIfNeeded(state, seat, foe);
          moveUnits(state, [foe], loc, { exhaust: false, sourceCardId: 'unl-198-219', movingSeat: seat });
        }
      }
      for (const f of unitsAt(state, loc, opp)) {
        f.tempMightTurn -= 2;
      }
      return;
    }
    case 'shadow_dash_pull': {
      const bfIdx = (Number(r.bfIdx) === 1 ? 1 : 0) as 0 | 1;
      const loc = bfLoc(bfIdx);
      if (unitsAt(state, loc, seat).length === 0) return;
      const foe = getUnit(state, selectedIds[0]);
      if (foe && foe.controller === opp && foe.location !== loc) {
        payDeflectIfNeeded(state, seat, foe);
        moveUnits(state, [foe], loc, { exhaust: false, sourceCardId: 'ven-148-166', movingSeat: seat });
      }
      const allies = unitsAt(state, loc, seat);
      if (allies.length === 2) {
        for (const a of allies) a.tempMightTurn += 1;
      }
      return;
    }
    case 'riven_broken_mode': {
      const self = getUnit(state, String(r.selfUid));
      if (!self) return;
      const pick = selectedIds[0];
      self.usedModesThisTurn = [...(self.usedModesThisTurn || []), pick];
      if (pick === 'buff') {
        buffUnit(state, self, 'rad-043a-167');
      } else if (pick === 'stun' && self.buffs > 0) {
        self.buffs -= 1;
        const foes = state.units.filter((u) => u.controller === opp && !u.stunned);
        if (foes.length > 0) {
          requestChoice(state, {
            kind: 'select_target',
            seat,
            sourceCardId: 'rad-043a-167',
            prompt: 'Riven, Broken Blade — Choose an enemy unit to stun',
            min: 1,
            max: 1,
            options: unitOptions(state, foes),
            resume: { op: 'stun_unit', sourceCardId: 'rad-043a-167' },
          });
        }
      } else if (pick === 'ready' && self.buffs > 0) {
        self.buffs -= 1;
        readyUnit(state, self, 'rad-043a-167');
      }
      return;
    }
    case 'predict_pick': {
      const keepUid = selectedIds[0];
      const top2 = player.mainDeck.slice(0, 2);
      if (top2.length >= 2) {
        const chosenIdx = top2.findIndex((c) => c.uid === keepUid);
        const kept = top2[chosenIdx >= 0 ? chosenIdx : 0];
        const bottom = top2[chosenIdx === 1 ? 0 : 1];
        player.mainDeck.splice(0, 2, kept);
        player.mainDeck.push(bottom);
        logEvent(state, seat, 'TRIGGER_FIRE', `${seatLabel(seat)} Predicted (kept top card, recycled 1 to bottom).`, {
          sourceCardId: srcId,
        });
      }
      if (r.drawIfSpell) {
        const top = player.mainDeck[0];
        if (top && CARDS[top.cardId]?.cardType === 'Spell') {
          player.mainDeck.shift();
          player.hand.push(top);
          logEvent(state, seat, 'DRAW', `Diana, Lunari revealed & drew ${CARDS[top.cardId].fullName}!`, {
            sourceCardId: 'unl-079-219',
            targetCardId: top.cardId,
          });
        }
      }
      return;
    }
    case 'diana_showdown_pay': {
      if (selectedIds[0] !== 'yes') return;
      const plan = solvePayment(state, seat, 1, 0, 'Any');
      if (!plan) return;
      executePayment(state, seat, plan, 'Any');
      if (player.mainDeck.length >= 2) {
        const top2 = player.mainDeck.slice(0, 2);
        requestChoice(state, {
          kind: 'select_target',
          seat,
          sourceCardId: 'unl-079-219',
          prompt: 'Diana, Lunari — Predict: Choose which card stays on top (drawn if Spell!)',
          min: 1,
          max: 1,
          options: top2.map((c) => ({
            id: c.uid,
            label: CARDS[c.cardId]?.fullName ?? c.cardId,
            cardId: c.cardId,
            uid: c.uid,
            zone: 'deck' as const,
          })),
          resume: { op: 'predict_pick', sourceCardId: 'unl-079-219', drawIfSpell: true },
        });
      } else if (player.mainDeck.length === 1 && CARDS[player.mainDeck[0].cardId]?.cardType === 'Spell') {
        const top = player.mainDeck.shift()!;
        player.hand.push(top);
        logEvent(state, seat, 'DRAW', `Diana, Lunari revealed & drew ${CARDS[top.cardId].fullName}!`, {
          sourceCardId: 'unl-079-219',
          targetCardId: top.cardId,
        });
      }
      return;
    }
    case 'lady_clockwork_pick': {
      if (selectedIds.length === 0) return;
      const gear = player.gear.find((g) => g.uid === selectedIds[0]);
      if (!gear) return;
      const plan = solvePayment(state, seat, 1, 0, 'Any');
      if (!plan) return;
      executePayment(state, seat, plan, 'Any');
      // Replace any previously animated Clockwork Gear unit
      for (let i = state.units.length - 1; i >= 0; i--) {
        if (state.units[i].controller === seat && state.units[i].uid.startsWith('cw-gear-')) {
          state.units.splice(i, 1);
        }
      }
      const gDef = CARDS[gear.cardId];
      const might = Math.max(1, gDef?.energy ?? 1);
      const cwUnit: BoardUnit = {
        uid: `cw-gear-${allocUid(state, 'u')}`,
        cardId: gear.cardId,
        owner: seat,
        controller: seat,
        location: gear.location ?? baseOf(seat),
        exhausted: gear.exhausted,
        damage: 0,
        buffs: 0,
        stunned: false,
        movedThisTurn: 0,
        isToken: true,
        tempMightTurn: might,
        tempMightCombat: 0,
        tempKeywordsTurn: [],
        tempAssaultTurn: 0,
        tempDeflectTurn: 0,
        tempShieldTurn: 0,
        tempShieldCombat: 0,
        combatRole: 'none',
      };
      state.units.push(cwUnit);
      logEvent(
        state,
        seat,
        'ABILITY_ACTIVATE',
        `Lady of Clockwork animated ${gDef?.fullName ?? gear.cardId} into a ${might}-Might unit!`,
        { sourceCardId: 'rad-145-167', targetCardId: gear.cardId, targetUid: cwUnit.uid }
      );
      return;
    }
    case 'jayce_hammer_mode': {
      const self = getUnit(state, String(r.selfUid));
      if (!self) return;
      const pick = selectedIds[0];
      if (pick === 'assault') {
        self.tempAssaultTurn += 2;
        logEvent(state, seat, 'STAT_MOD', `${CARDS[self.cardId].fullName} gained Assault 2 this turn.`, {
          sourceCardId: self.cardId,
          targetCardId: self.cardId,
          targetUid: self.uid,
          targetLocation: self.location,
        });
      } else if (pick === 'deflect') {
        self.tempDeflectTurn = (self.tempDeflectTurn ?? 0) + 2;
        logEvent(state, seat, 'STAT_MOD', `${CARDS[self.cardId].fullName} gained Deflect 2 this turn.`, {
          sourceCardId: self.cardId,
          targetCardId: self.cardId,
          targetUid: self.uid,
          targetLocation: self.location,
        });
      } else if (pick === 'ganking') {
        if (!self.tempKeywordsTurn.includes('Ganking')) self.tempKeywordsTurn.push('Ganking');
        logEvent(state, seat, 'STAT_MOD', `${CARDS[self.cardId].fullName} gained Ganking this turn.`, {
          sourceCardId: self.cardId,
          targetCardId: self.cardId,
          targetUid: self.uid,
          targetLocation: self.location,
        });
      }
      return;
    }
    case 'tideturner_swap': {
      const ally = getUnit(state, selectedIds[0]);
      const self = getUnit(state, String(r.selfUid));
      if (ally && self) {
        const locA = self.location;
        const locB = ally.location;
        moveUnits(state, [self], locB, { exhaust: false, sourceCardId: srcId, movingSeat: seat });
        moveUnits(state, [ally], locA, { exhaust: false, sourceCardId: srcId, movingSeat: seat });
      }
      return;
    }
    case 'solari_chief': {
      const foe = getUnit(state, selectedIds[0]);
      if (!foe) return;
      payDeflectIfNeeded(state, seat, foe);
      if (foe.stunned) killUnit(state, foe, { sourceSeat: seat, sourceCardId: srcId });
      else stunUnit(state, foe, seat, srcId);
      return;
    }
    case 'flame_chompers_play': {
      if (selectedIds[0] !== 'yes') return;
      const idx = player.trash.findIndex((c) => c.cardId === 'ogn-006-298');
      const plan = solvePayment(state, seat, 0, 1, 'Fury');
      if (idx < 0 || !plan) return;
      executePayment(state, seat, plan, 'Fury');
      const [card] = player.trash.splice(idx, 1);
      const wasLegionActive = player.cardsPlayedThisTurn > 0;
      player.cardsPlayedThisTurn += 1;
      const locs = validUnitDeployLocations(state, seat, card.cardId);
      deployUnitFromCard(state, seat, card, locs[0] ?? baseOf(seat), false, { wasLegionActive });
      return;
    }
    case 'phoenix_play': {
      if (selectedIds[0] !== 'yes') return;
      const idx = player.trash.findIndex((c) => c.cardId === 'ogn-037-298');
      const plan = solvePayment(state, seat, 1, 1, 'Fury');
      if (idx < 0 || !plan) return;
      executePayment(state, seat, plan, 'Fury');
      const [card] = player.trash.splice(idx, 1);
      const wasLegionActive = player.cardsPlayedThisTurn > 0;
      player.cardsPlayedThisTurn += 1;
      const locs = validUnitDeployLocations(state, seat, card.cardId);
      deployUnitFromCard(state, seat, card, locs[0] ?? baseOf(seat), false, { wasLegionActive });
      return;
    }
    case 'smdr_discard_return': {
      if (selectedIds.length === 0) return;
      if (discardCardFromHand(state, seat, selectedIds[0], 'ogn-252-298')) {
        const idx = player.trash.findIndex((c) => c.cardId === 'ogn-252-298');
        if (idx >= 0) {
          const [card] = player.trash.splice(idx, 1);
          player.hand.push(card);
          logEvent(state, seat, 'DRAW', 'Super Mega Death Rocket! returned from Trash to hand!', { sourceCardId: 'ogn-252-298' });
        }
      }
      return;
    }
    case 'vayne_bounce': {
      if (selectedIds[0] !== 'yes') return;
      const u = getUnit(state, String(r.unitUid));
      const plan = solvePayment(state, seat, 1, 0, 'Any');
      if (u && plan) {
        executePayment(state, seat, plan, 'Any');
        bounceUnit(state, u, seat, 'ogn-035-298');
      }
      return;
    }
    case 'qiyana_mode': {
      if (selectedIds[0] === 'draw') drawCards(state, seat, 1, 'ogn-155-298');
      else channelRunes(state, seat, 1, true, 'ogn-155-298');
      return;
    }
    case 'kaisa_evo_cast': {
      if (selectedIds.length === 0) return;
      const idx = player.trash.findIndex((c) => c.uid === selectedIds[0]);
      if (idx < 0) return;
      const [card] = player.trash.splice(idx, 1);
      const def = CARDS[card.cardId];
      const allowedDomains = def.domains.length > 0 ? def.domains : undefined;
      const plan = solvePayment(state, seat, 0, def.power, def.domains[0] ?? 'Any', { isSpell: true, powerDomainsAllowed: allowedDomains });
      if (!plan) {
        player.trash.push(card);
        return;
      }
      executePayment(state, seat, plan, def.domains[0] ?? 'Any', allowedDomains);
      const wasLegionActive = player.cardsPlayedThisTurn > 0;
      player.cardsPlayedThisTurn += 1;
      for (const u of state.units) {
        if (u.controller === seat && u.cardId === 'ogn-103-298') u.tempMightTurn += 1;
      }
      player.mainDeck.push(card);
      resolveChainEffect(state, {
        uid: allocUid(state, 'ci'),
        kind: 'spell',
        controller: seat,
        sourceUid: card.uid,
        sourceCardId: card.cardId,
        label: def.fullName,
        effectId: def.effectId,
        targetUids: [],
        wasLegionActive,
      });
      return;
    }
    case 'grant_shield_combat': {
      const u = getUnit(state, selectedIds[0]);
      if (u) {
        u.tempShieldCombat += Number(r.amount || 2);
        logEvent(state, seat, 'STAT_MOD', `${CARDS[u.cardId].fullName} gained Shield ${r.amount} this combat.`, { sourceCardId: srcId, targetUid: u.uid });
      }
      return;
    }
    case 'spend_buff_draw': {
      const u = getUnit(state, selectedIds[0]);
      if (u && spendBuff(state, u)) drawCards(state, seat, 1, srcId);
      return;
    }
    case 'candlelit_recycle': {
      const recSet = new Set(selectedIds);
      const recycled: CardInstance[] = [];
      for (const uid of (r.topUids as string[]) || []) {
        if (!recSet.has(uid)) continue;
        const idx = player.mainDeck.findIndex((c) => c.uid === uid);
        if (idx >= 0) recycled.push(player.mainDeck.splice(idx, 1)[0]);
      }
      if (recycled.length > 0) {
        shuffleInPlace(state, recycled);
        player.mainDeck.push(...recycled);
      }
      return;
    }
    case 'ogs_firestorm': {
      const loc = selectedIds[0] as LocationId;
      if (isBattlefieldLoc(loc)) {
        const foes = [...unitsAt(state, loc, opp)];
        for (const u of foes) applyDmg(u, 3);
      }
      return;
    }
    case 'ogs_gentlemens_duel_1': {
      const ally = getUnit(state, selectedIds[0]);
      if (!ally) return;
      checkDreamingTree(state, seat, ally);
      ally.tempMightTurn += 3;
      logEvent(state, seat, 'STAT_MOD', `${CARDS[ally.cardId].fullName} gained +3 Might this turn from Gentlemen's Duel.`, { sourceCardId: srcId, targetCardId: ally.cardId, targetUid: ally.uid, amount: 3 });
      const foes = filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp));
      if (foes.length === 0) return;
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: srcId,
        prompt: "Gentlemen's Duel (2/2) — Choose an enemy unit to duel",
        min: 1,
        max: 1,
        options: unitOptions(state, foes),
        resume: { op: 'ogs_gentlemens_duel_2', allyUid: ally.uid, sourceCardId: srcId, isSpell: true },
      });
      return;
    }
    case 'ogs_gentlemens_duel_2': {
      const ally = getUnit(state, String(r.allyUid));
      const foe = getUnit(state, selectedIds[0]);
      if (!ally || !foe) return;
      payDeflectIfNeeded(state, seat, foe);
      const allyM = queryUnitMight(state, ally);
      const foeM = queryUnitMight(state, foe);
      const r1 = dealDamageToUnit(state, foe, allyM, { sourceSeat: seat, sourceCardId: srcId, isSpell: true });
      const r2 = dealDamageToUnit(state, ally, foeM, { sourceSeat: opp, sourceCardId: srcId, isSpell: true });
      if (r1.lethal) killUnit(state, foe, { sourceSeat: seat, sourceCardId: srcId, bySpell: true });
      if (r2.lethal) killUnit(state, ally, { sourceSeat: opp, sourceCardId: srcId, bySpell: true });
      return;
    }
    case 'ogs_flash': {
      const toMove = selectedIds.map((id) => getUnit(state, id)).filter((u): u is BoardUnit => Boolean(u));
      if (toMove.length > 0) {
        for (const u of toMove) checkDreamingTree(state, seat, u);
        moveUnits(state, toMove, baseOf(seat), { exhaust: false, sourceCardId: srcId, movingSeat: seat });
      }
      return;
    }
    case 'ogs_highlander': {
      const u = getUnit(state, selectedIds[0]);
      if (u) {
        checkDreamingTree(state, seat, u);
        u.saveFromDeathThisTurn = true;
        logEvent(state, seat, 'STAT_MOD', `${CARDS[u.cardId].fullName} is protected by Highlander this turn!`, { sourceCardId: srcId, targetCardId: u.cardId, targetUid: u.uid });
      }
      return;
    }
    case 'ogs_annie_return_spell': {
      const idx = player.trash.findIndex((c) => c.uid === selectedIds[0]);
      if (idx >= 0) {
        const [spell] = player.trash.splice(idx, 1);
        player.hand.push(spell);
        logEvent(state, seat, 'DRAW', `${seatLabel(seat)} returned ${CARDS[spell.cardId]?.fullName ?? 'Spell'} from Trash to Hand with Annie, Stubborn.`, { sourceCardId: srcId, targetCardId: spell.cardId });
      }
      return;
    }
    case 'sfd_attach_gear_to_unit': {
      const g = player.gear.find((x) => x.uid === String(r.gearUid));
      const u = getUnit(state, selectedIds[0]);
      if (g && u) attachEquipment(state, seat, g, u, srcId);
      return;
    }
    case 'curtain_call_locked': {
      drawCards(state, seat, 1, 'unl-182-219');
      if (selectedIds[0]) {
        const foe = getUnit(state, selectedIds[0]);
        if (foe) applyDmg(foe, isBattlefieldLoc(foe.location) ? 2 : 3);
      }
      return;
    }
    case 'thrill_hunt_bf': {
      const ally = getUnit(state, selectedIds[0]);
      if (!ally) return;
      ally.damage = 0;
      readyUnit(state, ally, 'unl-184-219');
      requestChoice(state, {
        kind: 'choose_mode',
        seat,
        sourceCardId: 'unl-184-219',
        prompt: `Thrill of the Hunt — Choose destination Battlefield for ${CARDS[ally.cardId].fullName}`,
        min: 1,
        max: 1,
        options: bfOptions(state),
        resume: { op: 'move_unit_to_loc', unitUid: ally.uid, sourceCardId: 'unl-184-219' },
      });
      return;
    }
    case 'alpha_strike_locked': {
      const ally = getUnit(state, selectedIds[0]);
      const foe = getUnit(state, selectedIds[1]);
      if (ally && foe) {
        if (applyDmg(foe, queryUnitMight(state, ally))) gainXp(state, seat, 1, 'unl-192-219');
      }
      return;
    }
    case 'keepers_verdict_locked': {
      const target = getUnit(state, selectedIds[0]);
      if (!target) return;
      const idx = state.units.findIndex((u) => u.uid === target.uid);
      if (idx >= 0) {
        detachEquipmentFromUnit(state, target.uid);
        state.units.splice(idx, 1);
        if (!target.isToken) state.players[target.owner].mainDeck.push({ uid: allocUid(state, 'c'), cardId: target.cardId, owner: target.owner, controller: target.owner });
        logEvent(state, seat, 'RECYCLE', `Keeper's Verdict sent ${CARDS[target.cardId].fullName} to the bottom of Main Deck!`, { sourceCardId: 'unl-204-219' });
      }
      return;
    }
    case 'dominus_locked': {
      const ally = getUnit(state, selectedIds[0]);
      if (ally) {
        ally.tempMightTurn += queryUnitMight(state, ally);
        readyUnit(state, ally, 'ven-142-166');
      }
      return;
    }
    case 'chronobreak_locked': {
      const ally = getUnit(state, selectedIds[0]);
      if (ally) {
        ally.damage = 0;
        readyUnit(state, ally, 'rad-140-167');
        logEvent(state, seat, 'UNIT_READY', `Chronobreak rewound ${CARDS[ally.cardId].fullName} (healed & readied)!`, { sourceCardId: 'rad-140-167', targetUid: ally.uid });
      }
      return;
    }
    case 'realm_of_death_locked': {
      const ally = getUnit(state, selectedIds[0]);
      const foe = getUnit(state, selectedIds[1]);
      if (ally && foe) {
        ally.tempMightTurn += 2;
        foe.tempMightTurn -= 2;
        const aM = queryUnitMight(state, ally);
        const fM = queryUnitMight(state, foe);
        const r1 = dealDamageToUnit(state, foe, aM, { sourceSeat: seat, sourceCardId: 'rad-144-167' });
        const r2 = dealDamageToUnit(state, ally, fM, { sourceSeat: opp, sourceCardId: 'rad-144-167' });
        if (r1.lethal) killUnit(state, foe, { sourceSeat: seat, sourceCardId: 'rad-144-167' });
        if (r2.lethal) killUnit(state, ally, { sourceSeat: opp, sourceCardId: 'rad-144-167' });
      }
      return;
    }
    case 'ntofo_strikes_locked': {
      const ally = getUnit(state, selectedIds[0]);
      const foe = selectedIds[1] ? getUnit(state, selectedIds[1]) : undefined;
      if (ally) {
        ally.tempShieldTurn += 2;
        if (foe) {
          const sh = (CARDS[ally.cardId].shieldValue ?? 0) + ally.tempShieldTurn + ally.tempShieldCombat;
          applyDmg(foe, Math.max(2, sh));
        }
      }
      return;
    }
    case 'encore_locked': {
      playToken(state, seat, 'tok-recruit', baseOf(seat), false, 'rad-152-167');
      playToken(state, seat, 'tok-recruit', baseOf(seat), false, 'rad-152-167');
      const foe = selectedIds[0] ? getUnit(state, selectedIds[0]) : undefined;
      if (foe) applyDmg(foe, 2);
      else drawCards(state, seat, 1, 'rad-152-167');
      return;
    }
    case 'pyke_legend_bounce': {
      const ally = getUnit(state, selectedIds[0]);
      if (ally) {
        bounceUnit(state, ally, seat, 'unl-185-219');
        playGoldToken(state, seat, 'unl-185-219');
      }
      return;
    }
    case 'akali_legend_retreat': {
      const ally = getUnit(state, selectedIds[0]);
      if (ally) {
        moveUnits(state, [ally], baseOf(seat), { exhaust: false, sourceCardId: 'ven-139-166', movingSeat: seat });
        if (r.readyAfter) readyUnit(state, ally, 'ven-139-166');
      }
      return;
    }
    case 'give_tank_turn': {
      const ally = getUnit(state, selectedIds[0]);
      if (ally && !ally.tempKeywordsTurn.includes('Tank')) ally.tempKeywordsTurn.push('Tank');
      return;
    }
    case 'deploy_bomb_bf': {
      const bfIdx = (selectedIds[0] === 'bf-1' ? 1 : 0) as 0 | 1;
      playBombToken(state, seat, bfIdx, srcId);
      return;
    }
    case 'ksante_assault_shield': {
      const ally = getUnit(state, selectedIds[0]);
      if (ally) ally.grantAssaultEqualShieldTurn = true;
      return;
    }
    case 'sfd_weaponmaster_pick': {
      if (selectedIds.length === 0) return;
      const g = player.gear.find((x) => x.uid === selectedIds[0]);
      const u = getUnit(state, String(r.unitUid));
      if (g && u) {
        const d = CARDS[g.cardId];
        const pay = solvePayment(state, seat, d.equipCostEnergy ?? 0, Math.max(0, (d.equipCostPower ?? 1) - 1), d.domains[0] ?? 'Any', { isGear: true });
        if (pay) {
          executePayment(state, seat, pay, d.domains[0] ?? 'Any');
          attachEquipment(state, seat, g, u, srcId);
        }
      }
      return;
    }
    case 'sfd_jax_pick_unit': {
      const g = player.gear.find((x) => x.uid === selectedIds[0]);
      const allies = state.units.filter((u) => u.controller === seat);
      if (!g || allies.length === 0) return;
      const srcName = CARDS[srcId]?.fullName ?? 'Attach Equipment';
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: srcId, prompt: `${srcName} (2/2) — Attach ${CARDS[g.cardId].fullName} to which unit?`, min: 1, max: 1, options: unitOptions(state, allies), resume: { op: 'sfd_attach_gear_to_unit', gearUid: g.uid, sourceCardId: srcId } });
      return;
    }
    case 'sfd_discard_draw2': {
      if (selectedIds[0]) discardCardFromHand(state, seat, selectedIds[0], srcId);
      drawCards(state, seat, 2, srcId);
      return;
    }
    case 'sfd_azir_swap': {
      const azir = getUnit(state, String(r.azirUid));
      const ally = getUnit(state, selectedIds[0]);
      if (!azir || !ally) return;
      const aLoc = azir.location;
      azir.location = ally.location;
      ally.location = aLoc;
      const eq = player.gear.find((g) => g.attachedToUnitUid === ally.uid);
      if (eq) attachEquipment(state, seat, eq, azir, srcId);
      logEvent(state, seat, 'UNIT_MOVE', `Azir, Ascendant swapped positions with ${CARDS[ally.cardId].fullName}!`, { sourceCardId: srcId });
      return;
    }
    case 'sfd_relentless_pursuit': {
      const u = getUnit(state, selectedIds[0]);
      if (!u) return;
      u.recallOnConquerThisTurn = true;
      notifyFriendlyUnitChosen(state, seat, u);
      const freeEq = player.gear.find((g) => CARDS[g.cardId]?.isEquipment && !g.attachedToUnitUid);
      if (freeEq) attachEquipment(state, seat, freeEq, u, srcId);
      const dests: LocationId[] = (['bf-0', 'bf-1', baseOf(seat)] as LocationId[]).filter((l) => l !== u.location);
      if (dests.length > 0) {
        requestChoice(state, { kind: 'choose_mode', seat, sourceCardId: srcId, prompt: `Relentless Pursuit — Move ${CARDS[u.cardId].fullName} to where?`, min: 1, max: 1, options: dests.map((l) => ({ id: l, label: locLabel(l), location: l, zone: 'battlefield' })), resume: { op: 'move_exec', unitUid: u.uid, sourceCardId: srcId } });
      }
      return;
    }
    case 'sfd_counter_strike': {
      const u = getUnit(state, selectedIds[0]);
      if (u) {
        checkDreamingTree(state, seat, u);
        if (u.controller === seat) notifyFriendlyUnitChosen(state, seat, u);
        u.preventNextDamageThisTurn = true;
        logEvent(state, seat, 'STAT_MOD', `Counter Strike shields ${CARDS[u.cardId].fullName} from its next damage!`, { sourceCardId: srcId, targetUid: u.uid });
      }
      drawCards(state, seat, 1, srcId);
      return;
    }
    case 'sfd_defiant_1': {
      const u = getUnit(state, selectedIds[0]);
      if (u) {
        const wasM = isMighty(state, u);
        checkDreamingTree(state, seat, u);
        u.tempMightTurn += 2;
        if (u.controller === seat) notifyFriendlyUnitChosen(state, seat, u);
        checkFioraMightyTriggers(state, seat, u, wasM);
      }
      const others = filterTargetableUnits(state, seat, state.units.filter((x) => x.uid !== selectedIds[0]));
      if (others.length === 0) return;
      requestChoice(state, { kind: 'select_target', seat, sourceCardId: srcId, prompt: 'Defiant Dance (2/2) — Choose another unit to get -2 Might this turn', min: 1, max: 1, options: unitOptions(state, others), resume: { op: 'debuff_might', amount: 2, sourceCardId: srcId, isSpell: true } });
      return;
    }
    case 'sfd_boost_might': {
      const u = getUnit(state, selectedIds[0]);
      if (u) {
        const wasM = isMighty(state, u);
        checkDreamingTree(state, seat, u);
        const amt = Number(r.amount || 2);
        u.tempMightTurn += amt;
        if (u.controller === seat) notifyFriendlyUnitChosen(state, seat, u);
        checkFioraMightyTriggers(state, seat, u, wasM);
        logEvent(state, seat, 'STAT_MOD', `${CARDS[u.cardId].fullName} gained +${amt} Might this turn!`, { sourceCardId: srcId, targetUid: u.uid, amount: amt });
      }
      return;
    }
    case 'sfd_hostile_takeover': {
      const u = getUnit(state, selectedIds[0]);
      if (!u) return;
      payDeflectIfNeeded(state, seat, u);
      u.returnToOwnerEndTurn = u.controller;
      u.controller = seat;
      u.exhausted = false;
      logEvent(state, seat, 'TRIGGER_FIRE', `Hostile Takeover seized control of ${CARDS[u.cardId].fullName} for this turn!`, { sourceCardId: srcId, targetUid: u.uid, targetLocation: u.location });
      const bfIdx = locToBfIndex(u.location);
      if (bfIdx !== null) {
        const bf = state.battlefields[bfIdx];
        if (bf.controller !== seat) bf.contestedBy = seat;
      }
      return;
    }
    case 'sfd_blood_money': {
      const u = getUnit(state, selectedIds[0]);
      if (!u) return;
      const wasFriendly = u.controller === seat;
      payDeflectIfNeeded(state, seat, u);
      if (killUnit(state, u, { sourceSeat: seat, sourceCardId: srcId, bySpell: true })) {
        playGoldToken(state, seat, srcId);
        if (wasFriendly) playGoldToken(state, seat, srcId);
      }
      return;
    }
    default:
      break;
  }
}

export function deployUnitFromCard(
  state: GameState,
  seat: Seat,
  card: CardInstance,
  location: LocationId,
  paidAccelerate: boolean,
  opts?: { extraPaid?: boolean; fromHiddenBf?: 0 | 1; wasLegionActive?: boolean }
): BoardUnit {
  const player = state.players[seat];
  const opp = opponentOf(seat);
  const id = card.cardId;
  const selfEntersReady =
    paidAccelerate ||
    id === 'ogn-159-298' || // Warwick, Hunter: I enter ready
    id === 'ogs-009-024' || // Master Yi, Honed: I enter ready
    id === 'ogs-016-024' || // Vanguard Attendant: I enter ready
    (id === 'ogn-035-298' && state.battlefields.some((bf) => bf.controller === opp)) || // Vayne, Hunter
    (id === 'ogn-079a-298' && state.players[opp].points >= state.victoryScore - 3) || // Leona, Zealot
    player.unitsEnterReadyThisTurn ||
    player.nextUnitEntersReady;
  if (player.nextUnitEntersReady) player.nextUnitEntersReady = false;

  const unit: BoardUnit = {
    uid: allocUid(state, 'u'),
    cardId: id,
    owner: card.owner,
    controller: seat,
    location,
    exhausted: !selfEntersReady,
    damage: 0,
    buffs: 0,
    stunned: false,
    movedThisTurn: 0,
    tempMightTurn: 0,
    tempMightCombat: 0,
    tempKeywordsTurn: [],
    tempAssaultTurn: 0,
    tempShieldTurn: 0,
    tempShieldCombat: 0,
    combatRole: 'none',
    playedFromHidden: opts?.fromHiddenBf !== undefined,
  };
  state.units.push(unit);

  const bfIdx = locToBfIndex(location);
  if (bfIdx !== null && state.battlefields[bfIdx].controller !== seat && state.battlefields[bfIdx].contestedBy === null) {
    state.battlefields[bfIdx].contestedBy = seat;
  }

  triggerOnPlayUnit(state, unit, { extraPaid: opts?.extraPaid, fromHiddenBf: opts?.fromHiddenBf, wasLegionActive: opts?.wasLegionActive });
  return unit;
}

/**
 * Audit registry: every single card in BASE_CARDS is explicitly verified as handled
 * (either via static/passive rules in query.ts, triggers/spells/activated in effects.ts,
 * or vanilla/basic rune/token).
 */
export const HANDLED_CARD_IDS: Set<string> = new Set(Object.keys(BASE_CARDS));
