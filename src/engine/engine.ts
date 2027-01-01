// CORE RIFTBOUND 1:1 ENGINE — createGame, legalActions, apply, view, whyNot, trace/replay
import { CARDS } from '../data/cards.ts';
import { DECK_BY_ID } from '../data/decks.ts';
import {
  drainPostCombatCleanupAndFinish,
  openShowdown,
  resolveShowdownClose,
  resumeCombatDamageOrder,
  scoreBattlefield,
} from './combat.ts';
import {
  attachEquipment,
  declareSpellTargetsOnCast,
  deployUnitFromCard,
  doPredict,
  drawCards,
  exhaustUnit,
  filterTargetableUnits,
  gainXp,
  killGear,
  killUnit,
  locLabel,
  logEvent,
  moveUnits,
  notifyEmpower,
  playGoldToken,
  readyUnit,
  recallUnit,
  requestChoice,
  resolveChainEffect,
  resumePendingChoice,
  seatLabel,
  triggerOnAttackDefend,
  triggerOnEndTurn,
  triggerOnPlayGear,
  triggerOnStartBeginning,
  unitOptions,
} from './effects.ts';
import {
  baseOf,
  bfLoc,
  canHideAtBattlefield,
  isBattlefieldLoc,
  isLegionActive,
  locToBfIndex,
  opponentOf,
  queryCardCost,
  queryUnitMight,
  unitsAt,
  validStandardMoveDestinations,
  validUnitDeployLocations,
} from './query.ts';
import { clearRunePool, emptyRunePool, executePayment, solvePayment } from './resources.ts';
import { allocUid, cloneState, randInt, shuffleInPlace } from './rng.ts';
import type {
  Action,
  BoardGear,
  BoardRune,
  CardInstance,
  DeckPreset,
  Domain,
  GameState,
  LocationId,
  MatchConfig,
  PlayerState,
  Seat,
} from './types.ts';

function buildPlayerState(state: GameState, seat: Seat, deck: DeckPreset): PlayerState {
  const chosenCard: CardInstance = {
    uid: allocUid(state, 'c'),
    cardId: deck.chosenChampionId,
    owner: seat,
    controller: seat,
  };
  const mainDeck: CardInstance[] = [];
  for (const [cardId, qty] of Object.entries(deck.cards)) {
    for (let i = 0; i < qty; i++) {
      mainDeck.push({
        uid: allocUid(state, 'c'),
        cardId,
        owner: seat,
        controller: seat,
      });
    }
  }
  shuffleInPlace(state, mainDeck);

  const runeDeck: BoardRune[] = [];
  for (const [runeId, qty] of Object.entries(deck.runes)) {
    const def = CARDS[runeId];
    const domain = (def.domains[0] ?? 'Fury') as Domain;
    for (let i = 0; i < qty; i++) {
      runeDeck.push({
        uid: allocUid(state, 'r'),
        cardId: runeId,
        domain,
        exhausted: false,
      });
    }
  }
  shuffleInPlace(state, runeDeck);

  return {
    seat,
    deckId: deck.id,
    deckName: deck.name,
    legendCardId: deck.legendId,
    legendExhausted: false,
    chosenChampionCardId: deck.chosenChampionId,
    championZone: chosenCard,
    mainDeck,
    runeDeck,
    hand: [],
    trash: [],
    banishment: [],
    runes: [],
    gear: [],
    runePool: emptyRunePool(),
    points: 0,
    cardsPlayedThisTurn: 0,
    discardedThisTurn: false,
    enemyUnitDiedThisTurn: false,
    friendlyUnitDiedDrawUsed: false,
    unitsEnterReadyThisTurn: false,
    nextUnitEntersReady: false,
    nextSpellBonusDamage: 0,
    nextSpellCostReduction: 0,
    buffBonusMightThisTurn: 0,
    preventSpellDamageThisTurn: false,
    opponentsLockedThisTurn: false,
    freeHideThisTurn: false,
    firstBeginningDone: false,
    dreamingTreeDrawUsed: false,
    delayedEndReadyRunes: 0,
    extraTurnsQueued: 0,
    mulliganDone: false,
  };
}

export function createGame(config: MatchConfig): GameState {
  const d0 = config.p0Custom ?? DECK_BY_ID[config.p0DeckId];
  const d1 = config.p1Custom ?? DECK_BY_ID[config.p1DeckId];
  if (!d0) throw new Error(`Unknown deck id: ${config.p0DeckId}`);
  if (!d1) throw new Error(`Unknown deck id: ${config.p1DeckId}`);

  const state: GameState = {
    version: 1,
    seed: config.seed >>> 0,
    rngState: (config.seed || 1) >>> 0,
    turn: 1,
    turnPlayer: 0,
    firstPlayer: 0,
    phase: 'MULLIGAN',
    victoryScore: 8,
    imperialDecreeActive: false,
    players: [null as unknown as PlayerState, null as unknown as PlayerState],
    units: [],
    battlefields: [
      { index: 0, cardId: '', controller: null, contestedBy: null, scoredByThisTurn: [false, false], showdownStaged: false, combatStaged: false, hiddenCards: [] },
      { index: 1, cardId: '', controller: null, contestedBy: null, scoredByThisTurn: [false, false], showdownStaged: false, combatStaged: false, hiddenCards: [] },
    ],
    chain: [],
    chainPriority: null,
    chainPasses: 0,
    showdown: null,
    pendingChoice: null,
    pendingQueue: [],
    winner: null,
    winReason: null,
    nextUid: 1,
    log: [],
    actionHistory: [],
    meta: { ...config },
  };

  state.players[0] = buildPlayerState(state, 0, d0);
  state.players[1] = buildPlayerState(state, 1, d1);

  // Core Rules 487.5: Randomly select 1 of each player's 3 Battlefields (2 active Battlefields)
  const bf0 = config.fixedBattlefields?.[0] ?? d0.battlefields[randInt(state, d0.battlefields.length)];
  const bf1 = config.fixedBattlefields?.[1] ?? d1.battlefields[randInt(state, d1.battlefields.length)];
  state.battlefields[0].cardId = bf0;
  state.battlefields[1].cardId = bf1;

  // Aspirant's Climb (`ogn-276-298`): Increase points needed to win by 1
  for (const bf of state.battlefields) {
    if (bf.cardId === 'ogn-276-298') state.victoryScore += 1;
  }

  // First player (Core Rules 115)
  const first: Seat = config.firstPlayer !== undefined ? config.firstPlayer : (randInt(state, 2) as Seat);
  state.firstPlayer = first;
  state.turnPlayer = first;

  // Core Rules 116: Each player draws 4 opening cards
  for (const seat of [0, 1] as Seat[]) {
    for (let i = 0; i < 4; i++) {
      const c = state.players[seat].mainDeck.shift();
      if (c) state.players[seat].hand.push(c);
    }
  }

  logEvent(
    state,
    first,
    'GAME_START',
    `Match started: ${d0.name} vs ${d1.name} • Battlefields: ${CARDS[bf0].fullName} & ${CARDS[bf1].fullName} • First to ${state.victoryScore} pts • ${seatLabel(first)} goes first.`,
    { amount: state.victoryScore }
  );

  if (config.skipMulligan) {
    state.players[0].mulliganDone = true;
    state.players[1].mulliganDone = true;
    beginTurn(state, first);
  } else {
    promptNextMulligan(state);
  }

  return state;
}

function promptNextMulligan(state: GameState): void {
  const order: Seat[] = [state.firstPlayer, opponentOf(state.firstPlayer)];
  for (const s of order) {
    if (!state.players[s].mulliganDone) {
      const hand = state.players[s].hand;
      const isFirst = s === state.firstPlayer;
      state.pendingChoice = {
        id: allocUid(state, 'ch'),
        kind: 'mulligan',
        seat: s,
        sourceCardId: state.players[s].legendCardId,
        prompt: 'Opening Mulligan — Select up to 2 cards to set aside, draw replacements, then recycle them',
        detail: isFirst
          ? 'You are GOING FIRST (2 Runes on Turn 1). Confirm with 0 cards to keep your opening 4.'
          : 'You are GOING SECOND (3 Runes on Turn 1). Confirm with 0 cards to keep your opening 4.',
        min: 0,
        max: Math.min(2, hand.length),
        options: hand.map((c) => ({
          id: c.uid,
          label: CARDS[c.cardId].fullName,
          cardId: c.cardId,
          uid: c.uid,
          zone: 'hand',
          seat: s,
        })),
        resume: { op: 'mulligan' },
      };
      return;
    }
  }
  state.pendingChoice = null;
  beginTurn(state, state.firstPlayer);
}

/**
 * Core Rules 315: Awaken -> Beginning (Temporary kills, Start triggers, Hold scoring) -> Channel (2 Runes; 3 on P2 T1) -> Draw (1 card) -> Main Phase (empty Rune Pools).
 */
function beginTurn(state: GameState, seat: Seat): void {
  if (state.winner !== null) return;
  state.turnPlayer = seat;
  const player = state.players[seat];

  // Reset per-turn flags for both seats
  for (const p of state.players) {
    p.cardsPlayedThisTurn = 0;
    p.discardedThisTurn = false;
    p.enemyUnitDiedThisTurn = false;
    p.friendlyUnitDiedDrawUsed = false;
    p.unitsEnterReadyThisTurn = false;
    p.nextUnitEntersReady = false;
    p.nextSpellBonusDamage = 0;
    p.nextSpellCostReduction = 0;
    p.buffBonusMightThisTurn = 0;
    p.preventSpellDamageThisTurn = false;
    p.opponentsLockedThisTurn = false;
    p.freeHideThisTurn = false;
    p.dreamingTreeDrawUsed = false;
    p.playedEquipmentThisTurn = false;
    p.playedNonTokenGearThisTurn = false;
    p.enemyTargetsChosenThisTurn = 0;
    p.powerSpentThisTurn = 0;
    p.dravenAudaciousScoredTurn = false;
    p.lucianConquerReadiedTurn = false;
    p.azirSwappedThisTurn = false;
    p.spellsLockedThisTurn = false;
    p.spent4OnSpellThisTurn = false;
    p.nextUnitDiscountEnergy = 0;
    p.nextUnitDiscountPower = 0;
    p.nextUnitDiesEot = false;
    p.nextUnitAnyBfAndBuff = false;
    p.nextUnitHasAccelerate = false;
    p.evelynnHiddenDrawUsed = false;
    p.oriannaDiscountUsed = false;
    p.blackRoseUsed = false;
  }
  state.imperialDecreeActive = false;
  for (const bf of state.battlefields) {
    bf.scoredByThisTurn = [false, false];
  }
  for (const u of state.units) {
    u.movedThisTurn = 0;
    u.firstMoveTriggerUsed = false;
    u.usedModesThisTurn = [];
  }

  logEvent(state, seat, 'TURN_START', `Turn ${state.turn} — ${seat === 0 ? 'Your' : "Opponent's"} Turn.`);

  // 1. AWAKEN PHASE (Core Rules 315.1)
  state.phase = 'AWAKEN';
  player.legendExhausted = false;
  for (const r of player.runes) r.exhausted = false;
  for (const g of player.gear) {
    g.exhausted = false;
    g.playedThisTurn = false;
  }
  for (const u of state.units) {
    if (u.controller === seat) readyUnit(state, u, undefined, true);
  }
  // Core Rules 315.1: Drain Awaken triggers BEFORE Beginning/Hold/Channel/Draw!
  drainQueuedTriggersOntoChain(state);
  if (state.pendingChoice || state.chain.length > 0) {
    state.phaseResume = 'after_awaken';
    return;
  }
  continueAfterAwaken(state);
}

function continueAfterAwaken(state: GameState): void {
  if (state.winner !== null) return;
  state.phaseResume = null;
  const seat = state.turnPlayer;

  // 2. BEGINNING PHASE (Core Rules 315.2)
  state.phase = 'BEGINNING';
  triggerOnStartBeginning(state, seat);
  drainQueuedTriggersOntoChain(state);
  if (state.pendingChoice || state.chain.length > 0) {
    state.phaseResume = 'after_beginning';
    return;
  }
  continueAfterBeginning(state);
}

function continueAfterBeginning(state: GameState): void {
  if (state.winner !== null) return;
  state.phaseResume = null;
  const seat = state.turnPlayer;
  const player = state.players[seat];

  // Core Rules 816.1.b + 323.5: Run Cleanup after Temporary kills so empty Battlefields lose control BEFORE Hold Scoring!
  stripEmptyBattlefieldControl(state);
  if (checkVictory(state)) return;

  // Hold Scoring Step (Core Rules 315.2.b)
  for (const bf of state.battlefields) {
    if (bf.controller === seat) {
      scoreBattlefield(state, seat, bf.index, 'hold');
      if (checkVictory(state)) return;
    }
  }

  // 3. CHANNEL PHASE (Core Rules 315.3 & 487.7: P2 channels 3 Runes on their first turn!)
  state.phase = 'CHANNEL';
  const isP2FirstTurn = seat !== state.firstPlayer && state.turn === 2;
  const toChannel = isP2FirstTurn ? 3 : 2;
  for (let i = 0; i < toChannel; i++) {
    const rune = player.runeDeck.shift();
    if (!rune) break;
    rune.exhausted = false;
    player.runes.push(rune);
  }
  logEvent(
    state,
    seat,
    'RUNE_CHANNEL',
    `${seatLabel(seat)} channeled ${toChannel} Rune${toChannel > 1 ? 's' : ''}${isP2FirstTurn ? ' (2nd-player Turn 1 bonus!)' : ''}.`,
    { amount: toChannel }
  );

  // 4. DRAW PHASE (Core Rules 315.4)
  state.phase = 'DRAW';
  // Draw 1 (handles Burn Out automatically)
  if (player.mainDeck.length === 0) {
    const opp = opponentOf(seat);
    if (player.trash.length > 0) {
      player.mainDeck.push(...player.trash.splice(0, player.trash.length));
      shuffleInPlace(state, player.mainDeck);
    }
    state.players[opp].points += 1;
    logEvent(state, seat, 'BURN_OUT', `${seatLabel(seat)} burned out on draw! ${seatLabel(opp)} gains 1 point.`, { targetSeat: opp, amount: 1 });
    if (checkVictory(state)) return;
  }
  const drawn = player.mainDeck.shift();
  if (drawn) {
    player.hand.push(drawn);
    logEvent(state, seat, 'DRAW', `${seatLabel(seat)} drew 1 card.`, { amount: 1 });
  }

  // 5. MAIN PHASE (Core Rules 316)
  state.phase = 'MAIN';
  clearRunePool(state.players[0].runePool);
  clearRunePool(state.players[1].runePool);
  // Reset per-turn Battlefield / Legend trackers
  player.piltovanForgeUsed = false;
  player.huntersCircleUsed = false;
  player.rakelstakeUsed = false;
  player.nextSpellFreeRepeat = false;
  // Lady of Clockwork (`rad-145-167`): At start of Main Phase, may pay 1E to animate a friendly Gear
  if (player.legendCardId === 'rad-145-167' && player.gear.length > 0 && solvePayment(state, seat, 1, 0, 'Any')) {
    state.pendingQueue.push({
      controller: seat,
      sourceUid: `legend-${seat}`,
      sourceCardId: 'rad-145-167',
      effectId: 'trig-lady-of-clockwork',
      label: 'Lady of Clockwork — Animate Friendly Gear',
    });
  }
  runCleanupAndDrain(state);
}

