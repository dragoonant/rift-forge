// Rift Forge — Card Value Theory & Deck-Combo Tactical AI Ladder (Easy / Normal / Hard)
// Follows KB card-games.md §4:
// - Strict view(state, seat) hidden-info isolation (never peeks at face-down/opponent hand cards)
// - Scores every candidate against the do-nothing baseline at the same horizon
// - Separates permanent board value from ephemeral turn/combat buffs (prevents Vi/Sett/combat-trick waste)
// - Models Card Value Theory: card advantage, 2-for-1s, Rune-recycling tax, Trash recursion value,
//   lethal thresholds, and engine/aura valuation across all 12 Origins Champion Legend decks
// - Deterministic even-stride sampling + 2-ply combo & Showdown minimax lookahead on Hard
import { CARDS } from '../data/cards.ts';
import {
  activeSeat,
  apply,
  baseOf,
  bfLoc,
  isBattlefieldLoc,
  isLegionActive,
  legalActions,
  lethalDamageNeeded,
  locToBfIndex,
  opponentOf,
  previewCombat,
  queryCardCost,
  queryUnitKeywords,
  queryUnitMight,
  unitsAt,
  validStandardMoveDestinations,
  view,
} from '../engine/index.ts';
import type {
  Action,
  AiDifficulty,
  BoardUnit,
  ChoiceOption,
  CombatForecast,
  GameState,
  PendingChoice,
  Seat,
} from '../engine/types.ts';

// Auto-paid resource abilities already invoked optimally by solvePayment() in resources.ts.
// Filtering them (like TAP_RUNE / RECYCLE_RUNE) prevents wasting Legends/Seals for floating mana
// before END_TURN and frees candidate slots for real tactical actions.
const AUTO_PAID_RESOURCE_GEAR_IDS = new Set([
  'ogn-040-298', // Seal of Rage
  'ogn-081-298', // Seal of Focus
  'ogn-098-298', // Energy Conduit
  'ogn-120-298', // Seal of Insight
  'ogn-163-298', // Seal of Strength
  'ogn-204-298', // Seal of Discord
  'ogn-245-298', // Seal of Unity
]);

const AUTO_PAID_RESOURCE_LEGEND_IDS = new Set([
  'ogn-247-298', // Daughter of the Void (Kai'Sa — auto-used on Spells)
  'ogn-253-298', // Hand of Noxus (Darius — auto-used when Legion active)
]);

// Legion payoff cards that lose huge value if played as the 1st card of a turn when an enabler exists.
const LEGION_PAYOFF_IDS = new Set([
  'ogn-012-298', // Noxus Hopeful (-2E)
  'ogn-218-298', // Vanguard Captain (+2 Recruits)
  'ogn-217-298', // Trifarian Gloryseeker (+1 buff)
  'ogn-016-298', // Dangerous Duo (+2M)
  'ogn-243-298', // Darius, Executioner (enters ready)
  'ogn-254-298', // Noxian Guillotine (instant kill)
]);

// Damage spells that benefit from Ravenborn Tome (+1 Bonus Damage) and lethal threshold checks.
const DAMAGE_SPELL_IDS = new Set([
  'ogn-005-298', // Disintegrate (3 dmg + draw if killed)
  'ogn-009-298', // Hextech Ray (3 dmg)
  'ogn-014-298', // Sky Splitter (5 dmg)
  'ogn-029-298', // Falling Star (2x3 dmg)
  'ogn-008-298', // Get Excited! (discard -> dmg)
  'ogn-024-298', // Void Seeker (4 dmg + draw 1)
  'ogn-133-298', // Flurry of Blades (1 to all foes at BF)
  'ogn-250-298', // Stormbringer (board wipe from Base)
  'ogn-252-298', // Super Mega Death Rocket! (5 dmg)
  'ogn-256-298', // Fox-Fire (4 dmg split)
  'ogn-248-298', // Icathian Rain (6x2 dmg)
  'ogn-127-298', // Cannon Barrage (2 to all foes at BF)
]);

// Pure temporary combat tricks (expire at end of turn/combat) — avoid wasting outside combat/attacks!
const TEMP_COMBAT_TRICK_IDS = new Set([
  'ogn-004-298', // Cleave (Assault 3)
  'ogn-058-298', // Discipline (+2M, draw 1)
  'ogn-046-298', // En Garde (+2/+4M)
  'ogn-093-298', // Smoke Screen (-4M)
  'ogn-095-298', // Stupefy (-1M, draw 1)
  'ogn-154-298', // Primal Strength (+4M)
  'ogn-206-298', // Back to Back (+2M to 2 allies)
  'ogn-207-298', // Call to Glory (+3M)
  'ogn-266-298', // Siphon Power (+1 allies / -1 foes at BF)
  'ogn-233-298', // Grand Strategem (+5M to all allies)
]);

// High-value Trash recursion cards that should not be blindly recycled by Vi or Forge.
const TRASH_RECURSION_IDS = new Set([
  'ogn-252-298', // Super Mega Death Rocket! (returns on Conquer)
  'ogn-037-298', // Immortal Phoenix (returns on enemy kill)
]);

// Discard-enabler cards (Jinx archetype) that turn Scrapheap/Flame Chompers into card advantage.
const DISCARD_ENABLER_IDS = new Set([
  'ogn-003-298', // Chemtech Enforcer
  'ogn-008-298', // Get Excited!
  'ogn-030-298', // Jinx, Demolitionist
  'ogn-185-298', // Traveling Merchant
]);

// Stun-enabler cards (Leona archetype) that unlock Solari Chief, Leona Zealot, Eclipse Herald, Solari Shrine.
const STUN_ENABLER_IDS = new Set([
  'ogn-050-298', // Rune Prison
  'ogn-051-298', // Solari Shieldbearer
  'ogn-238a-298', // Leona, Determined
  'ogn-262-298', // Zenith Blade
]);