/**
 * Core Rules 317: Ending Phase — drain end triggers BEFORE healing units, expiring turn effects & passing the turn!
 */
function endTurn(state: GameState): void {
  const seat = state.turnPlayer;
  state.phase = 'ENDING';
  triggerOnEndTurn(state, seat);
  drainQueuedTriggersOntoChain(state);
  if (state.pendingChoice || state.chain.length > 0) {
    state.phaseResume = 'after_ending';
    return;
  }
  continueAfterEnding(state);
}

function continueAfterEnding(state: GameState): void {
  if (state.winner !== null) return;
  state.phaseResume = null;
  const seat = state.turnPlayer;

  // Ending Special Cleanup (Core Rules 317.2)
  for (const u of state.units) {
    u.damage = 0;
    u.stunned = false;
    u.tempMightTurn = 0;
    u.tempMightCombat = 0;
    u.tempKeywordsTurn = [];
    u.tempAssaultTurn = 0;
    u.tempDeflectTurn = 0;
    u.tempShieldTurn = 0;
    u.tempShieldCombat = 0;
    u.killOnDamageThisTurn = false;
    u.saveFromDeathThisTurn = false;
    u.preventNextDamageThisTurn = false;
    u.recallOnConquerThisTurn = false;
    u.grantAssaultEqualShieldTurn = false;
    if (u.returnToOwnerEndTurn !== null && u.returnToOwnerEndTurn !== undefined) {
      u.controller = u.returnToOwnerEndTurn;
      u.returnToOwnerEndTurn = null;
      recallUnit(state, u, 'Hostile Takeover ended');
    }
    u.combatRole = 'none';
  }
  clearRunePool(state.players[0].runePool);
  clearRunePool(state.players[1].runePool);

  if (checkVictory(state)) return;

  // Check queued Extra Turn (Time Warp)
  if (state.players[seat].extraTurnsQueued > 0) {
    state.players[seat].extraTurnsQueued -= 1;
    state.turn += 1;
    beginTurn(state, seat);
  } else {
    state.turn += 1;
    beginTurn(state, opponentOf(seat));
  }
}

export function checkVictory(state: GameState): boolean {
  if (state.winner !== null) return true;
  const p0 = state.players[0].points;
  const p1 = state.players[1].points;
  if (p0 >= state.victoryScore && p0 > p1) {
    state.winner = 0;
    state.winReason = `Reached ${p0}/${state.victoryScore} Victory Points`;
    state.phase = 'GAME_OVER';
    logEvent(state, 0, 'GAME_OVER', `Victory! You reached ${p0}/${state.victoryScore} points!`);
    return true;
  }
  if (p1 >= state.victoryScore && p1 > p0) {
    state.winner = 1;
    state.winReason = `Opponent reached ${p1}/${state.victoryScore} Victory Points`;
    state.phase = 'GAME_OVER';
    logEvent(state, 1, 'GAME_OVER', `Defeat — Opponent reached ${p1}/${state.victoryScore} points.`);
    return true;
  }
  return false;
}

/**
 * Core Rules 323.5 & 323.6.a: Lose control of empty Battlefields and discard orphaned Hidden cards.
 */
function stripEmptyBattlefieldControl(state: GameState): boolean {
  let changed = false;
  if (state.chain.length === 0) {
    for (const bf of state.battlefields) {
      const ongoingHere = state.showdown && state.showdown.battlefieldIndex === bf.index;
      if (!ongoingHere && bf.controller !== null && unitsAt(state, bfLoc(bf.index), bf.controller).length === 0) {
        bf.controller = null;
        for (let i = bf.hiddenCards.length - 1; i >= 0; i--) {
          const [rem] = bf.hiddenCards.splice(i, 1);
          state.players[rem.owner].trash.push({
            uid: allocUid(state, 'c'),
            cardId: rem.cardId,
            owner: rem.owner,
            controller: rem.owner,
          });
        }
        changed = true;
      }
    }
  }
  return changed;
}

/**
 * Core Rules 318–323: Cleanup & Trigger Queue Drain Loop.
 */
export function runCleanupAndDrain(state: GameState): void {
  let guard = 0;
  while (guard++ < 40) {
    if (checkVictory(state)) return;
    if (state.pendingChoice) return;

    let changed = false;

    // 2. Combat Role Sync (Core Rules 323.2.a–c): units entering or leaving active Combat sync attacker/defender role
    if (state.showdown?.isCombat) {
      const combatLoc = bfLoc(state.showdown.battlefieldIndex);
      for (const u of state.units) {
        const expected =
          u.location === combatLoc
            ? u.controller === state.showdown.attacker
              ? 'attacker'
              : 'defender'
            : 'none';
        if (u.combatRole !== expected) {
          u.combatRole = expected;
          changed = true;
        }
      }
    }

    // 3a. Kill units with lethal damage marked on them (Core Rules 323.4)
    const lethal = state.units.filter((u) => u.damage > 0 && u.damage >= queryUnitMight(state, u));
    if (lethal.length > 0) {
      for (const u of lethal) {
        killUnit(state, u);
      }
      changed = true;
      continue;
    }

    // 4. Lose control of uncontrolled Battlefields with no friendly units during Open State without Showdown
    if (stripEmptyBattlefieldControl(state)) {
      changed = true;
    }

    // Drain queued triggers onto the Chain (Core Rules 327–340: triggers use the Chain so Reactions can respond!)
    if (state.pendingQueue.length > 0 && state.chain.length === 0) {
      drainQueuedTriggersOntoChain(state);
      changed = true;
      if (state.pendingChoice || state.chain.length > 0) return;
      continue;
    }

    // Resume suspended Awaken / Beginning / Ending phase once triggers & Chain finish!
    if (state.chain.length === 0 && state.pendingQueue.length === 0 && !state.pendingChoice && state.phaseResume) {
      const resumePhase = state.phaseResume;
      if (resumePhase === 'after_awaken') continueAfterAwaken(state);
      else if (resumePhase === 'after_beginning') continueAfterBeginning(state);
      else if (resumePhase === 'after_ending') continueAfterEnding(state);
      return;
    }

    // 6-10. Stage & open Showdowns / Combats in Neutral Open State (Core Rules 323.7–323.13)
    if (state.chain.length === 0 && !state.showdown && state.phase === 'MAIN') {
      // Check if any battlefield has Contested status or opposing units
      for (const bf of state.battlefields) {
        const loc = bfLoc(bf.index);
        const u0 = unitsAt(state, loc, 0);
        const u1 = unitsAt(state, loc, 1);
        if (u0.length > 0 && u1.length > 0) {
          if (bf.contestedBy === null) bf.contestedBy = state.turnPlayer;
          openShowdown(state, bf.index);
          changed = true;
          break;
        }
        if (bf.contestedBy !== null && unitsAt(state, loc, bf.contestedBy).length > 0) {
          openShowdown(state, bf.index);
          changed = true;
          break;
        }
        // Clear stale contested flag
        if (bf.contestedBy !== null && unitsAt(state, loc, bf.contestedBy).length === 0) {
          bf.contestedBy = null;
        }
      }
      if (changed) continue;
    }

    // Upgrade Non-Combat Showdown to Combat Showdown if opposing units appeared (Core Rules 323.13)
    if (state.showdown && !state.showdown.isCombat) {
      const bfIdx = state.showdown.battlefieldIndex;
      const loc = bfLoc(bfIdx);
      const u0 = unitsAt(state, loc, 0);
      const u1 = unitsAt(state, loc, 1);
      if (u0.length > 0 && u1.length > 0) {
        state.showdown.isCombat = true;
        for (const u of unitsAt(state, loc, state.showdown.attacker)) u.combatRole = 'attacker';
        for (const u of unitsAt(state, loc, state.showdown.defender)) u.combatRole = 'defender';
        logEvent(state, state.showdown.attacker, 'COMBAT_OPEN', `Showdown escalated into COMBAT at ${CARDS[state.battlefields[bfIdx].cardId].fullName}!`, { battlefieldIndex: bfIdx });
        triggerOnAttackDefend(state, bfIdx, state.showdown.attacker, state.showdown.defender);
        changed = true;
        continue;
      }
    }

    if (!changed) break;
  }
}

/**
 * Determine which seat currently has Priority to act.
 */
export function activeSeat(state: GameState): Seat {
  if (state.pendingChoice) return state.pendingChoice.seat;
  if (state.chain.length > 0 && state.chainPriority !== null) return state.chainPriority;
  if (state.showdown) return state.showdown.priority;
  return state.turnPlayer;
}

function canPlayCardNow(state: GameState, seat: Seat, cardId: string, fromHidden = false): boolean {
  const def = CARDS[cardId];
  if (!def) return false;
  const opp = opponentOf(seat);
  if (state.players[opp].opponentsLockedThisTurn) return false;

  if (def.cardType === 'Spell' && state.players[seat].spellsLockedThisTurn) return false;

  const isClosed = state.chain.length > 0;
  const isShowdown = state.showdown !== null;

  if (fromHidden) {
    // Hidden cards gain Reaction on the turn after they are hidden (Core Rules 811.6)
    return true;
  }

  const hasJaxQuickDraw = Boolean(
    def.isEquipment && state.units.some((u) => u.controller === seat && u.cardId === 'sfd-054-221')
  );
  const isQuickDraw = def.keywords.includes('Quick-Draw') || hasJaxQuickDraw;
  const isAmbush = def.keywords.includes('Ambush') && validUnitDeployLocations(state, seat, cardId).length > 0;
  const isJarvanDeployAction = Boolean(
    def.isDeploy && state.units.some((u) => u.controller === seat && u.cardId === 'rad-091-167')
  );

  if (isClosed) {
    return def.keywords.includes('Reaction') || isQuickDraw || isAmbush;
  }
  if (isShowdown) {
    return def.keywords.includes('Action') || def.keywords.includes('Reaction') || isQuickDraw || isAmbush || isJarvanDeployAction;
  }
  // Neutral Open: Turn Player only
  return seat === state.turnPlayer && state.phase === 'MAIN';
}

function canSpellHaveTargets(
  state: GameState,
  seat: Seat,
  cardId: string,
  fromHiddenBf?: 0 | 1,
  baseCost?: { energy: number; power: number; powerDomain: Domain | 'Any'; powerDomains?: Domain[]; isSpell?: boolean }
): boolean {
  const opp = opponentOf(seat);
  const bfUnits = state.units.filter((u) => isBattlefieldLoc(u.location) && (fromHiddenBf === undefined || u.location === bfLoc(fromHiddenBf)));
  const allUnits = fromHiddenBf !== undefined ? bfUnits : state.units;
  const targetableBf = filterTargetableUnits(state, seat, bfUnits, fromHiddenBf, baseCost);
  const targetableAll = filterTargetableUnits(state, seat, allUnits, fromHiddenBf, baseCost);

  switch (cardId) {
    case 'ogn-045-298': // Defy
      return state.chain.some((ci) => ci.kind === 'spell' && !ci.countered && CARDS[ci.sourceCardId].energy <= 4 && CARDS[ci.sourceCardId].power <= 1);
    case 'ogn-064-298': // Wind Wall
      return state.chain.some((ci) => ci.kind === 'spell' && !ci.countered);
    case 'ogn-005-298':
    case 'ogn-009-298':
    case 'ogn-014-298':
    case 'ogn-024-298':
    case 'ogn-085-298':
    case 'ogn-172-298':
    case 'ogn-213-298':
      return targetableBf.length > 0;
    case 'ogn-008-298': // Get Excited!
      return targetableBf.length > 0 && state.players[seat].hand.length >= 2;
    case 'ogn-169-298': // Gust
      return targetableBf.some((u) => queryUnitMight(state, u) <= 3);
    case 'ogn-168-298': // Fight or Flight
      return targetableBf.some((u) => state.battlefields[locToBfIndex(u.location)!].cardId !== 'ogn-295-298');
    case 'ogn-127-298': // Cannon Barrage
      return Boolean(state.showdown?.isCombat && unitsAt(state, bfLoc(state.showdown.battlefieldIndex), opp).length > 0);
    case 'ogn-128-298': // Challenge
      return allUnits.some((u) => u.controller === seat) && targetableAll.some((u) => u.controller === opp);
    case 'ogn-043-298':
    case 'ogn-258-298':
      return targetableAll.some((u) => u.controller === opp);
    case 'ogn-206-298': // Back to Back: strictly requires TWO friendly units (Core Rules 355.8)
      return allUnits.filter((u) => u.controller === seat).length >= 2;
    case 'ogn-046-298':
    case 'ogn-053-298':
    case 'ogn-104-298':
    case 'ogn-173-298':
    case 'ogn-260-298':
      return allUnits.some((u) => u.controller === seat);
    case 'ogn-004-298':
    case 'ogn-029-298':
    case 'ogn-050-298':
    case 'ogn-057-298':
    case 'ogn-058-298':
    case 'ogn-093-298':
    case 'ogn-095-298':
    case 'ogn-105-298':
    case 'ogn-146-298':
    case 'ogn-154-298':
    case 'ogn-207-298':
    case 'ogn-229-298':
    case 'ogn-248-298':
    case 'ogn-252-298':
    case 'ogn-254-298':
      return targetableAll.length > 0;
    case 'ogn-220-298': // Facebreaker
      return ([0, 1] as const).some((i) => (fromHiddenBf === undefined || fromHiddenBf === i) && unitsAt(state, bfLoc(i), seat).length > 0 && filterTargetableUnits(state, seat, unitsAt(state, bfLoc(i), opp)).length > 0);
    case 'ogn-250-298': // Stormbringer
    case 'ogn-270-298': // Showstopper
      return state.units.some((u) => u.controller === seat && u.location === baseOf(seat));
    case 'ogn-256-298': // Fox-Fire
      return targetableBf.some((u) => queryUnitMight(state, u) <= 4);
    case 'ogn-262-298': // Zenith Blade
      return targetableBf.some((u) => u.controller === opp);
    case 'ogn-268-298': // Bullet Time
      return state.players[seat].runes.length > 0 && state.units.some((u) => u.controller === opp && isBattlefieldLoc(u.location));
    // Proving Grounds (OGS) Spells
    case 'ogs-002-024': // Firestorm
      return state.units.some((u) => u.controller === opp && isBattlefieldLoc(u.location));
    case 'ogs-003-024': // Incinerate
    case 'ogs-012-024': // Blast of Power
      return targetableBf.length > 0;
    case 'ogs-008-024': // Gentlemen's Duel
      return allUnits.some((u) => u.controller === seat) && targetableAll.some((u) => u.controller === opp);
    // Sets 3-5 Counterspells & Targeted Spells
    case 'unl-190-219': // Lilting Lullaby
      return state.chain.some((ci) => ci.kind === 'spell' && !ci.countered);
    case 'ven-152-166': // Rebuttal
      return state.chain.some((ci) => ci.kind === 'spell' && !ci.countered && (CARDS[ci.sourceCardId]?.energy ?? 99) <= 4);
    case 'unl-186-219': // Death from Below
    case 'unl-204-219': // Keeper's Verdict
    case 'ven-146-166': // Siphoning Strike
      return targetableBf.some((u) => u.controller === opp);
    case 'unl-192-219': // Alpha Strike
      return allUnits.some((u) => u.controller === seat) && targetableBf.some((u) => u.controller === opp);
    case 'unl-184-219': // Thrill of the Hunt
    case 'ven-142-166': // Dominus
    case 'rad-140-167': // Chronobreak
    case 'rad-148-167': // Ntofo Strikes
      return allUnits.some((u) => u.controller === seat);
    case 'unl-198-219': // Moonfall: must have units at a Battlefield!
      return state.battlefields.some((bf) => unitsAt(state, bfLoc(bf.index), seat).length > 0);
    case 'ven-148-166': // Shadow Dash: must have units at a Battlefield AND a targetable enemy unit outside it!
      return state.battlefields.some(
        (bf) =>
          unitsAt(state, bfLoc(bf.index), seat).length > 0 &&
          filterTargetableUnits(state, seat, state.units.filter((u) => u.controller === opp && u.location !== bfLoc(bf.index))).length > 0
      );
    case 'rad-144-167': // Realm of Death: requires a friendly unit and an enemy unit
      return allUnits.some((u) => u.controller === seat) && targetableAll.some((u) => u.controller === opp);
    case 'ven-154-166': { // Public Execution
      const maxM = allUnits.filter((u) => u.controller === seat).reduce((m, u) => Math.max(m, queryUnitMight(state, u)), 0);
      return targetableAll.some((u) => u.controller === opp && queryUnitMight(state, u) < maxM);
    }
    case 'ogs-011-024': // Flash
      return state.units.some((u) => u.controller === seat && isBattlefieldLoc(u.location) && state.battlefields[locToBfIndex(u.location)!].cardId !== 'ogn-295-298');
    case 'ogs-020-024': // Highlander, Yi
    case 'ogs-024-024': // Decisive Strike, Garen
      return allUnits.some((u) => u.controller === seat);
    case 'ogs-022-024': // Final Spark, Lux
      return targetableAll.length > 0;
    // Spiritforged (SFD) Spells
    case 'sfd-182-221': // Danger Zone
      return state.units.some((u) => u.controller === seat && CARDS[u.cardId].tags.includes('Mech'));
    case 'sfd-184-221': // Relentless Pursuit
    case 'sfd-204-221': // On the Hunt
      return allUnits.some((u) => u.controller === seat);
    case 'sfd-194-221': // Counter Strike
    case 'sfd-196-221': // Defiant Dance
    case 'sfd-003-221': // Blood Rush
    case 'sfd-097-221': // Punch First
      return targetableAll.length > 0;
    case 'sfd-200-221': // Arcane Shift
    case 'sfd-202-221': // Hostile Takeover
      return targetableBf.some((u) => u.controller === opp);
    case 'sfd-206-221': // Riposte
      return state.chain.some((ci) => ci.kind === 'spell' && !ci.countered) && allUnits.some((u) => u.controller === seat);
    case 'sfd-162-221': // Blood Money
      return targetableBf.some((u) => queryUnitMight(state, u) <= 2);
    case 'sfd-106-221': // Show of Strength
      return state.units.some((u) => u.controller === seat && queryUnitMight(state, u) >= 5);
    default:
      return true;
  }
}

/**
 * Enumerate ALL legal actions for the currently active seat.
 * Every UI drag, click, button, and AI move derives 100% from this single function (Rule 8 & 31).
 */