function deterministicHash(seed: number, step: number): number {
  let h = (seed ^ Math.imul(step + 1, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Permanent Might excluding temporary end-of-turn and combat-only buffs. */
function permanentMight(state: GameState, u: BoardUnit): number {
  return Math.max(0, queryUnitMight(state, u) - u.tempMightTurn - u.tempMightCombat);
}

/** Extra permanent board value for synergy/card-advantage engines (both to deploy & to remove!). */
function unitEngineBonus(state: GameState, u: BoardUnit): number {
  const onBf = isBattlefieldLoc(u.location);
  const seat = u.controller;
  switch (u.cardId) {
    case 'ogn-236-298': return 44; // Karthus, Eternal (doubles Deathknells)
    case 'ogn-246-298': return 38; // Viktor, Leader (free Recruits on death)
    case 'ogn-118-298': return 36; // Wraith of Echoes (draw 1 on friendly death)
    case 'ogn-073-298': return onBf ? 46 : 14; // Sona, Harmonious (ready 4 Runes at EOT while at BF)
    case 'ogn-066a-298': return onBf ? 52 : 16; // Ahri, Alluring (+1 bonus VP on Hold!)
    case 'ogn-119a-298': return onBf ? 28 : 10; // Ahri, Inquisitive (-2M to attackers)
    case 'ogn-084-298': return onBf ? 36 : 14; // Eager Apprentice (-1E on spells at BF)
    case 'ogn-103-298': return 22; // Ravenbloom Student (grows on spells)
    case 'ogn-027-298': return 30; // Darius, Trifarian (+2M & ready on 2nd card)
    case 'ogn-243-298': return 24; // Darius, Executioner (+1M aura to allies here)
    case 'ogn-202a-298': return 26; // Jinx, Rebel (ready +1M on discard)
    case 'ogn-139-298': return 32; // Cithria of Cloudfield (buffs every subsequent unit)
    case 'ogn-151-298': return onBf ? 30 : 12; // Lee Sin, Centered (+2M aura to buffed allies)
    case 'ogn-078-298': return 20; // Lee Sin, Ascetic (stackable buffs)
    case 'ogn-232-298': return permanentMight(state, u) >= 5 ? 42 : 14; // Fiora, Victorious (Mighty = Deflect+Ganking+Shield!)
    case 'ogn-079a-298': return 28; // Leona, Zealot (-8M to stunned foes)
    case 'ogn-059-298': return 24; // Eclipse Herald (ready +1M on stun)
    case 'ogn-205-298': return 22 + Math.min(u.movedThisTurn, 3) * 18; // Yasuo, Windrider (3 moves = +1 VP!)
    case 'ogn-189-298': return 18 + (u.movedThisTurn >= 2 ? 34 : u.movedThisTurn * 12); // Kayn, Unleashed (2 moves = immune!)
    case 'ogn-159-298': return 30; // Warwick, Hunter (kills all damaged foes on attack!)
    case 'ogn-162a-298': return 28; // Miss Fortune, Captain (ready ally/Rune on move)
    case 'ogn-240-298': return 22; // Sett, Kingpin (+1M per buffed ally)
    case 'ogn-039-298': return 32; // Kai'Sa, Survivor (draw 1 on Conquer)
    case 'ogn-112a-298': return 34; // Kai'Sa, Evolutionary (free spell from Trash on Conquer)
    case 'ogn-055-298': return onBf && unitsAt(state, u.location, seat).length === 1 ? 22 : 4; // Wielder of Water (alone +2M)
    case 'ogn-167-298': return 18; // Ember Monk (+2M on Hidden reveal)
    case 'ogn-096-298': return 16; // Watchful Sentry (Deathknell: draw 1)
    case 'ogn-216-298': return 14; // Soaring Scout (Deathknell: channel 1 Rune)
    case 'ogn-239-298': return 20; // Machine Evangel (Deathknell: 3 Recruits)
    case 'ogn-065-298': return u.buffs > 0 ? 14 : 4; // Wizened Elder (bonus +1M when buffed)
    default: return 0;
  }
}

/** Permanent card-advantage / tempo value for Gear in play. */
function gearEngineBonus(state: GameState, seat: Seat, cardId: string): number {
  switch (cardId) {
    case 'ogn-101-298': {
      // Mushroom Pouch: draw 1 per Hidden card at Beginning Phase
      const hiddenCount = state.battlefields.reduce(
        (n, bf) => n + bf.hiddenCards.filter((h) => h.controller === seat).length,
        0
      );
      return 28 + hiddenCount * 24;
    }
    case 'ogn-072-298': return 34; // Solari Shrine (draw 1 on stunned kill)
    case 'ogn-063-298': return 32; // Spirit's Refuge (Deflect to buffed allies)
    case 'ogn-143-298': return 28; // Pirate's Haven (+1M on ready)
    case 'ogn-077-298': return 32; // Zhonya's Hourglass (death save)
    case 'ogn-124-298': return 28; // Arena Bar (permanent buff every turn)
    case 'ogn-032-298': return 24; // Ravenborn Tome (+1 Bonus Damage)
    case 'ogn-021-298': return 24; // Sun Disc (ready units on Legion)
    case 'ogn-017-298': return 24; // Iron Ballista (2 dmg ping)
    case 'ogn-212-298': return 14; // Forge of the Future (keep alive unless Burn Out / grave hate)
    default: return 24;
  }
}

/**
 * Shallow-clone state with a single unit's tempMightTurn adjusted by `delta` so we can run
 * exact `previewCombat()` threshold checks without mutating state.
 */
function simulateUnitCombatWithExtraMight(
  state: GameState,
  unit: BoardUnit,
  movers: BoardUnit[],
  bfIdx: 0 | 1,
  deltaMight: number
): CombatForecast {
  if (deltaMight === 0) return previewCombat(state, movers, bfIdx);
  const modUnit: BoardUnit = { ...unit, tempMightTurn: unit.tempMightTurn + deltaMight };
  const simState: GameState = {
    ...state,
    units: state.units.map((u) => (u.uid === unit.uid ? modUnit : u)),
  };
  const simMovers = movers.map((m) => (m.uid === unit.uid ? modUnit : m));
  return previewCombat(simState, simMovers, bfIdx);
}

/** Numeric combat outcome quality for threshold comparison (higher = better for attacker). */
function forecastQuality(fc: CombatForecast, seat: Seat, state: GameState, keyUnitUid?: string): number {
  const myLost = fc.attackers.reduce((s, a) => s + (a.willDie ? a.baseMight + 2 : 0), 0);
  const foeLost = fc.defenders.reduce((s, d) => s + (d.willDie ? d.baseMight + 2 : 0), 0);
  const keySurvives = keyUnitUid ? !fc.attackers.some((a) => a.uid === keyUnitUid && a.willDie) : true;
  let q = (foeLost - myLost) * 18;
  if (fc.outcome === 'attacker_wins') {
    q += 120;
    if (fc.willConquer) q += 60;
    if (keySurvives) q += 45;
    if (state.players[seat].points >= state.victoryScore - 1 && !fc.isFinalPointRestricted) q += 400;
  } else if (fc.outcome === 'mutual_wipe') {
    q += 10;
  } else if (fc.outcome === 'stalemate_recall') {
    q -= 40;
  } else {
    q -= 140;
  }
  return q;
}

/**
 * Exact combat-threshold oracle for ephemeral Might pumps (Vi, Destructive; Sett, Brawler; combat tricks).
 * Returns TRUE if and only if adding between `minStep` and `maxTotalExtra` temporary Might to `unit`
 * genuinely flips a reachable contested combat (or active Showdown) into a meaningfully better outcome
 * that `unit` did NOT already achieve cleanly without pumping!
 */
function canUnitProfitablyUseTempMight(
  state: GameState,
  seat: Seat,
  unit: BoardUnit,
  minStep: number,
  maxTotalExtra: number
): boolean {
  if (unit.controller !== seat || unit.stunned) return false;
  const opp = opponentOf(seat);

  // Case 1: Active Combat Showdown at unit's Battlefield
  if (state.showdown?.isCombat) {
    const bfIdx = state.showdown.battlefieldIndex;
    if (locToBfIndex(unit.location) !== bfIdx) return false;
    const foes = unitsAt(state, bfLoc(bfIdx), opp);
    if (foes.length === 0) return false;
    const baseFc = previewCombat(state, [], bfIdx);
    const isAttacker = state.showdown.attacker === seat;
    if (isAttacker && baseFc.outcome === 'attacker_wins' && !baseFc.attackers.some((a) => a.uid === unit.uid && a.willDie)) {
      return false; // Already winning cleanly with this unit surviving!
    }
    const simFc = simulateUnitCombatWithExtraMight(state, unit, [], bfIdx, minStep);
    return forecastQuality(simFc, seat, state, unit.uid) > forecastQuality(baseFc, seat, state, unit.uid) + 15;
  }

  // Case 2: Our own Neutral Open Main Phase — unit MUST be ready to attack a contested Battlefield!
  if (state.phase !== 'MAIN' || state.turnPlayer !== seat || unit.exhausted) return false;

  const dests = validStandardMoveDestinations(state, unit).filter(isBattlefieldLoc);
  for (const dest of dests) {
    const bfIdx = locToBfIndex(dest);
    if (bfIdx === null) continue;
    const foes = unitsAt(state, dest, opp);
    if (foes.length === 0) continue; // Empty BF is already a free Conquer with 0 extra Might!

    // Check solo attack AND squad attack with other ready allies at the same origin
    const squad = state.units.filter(
      (u) => u.controller === seat && u.location === unit.location && !u.exhausted && !u.stunned
    );
    const groups = squad.length > 1 ? [[unit], squad] : [[unit]];

    for (const movers of groups) {
      const baseFc = previewCombat(state, movers, bfIdx);
      const unitAlreadySurvivesWin =
        baseFc.outcome === 'attacker_wins' && !baseFc.attackers.some((a) => a.uid === unit.uid && a.willDie);
      if (unitAlreadySurvivesWin) continue; // Already wins cleanly without wasting resources!

      const baseQ = forecastQuality(baseFc, seat, state, unit.uid);
      for (let extra = minStep; extra <= maxTotalExtra; extra += minStep) {
        const upFc = simulateUnitCombatWithExtraMight(state, unit, movers, bfIdx, extra);
        const upQ = forecastQuality(upFc, seat, state, unit.uid);
        // Must either turn a loss/stalemate/wipe into attacker_wins, OR turn a loss into a profitable wipe!
        const flipsToWin = upFc.outcome === 'attacker_wins' && baseFc.outcome !== 'attacker_wins';
        const savesKeyUnitInWin =
          upFc.outcome === 'attacker_wins' &&
          baseFc.outcome === 'attacker_wins' &&
          baseFc.attackers.some((a) => a.uid === unit.uid && a.willDie) &&
          !upFc.attackers.some((a) => a.uid === unit.uid && a.willDie);
        const flipsToProfitableTrade =
          baseFc.outcome === 'defender_wins' &&
          upFc.outcome === 'mutual_wipe' &&
          upQ > baseQ + 80 &&
          upFc.defenders.some((d) => d.willDie && d.baseMight >= 4);
        if (flipsToWin || savesKeyUnitInWin || flipsToProfitableTrade) {
          return true;
        }
      }
    }
  }
  return false;
}

/** Check whether any ready friendly unit can currently attack a contested Battlefield this turn. */
function hasReadyAttackerForContestedBf(state: GameState, seat: Seat): boolean {
  if (state.phase !== 'MAIN' || state.turnPlayer !== seat) return false;
  const opp = opponentOf(seat);
  return state.units.some((u) => {
    if (u.controller !== seat || u.exhausted || u.stunned) return false;
    return validStandardMoveDestinations(state, u).some(
      (d) => isBattlefieldLoc(d) && unitsAt(state, d, opp).length > 0
    );
  });
}

/** Estimate total available Energy right now (pool + ready Runes + Energy Conduit + Legion Darius). */
function availableEnergyNow(state: GameState, seat: Seat): number {
  const me = state.players[seat];
  let e = me.runePool.energy;
  e += me.runes.filter((r) => !r.exhausted).length;
  e += me.gear.filter((g) => !g.exhausted && g.cardId === 'ogn-098-298').length;
  if (me.legendCardId === 'ogn-253-298' && !me.legendExhausted && me.cardsPlayedThisTurn > 0) e += 1;
  return e;
}

/**
 * Rich Card Value Theory state evaluator for `seat` from visible information only (view-safe!).
 */
export function evaluateState(state: GameState, seat: Seat): number {
  if (state.winner === seat) return 100_000;
  if (state.winner !== null) return -100_000;

  const opp = opponentOf(seat);
  const me = state.players[seat];
  const foe = state.players[opp];

  let score = 0;

  // 1. Victory Points (exponentially steeper near Victory Score)
  score += me.points * 275;
  score -= foe.points * 290;
  if (me.points >= state.victoryScore - 1) score += 240;
  if (foe.points >= state.victoryScore - 1) score -= 350;

  // 2. Battlefield Control (Holding scores at Beginning Phase of next turn!)
  const hasReadyWarwick =
    state.phase === 'MAIN' &&
    state.turnPlayer === seat &&
    state.units.some((u) => u.controller === seat && u.cardId === 'ogn-159-298' && !u.exhausted && !u.stunned);

  for (const bf of state.battlefields) {
    const loc = bfLoc(bf.index);
    const myHere = unitsAt(state, loc, seat);
    const foeHere = unitsAt(state, loc, opp);
    if (bf.controller === seat) {
      score += 140;
      if (me.points >= state.victoryScore - 1) score += 280; // Holding wins!
    } else if (bf.controller === opp) {
      score -= 150;
      if (foe.points >= state.victoryScore - 1) score -= 400; // Must contest enemy Hold-for-win!
    }
    if (myHere.length > 0 && foeHere.length === 0) score += 28;
    if (foeHere.length > 0 && myHere.length === 0) score -= 34;

    // Friendly Hidden cards at controlled Battlefields are real ambush + card tempo
    const myHidden = bf.hiddenCards.filter((h) => h.controller === seat).length;
    const foeHidden = bf.hiddenCards.filter((h) => h.controller === opp).length;
    score += myHidden * 36 - foeHidden * 26;
  }

  // 3. Board Presence: STRICTLY SEPARATE Permanent vs Ephemeral Might!
  // Why: tempMightTurn / tempMightCombat vanish at Ending Phase. Scoring them at permanent
  // weight caused the AI to burn Trash (Vi), permanent Buffs (Sett), and combat tricks outside combat.
  const myCanAttackBf = new Set<0 | 1>();
  if (state.phase === 'MAIN' && state.turnPlayer === seat) {
    for (const u of state.units) {
      if (u.controller !== seat || u.exhausted || u.stunned) continue;
      for (const d of validStandardMoveDestinations(state, u)) {
        const idx = locToBfIndex(d);
        if (idx !== null) myCanAttackBf.add(idx);
      }
    }
  }

  for (const u of state.units) {
    const permM = permanentMight(state, u);
    const tempM = u.tempMightTurn + u.tempMightCombat;
    const onBf = isBattlefieldLoc(u.location);
    const bfIdx = locToBfIndex(u.location);
    const inActiveCombat = Boolean(state.showdown?.isCombat && bfIdx === state.showdown.battlefieldIndex);

    // Permanent body value + buff value + engine/synergy value
    let val = permM * 18 + 20 + u.buffs * 15 + unitEngineBonus(state, u);
    if (onBf) val += 16;
    if (!u.exhausted) val += 8;

    // Sett Legend (The Boss): extra protection value for buffed friendly units!
    if (u.buffs > 0 && state.players[u.controller].legendCardId === 'ogn-269-298') {
      val += 12;
    }

    // Ephemeral Might: full value ONLY during active Combat! Tiny potential ONLY if ready to attack a foe!
    if (tempM !== 0) {
      if (inActiveCombat) {
        val += tempM * 15;
      } else if (
        u.controller === seat &&
        state.phase === 'MAIN' &&
        state.turnPlayer === seat &&
        !u.exhausted &&
        !u.stunned &&
        validStandardMoveDestinations(state, u).some((d) => isBattlefieldLoc(d) && unitsAt(state, d, opp).length > 0)
      ) {
        // Tiny credit (capped) — never enough to outweigh losing Trash, a Buff, or a card!
        val += Math.min(tempM, 6) * 2;
      }
      // Exhausted unit or no contested attack -> tempMight is worth literally 0!
    }

    // Stunned units lose combat contribution & trigger Leona synergies
    if (u.stunned) {
      val -= permM * 9 + 10;
      if (u.controller === opp && state.units.some((a) => a.controller === seat && a.cardId === 'ogn-079a-298')) {
        val -= 14; // Leona, Zealot shreds stunned enemies
      }
    }

    // Marked damage: Ending Phase heals all units! Only value damage in Combat, with Warwick, or reachable attack.
    if (u.damage > 0) {
      if (inActiveCombat) {
        val -= u.damage * 11;
      } else if (u.controller === opp && bfIdx !== null) {
        if (hasReadyWarwick) {
          val -= 38; // Warwick insta-kills ANY damaged enemy unit!
        } else if (myCanAttackBf.has(bfIdx)) {
          val -= u.damage * 4;
        }
      }
    }

    if (u.controller === seat) score += val;
    else score -= val * 1.07;
  }

  // 4. Card Value Theory Economics: Card Advantage, Rune Economy, Gear Engines, Trash Value
  // Runes: early Runes (first 5) are critical compounding tempo — recycling one hurts!
  const runeVal = (count: number) => Math.min(count, 5) * 34 + Math.max(0, count - 5) * 20;
  score += runeVal(me.runes.length) - runeVal(foe.runes.length) * 0.94;
  score += me.runes.filter((r) => !r.exhausted).length * 4;

  // Gear engines
  for (const g of me.gear) score += gearEngineBonus(state, seat, g.cardId);
  for (const g of foe.gear) score -= gearEngineBonus(state, opp, g.cardId);

  // Hand Card Advantage (spending a card must earn >= ~30 real board/VP/draw value!)
  score += Math.min(me.hand.length, 7) * 30 - Math.min(foe.hand.length, 7) * 27;

  // Jinx Loose Cannon Legend: draws 1 at Beginning Phase if hand <= 1 -> reward aggressive hand-emptying!
  if (me.legendCardId === 'ogn-251-298' && me.hand.length <= 1) {
    score += 32;
  }
  if (foe.legendCardId === 'ogn-251-298' && foe.hand.length <= 1) {
    score -= 26;
  }

  // Champion Zone availability
  if (me.championZone) score += 26;
  if (foe.championZone) score -= 24;

  // Trash Value & Burn-Out Protection (recycling Trash for nothing is negative!)
  const myBurnOutMult = me.mainDeck.length <= 10 ? 7 : 3;
  score += Math.min(me.trash.length, 15) * myBurnOutMult;
  for (const c of me.trash) {
    if (TRASH_RECURSION_IDS.has(c.cardId)) score += 20; // SMDR / Immortal Phoenix are real card advantage!
  }
  if (me.deckId === 'kaisa-void-arcana') {
    // Kai'Sa, Evolutionary casts spells from Trash on Conquer
    const spellsInTrash = me.trash.filter((c) => CARDS[c.cardId]?.cardType === 'Spell').length;
    score += Math.min(spellsInTrash, 6) * 5;
  }

  // Active same-turn combo setup flags (reward Confront / Ravenborn Tome / Sun Disc when follow-ups exist!)
  if (state.phase === 'MAIN' && state.turnPlayer === seat) {
    const hasHandUnit =
      me.hand.some((c) => CARDS[c.cardId]?.cardType === 'Unit') || Boolean(me.championZone);
    if (me.unitsEnterReadyThisTurn && hasHandUnit) score += 24;
    if (me.nextUnitEntersReady && hasHandUnit) score += 20;
    if (me.nextSpellBonusDamage > 0 && me.hand.some((c) => DAMAGE_SPELL_IDS.has(c.cardId))) {
      score += 24 * me.nextSpellBonusDamage;
    }
  }

  return score;
}

/**
 * Filter redundant manual Rune & auto-paid resource actions — solvePayment() invokes them optimally
 * when paying for real cards/abilities, preventing wasted taps for floating mana.
 */
function candidateActions(state: GameState, seat: Seat): Action[] {
  const all = legalActions(state);
  const me = state.players[seat];
  const filtered = all.filter((a) => {
    if (a.type === 'TAP_RUNE' || a.type === 'RECYCLE_RUNE') return false;
    if (a.type === 'ACTIVATE_GEAR') {
      const g = me.gear.find((x) => x.uid === a.gearUid);
      if (g && AUTO_PAID_RESOURCE_GEAR_IDS.has(g.cardId)) return false;
    }
    if (a.type === 'ACTIVATE_LEGEND') {
      if (AUTO_PAID_RESOURCE_LEGEND_IDS.has(me.legendCardId)) return false;
    }
    return true;
  });
  return filtered.length > 0 ? filtered : all;
}

/**
 * Deck-Archetype-Aware Mulligan: keeps low-curve enablers, ramp, and signature engines;
 * mulligans clunky 6+ cost cards and slow non-ramp spells.
 */
function chooseMulligan(state: GameState, seat: Seat, diff: AiDifficulty): Action {
  const me = state.players[seat];
  const hand = me.hand;
  if (diff === 'easy') {
    const high = hand.filter((c) => (CARDS[c.cardId]?.energy ?? 0) >= 6).slice(0, 1);
    return { type: 'MULLIGAN_SUBMIT', cardUids: high.map((c) => c.uid) };
  }

  const scored = hand.map((c) => {
    const d = CARDS[c.cardId];
    if (!d) return { uid: c.uid, badness: 0 };
    let badness = 0;

    // Curve fundamentals
    if (d.energy >= 6) badness += 45;
    else if (d.energy === 5) badness += 20;
    else if (d.energy <= 2 && d.cardType === 'Unit') badness -= 32;
    else if (d.energy === 3 && d.cardType === 'Unit') badness -= 24;

    if (d.cardType === 'Spell' && d.energy >= 4) badness += 22;
    if (TEMP_COMBAT_TRICK_IDS.has(d.id) && d.energy >= 3) badness += 18;

    // Archetype-specific keeps!
    if (d.id === 'ogn-134-298' || d.id === 'ogn-138-298') badness -= 35; // Mobilize / Catalyst ramp
    if (d.id === 'ogn-182-298' || d.id === 'ogn-006-298') badness -= 28; // Scrapheap / Flame Chompers (Jinx fuel!)
    if (d.id === 'ogn-084-298' || d.id === 'ogn-103-298' || d.id === 'ogn-032-298') badness -= 26; // Kai'Sa spell engines
    if (d.id === 'ogn-139-298' || d.id === 'ogn-063-298') badness -= 26; // Cithria / Spirit's Refuge
    if (d.id === 'ogn-072-298') badness -= 28; // Solari Shrine
    if (d.id === 'ogn-101-298' || d.keywords.includes('Hidden')) badness -= 22; // Teemo Hidden engine
    if (d.id === 'ogn-096-298' || d.id === 'ogn-216-298') badness -= 24; // Viktor Deathknell fodder
    if (d.id === 'ogn-124-298' || d.id === 'ogn-143-298') badness -= 22; // Arena Bar / Pirate's Haven
    if (d.id === 'ogn-021-298') badness -= 18; // Sun Disc

    // Don't keep pure Legion payoffs without cheap enablers
    if (LEGION_PAYOFF_IDS.has(d.id) && d.energy >= 4) badness += 16;

    return { uid: c.uid, badness };
  });

  const toMull = scored
    .filter((x) => x.badness > 10)
    .sort((a, b) => b.badness - a.badness)
    .slice(0, 2);
  return { type: 'MULLIGAN_SUBMIT', cardUids: toMull.map((x) => x.uid) };
}

/**
 * Context-aware Card Value Theory scorer for `CHOOSE` options (discards, Trash recycles,
 * buffs, self-sacrifices, damage targets, bounces, etc.).
 */
function choiceOptionBonus(
  state: GameState,
  seat: Seat,
  choice: PendingChoice,
  selectedIds: string[]
): number {
  const me = state.players[seat];
  const opp = opponentOf(seat);
  const op = String(choice.resume?.op ?? '');
  const promptLower = choice.prompt.toLowerCase();
  const isDiscard = op.includes('discard') || promptLower.includes('discard');
  const isRecycleTrash = op.includes('recycle') && choice.options.some((o) => o.zone === 'trash');
  const isBuff = op.includes('buff') || promptLower.includes('buff');
  const isSelfSac = op === 'cull_self' || op.includes('sacrifice') || promptLower.includes('your units to sacrifice');
  const isHiddenBlade = op === 'hidden_blade';
  const isSolariChief = choice.sourceCardId === 'ogn-225-298';

  let bonus = 0;

  for (const id of selectedIds) {
    const opt: ChoiceOption | undefined = choice.options.find((o) => o.id === id);
    if (!opt) continue;

    // 1. DISCARD PRIORITY (Jinx Card-Advantage Engine!)
    if (isDiscard && opt.cardId) {
      if (opt.cardId === 'ogn-182-298') {
        bonus += 130; // Scrapheap: discarding DRAWS 1 -> +1 Card Advantage!
      } else if (opt.cardId === 'ogn-006-298') {
        // Flame Chompers: pay 1 Fury Power to deploy a 3M unit for free!
        const hasFury = me.runes.some((r) => r.domain === 'Fury') || me.runePool.power.Fury > 0;
        bonus += hasFury ? 115 : 55;
      } else if (opt.cardId === 'ogn-252-298') {
        // Super Mega Death Rocket returns on Conquer — ok to discard if we have a ready unit to Conquer
        const canConquer = state.units.some((u) => u.controller === seat && !u.exhausted);
        bonus += canConquer ? 25 : -40;
      } else {
        const def = CARDS[opt.cardId];
        if (def) {
          // Prefer discarding expensive unplayable cards over cheap active curve plays
          const energyAvail = availableEnergyNow(state, seat);
          if (def.energy > energyAvail + 2) bonus += 24;
          else if (def.energy <= 2 && def.cardType === 'Unit') bonus -= 28;
          if (DAMAGE_SPELL_IDS.has(def.id) && def.energy <= energyAvail) bonus -= 20;
        }
      }
      continue;
    }

    // 2. RECYCLING FROM TRASH (Vi, Destructive / Forge of the Future)
    if (isRecycleTrash && opt.cardId) {
      if (TRASH_RECURSION_IDS.has(opt.cardId)) bonus -= 90; // NEVER recycle SMDR or Phoenix!
      if (me.deckId === 'kaisa-void-arcana' && CARDS[opt.cardId]?.cardType === 'Spell') {
        bonus -= 30; // Preserve spells in Trash for Kai'Sa, Evolutionary!
      }
      continue;
    }

    // 3. BUFF TARGETING (Fiora Mighty unlock, Wizened Elder, Lee Sin synergies, Battlefield units)
    if (isBuff && opt.uid) {
      const u = state.units.find((x) => x.uid === opt.uid);
      if (u && u.controller === seat) {
        if (u.cardId === 'ogn-232-298' && permanentMight(state, u) === 4) bonus += 110; // Fiora 4M -> 5M Mighty!
        if (u.cardId === 'ogn-065-298' && u.buffs === 0) bonus += 50; // Wizened Elder (+2M total!)
        if (u.cardId === 'ogn-125-298' && u.buffs === 0) bonus += 38; // Bilgewater Bully unlocks Ganking!
        if (u.cardId === 'ogn-078-298') bonus += 34; // Lee Sin, Ascetic stacks buffs!
        if (
          isBattlefieldLoc(u.location) &&
          unitsAt(state, u.location, seat).some((a) => a.uid !== u.uid && a.cardId === 'ogn-151-298')
        ) {
          bonus += 48; // Lee Sin, Centered gives +2M to buffed allies here!
        }
        if (isBattlefieldLoc(u.location)) bonus += 18;
        if (!u.exhausted) bonus += 12;
      }
      continue;
    }

    // 4. SELF-SACRIFICE FODDER (Viktor Deathknell & Token Swarm!)
    if (isSelfSac && opt.uid) {
      const u = state.units.find((x) => x.uid === opt.uid);
      if (u && u.controller === seat) {
        if (u.cardId === 'ogn-096-298') bonus += 95; // Watchful Sentry -> draw 1 (or 2 with Karthus!)
        else if (u.cardId === 'ogn-239-298') bonus += 90; // Machine Evangel -> 3-6 Recruits!
        else if (u.cardId === 'ogn-216-298') bonus += 82; // Soaring Scout -> channel 1-2 Runes!
        else if (u.isToken || u.cardId === 'tok-recruit') bonus += 70; // 1M Recruit fodder!
        else bonus -= permanentMight(state, u) * 14 + unitEngineBonus(state, u);
      }
      continue;
    }

    // 5. HIDDEN BLADE (kill BF unit -> controller draws 2): kill own fodder OR huge enemy threat!
    if (isHiddenBlade && opt.uid) {
      const u = state.units.find((x) => x.uid === opt.uid);
      if (u) {
        if (u.controller === seat) {
          if (u.isToken || u.cardId === 'ogn-096-298' || u.cardId === 'ogn-216-298') bonus += 85;
          else bonus -= permanentMight(state, u) * 18;
        } else {
          // Killing opponent's unit gives them 2 cards — only worth it on >=5M or high-engine threats!
          const threatVal = permanentMight(state, u) * 14 + unitEngineBonus(state, u);
          bonus += threatVal - 65;
        }
      }
      continue;
    }

    // 6. SOLARI CHIEF: prioritize already-stunned high-Might enemy for instant kill!
    if (isSolariChief && opt.uid) {
      const u = state.units.find((x) => x.uid === opt.uid);
      if (u && u.controller === opp && u.stunned) {
        bonus += 95 + permanentMight(state, u) * 12;
      }
    }
  }

  return bonus;
}

/**
 * Deck-Combo & Card-Value Heuristic Pre-Scorer for candidate ranking & anti-waste gating.
 */
function quickActionBonus(state: GameState, seat: Seat, act: Action): number {
  const opp = opponentOf(seat);
  const me = state.players[seat];

  // --- 0. PENDING CHOICE (CHOOSE) ---
  if (act.type === 'CHOOSE' && state.pendingChoice && state.pendingChoice.id === act.choiceId) {
    return choiceOptionBonus(state, seat, state.pendingChoice, act.selectedIds);
  }

  // --- 1. MOVE UNITS ---
  if (act.type === 'MOVE_UNITS') {
    const dest = act.destination;
    const movers = act.unitUids
      .map((uid) => state.units.find((u) => u.uid === uid))
      .filter((x): x is BoardUnit => Boolean(x));
    if (movers.length === 0) return -60;

    if (dest === 'bf-0' || dest === 'bf-1') {
      const bfIdx = dest === 'bf-0' ? 0 : 1;
      const bf = state.battlefields[bfIdx];
      const foesHere = unitsAt(state, dest, opp);
      const alliesAlreadyHere = unitsAt(state, dest, seat);

      // Yasuo / Kayn multi-move bonus
      let moveComboBonus = 0;
      for (const m of movers) {
        if (m.cardId === 'ogn-205-298' && m.movedThisTurn === 2) moveComboBonus += 180; // 3rd move = +1 VP!
        else if (m.cardId === 'ogn-205-298') moveComboBonus += 24;
        if (m.cardId === 'ogn-189-298' && m.movedThisTurn === 1) moveComboBonus += 65; // 2nd move = immune!
        if (m.cardId === 'ogn-162a-298' && !m.firstMoveTriggerUsed) moveComboBonus += 32; // MF Captain readies!
      }

      // Wielder of Water prefers fighting ALONE (+2M)
      const hasWielder = movers.some((m) => m.cardId === 'ogn-055-298');
      if (hasWielder) {
        if (movers.length === 1 && alliesAlreadyHere.length === 0) moveComboBonus += 36;
        else moveComboBonus -= 32;
      }

      // Kog'Maw, Caustic explodes for 4 to ALL units here on death — avoid pairing with fragile allies!
      if (movers.some((m) => m.cardId === 'ogn-190-298') && alliesAlreadyHere.some((a) => permanentMight(state, a) <= 4)) {
        moveComboBonus -= 45;
      }

      // Empty battlefield: free Conquer!
      if (foesHere.length === 0) {
        if (bf.controller !== seat) {
          const squadPenalty = movers.length > 1 ? -70 * (movers.length - 1) : 0;
          return 250 + squadPenalty + moveComboBonus;
        }
        // Already control empty BF: only reinforce if protecting a key engine or Yasuo/Kayn trigger
        return -45 + moveComboBonus;
      }

      // Warwick, Hunter attacking damaged enemies = instant wipe!
      const damagedFoes = foesHere.filter((f) => f.damage > 0).length;
      if (damagedFoes > 0 && movers.some((m) => m.cardId === 'ogn-159-298')) {
        moveComboBonus += damagedFoes * 95;
      }

      // Contested battlefield: exact Combat Forecast!
      const fc = previewCombat(state, movers, bfIdx);
      if (fc.outcome === 'attacker_wins') {
        let bonus = 270 + moveComboBonus;
        if (fc.willConquer) bonus += 145;
        if (me.points >= state.victoryScore - 1 && !fc.isFinalPointRestricted) bonus += 620;
        return bonus;
      }
      if (fc.outcome === 'mutual_wipe') {
        const myLost = fc.attackers.reduce((s, a) => s + (a.willDie ? a.baseMight : 0), 0);
        const foeLost = fc.defenders.reduce((s, d) => s + (d.willDie ? d.baseMight : 0), 0);
        const stopWin = state.players[opp].points >= state.victoryScore - 1 && bf.controller === opp ? 320 : 0;
        return (foeLost - myLost) * 30 + stopWin + moveComboBonus;
      }
      if (fc.outcome === 'defender_wins') {
        return -260 + Math.min(moveComboBonus, 40); // Never suicide into stronger defenders!
      }
      return -95 + Math.min(moveComboBonus, 40); // Stalemate recall wastes unit exhaust
    }

    // Moving back to Base: almost never good unless Yasuo 3rd move (+1 VP!) or Kayn 2nd move
    const yasuoScore = movers.some((m) => m.cardId === 'ogn-205-298' && m.movedThisTurn === 2);
    if (yasuoScore) return 140;
    return -135;
  }

  // --- 2. ACTIVATE UNIT (Anti-Waste & Threshold Gates!) ---
  if (act.type === 'ACTIVATE_UNIT') {
    const u = state.units.find((x) => x.uid === act.unitUid);
    if (!u) return -80;

    // Vi, Destructive: Recycle 1 from Trash -> +1 tempMightTurn
    if (u.cardId === 'ogn-036-298') {
      const recyclableCount = me.trash.filter((c) => !TRASH_RECURSION_IDS.has(c.cardId)).length;
      const maxPump = Math.min(recyclableCount > 0 ? recyclableCount : me.trash.length, 4);
      if (maxPump <= 0) return -220;
      if (canUnitProfitablyUseTempMight(state, seat, u, 1, maxPump)) {
        return 75; // Real lethal/Conquer threshold flip!
      }
      return -220; // Hard block: exhausted, empty BF, already wins, or unwinnable!
    }

    // Sett, Brawler: Spend permanent buff -> +4 tempMightTurn (net +3 this turn)
    if (u.cardId === 'ogn-164a-298') {
      if (canUnitProfitablyUseTempMight(state, seat, u, 3, 3)) {
        return 135; // Decisive winning haymaker!
      }
      return -220; // Hard block: protect permanent buff & The Boss save!
    }

    // Lee Sin, Ascetic: Exhaust -> Permanent Buff!
    if (u.cardId === 'ogn-078-298') {
      // Don't exhaust him to buff if he could Conquer an empty BF right now!
      const canTakeEmptyBf = validStandardMoveDestinations(state, u).some((d) => {
        const idx = locToBfIndex(d);
        return idx !== null && state.battlefields[idx].controller !== seat && unitsAt(state, d, opp).length === 0;
      });
      if (canTakeEmptyBf) return -70;
      return 55; // Permanent scaling buff!
    }

    return 15;
  }

  // --- 3. ACTIVATE GEAR (Context-Specific Value Gates!) ---
  if (act.type === 'ACTIVATE_GEAR') {
    const g = me.gear.find((x) => x.uid === act.gearUid);
    if (!g) return -50;

    // Ravenborn Tome: +1 Bonus Damage on next spell -> ONLY before casting a damage spell!
    if (g.cardId === 'ogn-032-298') {
      const availE = availableEnergyNow(state, seat);
      const hasPlayableDmgSpell = me.hand.some((c) => {
        if (!DAMAGE_SPELL_IDS.has(c.cardId)) return false;
        const cost = queryCardCost(state, seat, c.cardId);
        return cost.energy <= availE;
      });
      return hasPlayableDmgSpell && me.nextSpellBonusDamage === 0 ? 85 : -130;
    }

    // Sun Disc: Legion -> next unit enters ready -> ONLY if Legion active & playable unit in hand!
    if (g.cardId === 'ogn-021-298') {
      if (!isLegionActive(state, seat) || me.nextUnitEntersReady || me.unitsEnterReadyThisTurn) return -130;
      const availE = availableEnergyNow(state, seat);
      const hasPlayableUnit =
        me.hand.some((c) => CARDS[c.cardId]?.cardType === 'Unit' && queryCardCost(state, seat, c.cardId).energy <= availE) ||
        (me.championZone !== null && queryCardCost(state, seat, me.championZone.cardId).energy <= availE);
      return hasPlayableUnit ? 75 : -125;
    }

    // Iron Ballista: 2 dmg to Battlefield unit -> high value if lethal, sets up Warwick, or flips attack!
    if (g.cardId === 'ogn-017-298') {
      const foeBfUnits = state.units.filter((u) => u.controller === opp && isBattlefieldLoc(u.location));
      if (foeBfUnits.length === 0) return -180; // Never shoot own unit!
      const canKill = foeBfUnits.some((u) => lethalDamageNeeded(state, u) <= 2);
      if (canKill) return 110;
      const hasWarwick = state.units.some(
        (u) => u.controller === seat && u.cardId === 'ogn-159-298' && !u.exhausted && !u.stunned
      );
      if (hasWarwick) return 95; // Ballista + Warwick = instant kill!
      if (hasReadyAttackerForContestedBf(state, seat)) return 45;
      return -35; // Non-lethal ping heals at Ending Phase!
    }

    // Orb of Regret: -1M this turn -> ONLY if we have a ready attacker for a contested BF!
    if (g.cardId === 'ogn-090-298') {
      const foeUseful = state.units.some(
        (u) => u.controller === opp && isBattlefieldLoc(u.location) && queryUnitMight(state, u) >= 2
      );
      return foeUseful && hasReadyAttackerForContestedBf(state, seat) ? 45 : -120;
    }

    // Arena Bar: Permanent buff on an exhausted friendly unit — almost always awesome!
    if (g.cardId === 'ogn-124-298') {
      const hasExhAlly = state.units.some((u) => u.controller === seat && u.exhausted);
      return hasExhAlly ? 70 : -100;
    }

    // The Syren: 1E, bounce own BF unit to Base -> ONLY for Yasuo/Kayn move trigger!
    if (g.cardId === 'ogn-184-298') {
      const hasMovePayoff = state.units.some(
        (u) =>
          u.controller === seat &&
          isBattlefieldLoc(u.location) &&
          ((u.cardId === 'ogn-205-298' && u.movedThisTurn >= 1) || (u.cardId === 'ogn-189-298' && u.movedThisTurn === 1))
      );
      return hasMovePayoff ? 55 : -130;
    }

    // Forge of the Future: Kill self to recycle 4 from trashes -> ONLY near Burn Out or vs grave recursion!
    if (g.cardId === 'ogn-212-298') {
      const oppGraveThreat = state.players[opp].trash.some((c) => TRASH_RECURSION_IDS.has(c.cardId));
      if (me.mainDeck.length <= 5 && me.trash.length >= 3) return 75;
      if (oppGraveThreat) return 45;
      return -140;
    }

    return 10;
  }

  // --- 4. ACTIVATE LEGEND (Archetype-Specific Gates!) ---
  if (act.type === 'ACTIVATE_LEGEND') {
    const lid = me.legendCardId;

    // Herald of the Arcane (Viktor): 1E -> free 1M Recruit token every turn!
    if (lid === 'ogn-265-298') return 65;

    // Blind Monk (Lee Sin): 1E -> permanent buff on friendly unit!
    if (lid === 'ogn-257-298') {
      const hasFiora4 = state.units.some(
        (u) => u.controller === seat && u.cardId === 'ogn-232-298' && permanentMight(state, u) === 4
      );
      return hasFiora4 ? 115 : 68;
    }

    // Bounty Hunter (Miss Fortune): Give a unit Ganking -> ONLY useful on ready friendly BF unit without Ganking!
    if (lid === 'ogn-267-298') {
      const goodGanker = state.units.some((u) => {
        if (u.controller !== seat || u.exhausted || u.stunned) return false;
        const curBf = locToBfIndex(u.location);
        if (curBf === null) return false;
        if (queryUnitKeywords(state, u).includes('Ganking')) return false;
        const otherBf: 0 | 1 = curBf === 0 ? 1 : 0;
        const otherFoes = unitsAt(state, bfLoc(otherBf), opp);
        if (otherFoes.length === 0 && state.battlefields[otherBf].controller !== seat) return true;
        if (otherFoes.length > 0 && previewCombat(state, [u], otherBf).outcome === 'attacker_wins') return true;
        return false;
      });
      return goodGanker ? 75 : -130;
    }

    // Unforgiven (Yasuo): 2E -> move friendly unit to/from Base (can move EXHAUSTED Base units onto a BF!)
    if (lid === 'ogn-259-298') {
      const myBase = baseOf(seat);
      const baseUnits = unitsAt(state, myBase, seat);
      const hasOpenOrWinnableBf = state.battlefields.some((bf) => {
        const foes = unitsAt(state, bfLoc(bf.index), opp);
        if (foes.length === 0 && bf.controller !== seat) return baseUnits.length > 0;
        return baseUnits.some((u) => previewCombat(state, [u], bf.index).outcome === 'attacker_wins');
      });
      const yasuoTrigger = state.units.some(
        (u) => u.controller === seat && ((u.cardId === 'ogn-205-298' && u.movedThisTurn >= 1) || (u.cardId === 'ogn-189-298' && u.movedThisTurn === 1))
      );
      if (hasOpenOrWinnableBf || yasuoTrigger) return 75;
      return -75;
    }

    // Swift Scout (Teemo): 1E -> return Teemo to hand from Champion Zone or board
    if (lid === 'ogn-263-298') {
      const teemoInChamp = me.championZone !== null && CARDS[me.championZone.cardId]?.tags.includes('Teemo');
      if (teemoInChamp && state.battlefields.some((bf) => bf.controller === seat)) return 60;
      return -70; // Don't bounce Teemo off a Battlefield we're Holding!
    }

    return 40;
  }

  // --- 5. HIDE CARD (Teemo & Hidden Ambush Synergy!) ---
  if (act.type === 'HIDE_CARD') {
    let b = 40;
    if (me.gear.some((g) => g.cardId === 'ogn-101-298')) b += 65; // Mushroom Pouch free draw!
    if (me.freeHideThisTurn) b += 55; // Guerilla Warfare free Hide!
    if (me.legendCardId === 'ogn-263-298') b += 30; // Swift Scout pays 1E instead of Power!
    if (state.units.some((u) => u.controller === seat && u.cardId === 'ogn-167-298')) b += 25; // Ember Monk!
    // Early-game Power recycling hurts unless Swift Scout / Guerilla Warfare waives Power
    if (me.runes.length <= 3 && me.legendCardId !== 'ogn-263-298' && !me.freeHideThisTurn) b -= 35;
    return b;
  }

  // --- 6. PLAY CARD (Deck Combos, Sequencing & Card Value Theory!) ---
  if (act.type === 'PLAY_CARD') {
    let cardId = '';
    if (act.sourceZone === 'hand') cardId = me.hand.find((c) => c.uid === act.cardUid)?.cardId ?? '';
    else if (act.sourceZone === 'champion') cardId = me.championZone?.cardId ?? '';
    else if (act.sourceZone === 'hidden' && act.battlefieldIndex !== undefined) {
      cardId = state.battlefields[act.battlefieldIndex].hiddenCards.find((h) => h.uid === act.cardUid)?.cardId ?? '';
    }
    const def = CARDS[cardId];
    if (!def) return 0;

    let b = 0;

    // A. Showdown / Chain timing
    if (state.showdown) {
      if (act.sourceZone === 'hidden') return 145;
      if (cardId === 'ogn-045-298') {
        // Defy: counter enemy spell on chain!
        const top = state.chain[state.chain.length - 1];
        if (top && top.controller === opp) {
          const topDef = CARDS[top.sourceCardId];
          return (topDef?.energy ?? 0) >= 2 ? 120 : 40;
        }
        return -100;
      }
      if (def.cardType === 'Spell') return 95;
    }

    // B. Combat-Trick Timing Gate (NEVER burn temporary tricks in Neutral Main Phase with no attack!)
    if (!state.showdown && TEMP_COMBAT_TRICK_IDS.has(cardId)) {
      const canAttack = hasReadyAttackerForContestedBf(state, seat);
      if (cardId === 'ogn-004-298') {
        // Cleave (Assault 3) literally does nothing without an attacker!
        return canAttack ? 30 : -180;
      }
      if (cardId === 'ogn-233-298') {
        // Grand Strategem (+5M all allies): hold for >=2 ready attackers!
        const readyAttackers = state.units.filter(
          (u) => u.controller === seat && !u.exhausted && !u.stunned
        ).length;
        return readyAttackers >= 2 && canAttack ? 110 : -140;
      }
      if (def.keywords.includes('Action') || def.keywords.includes('Reaction')) {
        // Hold Action/Reaction combat tricks for Showdowns unless flipping an imminent combat!
        const cantrip = cardId === 'ogn-058-298' || cardId === 'ogn-095-298';
        return canAttack ? (cantrip ? 15 : -25) : (cantrip ? -50 : -150);
      }
      if (!canAttack) return -160;
    }

    // C. Legion Sequencing (Darius / Order / Fury): play cheap non-Legion enabler BEFORE Legion payoff!
    if (me.cardsPlayedThisTurn === 0 && act.sourceZone !== 'hidden') {
      const availE = availableEnergyNow(state, seat);
      const handIds = [
        ...me.hand.map((c) => c.cardId),
        ...(me.championZone ? [me.championZone.cardId] : []),
      ];
      const hasLegionPayoffInHand = handIds.some((id) => LEGION_PAYOFF_IDS.has(id));
      const hasCheapEnablerInHand = handIds.some((id) => {
        if (LEGION_PAYOFF_IDS.has(id)) return false;
        const d2 = CARDS[id];
        if (!d2) return false;
        if (TEMP_COMBAT_TRICK_IDS.has(id) && !hasReadyAttackerForContestedBf(state, seat)) return false;
        return d2.energy <= 3 && queryCardCost(state, seat, id).energy <= availE;
      });

      if (LEGION_PAYOFF_IDS.has(cardId) && hasCheapEnablerInHand) {
        // Heavy penalty for wasting Legion payoff as 1st card!
        b -= cardId === 'ogn-254-298' || cardId === 'ogn-218-298' ? 145 : 105;
      } else if (!LEGION_PAYOFF_IDS.has(cardId) && hasLegionPayoffInHand && def.energy <= 3) {
        b += 65; // Play cheap enabler first to unlock Legion!
      }
    } else if (me.cardsPlayedThisTurn === 1) {
      // Darius, Trifarian (+2M & ready on 2nd card played!)
      if (state.units.some((u) => u.controller === seat && u.cardId === 'ogn-027-298')) {
        b += 35;
      }
    }

    // D. Archetype & Combo Sequencing Bonuses
    // 1. Kai'Sa: Eager Apprentice / Ravenbloom Student BEFORE spells; lethal Disintegrate / Void Seeker 2-for-1s!
    if (cardId === 'ogn-084-298' || cardId === 'ogn-103-298') {
      if (me.hand.some((c) => CARDS[c.cardId]?.cardType === 'Spell')) b += 42;
    }
    if (cardId === 'ogn-005-298') {
      // Disintegrate: 3 dmg (+bonus), draw 1 if killed!
      const dmg = 3 + me.nextSpellBonusDamage;
      const canKill = state.units.some(
        (u) => u.controller === opp && isBattlefieldLoc(u.location) && lethalDamageNeeded(state, u) <= dmg
      );
      b += canKill ? 80 : -65;
    }
    if (cardId === 'ogn-024-298') {
      // Void Seeker: 4 dmg + draw 1 (huge 2-for-1!)
      const dmg = 4 + me.nextSpellBonusDamage;
      const canKill = state.units.some((u) => u.controller === opp && lethalDamageNeeded(state, u) <= dmg);
      b += canKill ? 85 : 10;
    }
    if (cardId === 'ogn-104-298' && !state.showdown) {
      b -= 95; // Retreat: hold to save a doomed unit in Showdown!
    }

    // 2. Volibear: Ramp early; Confront BEFORE deploying big units; discounted Sky Splitter!
    if ((cardId === 'ogn-134-298' || cardId === 'ogn-138-298') && state.turn <= 6) {
      b += 65; // Mobilize / Catalyst ramp
    }
    if (cardId === 'ogn-129-298') {
      // Confront: units enter ready this turn + draw 1 -> play BEFORE units!
      const availE = availableEnergyNow(state, seat);
      const hasFollowUpUnit =
        me.hand.some((c) => c.uid !== act.cardUid && CARDS[c.cardId]?.cardType === 'Unit' && queryCardCost(state, seat, c.cardId).energy <= availE - 2) ||
        (me.championZone !== null && queryCardCost(state, seat, me.championZone.cardId).energy <= availE - 2);
      b += hasFollowUpUnit ? 75 : -25;
    }
    if (cardId === 'ogn-014-298') {
      const effE = queryCardCost(state, seat, cardId).energy;
      b += effE <= 2 ? 60 : effE >= 5 ? -40 : 10;
    }

    // 3. Jinx: Jinx, Rebel BEFORE discarders; discarders WITH Scrapheap / Flame Chompers in hand!
    if (cardId === 'ogn-202a-298' && me.hand.some((c) => DISCARD_ENABLER_IDS.has(c.cardId))) {
      b += 45;
    }
    if (DISCARD_ENABLER_IDS.has(cardId)) {
      const hasFodder = me.hand.some((c) => c.uid !== act.cardUid && (c.cardId === 'ogn-182-298' || c.cardId === 'ogn-006-298'));
      if (hasFodder) b += 55; // Turns discard into +1/+2 card advantage!
      if (state.units.some((u) => u.controller === seat && (u.cardId === 'ogn-202a-298' || u.cardId === 'ogn-019-298'))) {
        b += 25;
      }
    }

    // 4. Lee Sin: Poro BEFORE Poro Herder; Cithria BEFORE other units!
    if (cardId === 'ogn-061-298') {
      const hasPoroOnBoard = state.units.some((u) => u.controller === seat && CARDS[u.cardId]?.tags.includes('Poro'));
      const hasPoroInHand = me.hand.some((c) => CARDS[c.cardId]?.tags.includes('Poro'));
      if (hasPoroOnBoard) b += 60; // Buff + draw 1!
      else if (hasPoroInHand) b -= 65; // Play Poro first!
    }
    if (def.tags.includes('Poro') && me.hand.some((c) => c.cardId === 'ogn-061-298')) {
      b += 50;
    }
    if (cardId === 'ogn-139-298' && me.hand.some((c) => c.uid !== act.cardUid && CARDS[c.cardId]?.cardType === 'Unit')) {
      b += 50; // Cithria buffs every subsequent unit!
    }

    // 5. Leona: Stun BEFORE Solari Chief!
    if (cardId === 'ogn-225-298') {
      const foeStunned = state.units.some((u) => u.controller === opp && u.stunned);
      const hasStunnerInHand = me.hand.some((c) => STUN_ENABLER_IDS.has(c.cardId));
      if (foeStunned) b += 85; // Kills stunned enemy!
      else if (hasStunnerInHand) b -= 65; // Stun first, then play Solari Chief!
    }
    if (STUN_ENABLER_IDS.has(cardId)) {
      if (me.hand.some((c) => c.cardId === 'ogn-225-298')) b += 45;
      if (state.units.some((u) => u.controller === seat && (u.cardId === 'ogn-059-298' || u.cardId === 'ogn-079a-298'))) {
        b += 30;
      }
    }

    // 6. Viktor: Deploy Karthus / Viktor Leader / Wraith BEFORE sacrificing!
    if (cardId === 'ogn-236-298' || cardId === 'ogn-246-298' || cardId === 'ogn-118-298') {
      b += 45;
    }
    if (cardId === 'ogn-209-298' || cardId === 'ogn-213-298') {
      // Cull the Weak / Hidden Blade: huge value if we have Deathknell fodder or Recruits!
      const hasFodder = state.units.some(
        (u) => u.controller === seat && (u.isToken || u.cardId === 'ogn-096-298' || u.cardId === 'ogn-216-298' || u.cardId === 'ogn-239-298')
      );
      if (hasFodder) b += 45;
    }

    // 7. Miss Fortune: Spoils of War AFTER killing an enemy!
    if (cardId === 'ogn-144-298') {
      b += me.enemyUnitDiedThisTurn ? 85 : -30;
    }

    // 8. Clockwork Keeper: pay extra 1P to draw 1 when we have >= 4 Runes
    if (cardId === 'ogn-044-298' && act.extraCost) {
      b += me.runes.length >= 4 ? 38 : -30;
    }

    // 9. Noxian Guillotine: huge bonus with Legion active!
    if (cardId === 'ogn-254-298' && isLegionActive(state, seat)) {
      b += 80;
    }

    // 10. Don't waste Ravenborn Tome's bonus damage by playing a non-damage spell first!
    if (me.nextSpellBonusDamage > 0 && def.cardType === 'Spell' && !DAMAGE_SPELL_IDS.has(cardId)) {
      b -= 45;
    }

    // E. Base Card Type Priors
    if (def.cardType === 'Unit') {
      b += 72 + def.might * 12;
      if (act.accelerate) b += 26;
      if (act.location && isBattlefieldLoc(act.location)) b += 20;
      return b;
    }
    if (def.cardType === 'Gear') return b + 62;
    if (def.cardType === 'Spell') return b + 46;
  }

  if (act.type === 'END_TURN' || act.type === 'PASS_PRIORITY') return -5;
  return 0;
}

/**
 * Resolve any pending choice chain opened by an action using exact Card Value Theory scoring.
 * Evaluates ALL options when <= 24 (never stride-skips optimal discard/buff/sacrifice targets!).
 */
function resolveChoicesForSeat(state: GameState, seat: Seat, maxDepth = 3): GameState {
  let cur = state;
  let depth = 0;
  while (cur.pendingChoice && cur.pendingChoice.seat === seat && cur.winner === null && depth < maxDepth) {
    const ch = cur.pendingChoice;
    const subActs = candidateActions(cur, seat);
    if (subActs.length === 0) break;

    let bestSub = subActs[0];
    let bestSubVal = -Infinity;
    const stride = subActs.length <= 24 ? 1 : Math.max(1, Math.floor(subActs.length / 12));
    for (let i = 0; i < subActs.length; i += stride) {
      const sa = subActs[i];
      const nxt = apply(cur, sa);
      const choiceBonus =
        sa.type === 'CHOOSE' ? choiceOptionBonus(cur, seat, ch, sa.selectedIds) * 0.65 : 0;
      const sc = evaluateState(nxt, seat) + choiceBonus;
      if (sc > bestSubVal) {
        bestSubVal = sc;
        bestSub = sa;
      }
    }
    cur = apply(cur, bestSub);
    depth++;
  }
  return cur;
}

/**
 * Evaluate a single candidate action with 1-ply lookahead (and on Hard AI, 2-ply combo follow-up
 * + opponent Showdown minimax!).
 */
function scoreCandidate(state: GameState, seat: Seat, act: Action, diff: AiDifficulty): number {
  const after = apply(state, act);
  const qBonus = quickActionBonus(state, seat, act);

  // Resolve any pending choices opened by this action to inspect the REAL resulting board
  const cur = resolveChoicesForSeat(after, seat, 3);
  const qWeight = diff === 'hard' ? 0.42 : 0.38;
  let val = evaluateState(cur, seat) + qBonus * qWeight;

  // Hard AI: 2-ply tactical follow-up (discovers multi-card combos & Showdown traps!)
  if (diff === 'hard' && cur.winner === null) {
    if (cur.showdown && activeSeat(cur) === opponentOf(seat)) {
      // Opponent Showdown minimax: simulate opponent's best reply + combat resolution
      const opp = opponentOf(seat);
      const oppActs = candidateActions(cur, opp);
      const oppRanked = [...oppActs].sort(
        (a, b) => quickActionBonus(cur, opp, b) - quickActionBonus(cur, opp, a)
      );
      let worstForMe = Infinity;
      for (const oa of oppRanked.slice(0, 5)) {
        let s2 = apply(cur, oa);
        let pGuard = 0;
        while (s2.showdown && !s2.pendingChoice && s2.winner === null && pGuard++ < 4) {
          s2 = apply(s2, { type: 'PASS_PRIORITY' });
        }
        const ev = evaluateState(s2, seat);
        if (ev < worstForMe) worstForMe = ev;
      }
      if (worstForMe < Infinity) val = val * 0.18 + worstForMe * 0.82 + qBonus * 0.18;
    } else if (
      qBonus > -100 && // NEVER let a 2-ply follow-up rescue an anti-waste gated action (e.g., extra Vi pump)!
      !cur.showdown &&
      !cur.pendingChoice &&
      activeSeat(cur) === seat &&
      cur.phase === 'MAIN' &&
      (act.type === 'PLAY_CARD' ||
        act.type === 'ACTIVATE_UNIT' ||
        act.type === 'ACTIVATE_GEAR' ||
        act.type === 'ACTIVATE_LEGEND')
    ) {
      // 2-ply follow-up on our own Main Phase:
      // Discovers: Vi/Sett pump -> Conquer, Ravenborn Tome -> Damage Spell, Sun Disc/Confront -> Unit,
      // Legion Enabler -> Legion Payoff, Poro -> Poro Herder, Stun -> Solari Chief, Accelerate -> Conquer!
      const followUps = candidateActions(cur, seat)
        .filter((a) => a.type === 'MOVE_UNITS' || a.type === 'PLAY_CARD')
        .sort((a, b) => quickActionBonus(cur, seat, b) - quickActionBonus(cur, seat, a))
        .slice(0, 4);

      let bestFollow = val;
      for (const fu of followUps) {
        if (quickActionBonus(cur, seat, fu) < 0) continue;
        let s2 = resolveChoicesForSeat(apply(cur, fu), seat, 2);
        let pGuard = 0;
        while (s2.showdown && !s2.pendingChoice && s2.winner === null && pGuard++ < 4) {
          s2 = apply(s2, { type: 'PASS_PRIORITY' });
        }
        const ev = evaluateState(s2, seat);
        if (ev > bestFollow) bestFollow = ev;
      }
      val = val * 0.52 + bestFollow * 0.48;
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

  const candidates = candidateActions(safeState, seat);
  if (candidates.length === 0) return { type: 'END_TURN' };
  if (candidates.length === 1) return candidates[0];

  // Direct PendingChoice handling (e.g., discard Scrapheap, buff Fiora, sacrifice Watchful Sentry):
  // Always evaluate cleanly without stride-skipping when <= 24 options!
  if (safeState.pendingChoice && safeState.pendingChoice.seat === seat) {
    if (difficulty === 'easy') {
      const scored = candidates.map((act, idx) => ({
        act,
        score: quickActionBonus(safeState, seat, act) + deterministicHash(safeState.seed + safeState.turn * 29, idx) * 90,
      }));
      scored.sort((a, b) => b.score - a.score);
      return scored[0].act;
    }
    const ch = safeState.pendingChoice;
    const stride = candidates.length <= 24 ? 1 : Math.max(1, Math.floor(candidates.length / 16));
    let bestAct = candidates[0];
    let bestScore = -Infinity;
    for (let i = 0; i < candidates.length; i += stride) {
      const act = candidates[i];
      const nxt = resolveChoicesForSeat(apply(safeState, act), seat, 2);
      const cb = act.type === 'CHOOSE' ? choiceOptionBonus(safeState, seat, ch, act.selectedIds) * 0.7 : 0;
      const sc = evaluateState(nxt, seat) + cb + deterministicHash(safeState.seed + safeState.turn * 19, i) * 0.01;
      if (sc > bestScore) {
        bestScore = sc;
        bestAct = act;
      }
    }
    return bestAct;
  }

  // Easy AI: avoids absurd anti-waste bugs (Vi empty-Trash pumps, Sett buff burns, suicidal moves)
  // while keeping controlled noise so beginners can beat it naturally!
  if (difficulty === 'easy') {
    const sensible = candidates.filter((act) => quickActionBonus(safeState, seat, act) > -110);
    const pool = sensible.length > 0 ? sensible : candidates;
    const scored = pool.map((act, idx) => ({
      act,
      score: quickActionBonus(safeState, seat, act) + deterministicHash(safeState.seed + safeState.turn * 31, idx) * 145,
    }));
    scored.sort((a, b) => b.score - a.score);
    const pickIdx = scored.length >= 2 && deterministicHash(safeState.seed, safeState.actionHistory.length) < 0.35 ? 1 : 0;
    return scored[pickIdx].act;
  }

  // Cap search breadth deterministically while keeping top heuristic moves + even-stride sample (KB card-games.md §4)
  const maxEval = difficulty === 'hard' ? 24 : 16;
  const preSorted = [...candidates].sort(
    (a, b) => quickActionBonus(safeState, seat, b) - quickActionBonus(safeState, seat, a)
  );
  const toEval: Action[] = preSorted.slice(0, maxEval);

  // Always include do-nothing baseline (END_TURN / PASS_PRIORITY) so we never take a negative-EV action over passing!
  const passAct = candidates.find((a) => a.type === 'END_TURN' || a.type === 'PASS_PRIORITY');
  if (passAct && !toEval.includes(passAct)) toEval.push(passAct);

  // Baseline evaluation at current horizon (KB card-games.md §4: pass is the baseline, not an EOT windfall!)
  const baselineEval = evaluateState(safeState, seat);

  let bestAct = toEval[0];
  let bestScore = -Infinity;

  for (let i = 0; i < toEval.length; i++) {
    const act = toEval[i];
    let sc: number;
    if (act.type === 'END_TURN' && !safeState.showdown && safeState.chain.length === 0) {
      // Do-nothing baseline: any genuinely value-positive play beats END_TURN;
      // any value-destroying play (wasting Vi Trash, Sett buff, combat tricks) LOSES to END_TURN!
      sc = baselineEval - 6;
    } else if (act.type === 'PASS_PRIORITY' && safeState.showdown && safeState.chain.length === 0) {
      // Evaluate actual combat resolution if we pass priority in Showdown
      sc = scoreCandidate(safeState, seat, act, difficulty);
    } else {
      sc = scoreCandidate(safeState, seat, act, difficulty);
    }
    sc += deterministicHash(safeState.seed + safeState.turn * 17, i) * 0.01;
    if (sc > bestScore) {
      bestScore = sc;
      bestAct = act;
    }
  }

  return bestAct;
}