export function legalActions(state: GameState): Action[] {
  if (state.winner !== null || state.phase === 'GAME_OVER') return [];

  // 1. Pending Choice (Mulligan / Target / Mode / Damage Order)
  if (state.pendingChoice) {
    const ch = state.pendingChoice;
    if (ch.kind === 'mulligan') {
      const actions: Action[] = [{ type: 'MULLIGAN_SUBMIT', cardUids: [] }];
      for (let i = 0; i < ch.options.length; i++) {
        actions.push({ type: 'MULLIGAN_SUBMIT', cardUids: [ch.options[i].id] });
        for (let j = i + 1; j < ch.options.length; j++) {
          actions.push({ type: 'MULLIGAN_SUBMIT', cardUids: [ch.options[i].id, ch.options[j].id] });
        }
      }
      return actions;
    }

    const actions: Action[] = [];
    if (ch.min === 0) {
      actions.push({ type: 'CHOOSE', choiceId: ch.id, selectedIds: [] });
    }
    if (ch.max >= 1) {
      for (const opt of ch.options) {
        if (ch.min <= 1) actions.push({ type: 'CHOOSE', choiceId: ch.id, selectedIds: [opt.id] });
      }
    }
    if (ch.max >= 2) {
      for (let i = 0; i < ch.options.length; i++) {
        for (let j = i + 1; j < ch.options.length; j++) {
          actions.push({ type: 'CHOOSE', choiceId: ch.id, selectedIds: [ch.options[i].id, ch.options[j].id] });
        }
      }
    }
    if (ch.max >= 3 && ch.options.length >= 3) {
      const lim = Math.min(ch.options.length, 6);
      for (let i = 0; i < lim; i++) {
        for (let j = i + 1; j < lim; j++) {
          for (let k = j + 1; k < lim; k++) {
            actions.push({ type: 'CHOOSE', choiceId: ch.id, selectedIds: [ch.options[i].id, ch.options[j].id, ch.options[k].id] });
          }
        }
      }
    }
    if (ch.max >= 4 && ch.options.length >= 4) {
      actions.push({ type: 'CHOOSE', choiceId: ch.id, selectedIds: ch.options.slice(0, 4).map((o) => o.id) });
    }
    if (actions.length === 0) {
      actions.push({ type: 'CHOOSE', choiceId: ch.id, selectedIds: ch.options.slice(0, ch.min).map((o) => o.id) });
    }
    return actions;
  }

  const seat = activeSeat(state);
  const player = state.players[seat];
  const actions: Action[] = [];
  const isClosed = state.chain.length > 0;
  const isShowdown = state.showdown !== null;
  const isNeutralOpen = !isClosed && !isShowdown && state.phase === 'MAIN' && seat === state.turnPlayer;

  // 2. Play Cards from Hand & Champion Zone
  const playSources: Array<{ zone: 'hand' | 'champion'; card: CardInstance }> = player.hand.map((c) => ({ zone: 'hand', card: c }));
  if (player.championZone) {
    playSources.push({ zone: 'champion', card: player.championZone });
  }

  for (const { zone, card } of playSources) {
    const def = CARDS[card.cardId];
    if (!def) continue;
    if (!canPlayCardNow(state, seat, card.cardId, false)) continue;

    // Cruel Patron / Ekko, Ingenious additional cost check: must control a friendly unit
    if ((card.cardId === 'ogn-208-298' || card.cardId === 'rad-061-167') && !state.units.some((u) => u.controller === seat)) continue;

    if (def.cardType === 'Unit') {
      const locs = validUnitDeployLocations(state, seat, card.cardId);
      const hasRekSaiAcc = zone !== 'hand' && state.units.some((u) => u.controller === seat && u.cardId === 'sfd-029-221');
      for (const loc of locs) {
        const baseCost = queryCardCost(state, seat, card.cardId, { location: loc, sourceZone: zone });
        if (solvePayment(state, seat, baseCost.energy, baseCost.power, baseCost.powerDomain)) {
          actions.push({ type: 'PLAY_CARD', sourceZone: zone, cardUid: card.uid, location: loc, accelerate: false });
        }
        // Accelerate option (native, Rek'Sai Breacher from non-hand, or Firelights' Hideout)
        if (def.keywords.includes('Accelerate') || hasRekSaiAcc || player.nextUnitHasAccelerate) {
          const accCost = queryCardCost(state, seat, card.cardId, { accelerate: true, location: loc, sourceZone: zone });
          const effAccE = !def.keywords.includes('Accelerate') && !hasRekSaiAcc && player.nextUnitHasAccelerate ? accCost.energy + 1 : accCost.energy;
          const effAccP = !def.keywords.includes('Accelerate') && !hasRekSaiAcc && player.nextUnitHasAccelerate ? accCost.power + 1 : accCost.power;
          if (solvePayment(state, seat, effAccE, effAccP, accCost.powerDomain)) {
            actions.push({ type: 'PLAY_CARD', sourceZone: zone, cardUid: card.uid, location: loc, accelerate: true });
          }
        }
        // Clockwork Keeper / Pyke, Dockside Butcher optional extra +1 Power
        if (card.cardId === 'ogn-044-298' || card.cardId === 'unl-028a-219') {
          const exCost = queryCardCost(state, seat, card.cardId, { extraCost: true, location: loc, sourceZone: zone });
          if (solvePayment(state, seat, exCost.energy, exCost.power, exCost.powerDomain)) {
            actions.push({ type: 'PLAY_CARD', sourceZone: zone, cardUid: card.uid, location: loc, extraCost: true });
          }
        }
        // Poppy, Defender of the Meek (`unl-178-219`): spend 3 XP -> -3E
        if (card.cardId === 'unl-178-219' && (player.xp || 0) >= 3) {
          const exCost = queryCardCost(state, seat, card.cardId, { extraCost: true, location: loc, sourceZone: zone });
          if (solvePayment(state, seat, exCost.energy, exCost.power, exCost.powerDomain)) {
            actions.push({ type: 'PLAY_CARD', sourceZone: zone, cardUid: card.uid, location: loc, extraCost: true });
          }
        }
      }
    } else if (def.cardType === 'Gear') {
      if (def.isDeploy) {
        for (const loc of ['bf-0', 'bf-1'] as LocationId[]) {
          const baseCost = queryCardCost(state, seat, card.cardId, { location: loc, sourceZone: zone });
          if (solvePayment(state, seat, baseCost.energy, baseCost.power, baseCost.powerDomain, { isGear: true, powerDomainsAllowed: baseCost.powerDomains })) {
            actions.push({ type: 'PLAY_CARD', sourceZone: zone, cardUid: card.uid, location: loc });
          }
        }
      } else {
        const baseCost = queryCardCost(state, seat, card.cardId, { sourceZone: zone });
        if (solvePayment(state, seat, baseCost.energy, baseCost.power, baseCost.powerDomain, { isGear: true, powerDomainsAllowed: baseCost.powerDomains })) {
          actions.push({ type: 'PLAY_CARD', sourceZone: zone, cardUid: card.uid });
        }
      }
    } else if (def.cardType === 'Spell') {
      const baseCost = queryCardCost(state, seat, card.cardId, { sourceZone: zone });
      const baseCostArg = { ...baseCost, isSpell: true };
      if (!canSpellHaveTargets(state, seat, card.cardId, undefined, baseCostArg)) {
        // Still allow buff-free Wallop/Call to Glory if affordable without base cost!
        if ((card.cardId === 'ogn-146-298' || card.cardId === 'ogn-207-298') && state.units.some((u) => u.controller === seat && u.buffs > 0) && canSpellHaveTargets(state, seat, card.cardId)) {
          actions.push({ type: 'PLAY_CARD', sourceZone: zone, cardUid: card.uid, extraCost: true });
        }
        continue;
      }
      if (solvePayment(state, seat, baseCost.energy, baseCost.power, baseCost.powerDomain, { isSpell: true, powerDomainsAllowed: baseCost.powerDomains })) {
        actions.push({ type: 'PLAY_CARD', sourceZone: zone, cardUid: card.uid });
      }
      if (def.keywords.includes('Repeat') || player.nextSpellFreeRepeat) {
        const repCost = queryCardCost(state, seat, card.cardId, { repeat: true, sourceZone: zone });
        if (
          canSpellHaveTargets(state, seat, card.cardId, undefined, { ...repCost, isSpell: true }) &&
          solvePayment(state, seat, repCost.energy, repCost.power, repCost.powerDomain, { isSpell: true, powerDomainsAllowed: repCost.powerDomains })
        ) {
          actions.push({ type: 'PLAY_CARD', sourceZone: zone, cardUid: card.uid, repeat: true });
        }
      }
      // Wallop / Call to Glory: spend a buff to play free
      if ((card.cardId === 'ogn-146-298' || card.cardId === 'ogn-207-298') && state.units.some((u) => u.controller === seat && u.buffs > 0)) {
        actions.push({ type: 'PLAY_CARD', sourceZone: zone, cardUid: card.uid, extraCost: true });
      }
      // Starry-Eyed Songstress (`rad-151-167`): exhaust Legend + 3 ready friendly units for -2E
      if (
        player.legendCardId === 'rad-151-167' &&
        !player.legendExhausted &&
        baseCost.energy >= 2 &&
        state.units.filter((u) => u.controller === seat && !u.exhausted).length >= 3
      ) {
        const seraCost = queryCardCost(state, seat, card.cardId, { extraCost: true, sourceZone: zone });
        if (
          canSpellHaveTargets(state, seat, card.cardId, undefined, { ...seraCost, isSpell: true }) &&
          solvePayment(state, seat, seraCost.energy, seraCost.power, seraCost.powerDomain, { isSpell: true, powerDomainsAllowed: seraCost.powerDomains })
        ) {
          actions.push({ type: 'PLAY_CARD', sourceZone: zone, cardUid: card.uid, extraCost: true });
        }
      }
    }

    // Hide a Hidden card during Neutral Open (Core Rules 811.1.b)
    if (isNeutralOpen && def.keywords.includes('Hidden')) {
      // Swift Scout (Teemo Legend): may pay [1] Energy instead of [A] Power; Guerilla Warfare: free!
      const canPayHide =
        player.freeHideThisTurn ||
        solvePayment(state, seat, 0, 1, 'Any') !== null ||
        (player.legendCardId === 'ogn-263-298' && solvePayment(state, seat, 1, 0, 'Any') !== null);
      if (canPayHide) {
        for (const bf of state.battlefields) {
          if (canHideAtBattlefield(state, seat, bf.index)) {
            actions.push({ type: 'HIDE_CARD', sourceZone: zone, cardUid: card.uid, battlefieldIndex: bf.index });
          }
        }
      }
    }
  }

  // 3. Play Face-Down Hidden Cards (Beginning on the NEXT turn after hiding — gains Reaction, ignores base cost!)
  for (const bf of state.battlefields) {
    for (const h of bf.hiddenCards) {
      if (h.controller !== seat) continue;
      if (state.turn <= h.hiddenOnTurn) continue;
      const def = CARDS[h.cardId];
      if (!def) continue;
      if (def.cardType === 'Spell' && !canSpellHaveTargets(state, seat, h.cardId, bf.index)) continue;
      actions.push({
        type: 'PLAY_CARD',
        sourceZone: 'hidden',
        cardUid: h.uid,
        battlefieldIndex: bf.index,
        location: bfLoc(bf.index),
      });
    }
  }

  // 3b. Play Flow Spells directly from Trash (Vendetta Set 4 — respects card's normal timing & domain Power!)
  if (!player.spellsLockedThisTurn) {
    for (const tc of player.trash) {
      const tDef = CARDS[tc.cardId];
      if (!tDef || tDef.cardType !== 'Spell' || !tDef.keywords.includes('Flow')) continue;
      if (!canPlayCardNow(state, seat, tc.cardId, false)) continue;
      const fE = tDef.flowCostEnergy ?? 0;
      const fP = tDef.flowCostPower ?? 1;
      const fDom = tDef.domains[0] ?? 'Any';
      const fCostArg = { energy: fE, power: fP, powerDomain: fDom, powerDomains: tDef.domains, isSpell: true };
      if (!canSpellHaveTargets(state, seat, tc.cardId, undefined, fCostArg)) continue;
      if (solvePayment(state, seat, fE, fP, fDom, { isSpell: true, powerDomainsAllowed: tDef.domains })) {
        actions.push({ type: 'PLAY_CARD', sourceZone: 'trash', cardUid: tc.uid });
      }
    }
  }

  // 4. Activated Legend Ability
  const legDef = CARDS[player.legendCardId];
  if (legDef.hasActivated && !player.legendExhausted) {
    const timingOk =
      legDef.activatedTiming === 'reaction'
        ? true
        : legDef.activatedTiming === 'action'
        ? !isClosed
        : isNeutralOpen;
    if (timingOk) {
      const canAfford = solvePayment(state, seat, legDef.activatedCostEnergy ?? 0, legDef.activatedCostPower ?? 0, 'Any') !== null;
      let validEffect = true;
      if (player.legendCardId === 'ogn-253-298') validEffect = isLegionActive(state, seat);
      if (player.legendCardId === 'ogn-257-298') validEffect = state.units.some((u) => u.controller === seat);
      if (player.legendCardId === 'ogn-259-298') validEffect = state.units.some((u) => u.controller === seat);
      if (player.legendCardId === 'ogn-263-298') {
        validEffect =
          Boolean(player.championZone && CARDS[player.championZone.cardId].tags.includes('Teemo')) ||
          state.units.some((u) => u.owner === seat && CARDS[u.cardId].tags.includes('Teemo'));
      }
      if (player.legendCardId === 'ogn-267-298') validEffect = state.units.length > 0;
      if (player.legendCardId === 'sfd-193-221') {
        validEffect = player.gear.some((g) => CARDS[g.cardId]?.isEquipment) && state.units.some((u) => u.controller === seat);
      }
      if (player.legendCardId === 'sfd-197-221') {
        validEffect = Boolean(player.playedEquipmentThisTurn);
      }
      if (player.legendCardId === 'sfd-199-221') {
        validEffect = (player.enemyTargetsChosenThisTurn || 0) >= 2;
      }
      // Sets 3-5 Legend Activation Guards
      if (player.legendCardId === 'unl-185-219') validEffect = state.units.some((u) => u.controller === seat && isBattlefieldLoc(u.location));
      if (player.legendCardId === 'unl-189-219') {
        const tempCnt = state.units.filter((u) => u.controller === seat && CARDS[u.cardId].keywords.includes('Temporary')).length;
        const lCost = Math.max(0, 4 - tempCnt);
        validEffect = solvePayment(state, seat, lCost, 0, 'Any') !== null;
      }
      if (player.legendCardId === 'unl-201-219') validEffect = (player.xp || 0) >= 1 && state.units.some((u) => u.controller === seat);
      if (player.legendCardId === 'unl-203-219') validEffect = (player.xp || 0) >= 3;
      if (player.legendCardId === 'ven-139-166') validEffect = Boolean(state.showdown && seat === state.turnPlayer && unitsAt(state, bfLoc(state.showdown.battlefieldIndex), seat).length > 0);
      if (player.legendCardId === 'ven-143-166') validEffect = Boolean(player.legendEmpowered && player.hand.length > 0);
      if (player.legendCardId === 'ven-147-166') validEffect = state.units.some((u) => u.controller === seat);
      if (player.legendCardId === 'ven-149-166') validEffect = player.gear.some((g) => g.exhausted);
      if (player.legendCardId === 'ven-151-166') validEffect = Boolean(player.legendEmpowered && state.units.some((u) => u.controller === opponentOf(seat) && isBattlefieldLoc(u.location)));
      if (player.legendCardId === 'ven-153-166') validEffect = Boolean(player.legendEmpowered && state.units.some((u) => u.controller === seat && u.exhausted));
      if (player.legendCardId === 'ven-155-166') validEffect = Boolean(player.legendEmpowered && state.units.some((u) => u.controller === seat));
      if (player.legendCardId === 'rad-139-167') validEffect = Boolean(player.legendEmpowered);
      if (player.legendCardId === 'rad-147-167') validEffect = state.units.some((u) => u.controller === seat);
      if (canAfford && validEffect) {
        actions.push({ type: 'ACTIVATE_LEGEND' });
      }
    } else if (
      isNeutralOpen &&
      !player.legendExhausted &&
      state.battlefields.some((bf) => bf.controller === seat && bf.cardId === 'sfd-208-221') &&
      player.gear.some((g) => CARDS[g.cardId]?.isEquipment) &&
      state.units.some((u) => u.controller === seat)
    ) {
      // Forge of the Fluft (`sfd-208-221`): While you control this BF, friendly legends have "Exhaust: Attach an Equipment you control"
      actions.push({ type: 'ACTIVATE_LEGEND' });
    }
  }

  // 4b. Empower Legend / Empower Units (Vendetta & Radiance!)
  if (isNeutralOpen) {
    const empowerNeedsReady = player.legendCardId === 'rad-139-167';
    if (legDef.keywords.includes('Empower') && !player.legendEmpowered && (!empowerNeedsReady || !player.legendExhausted)) {
      const eE = legDef.empowerCostEnergy ?? 1;
      const eP = legDef.empowerCostPower ?? 0;
      if (solvePayment(state, seat, eE, eP, 'Any')) {
        actions.push({ type: 'EMPOWER_LEGEND' });
      }
    }
    for (const u of state.units) {
      if (u.controller !== seat || u.empowered) continue;
      const uDef = CARDS[u.cardId];
      if (!uDef.keywords.includes('Empower')) continue;
      if (u.cardId === 'ven-110a-166') {
        if (player.hand.some((c) => CARDS[c.cardId]?.cardType === 'Spell')) {
          actions.push({ type: 'EMPOWER_UNIT', unitUid: u.uid });
        }
      } else {
        const bfIdx = locToBfIndex(u.location);
        const risenDisc = bfIdx !== null && state.battlefields[bfIdx].cardId === 'ven-163-166' ? 1 : 0;
        const eE = Math.max(0, (uDef.empowerCostEnergy ?? 0) - risenDisc);
        const eP = uDef.empowerCostPower ?? 0;
        if (solvePayment(state, seat, eE, eP, uDef.domains[0] ?? 'Any')) {
          actions.push({ type: 'EMPOWER_UNIT', unitUid: u.uid });
        }
      }
    }
  }

  // 5b. Equip Equipment Gear onto Friendly Units (Neutral Open)
  if (isNeutralOpen) {
    const allies = state.units.filter((u) => u.controller === seat);
    if (allies.length > 0) {
      for (const g of player.gear) {
        const gDef = CARDS[g.cardId];
        if (!gDef?.isEquipment) continue;
        const eCost = gDef.equipCostEnergy ?? 0;
        const pCost = gDef.equipCostPower ?? 1;
        if (solvePayment(state, seat, eCost, pCost, gDef.domains[0] ?? 'Any', { isGear: true })) {
          for (const u of allies) {
            if (g.attachedToUnitUid === u.uid) continue;
            actions.push({ type: 'EQUIP_GEAR', gearUid: g.uid, unitUid: u.uid });
          }
        }
      }
    }
  }

  // 5. Activated Gear Abilities (with Piltovan Forge -1E discount on first activation!)
  const hasPiltovanDiscount =
    !player.piltovanForgeUsed &&
    state.battlefields.some((bf) => bf.controller === seat && bf.cardId === 'ven-161-166');
  for (const g of player.gear) {
    const gDef = CARDS[g.cardId];
    if (!gDef.hasActivated) continue;
    if (gDef.activatedExhausts && g.exhausted) continue;
    const timingOk =
      gDef.activatedTiming === 'reaction' ? true : gDef.activatedTiming === 'action' ? !isClosed : isNeutralOpen;
    if (!timingOk) continue;
    const gEnergy = Math.max(0, (gDef.activatedCostEnergy ?? 0) - (hasPiltovanDiscount ? 1 : 0));
    if (!solvePayment(state, seat, gEnergy, gDef.activatedCostPower ?? 0, 'Any')) continue;
    let validEffect = true;
    if (g.cardId === 'ogn-017-298') validEffect = state.units.some((u) => isBattlefieldLoc(u.location));
    if (g.cardId === 'ogn-021-298') validEffect = player.cardsPlayedThisTurn >= (g.playedThisTurn ? 2 : 1);
    if (g.cardId === 'ogn-090-298') validEffect = state.units.length > 0;
    if (g.cardId === 'ogn-124-298') validEffect = state.units.some((u) => u.controller === seat && u.exhausted);
    if (g.cardId === 'ogn-184-298') validEffect = state.units.some((u) => u.controller === seat && isBattlefieldLoc(u.location) && state.battlefields[locToBfIndex(u.location)!].cardId !== 'ogn-295-298');
    if (g.cardId === 'ogn-212-298') validEffect = player.trash.length > 0 || state.players[opponentOf(seat)].trash.length > 0;
    if (validEffect) actions.push({ type: 'ACTIVATE_GEAR', gearUid: g.uid });
  }

  // 6. Activated Unit Abilities (Neutral Open + Action-timing unit abilities)
  for (const u of state.units) {
    if (u.controller !== seat) continue;
    if (!isClosed) {
      if (u.cardId === 'rad-021-167' && player.hand.length > 0 && solvePayment(state, seat, 1, 1, 'Fury')) {
        actions.push({ type: 'ACTIVATE_UNIT', unitUid: u.uid });
        continue;
      }
      if (
        u.cardId === 'ven-112-166' &&
        state.units.some((x) => x.controller === seat && x.cardId === 'tok-shadow-clone') &&
        solvePayment(state, seat, 1, 1, 'Chaos')
      ) {
        actions.push({ type: 'ACTIVATE_UNIT', unitUid: u.uid });
        continue;
      }
    }
    if (!isNeutralOpen) continue;
    if (u.cardId === 'ogn-036-298' && player.trash.length > 0) {
      actions.push({ type: 'ACTIVATE_UNIT', unitUid: u.uid });
    } else if (u.cardId === 'ogn-078-298' && !u.exhausted) {
      actions.push({ type: 'ACTIVATE_UNIT', unitUid: u.uid });
    } else if (u.cardId === 'ogn-164a-298' && u.buffs > 0) {
      actions.push({ type: 'ACTIVATE_UNIT', unitUid: u.uid });
    } else if (u.cardId === 'sfd-050-221' && !player.azirSwappedThisTurn && state.units.some((x) => x.controller === seat && x.uid !== u.uid) && solvePayment(state, seat, 0, 1, 'Calm')) {
      actions.push({ type: 'ACTIVATE_UNIT', unitUid: u.uid });
    } else if (u.cardId === 'sfd-082-221' && isBattlefieldLoc(u.location) && solvePayment(state, seat, 0, 1, 'Mind')) {
      actions.push({ type: 'ACTIVATE_UNIT', unitUid: u.uid });
    } else if (u.cardId === 'sfd-088-221' && isBattlefieldLoc(u.location) && solvePayment(state, seat, 1, 1, 'Mind')) {
      actions.push({ type: 'ACTIVATE_UNIT', unitUid: u.uid });
    } else if (u.cardId === 'unl-030-219' && solvePayment(state, seat, 2, 1, 'Fury')) {
      actions.push({ type: 'ACTIVATE_UNIT', unitUid: u.uid });
    } else if (u.cardId === 'ven-092a-166' && solvePayment(state, seat, 1, 0, 'Any')) {
      actions.push({ type: 'ACTIVATE_UNIT', unitUid: u.uid });
    } else if (u.cardId === 'rad-112-167' && !u.exhausted && solvePayment(state, seat, 1, 0, 'Any')) {
      actions.push({ type: 'ACTIVATE_UNIT', unitUid: u.uid });
    } else if (u.cardId === 'rad-114-167' && !(u.usedModesThisTurn || []).includes('riven_ready') && state.units.some((x) => x.controller === seat && x.uid !== u.uid && !x.exhausted) && state.units.some((x) => x.controller === seat && x.exhausted)) {
      actions.push({ type: 'ACTIVATE_UNIT', unitUid: u.uid });
    } else if (
      !u.exhausted &&
      isBattlefieldLoc(u.location) &&
      state.battlefields[locToBfIndex(u.location)!].cardId === 'unl-213-219'
    ) {
      // Gardens of Becoming (`unl-213-219`): Units here have "Exhaust: Gain 1 XP"
      actions.push({ type: 'ACTIVATE_UNIT', unitUid: u.uid });
    }
  }

  // 7. Standard Move (Neutral Open: single units AND simultaneous multi-unit groups to same destination! Core Rules 144.3)
  if (isNeutralOpen) {
    const readyUnits = state.units.filter((u) => u.controller === seat && !u.exhausted);
    const byDest = new Map<LocationId, string[]>();
    for (const u of readyUnits) {
      const dests = validStandardMoveDestinations(state, u);
      for (const dest of dests) {
        actions.push({ type: 'MOVE_UNITS', unitUids: [u.uid], destination: dest });
        const list = byDest.get(dest) ?? [];
        list.push(u.uid);
        byDest.set(dest, list);
      }
    }
    // Add coordinated multi-unit squad moves (pairs + full squad) whenever 2+ ready units can move to a Battlefield
    for (const [dest, uids] of byDest.entries()) {
      if (uids.length >= 2 && isBattlefieldLoc(dest)) {
        // Pair subsets (when 3..5 ready units) unlock split-lane Double Conquers (Core Rules 144.3)
        if (uids.length >= 3 && uids.length <= 5) {
          for (let i = 0; i < uids.length; i++) {
            for (let j = i + 1; j < uids.length; j++) {
              actions.push({ type: 'MOVE_UNITS', unitUids: [uids[i], uids[j]], destination: dest });
            }
          }
        }
        actions.push({ type: 'MOVE_UNITS', unitUids: uids, destination: dest });
      }
    }
  }

  // 8. Manual Rune Tap / Recycle (optional tactical control — auto-pay also handles everything automatically)
  for (const r of player.runes) {
    if (!r.exhausted) {
      actions.push({ type: 'TAP_RUNE', runeUid: r.uid });
    }
    actions.push({ type: 'RECYCLE_RUNE', runeUid: r.uid });
  }

  // 9. Pass Priority (Closed Chain or Showdown) or End Turn (Neutral Open)
  if (isClosed || isShowdown) {
    actions.push({ type: 'PASS_PRIORITY' });
  } else if (isNeutralOpen) {
    actions.push({ type: 'END_TURN' });
  }

  return actions;
}

/**
 * Explain cleanly why a card or action cannot currently be taken (Rule 8: whyNot!).
 */
export function whyNotPlayCard(state: GameState, seat: Seat, cardId: string): string | null {
  if (state.winner !== null) return 'Match is over.';
  if (state.pendingChoice) return 'Resolve the active prompt first.';
  if (activeSeat(state) !== seat) return 'Waiting for opponent priority.';
  const def = CARDS[cardId];
  if (!canPlayCardNow(state, seat, cardId, false)) {
    if (state.chain.length > 0) return `${def.fullName} needs Reaction to play while a Chain is resolving.`;
    if (state.showdown) return `${def.fullName} needs Action or Reaction to play during a Showdown.`;
    return 'Can only play this during your Main Phase.';
  }
  const cost = queryCardCost(state, seat, cardId);
  if (!solvePayment(state, seat, cost.energy, cost.power, cost.powerDomain, { isSpell: def.cardType === 'Spell' })) {
    const parts = [];
    if (cost.energy > 0) parts.push(`${cost.energy} Energy`);
    if (cost.power > 0) parts.push(`${cost.power} ${cost.powerDomain} Power`);
    return `Need ${parts.join(' + ')} (tap/recycle Runes).`;
  }
  if (def.cardType === 'Spell' && !canSpellHaveTargets(state, seat, cardId)) {
    return `No legal targets currently on board for ${def.fullName}.`;
  }
  if (cardId === 'ogn-208-298' && !state.units.some((u) => u.controller === seat)) {
    return 'Cruel Patron requires sacrificing a friendly unit.';
  }
  return null;
}

/**
 * Pure deterministic reducer: apply an Action and return a brand-new GameState!
 */
export function apply(prev: GameState, action: Action): GameState {
  const state = cloneState(prev);
  state.actionHistory.push(action);

  if (action.type === 'CONCEDE') {
    const winner = opponentOf(action.seat);
    state.winner = winner;
    state.winReason = `${seatLabel(action.seat)} conceded`;
    state.phase = 'GAME_OVER';
    logEvent(state, action.seat, 'GAME_OVER', `${seatLabel(action.seat)} conceded.`);
    return state;
  }

  if (state.winner !== null) return state;

  // --- MULLIGAN ---
  if (action.type === 'MULLIGAN_SUBMIT') {
    const ch = state.pendingChoice;
    if (!ch || ch.kind !== 'mulligan') return state;
    const seat = ch.seat;
    const player = state.players[seat];
    const setAside: CardInstance[] = [];
    for (const uid of action.cardUids.slice(0, 2)) {
      const idx = player.hand.findIndex((c) => c.uid === uid);
      if (idx >= 0) setAside.push(player.hand.splice(idx, 1)[0]);
    }
    // Core Rules 117.2: Draw as many as set aside
    for (let i = 0; i < setAside.length; i++) {
      const c = player.mainDeck.shift();
      if (c) player.hand.push(c);
    }
    // Core Rules 117.3: Recycle set-aside cards to bottom of Main Deck (randomized if 2+)
    if (setAside.length > 0) {
      shuffleInPlace(state, setAside);
      player.mainDeck.push(...setAside);
    }
    player.mulliganDone = true;
    logEvent(
      state,
      seat,
      'MULLIGAN',
      `${seatLabel(seat)} ${setAside.length === 0 ? 'kept opening 4' : `mulliganed ${setAside.length} card${setAside.length > 1 ? 's' : ''}`}.`
    );
    promptNextMulligan(state);
    return state;
  }

  // --- PENDING CHOICE ---
  if (action.type === 'CHOOSE') {
    const ch = state.pendingChoice;
    if (!ch || ch.id !== action.choiceId) return state;
    state.pendingChoice = null;
    if (ch.kind === 'assign_damage_order') {
      const side = ch.resume.op === 'combat_assign_attacker' ? 'attacker' : 'defender';
      resumeCombatDamageOrder(state, side, action.selectedIds[0]);
      runCleanupAndDrain(state);
      return state;
    }
    resumePendingChoice(state, ch, action.selectedIds);
    // Resume post-combat cleanup drain if paused by a Deathknell choice (Core Rules 468.2)
    if (!state.pendingChoice && state.showdown?.damagePhase === 'post_cleanup') {
      drainPostCombatCleanupAndFinish(state);
    }
    // Resume underlying Chain items if a choice paused target declaration or resolution (Core Rules 340.3–340.4)
    if (!state.pendingChoice && state.chain.length > 0 && state.chainPriority === null) {
      const top = state.chain[state.chain.length - 1];
      continueChainPriorityOrResolve(state, opponentOf(top.controller));
    }
    // Resume post-combat cleanup if Chain finished after a Deathknell
    if (!state.pendingChoice && state.chain.length === 0 && state.showdown?.damagePhase === 'post_cleanup') {
      drainPostCombatCleanupAndFinish(state);
    }
    runCleanupAndDrain(state);
    return state;
  }

  const seat = activeSeat(state);
  const player = state.players[seat];

  // --- MANUAL RUNE TAP / RECYCLE ---
  if (action.type === 'TAP_RUNE') {
    const r = player.runes.find((x) => x.uid === action.runeUid && !x.exhausted);
    if (r) {
      r.exhausted = true;
      player.runePool.energy += 1;
      logEvent(state, seat, 'RUNE_EXHAUST', `${seatLabel(seat)} exhausted ${CARDS[r.cardId].fullName} (+1 Energy).`, { sourceCardId: r.cardId });
    }
    return state;
  }
  if (action.type === 'RECYCLE_RUNE') {
    const idx = player.runes.findIndex((x) => x.uid === action.runeUid);
    if (idx >= 0) {
      const [r] = player.runes.splice(idx, 1);
      r.exhausted = false;
      player.runeDeck.push(r);
      player.runePool.power[r.domain] += 1;
      logEvent(state, seat, 'RUNE_RECYCLE', `${seatLabel(seat)} recycled ${CARDS[r.cardId].fullName} (+1 ${r.domain} Power).`, { sourceCardId: r.cardId });
    }
    return state;
  }

  // --- HIDE A CARD FACEDOWN AT A CONTROLLED BATTLEFIELD ---
  if (action.type === 'HIDE_CARD') {
    if (!canHideAtBattlefield(state, seat, action.battlefieldIndex)) return state;
    let card: CardInstance | null = null;
    if (action.sourceZone === 'hand') {
      const idx = player.hand.findIndex((c) => c.uid === action.cardUid);
      if (idx >= 0) card = player.hand.splice(idx, 1)[0];
    } else if (action.sourceZone === 'champion' && player.championZone?.uid === action.cardUid) {
      card = player.championZone;
      player.championZone = null;
    }
    if (!card) return state;

    if (!player.freeHideThisTurn) {
      // Teemo Legend prefers paying 1 Energy instead of recycling a Rune for Power!
      const teemoPlan = player.legendCardId === 'ogn-263-298' ? solvePayment(state, seat, 1, 0, 'Any') : null;
      if (teemoPlan) {
        executePayment(state, seat, teemoPlan, 'Any');
      } else {
        const plan = solvePayment(state, seat, 0, 1, 'Any');
        if (!plan) {
          player.hand.push(card);
          return state;
        }
        executePayment(state, seat, plan, 'Any');
      }
    }

    state.battlefields[action.battlefieldIndex].hiddenCards.push({
      uid: card.uid,
      cardId: card.cardId,
      owner: seat,
      controller: seat,
      hiddenOnTurn: state.turn,
      battlefieldIndex: action.battlefieldIndex,
    });
    logEvent(
      state,
      seat,
      'CARD_HIDE',
      `${seatLabel(seat)} hid a card face-down at ${CARDS[state.battlefields[action.battlefieldIndex].cardId].fullName}.`,
      { battlefieldIndex: action.battlefieldIndex }
    );
    // Bandle Scouts' Academy (`rad-157-167`): When you hide a card here, play a Gold gear token exhausted
    if (state.battlefields[action.battlefieldIndex].cardId === 'rad-157-167') {
      playGoldToken(state, seat, 'rad-157-167');
    }
    return state;
  }

  // --- PLAY CARD ---
  if (action.type === 'PLAY_CARD') {
    let card: CardInstance | null = null;
    let fromHiddenBf: 0 | 1 | undefined = undefined;
    let fromTrashFlow = false;

    if (action.sourceZone === 'hand') {
      const idx = player.hand.findIndex((c) => c.uid === action.cardUid);
      if (idx >= 0) card = player.hand.splice(idx, 1)[0];
    } else if (action.sourceZone === 'champion' && player.championZone?.uid === action.cardUid) {
      card = player.championZone;
      player.championZone = null;
    } else if (action.sourceZone === 'hidden' && action.battlefieldIndex !== undefined) {
      const bf = state.battlefields[action.battlefieldIndex];
      const idx = bf.hiddenCards.findIndex((h) => h.uid === action.cardUid && h.controller === seat);
      if (idx >= 0) {
        const [h] = bf.hiddenCards.splice(idx, 1);
        card = { uid: h.uid, cardId: h.cardId, owner: h.owner, controller: h.controller };
        fromHiddenBf = bf.index;
      }
    } else if (action.sourceZone === 'trash') {
      const idx = player.trash.findIndex((c) => c.uid === action.cardUid);
      if (idx >= 0) {
        card = player.trash.splice(idx, 1)[0];
        fromTrashFlow = true;
      }
    }
    if (!card) return state;

    const def = CARDS[card.cardId];
    const cost = fromTrashFlow
      ? {
          energy: def.flowCostEnergy ?? 0,
          power: def.flowCostPower ?? 1,
          powerDomain: (def.domains[0] ?? 'Any') as Domain | 'Any',
          powerDomains: def.domains.length > 0 ? def.domains : undefined,
        }
      : queryCardCost(state, seat, card.cardId, {
          fromHidden: fromHiddenBf !== undefined,
          accelerate: action.accelerate,
          extraCost: action.extraCost,
          repeat: action.repeat,
          location: action.location,
          sourceZone: action.sourceZone,
        });

    let pendingAdditionalCostChoice: 'buff_donor' | 'sera_exhaust' | null = null;
    // Optional spend-buff free cast for Wallop / Call to Glory (player chooses donor if 2+ buffed!)
    if (action.extraCost && (card.cardId === 'ogn-146-298' || card.cardId === 'ogn-207-298')) {
      const donors = state.units.filter((u) => u.controller === seat && u.buffs > 0);
      if (donors.length === 0) return state;
      if (donors.length === 1) {
        donors[0].buffs -= 1;
      } else {
        pendingAdditionalCostChoice = 'buff_donor';
      }
    } else {
      if (action.extraCost && card.cardId === 'unl-178-219' && (player.xp || 0) >= 3) {
        player.xp = (player.xp || 0) - 3;
      }
      if (
        action.extraCost &&
        def.cardType === 'Spell' &&
        player.legendCardId === 'rad-151-167' &&
        !player.legendExhausted
      ) {
        const readyAllies = state.units.filter((u) => u.controller === seat && !u.exhausted);
        if (readyAllies.length < 3) return state;
        player.legendExhausted = true;
        if (readyAllies.length === 3) {
          for (const ru of readyAllies) exhaustUnit(state, ru, 'rad-151-167');
        } else {
          pendingAdditionalCostChoice = 'sera_exhaust';
        }
      }
      const plan = solvePayment(state, seat, cost.energy, cost.power, cost.powerDomain, { isSpell: def.cardType === 'Spell', isGear: def.cardType === 'Gear', powerDomainsAllowed: cost.powerDomains });
      if (!plan) return state;
      executePayment(state, seat, plan, cost.powerDomain, cost.powerDomains);
    }
    // Hunters' Circle (`rad-163-167`) & Rakelstake (`rad-165-167`) Battlefield triggers on Unit/Gear play
    if ((def.cardType === 'Unit' || def.cardType === 'Gear') && action.location && isBattlefieldLoc(action.location)) {
      const playBf = state.battlefields[locToBfIndex(action.location)!];
      if (playBf.cardId === 'rad-163-167' && !player.huntersCircleUsed) {
        player.huntersCircleUsed = true;
      }
      if (playBf.cardId === 'rad-165-167' && !player.rakelstakeUsed) {
        player.rakelstakeUsed = true;
        doPredict(state, seat, 'rad-165-167');
      }
    }
    // Snapshot existing friendly units BEFORE deploying Ekko, Ingenious / Cruel Patron so player can choose which to bounce/sacrifice!
    const existingAlliesForCost =
      card.cardId === 'rad-061-167' || card.cardId === 'ogn-208-298'
        ? state.units.filter((u) => u.controller === seat)
        : [];
    if (card.cardId === 'rad-061-167' && existingAlliesForCost.length === 1) {
      const bounce = existingAlliesForCost[0];
      const bIdx = state.units.findIndex((x) => x.uid === bounce.uid);
      if (bIdx >= 0) state.units.splice(bIdx, 1);
      if (!bounce.isToken) {
        state.players[bounce.owner].hand.push({ uid: allocUid(state, 'c'), cardId: bounce.cardId, owner: bounce.owner, controller: bounce.owner });
      }
    }
    if (def.cardType === 'Unit') {
      player.nextUnitDiscountEnergy = 0;
      player.nextUnitDiscountPower = 0;
      if (action.accelerate && player.nextUnitHasAccelerate) player.nextUnitHasAccelerate = false;
    }
    if (def.cardType === 'Gear' && !player.oriannaDiscountUsed && state.units.some((u) => u.controller === seat && u.cardId === 'rad-068a-167' && isBattlefieldLoc(u.location))) {
      player.oriannaDiscountUsed = true;
    }
    if (action.sourceZone !== 'hand' && player.legendCardId === 'ven-155-166') {
      player.legendEmpowered = true;
    }
    if (fromHiddenBf !== undefined) {
      if (player.legendCardId === 'rad-153-167' && !player.evelynnHiddenDrawUsed) {
        player.evelynnHiddenDrawUsed = true;
        drawCards(state, seat, 1, 'rad-153-167');
      }
      for (const u of state.units) {
        if (u.controller === seat && u.cardId === 'rad-090a-167') {
          readyUnit(state, u, u.cardId);
          u.tempMightTurn += 1;
        }
      }
    }

    // Cruel Patron (`ogn-208-298`): kill a friendly unit as additional cost (auto if 1, player choice if 2+!)
    if (card.cardId === 'ogn-208-298' && existingAlliesForCost.length === 1) {
      killUnit(state, existingAlliesForCost[0], { sourceSeat: seat, sourceCardId: card.cardId });
    }

    // Snapshot Legion BEFORE incrementing cardsPlayedThisTurn (Core Rules 812.1.b.1: must be a DIFFERENT card played earlier!)
    const wasLegionActive = player.cardsPlayedThisTurn > 0;
    // Record cards played this turn (for Legion, Darius Trifarian, Viktor Innovator, Ember Monk)
    player.cardsPlayedThisTurn += 1;
    if (def.cardType === 'Spell' && player.nextSpellCostReduction > 0) {
      player.nextSpellCostReduction = 0;
    }

    // Darius, Trifarian (`ogn-027-298`): When you play your second card in a turn, +2 Might & ready me
    if (player.cardsPlayedThisTurn === 2) {
      for (const u of state.units) {
        if (u.controller === seat && u.cardId === 'ogn-027-298') {
          u.tempMightTurn += 2;
          readyUnit(state, u, u.cardId);
          logEvent(state, seat, 'STAT_MOD', 'Darius, Trifarian surged (+2 Might and readied)!', { sourceCardId: u.cardId, targetUid: u.uid, amount: 2 });
        }
      }
    }

    // Viktor, Innovator (`ogn-117-298`): When you play a card on opponent's turn, play a 1M Recruit token in base
    if (seat !== state.turnPlayer) {
      for (const u of state.units) {
        if (u.controller === seat && u.cardId === 'ogn-117-298') {
          state.pendingQueue.push({ controller: seat, sourceUid: u.uid, sourceCardId: u.cardId, effectId: 'trig-viktor-innovator-recruit', label: 'Viktor, Innovator: Deploy Recruit token in Base' });
        }
      }
    }

    // Ember Monk (`ogn-167-298`): When you play a card from Hidden, +2 Might this turn
    if (fromHiddenBf !== undefined) {
      for (const u of state.units) {
        if (u.controller === seat && u.cardId === 'ogn-167-298') {
          u.tempMightTurn += 2;
          logEvent(state, seat, 'STAT_MOD', 'Ember Monk gained +2 Might from Hidden ambush!', { sourceCardId: u.cardId, targetUid: u.uid, amount: 2 });
        }
      }
    }

    // Ravenbloom Student (`ogn-103-298`), Lux Legend (`ogs-021-024`), & Lux, Illuminated (`ogs-006-024`): When you play a spell
    if (def.cardType === 'Spell') {
      for (const u of state.units) {
        if (u.controller === seat && u.cardId === 'ogn-103-298') {
          u.tempMightTurn += 1;
          logEvent(state, seat, 'STAT_MOD', 'Ravenbloom Student gained +1 Might this turn.', { sourceCardId: u.cardId, targetUid: u.uid, amount: 1 });
        }
      }
      if (def.energy >= 5) {
        if (player.legendCardId === 'ogs-021-024') {
          drawCards(state, seat, 1, 'ogs-021-024');
          logEvent(state, seat, 'TRIGGER_FIRE', 'Lady of Luminosity triggered (5+ cost spell) — drew 1 card!', { sourceCardId: 'ogs-021-024', amount: 1 });
        }
        for (const u of state.units) {
          if (u.controller === seat && u.cardId === 'ogs-006-024') {
            u.tempMightTurn += 3;
            logEvent(state, seat, 'STAT_MOD', 'Lux, Illuminated gained +3 Might this turn!', { sourceCardId: u.cardId, targetUid: u.uid, amount: 3 });
          }
        }
      }
      for (const u of state.units) {
        if (u.controller === seat && u.cardId === 'unl-149a-219') u.tempMightTurn += 2;
      }
      for (const bf of state.battlefields) {
        if (bf.cardId === 'unl-205-219') {
          const allyHere = unitsAt(state, bfLoc(bf.index), seat)[0];
          if (allyHere) allyHere.tempMightTurn += 1;
        }
      }
      if (cost.energy >= 4) {
        player.spent4OnSpellThisTurn = true;
        // Forgotten Library (`unl-211-219`): While you control this BF, spending 4+ Energy on a spell Predicts
        if (state.battlefields.some((bf) => bf.controller === seat && bf.cardId === 'unl-211-219')) {
          doPredict(state, seat, 'unl-211-219');
        }
        if (player.legendCardId === 'unl-181-219') {
          player.jhinBanishedSpells = [...(player.jhinBanishedSpells || []), card];
          if (player.jhinBanishedSpells.length >= 4) {
            player.trash.push(...player.jhinBanishedSpells.splice(0, 4));
            for (let k = 0; k < 4; k++) {
              const r = player.runeDeck.shift();
              if (r) { r.exhausted = false; player.runes.push(r); }
            }
            drawCards(state, seat, 1, 'unl-181-219');
            logEvent(state, seat, 'TRIGGER_FIRE', 'Virtuoso reached 4 banished spells — channeled 4 Runes & drew 1!', { sourceCardId: 'unl-181-219' });
          }
        }
      }
    }

    const playEventType = fromHiddenBf !== undefined ? 'HIDDEN_REVEAL' : 'CARD_PLAY';
    logEvent(
      state,
      seat,
      playEventType,
      `${seatLabel(seat)} ${fromHiddenBf !== undefined ? 'revealed Hidden' : 'played'} ${def.fullName}${action.accelerate ? ' (Accelerated!)' : ''}${action.location ? ` to ${locLabel(action.location)}` : ''}.`,
      {
        sourceCardId: card.cardId,
        sourceUid: card.uid,
        targetLocation: action.location,
        battlefieldIndex: fromHiddenBf ?? (action.location ? locToBfIndex(action.location) ?? undefined : undefined),
      }
    );

    if (def.cardType === 'Unit') {
      const loc = fromHiddenBf !== undefined ? bfLoc(fromHiddenBf) : (action.location ?? baseOf(seat));
      deployUnitFromCard(state, seat, card, loc, Boolean(action.accelerate), {
        extraPaid: action.extraCost,
        fromHiddenBf,
        wasLegionActive,
      });
      // Player-chosen additional cost when 2+ friendly units existed before playing Cruel Patron / Ekko, Ingenious
      if (card.cardId === 'ogn-208-298' && existingAlliesForCost.length > 1) {
        requestChoice(state, {
          kind: 'select_target',
          seat,
          sourceCardId: 'ogn-208-298',
          prompt: 'Cruel Patron — Choose a friendly unit to sacrifice',
          min: 1,
          max: 1,
          options: unitOptions(state, existingAlliesForCost),
          resume: { op: 'cost_cruel_patron_sac', sourceCardId: 'ogn-208-298' },
        });
      } else if (card.cardId === 'rad-061-167' && existingAlliesForCost.length > 1) {
        requestChoice(state, {
          kind: 'select_target',
          seat,
          sourceCardId: 'rad-061-167',
          prompt: 'Ekko, Ingenious — Choose a friendly unit to return to hand',
          min: 1,
          max: 1,
          options: unitOptions(state, existingAlliesForCost),
          resume: { op: 'cost_ekko_bounce', sourceCardId: 'rad-061-167' },
        });
      }
      if (state.chain.length > 0) {
        // Reacting with a Hidden/Ambush Unit during an active Chain re-evaluates Chain priority without mutating Showdown focus!
        if (!state.pendingChoice) continueChainPriorityOrResolve(state, opponentOf(seat));
      } else if (state.showdown) {
        state.showdown.consecutivePasses = 0;
        const nextSeat = opponentOf(seat);
        state.showdown.focus = nextSeat;
        state.showdown.priority = nextSeat;
      }
      runCleanupAndDrain(state);
      return state;
    }

    if (def.cardType === 'Gear') {
      const gear: BoardGear = {
        uid: allocUid(state, 'g'),
        cardId: card.cardId,
        owner: seat,
        controller: seat,
        exhausted: false,
        location: def.isDeploy ? (action.location ?? 'bf-0') : undefined,
        playedFromHidden: fromHiddenBf !== undefined,
        playedThisTurn: true,
      };
      player.gear.push(gear);
      triggerOnPlayGear(state, gear);
      if (state.chain.length > 0) {
        if (!state.pendingChoice) continueChainPriorityOrResolve(state, opponentOf(seat));
      } else if (state.showdown) {
        state.showdown.consecutivePasses = 0;
        const nextSeat = opponentOf(seat);
        state.showdown.focus = nextSeat;
        state.showdown.priority = nextSeat;
      }
      runCleanupAndDrain(state);
      return state;
    }

    // Spell -> placed on the Chain! (Core Rules 327–340; Flow spells banish on leaving the Chain!)
    const ci = {
      uid: allocUid(state, 'ci'),
      kind: 'spell' as const,
      controller: seat,
      sourceUid: card.uid,
      sourceCardId: card.cardId,
      label: fromTrashFlow ? `${def.fullName} (Flow)` : def.fullName,
      effectId: def.effectId,
      targetUids: [],
      fromHiddenBattlefield: fromHiddenBf,
      banishOnLeaveChain: fromTrashFlow,
      needsTargetDecl: pendingAdditionalCostChoice !== null,
      extraPaid: fromTrashFlow,
      wasLegionActive,
      snapshotCard: card,
    };
    state.chain.push(ci);
    if (action.repeat && (def.keywords.includes('Repeat') || player.nextSpellFreeRepeat)) {
      player.nextSpellFreeRepeat = false;
      state.chain.push({
        ...ci,
        uid: allocUid(state, 'ci'),
        label: `${def.fullName} (Repeat)`,
        snapshotCard: undefined,
        banishOnLeaveChain: false,
        needsTargetDecl: true,
      });
    } else if (player.nextSpellFreeRepeat) {
      player.nextSpellFreeRepeat = false;
    }
    // Player-chosen additional cost before target declaration (Wallop/Call to Glory buff donor or Seraphine 3 ready units)
    if (pendingAdditionalCostChoice === 'buff_donor') {
      const donors = state.units.filter((u) => u.controller === seat && u.buffs > 0);
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: card.cardId,
        prompt: `${def.fullName} — Choose which buffed friendly unit spends its buff`,
        min: 1,
        max: 1,
        options: unitOptions(state, donors),
        resume: { op: 'cost_spend_buff_donor', sourceCardId: card.cardId },
      });
      state.chainPasses = 0;
      state.chainPriority = null;
      return state;
    }
    if (pendingAdditionalCostChoice === 'sera_exhaust') {
      const readyAllies = state.units.filter((u) => u.controller === seat && !u.exhausted);
      requestChoice(state, {
        kind: 'select_target',
        seat,
        sourceCardId: 'rad-151-167',
        prompt: 'Starry-Eyed Songstress — Choose 3 ready friendly units to exhaust (-2 Energy)',
        min: 3,
        max: 3,
        options: unitOptions(state, readyAllies),
        resume: { op: 'cost_sera_exhaust_units', sourceCardId: 'rad-151-167' },
      });
      state.chainPasses = 0;
      state.chainPriority = null;
      return state;
    }
    // Core Rules 355.4: Declare spell targets BEFORE passing Chain priority!
    declareSpellTargetsOnCast(state, ci);
    if (state.pendingChoice) {
      state.chainPasses = 0;
      state.chainPriority = null;
      return state;
    }
    continueChainPriorityOrResolve(state, opponentOf(seat));
    runCleanupAndDrain(state);
    return state;
  }

  // --- EMPOWER LEGEND / UNIT ---
  if (action.type === 'EMPOWER_LEGEND') {
    const legDef = CARDS[player.legendCardId];
    if (!legDef?.keywords.includes('Empower') || player.legendEmpowered) return state;
    const plan = solvePayment(state, seat, legDef.empowerCostEnergy ?? 1, legDef.empowerCostPower ?? 0, 'Any');
    if (!plan) return state;
    executePayment(state, seat, plan, 'Any');
    if (player.legendCardId === 'rad-139-167') player.legendExhausted = true;
    player.legendEmpowered = true;
    logEvent(state, seat, 'ABILITY_ACTIVATE', `${legDef.fullName} became Empowered!`, { sourceCardId: player.legendCardId });
    notifyEmpower(state, seat, player.legendCardId);
    runCleanupAndDrain(state);
    return state;
  }
  if (action.type === 'EMPOWER_UNIT') {
    const unit = state.units.find((u) => u.uid === action.unitUid && u.controller === seat && !u.empowered);
    if (!unit) return state;
    const uDef = CARDS[unit.cardId];
    if (!uDef?.keywords.includes('Empower')) return state;
    if (unit.cardId === 'ven-110a-166') {
      const spIdx = player.hand.findIndex((c) => CARDS[c.cardId]?.cardType === 'Spell');
      if (spIdx < 0) return state;
      const [disc] = player.hand.splice(spIdx, 1);
      player.trash.push(disc);
      unit.empowered = true;
      const prey = state.units.find((u) => u.controller === opponentOf(seat) && isBattlefieldLoc(u.location) && queryUnitMight(state, u) <= 3);
      if (prey) {
        const idx = state.units.findIndex((x) => x.uid === prey.uid);
        if (idx >= 0) {
          state.units.splice(idx, 1);
          if (!prey.isToken) state.players[prey.owner].banishment.push({ uid: allocUid(state, 'c'), cardId: prey.cardId, owner: prey.owner, controller: prey.owner });
        }
      }
    } else {
      const bfIdx = locToBfIndex(unit.location);
      const risenDisc = bfIdx !== null && state.battlefields[bfIdx].cardId === 'ven-163-166' ? 1 : 0;
      const eE = Math.max(0, (uDef.empowerCostEnergy ?? 0) - risenDisc);
      const eP = uDef.empowerCostPower ?? 0;
      const plan = solvePayment(state, seat, eE, eP, uDef.domains[0] ?? 'Any');
      if (!plan) return state;
      executePayment(state, seat, plan, uDef.domains[0] ?? 'Any');
      unit.empowered = true;
    }
    logEvent(state, seat, 'ABILITY_ACTIVATE', `${uDef.fullName} became Empowered!`, { sourceCardId: unit.cardId, targetUid: unit.uid });
    notifyEmpower(state, seat, unit.cardId);
    runCleanupAndDrain(state);
    return state;
  }

  // --- EQUIP GEAR ---
  if (action.type === 'EQUIP_GEAR') {
    const gear = player.gear.find((g) => g.uid === action.gearUid);
    const unit = state.units.find((u) => u.uid === action.unitUid && u.controller === seat);
    if (!gear || !unit) return state;
    const gDef = CARDS[gear.cardId];
    if (!gDef?.isEquipment) return state;
    const plan = solvePayment(state, seat, gDef.equipCostEnergy ?? 0, gDef.equipCostPower ?? 1, gDef.domains[0] ?? 'Any', { isGear: true });
    if (!plan) return state;
    executePayment(state, seat, plan, gDef.domains[0] ?? 'Any');
    attachEquipment(state, seat, gear, unit, gear.cardId);
    runCleanupAndDrain(state);
    return state;
  }

  // --- MOVE UNITS (Standard Move, single or simultaneous group) ---
  if (action.type === 'MOVE_UNITS') {
    const units = action.unitUids
      .map((uid) => state.units.find((u) => u.uid === uid && u.controller === seat && !u.exhausted))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
    if (units.length === 0) return state;
    moveUnits(state, units, action.destination, { exhaust: true, movingSeat: seat });
    runCleanupAndDrain(state);
    return state;
  }

  // --- ACTIVATE LEGEND ---
  if (action.type === 'ACTIVATE_LEGEND') {
    const legDef = CARDS[player.legendCardId];
    if (player.legendExhausted) return state;
    const plan = solvePayment(state, seat, legDef.activatedCostEnergy ?? 0, legDef.activatedCostPower ?? 0, 'Any');
    if (!plan) return state;
    executePayment(state, seat, plan, 'Any');
    player.legendExhausted = true;
    if (player.legendCardId === 'ogn-247-298') {
      player.runePool.spellOnlyPower += 1;
      logEvent(state, seat, 'ABILITY_ACTIVATE', 'Daughter of the Void added +1 Spell Power.', { sourceCardId: player.legendCardId });
      return state;
    }
    if (player.legendCardId === 'ogn-253-298') {
      player.runePool.energy += 1;
      logEvent(state, seat, 'ABILITY_ACTIVATE', 'Hand of Noxus (Legion) added +1 Energy.', { sourceCardId: player.legendCardId });
      return state;
    }
    if (player.legendCardId === 'sfd-189-221') {
      player.runePool.gearOnlyPower = (player.runePool.gearOnlyPower || 0) + 1;
      logEvent(state, seat, 'ABILITY_ACTIVATE', 'Fire Below the Mountain added +1 Gear Power.', { sourceCardId: player.legendCardId });
      return state;
    }
    // Forge of the Fluft (`sfd-208-221`): Exhaust Legend without native activated ability to attach an Equipment
    if (
      !legDef.hasActivated &&
      state.battlefields.some((bf) => bf.controller === seat && bf.cardId === 'sfd-208-221')
    ) {
      const eq = player.gear.find((g) => CARDS[g.cardId]?.isEquipment && !g.attachedToUnitUid) ?? player.gear.find((g) => CARDS[g.cardId]?.isEquipment);
      const ally = state.units.find((u) => u.controller === seat);
      if (eq && ally) attachEquipment(state, seat, eq, ally, 'sfd-208-221');
      runCleanupAndDrain(state);
      return state;
    }
    logEvent(state, seat, 'ABILITY_ACTIVATE', `${seatLabel(seat)} activated ${legDef.fullName}.`, { sourceCardId: player.legendCardId });
    state.chain.push({
      uid: allocUid(state, 'ab'),
      kind: 'ability',
      controller: seat,
      sourceUid: `legend-${seat}`,
      sourceCardId: player.legendCardId,
      label: legDef.fullName,
      effectId: `act-${player.legendCardId}`,
      targetUids: [],
    });
    continueChainPriorityOrResolve(state, opponentOf(seat));
    runCleanupAndDrain(state);
    return state;
  }

  // --- ACTIVATE GEAR ---
  if (action.type === 'ACTIVATE_GEAR') {
    const gear = player.gear.find((g) => g.uid === action.gearUid);
    if (!gear) return state;
    const gDef = CARDS[gear.cardId];
    if (gDef.activatedExhausts && gear.exhausted) return state;
    const hasPiltovanDiscount =
      !player.piltovanForgeUsed &&
      state.battlefields.some((bf) => bf.controller === seat && bf.cardId === 'ven-161-166');
    const gEnergy = Math.max(0, (gDef.activatedCostEnergy ?? 0) - (hasPiltovanDiscount ? 1 : 0));
    const plan = solvePayment(state, seat, gEnergy, gDef.activatedCostPower ?? 0, 'Any');
    if (!plan) return state;
    executePayment(state, seat, plan, 'Any');
    if (hasPiltovanDiscount && (gDef.activatedCostEnergy ?? 0) > 0) player.piltovanForgeUsed = true;
    if (gDef.activatedExhausts) gear.exhausted = true;

    // Resource-adding seals & Energy Conduit
    if (gear.cardId === 'tok-gold') {
      killGear(state, seat, gear.uid, 'tok-gold');
      player.runePool.anyPower += 1;
      if (player.legendCardId === 'sfd-201-221' && player.points >= state.victoryScore - 3) {
        player.runePool.energy += 1;
        logEvent(state, seat, 'ABILITY_ACTIVATE', 'Gold token spent (+1 Power & +1 Energy from Chem-Baroness!).', { sourceCardId: 'tok-gold' });
      } else {
        logEvent(state, seat, 'ABILITY_ACTIVATE', 'Gold token spent for +1 Any Power.', { sourceCardId: 'tok-gold' });
      }
      return state;
    }
    if (gear.cardId === 'ogn-098-298') {
      player.runePool.energy += 1;
      logEvent(state, seat, 'ABILITY_ACTIVATE', 'Energy Conduit added +1 Energy.', { sourceCardId: gear.cardId });
      return state;
    }
    if (['ogn-040-298', 'ogn-081-298', 'ogn-120-298', 'ogn-163-298', 'ogn-204-298', 'ogn-245-298'].includes(gear.cardId)) {
      const dom = gDef.domains[0] ?? 'Fury';
      player.runePool.power[dom] += 1;
      logEvent(state, seat, 'ABILITY_ACTIVATE', `${gDef.fullName} added +1 ${dom} Power.`, { sourceCardId: gear.cardId });
      return state;
    }
    if (gear.cardId === 'ogn-212-298') {
      killGear(state, seat, gear.uid, gear.cardId);
    }
    logEvent(state, seat, 'ABILITY_ACTIVATE', `${seatLabel(seat)} activated ${gDef.fullName}.`, { sourceCardId: gear.cardId });
    state.chain.push({
      uid: allocUid(state, 'ab'),
      kind: 'ability',
      controller: seat,
      sourceUid: gear.uid,
      sourceCardId: gear.cardId,
      label: gDef.fullName,
      effectId: `act-${gear.cardId}`,
      targetUids: [],
    });
    continueChainPriorityOrResolve(state, opponentOf(seat));
    runCleanupAndDrain(state);
    return state;
  }

  // --- ACTIVATE UNIT ---
  if (action.type === 'ACTIVATE_UNIT') {
    const unit = state.units.find((u) => u.uid === action.unitUid && u.controller === seat);
    if (!unit) return state;
    const uDef = CARDS[unit.cardId];
    // Gardens of Becoming (`unl-213-219`): Units here without native activated ability exhaust to Gain 1 XP
    if (
      !uDef.hasActivated &&
      !unit.exhausted &&
      isBattlefieldLoc(unit.location) &&
      state.battlefields[locToBfIndex(unit.location)!].cardId === 'unl-213-219'
    ) {
      exhaustUnit(state, unit, 'unl-213-219');
      gainXp(state, seat, 1, 'unl-213-219');
      runCleanupAndDrain(state);
      return state;
    }
    if (uDef.activatedExhausts) exhaustUnit(state, unit, unit.cardId);
    if (unit.cardId === 'ogs-014-024') {
      player.runePool.spellOnlyEnergy = (player.runePool.spellOnlyEnergy || 0) + 2;
      logEvent(state, seat, 'ABILITY_ACTIVATE', 'Lux, Crownguard added +2 Spell Energy.', { sourceCardId: unit.cardId, sourceUid: unit.uid, amount: 2 });
      return state;
    }
    logEvent(state, seat, 'ABILITY_ACTIVATE', `${seatLabel(seat)} activated ${uDef.fullName}.`, { sourceCardId: unit.cardId, sourceUid: unit.uid });
    state.chain.push({
      uid: allocUid(state, 'ab'),
      kind: 'ability',
      controller: seat,
      sourceUid: unit.uid,
      sourceCardId: unit.cardId,
      label: uDef.fullName,
      effectId: `act-${unit.cardId}`,
      targetUids: [],
    });
    continueChainPriorityOrResolve(state, opponentOf(seat));
    runCleanupAndDrain(state);
    return state;
  }

  // --- PASS PRIORITY (Chain or Showdown) ---
  if (action.type === 'PASS_PRIORITY') {
    if (state.chain.length > 0) {
      state.chainPasses += 1;
      const nextSeat = opponentOf(seat);
      if (state.chainPasses >= 2 || !hasAnyReactionOption(state, nextSeat)) {
        resolveSingleTopOfChain(state);
        if (!state.pendingChoice) {
          continueChainPriorityOrResolve(state);
        }
        if (!state.pendingChoice && state.chain.length === 0 && state.showdown?.damagePhase === 'post_cleanup') {
          drainPostCombatCleanupAndFinish(state);
        }
      } else {
        state.chainPriority = nextSeat;
      }
      runCleanupAndDrain(state);
      return state;
    }

    if (state.showdown) {
      state.showdown.consecutivePasses += 1;
      if (state.showdown.consecutivePasses >= 2) {
        resolveShowdownClose(state);
      } else {
        const nextSeat = opponentOf(seat);
        state.showdown.focus = nextSeat;
        state.showdown.priority = nextSeat;
      }
      runCleanupAndDrain(state);
      return state;
    }
    return state;
  }

  // --- END TURN ---
  if (action.type === 'END_TURN') {
    if (state.chain.length === 0 && !state.showdown && state.phase === 'MAIN' && seat === state.turnPlayer) {
      endTurn(state);
    }
    return state;
  }

  return state;
}

const RESOURCE_ONLY_LEGENDS = new Set([
  'ogn-247-298', // Daughter of the Void (+1 Spell Power)
  'ogn-253-298', // Hand of Noxus (+1 Energy)
  'sfd-189-221', // Ornn Legend (+1 Gear Power)
  'unl-197-219', // Diana Legend (+1 Showdown Energy)
  'rad-143-167', // Mordekaiser Legend (+1 Unit/Gear Power)
]);
const RESOURCE_ONLY_GEARS = new Set([
  'tok-gold',
  'ogn-098-298',
  'ogn-040-298',
  'ogn-081-298',
  'ogn-120-298',
  'ogn-163-298',
  'ogn-204-298',
  'ogn-245-298',
]);

function hasAnyReactionOption(state: GameState, seat: Seat): boolean {
  const opp = opponentOf(seat);
  if (state.players[opp].opponentsLockedThisTurn) return false;
  const player = state.players[seat];
  const hasJaxQuickDraw = state.units.some((u) => u.controller === seat && u.cardId === 'sfd-054-221');

  // 1. Hand + Champion Zone cards (Reaction, Quick-Draw Equipment, Ambush Units!)
  const candidates: Array<{ zone: 'hand' | 'champion'; card: CardInstance }> = player.hand.map((c) => ({ zone: 'hand', card: c }));
  if (player.championZone) candidates.push({ zone: 'champion', card: player.championZone });

  for (const { zone, card: c } of candidates) {
    const d = CARDS[c.cardId];
    if (!d) continue;
    if (d.cardType === 'Spell' && player.spellsLockedThisTurn) continue;
    const isReaction = d.keywords.includes('Reaction');
    const isQuickDraw = d.keywords.includes('Quick-Draw') || (Boolean(d.isEquipment) && hasJaxQuickDraw);
    const isAmbush = d.keywords.includes('Ambush') && d.cardType === 'Unit' && validUnitDeployLocations(state, seat, c.cardId).length > 0;
    if (!isReaction && !isQuickDraw && !isAmbush) continue;
    const cost = queryCardCost(state, seat, c.cardId, { sourceZone: zone });
    if (d.cardType === 'Spell' && !canSpellHaveTargets(state, seat, c.cardId, undefined, { ...cost, isSpell: true })) continue;
    if (
      solvePayment(state, seat, cost.energy, cost.power, cost.powerDomain, {
        isSpell: d.cardType === 'Spell',
        isGear: d.cardType === 'Gear',
        powerDomainsAllowed: cost.powerDomains,
      })
    ) {
      return true;
    }
  }

  // 2. Trash Flow spells that also have Reaction timing
  if (!player.spellsLockedThisTurn) {
    for (const tc of player.trash) {
      const d = CARDS[tc.cardId];
      if (!d || d.cardType !== 'Spell' || !d.keywords.includes('Flow') || !d.keywords.includes('Reaction')) continue;
      const fE = d.flowCostEnergy ?? 0;
      const fP = d.flowCostPower ?? 1;
      const fDom = d.domains[0] ?? 'Any';
      if (!canSpellHaveTargets(state, seat, tc.cardId, undefined, { energy: fE, power: fP, powerDomain: fDom, powerDomains: d.domains, isSpell: true })) continue;
      if (solvePayment(state, seat, fE, fP, fDom, { isSpell: true, powerDomainsAllowed: d.domains })) return true;
    }
  }

  // 3. Ready face-down Hidden cards on Battlefields (gain Reaction on turn after hiding!)
  for (const bf of state.battlefields) {
    for (const h of bf.hiddenCards) {
      if (h.controller !== seat || state.turn <= h.hiddenOnTurn) continue;
      const d = CARDS[h.cardId];
      if (!d) continue;
      if (d.cardType === 'Spell' && (player.spellsLockedThisTurn || !canSpellHaveTargets(state, seat, h.cardId, bf.index))) continue;
      return true;
    }
  }

  // 4. Non-resource Reaction-timing Legend abilities
  const legDef = CARDS[player.legendCardId];
  if (
    legDef?.hasActivated &&
    legDef.activatedTiming === 'reaction' &&
    !player.legendExhausted &&
    !RESOURCE_ONLY_LEGENDS.has(player.legendCardId)
  ) {
    if (solvePayment(state, seat, legDef.activatedCostEnergy ?? 0, legDef.activatedCostPower ?? 0, 'Any')) {
      return true;
    }
  }

  // 5. Non-resource Reaction-timing Gear abilities
  for (const g of player.gear) {
    const gDef = CARDS[g.cardId];
    if (!gDef?.hasActivated || gDef.activatedTiming !== 'reaction') continue;
    if (RESOURCE_ONLY_GEARS.has(g.cardId)) continue;
    if (gDef.activatedExhausts && g.exhausted) continue;
    if (solvePayment(state, seat, gDef.activatedCostEnergy ?? 0, gDef.activatedCostPower ?? 0, 'Any')) {
      return true;
    }
  }

  return false;
}

function drainQueuedTriggersOntoChain(state: GameState): void {
  if (state.pendingQueue.length === 0 || state.pendingChoice) return;
  const trig = state.pendingQueue.shift()!;
  state.chain.push({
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
  continueChainPriorityOrResolve(state, opponentOf(trig.controller));
}

function resolveSingleTopOfChain(state: GameState): void {
  if (state.chain.length === 0) return;
  const item = state.chain.pop()!;
  state.chainPasses = 0;
  state.chainPriority = null;

  if (item.snapshotCard) {
    if (item.banishOnLeaveChain) {
      state.players[item.snapshotCard.owner].banishment.push(item.snapshotCard);
    } else {
      state.players[item.snapshotCard.owner].trash.push(item.snapshotCard);
    }
  }

  const advancesShowdownFocus = item.kind === 'spell' || item.kind === 'ability';

  if (item.countered) {
    logEvent(state, item.controller, 'SPELL_COUNTER', `${item.label} was countered and had no effect.`, {
      sourceCardId: item.sourceCardId,
      sourceUid: item.sourceUid,
      targetUids: item.targetUids.length ? [...item.targetUids] : undefined,
      targetChainUid: item.targetChainUid,
      targetLocations: item.targetLocations?.length ? [...item.targetLocations] : undefined,
      battlefieldIndex: item.targetBattlefield,
    });
  } else {
    if (item.kind === 'spell') {
      logEvent(state, item.controller, 'SPELL_RESOLVE', `${item.label} resolved.`, {
        sourceCardId: item.sourceCardId,
        sourceUid: item.sourceUid,
        targetUids: item.targetUids.length ? [...item.targetUids] : undefined,
        targetChainUid: item.targetChainUid,
        targetLocations: item.targetLocations?.length ? [...item.targetLocations] : undefined,
        battlefieldIndex: item.targetBattlefield,
      });
    }
    resolveChainEffect(state, item);
  }

  // When the final player-initiated Spell/Ability on the Chain finishes during a Showdown, Focus passes to next player (Core Rules 346)
  if (!state.pendingChoice && state.chain.length === 0 && state.showdown && state.showdown.damagePhase === 'none' && advancesShowdownFocus) {
    state.showdown.consecutivePasses = 0;
    const nextSeat = opponentOf(state.showdown.focus);
    state.showdown.focus = nextSeat;
    state.showdown.priority = nextSeat;
  }
}

/**
 * Core Rules 340.3–340.4:
 * After any item is added to OR resolved from the Chain, re-open Reaction priority before resolving the next item.
 * Only auto-resolves immediately when neither player has a legal Reaction!
 */
function continueChainPriorityOrResolve(state: GameState, firstCheckSeat?: Seat): void {
  let guard = 0;
  let nextFirst = firstCheckSeat;
  while (guard++ < 40) {
    if (state.pendingChoice || state.winner !== null) return;
    if (state.chain.length === 0) {
      state.chainPriority = null;
      state.chainPasses = 0;
      return;
    }
    // Declare independent targets for Repeat copies or post-cost spells waiting on the Chain
    const pendingDecl = [...state.chain].reverse().find((c) => c.needsTargetDecl);
    if (pendingDecl) {
      pendingDecl.needsTargetDecl = false;
      declareSpellTargetsOnCast(state, pendingDecl);
      if (state.pendingChoice) {
        state.chainPriority = null;
        state.chainPasses = 0;
        return;
      }
      continue;
    }
    const check1 = nextFirst ?? (state.showdown ? state.showdown.focus : state.turnPlayer);
    nextFirst = undefined;
    const check2 = opponentOf(check1);
    if (hasAnyReactionOption(state, check1)) {
      state.chainPriority = check1;
      state.chainPasses = 0;
      return;
    }
    if (hasAnyReactionOption(state, check2)) {
      state.chainPriority = check2;
      state.chainPasses = 1;
      return;
    }
    resolveSingleTopOfChain(state);
    if (state.pendingChoice) return;
  }
}

/**
 * Hidden-Information Projection `view(state, seat)` (KB card-games.md §3):
 * Redacts opponent's hand card IDs, Main Deck order, Rune Deck order, and opponent's face-down Hidden cards!
 */
export function view(state: GameState, seat: Seat): GameState {
  const masked = cloneState(state);
  const opp = opponentOf(seat);
  let hiddenIdx = 1;

  // Mask opponent hand
  masked.players[opp].hand = masked.players[opp].hand.map(() => ({
    uid: `hidden-hand-${hiddenIdx++}`,
    cardId: 'HIDDEN',
    owner: opp,
    controller: opp,
  }));

  // Mask BOTH decks' secret order (Rule 108.4.e & 108.5.d):
  // Own deck keeps cardIds sorted for open-info deck viewer (Rule 30), hiding draw order;
  // Opponent deck is completely masked!
  masked.players[seat].mainDeck = [...masked.players[seat].mainDeck]
    .sort((a, b) => a.cardId.localeCompare(b.cardId))
    .map((c, i) => ({ ...c, uid: `own-deck-${i}` }));

  masked.players[opp].mainDeck = masked.players[opp].mainDeck.map((_, i) => ({
    uid: `hidden-deck-${i}`,
    cardId: 'HIDDEN',
    owner: opp,
    controller: opp,
  }));

  masked.players[opp].runeDeck = masked.players[opp].runeDeck.map((_, i) => ({
    uid: `hidden-rdeck-${i}`,
    cardId: 'HIDDEN',
    domain: 'Fury',
    exhausted: false,
  }));

  // Mask opponent's face-down Hidden cards on Battlefields (Rule 107.3.f)
  for (const bf of masked.battlefields) {
    bf.hiddenCards = bf.hiddenCards.map((h, i) =>
      h.controller === opp
        ? { ...h, uid: `hidden-bf${bf.index}-${i}`, cardId: 'HIDDEN' }
        : h
    );
  }

  return masked;
}

export interface MatchTrace {
  version: 1;
  config: MatchConfig;
  actions: Action[];
}

export function makeTrace(state: GameState): MatchTrace {
  return {
    version: 1,
    config: state.meta,
    actions: state.actionHistory,
  };
}

export function replayTrace(trace: MatchTrace): GameState {
  let st = createGame(trace.config);
  for (const act of trace.actions) {
    st = apply(st, act);
  }
  return st;
}
