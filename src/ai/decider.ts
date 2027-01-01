// Rift Forge — Grandmaster Strategic AI Ladder (Easy / Normal / Hard, v0.5.0)
// Follows KB card-games.md §4 + Riftbound / Legends of Runeterra / Hearthstone Value Engineering:
// - Strict view(state, seat) hidden-info isolation (never peeks at opponent hand or face-down cards)
// - Full Chain & Showdown resolution simulation (evaluates spells, counters, bounces & tricks AFTER resolving!)
// - Trick-Assisted Battlefield Assaults: holds back Action/Reaction Might tricks & removal in Neutral Main,
//   reserves Showdown Runes, and initiates assaults that win by springing tricks inside the Combat Showdown!
// - Complete 24-Battlefield strategic awareness (Hold engines, Conquer payoffs, Fortified Position +2 Shield,
//   Void Gate +1 Spell Damage, Grand Plaza 7-unit win, Dreaming Tree cantrip, War Camp, Windswept Hillock, etc.)
// - Hearthstone / LoR board-presence tempo, split-lane multi-unit squad assaults, threat-aware Hold fortification,
//   8th-Point rule mastery, and Card Value Theory across all 12 Origins Champion Legend decks!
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
  solvePayment,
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
const AUTO_PAID_RESOURCE_GEAR_IDS = new Set([
  'ogn-040-298', // Seal of Rage
  'ogn-081-298', // Seal of Focus
  'ogn-098-298', // Energy Conduit
  'ogn-120-298', // Seal of Insight
  'ogn-163-298', // Seal of Strength
  'ogn-204-298', // Seal of Discord
  'ogn-245-298', // Seal of Unity
  'tok-gold',    // Spiritforged Gold token (auto-used by solvePayment!)
]);

const AUTO_PAID_RESOURCE_LEGEND_IDS = new Set([
  'ogn-247-298', // Daughter of the Void (Kai'Sa — auto-used on Spells)
  'ogn-253-298', // Hand of Noxus (Darius — auto-used when Legion active)
  'sfd-189-221', // Fire Below the Mountain (Ornn — auto-used on Gear/Equip!)
  'unl-197-219', // Scorn of the Moon (Diana — auto-used in Showdowns!)
  'rad-143-167', // Iron Revenant (Mordekaiser — auto-used from Trash!)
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

// Damage spells that benefit from Ravenborn Tome / Void Gate (+1 Bonus Damage) and lethal threshold checks.
const DAMAGE_SPELL_IDS = new Set([
  'ogn-005-298', // Disintegrate (3 dmg + draw if killed)
  'ogn-009-298', // Hextech Ray (3 dmg)
  'ogn-014-298', // Sky Splitter (5 dmg)
  'ogn-029-298', // Falling Star (2x3 dmg)
  'ogn-008-298', // Get Excited! (discard -> dmg)
  'ogn-024-298', // Void Seeker (4 dmg + draw 1)
  'ogn-085-298', // Falling Comet (6 dmg)
  'ogn-133-298', // Flurry of Blades (1 to all foes at BF)
  'ogn-250-298', // Stormbringer (board wipe from Base)
  'ogn-252-298', // Super Mega Death Rocket! (5 dmg)
  'ogn-256-298', // Fox-Fire (4 dmg split)
  'ogn-248-298', // Icathian Rain (6x2 dmg)
  'ogn-127-298', // Cannon Barrage (2 to all foes in combat)
  'ogn-268-298', // Bullet Time (X dmg to all foes at BF)
  'ogs-002-024', // Firestorm (3 to all foes at BF)
  'ogs-003-024', // Incinerate (2 dmg at BF)
  'ogs-022-024', // Final Spark, Lux (8 dmg)
]);

// Pure temporary combat tricks (expire at end of turn/combat) — HOLD BACK for Showdowns / winning assaults!
const TEMP_COMBAT_TRICK_IDS = new Set([
  'ogn-004-298', // Cleave (Action: Assault 3)
  'ogn-046-298', // En Garde (Reaction: +1/+2M)
  'ogn-053-298', // Stand United (Action/Hidden: buff + extra buff Might)
  'ogn-057-298', // Block (Action/Hidden: Shield 3 & Tank)
  'ogn-058-298', // Discipline (Reaction: +2M, draw 1)
  'ogn-093-298', // Smoke Screen (Reaction: -4M)
  'ogn-095-298', // Stupefy (Reaction: -1M, draw 1)
  'ogn-127-298', // Cannon Barrage (Reaction: 2 dmg to all combat foes)
  'ogn-154-298', // Primal Strength (Action: +7M!)
  'ogn-206-298', // Back to Back (Reaction: +2M to 2 allies)
  'ogn-207-298', // Call to Glory (Reaction: +3M)
  'ogn-266-298', // Siphon Power (Reaction: +1 allies / -1 foes at BF)
  'ogn-233-298', // Grand Strategem (Action: +5M to all allies)
  'ogs-024-024', // Decisive Strike, Garen (Action: +2M to all allies)
  'sfd-182-221', // Danger Zone (Reaction: +1M to Mechs)
  'sfd-194-221', // Counter Strike (Reaction: prevent next damage)
  'sfd-196-221', // Defiant Dance (Reaction: +2M / -2M)
  'sfd-003-221', // Blood Rush (Action: Assault 2)
  'sfd-097-221', // Punch First (Action: +5M)
  'sfd-186-221', // Spinning Axe (Quick-Draw +3M!)
  'sfd-022-221', // Long Sword (Quick-Draw +2M!)
  'sfd-056-221', // Sterak's Gage (Quick-Draw +3M!)
]);

// Counterspells and defensive rescue Reactions — hold open Runes when controlling a key Battlefield!
const REACTIVE_ANSWER_IDS = new Set([
  'ogn-045-298', // Defy (Reaction counter)
  'ogn-064-298', // Wind Wall (Reaction counter)
  'ogn-104-298', // Retreat (Reaction save + Rune)
  'ogn-169-298', // Gust (Reaction bounce <=3M)
  'ogn-046-298', // En Garde
  'ogn-058-298', // Discipline
  'ogn-093-298', // Smoke Screen
  'ogn-095-298', // Stupefy
  'ogn-127-298', // Cannon Barrage
  'ogn-206-298', // Back to Back
  'ogn-207-298', // Call to Glory
  'ogn-266-298', // Siphon Power
  'ogs-011-024', // Flash (Reaction retreat up to 2 allies to Base)
  'ogs-020-024', // Highlander, Yi (Reaction save unit from death)
  'ogs-003-024', // Incinerate (Action 2 dmg)
  'sfd-206-221', // Riposte (Reaction counter + Might!)
  'sfd-194-221', // Counter Strike
  'sfd-196-221', // Defiant Dance
  'sfd-186-221', // Spinning Axe
  'sfd-056-221', // Sterak's Gage
]);

// Approximate Might swing a Showdown Action/Reaction card provides when cast during a Battlefield Assault!
const SHOWDOWN_SWING_BY_CARD: Record<string, number> = {
  'ogn-154-298': 7, // Primal Strength (+7M!)
  'ogn-233-298': 5, // Grand Strategem (+5M each!)
  'ogn-085-298': 6, // Falling Comet (6 dmg)
  'ogn-014-298': 5, // Sky Splitter (5 dmg)
  'ogn-024-298': 4, // Void Seeker (4 dmg + draw)
  'ogn-093-298': 4, // Smoke Screen (-4M)
  'ogn-206-298': 4, // Back to Back (+2M x2)
  'ogn-004-298': 3, // Cleave (Assault 3)
  'ogn-005-298': 3, // Disintegrate (3 dmg)
  'ogn-009-298': 3, // Hextech Ray (3 dmg)
  'ogn-207-298': 3, // Call to Glory (+3M)
  'ogn-050-298': 4, // Rune Prison (Stun defender -> 0 combat Might!)
  'ogn-172-298': 5, // Rebuke (Bounce defender!)
  'ogn-168-298': 4, // Fight or Flight (Move defender to Base!)
  'ogn-169-298': 3, // Gust (Bounce <=3M defender)
  'ogn-058-298': 2, // Discipline (+2M + draw)
  'ogn-046-298': 2, // En Garde (+2M alone)
  'ogn-127-298': 3, // Cannon Barrage (2 dmg all combat foes)
  'ogn-266-298': 2, // Siphon Power (+1/-1)
  'ogn-095-298': 1, // Stupefy (-1M + draw)
  'ogn-254-298': 6, // Noxian Guillotine (Kill!)
  'ogn-256-298': 4, // Fox-Fire (4M multi-kill)
  'ogn-262-298': 4, // Zenith Blade (Stun)
  'ogn-213-298': 5, // Hidden Blade (Kill)
  'sfd-186-221': 3, // Spinning Axe (Quick-Draw +3M)
  'sfd-022-221': 2, // Long Sword (Quick-Draw +2M)
  'sfd-056-221': 3, // Sterak's Gage (Quick-Draw +3M)
  'sfd-097-221': 5, // Punch First (+5M!)
  'sfd-003-221': 2, // Blood Rush (Assault 2)
  'sfd-182-221': 3, // Danger Zone (+1M to Mechs)
  'sfd-196-221': 4, // Defiant Dance (+2M / -2M)
  'sfd-194-221': 4, // Counter Strike (prevent next damage)
  'sfd-206-221': 3, // Riposte (Reaction counter + Might)
};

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

// Units that prefer Base safety rather than sitting exposed on a Battlefield (unless needed to Conquer)
const BACKLINE_ENGINE_IDS = new Set([
  'ogn-236-298', // Karthus, Eternal
  'ogn-246-298', // Viktor, Leader
  'ogn-118-298', // Wraith of Echoes
  'ogn-139-298', // Cithria of Cloudfield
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
 * Strategic Hold value of each of the 24 Battlefields for `seat` (positive = worth capturing & fortifying!).
 */
function battlefieldHoldValue(state: GameState, seat: Seat, bfIdx: 0 | 1): number {
  const bf = state.battlefields[bfIdx];
  const me = state.players[seat];
  const loc = bfLoc(bfIdx);
  const myUnits = unitsAt(state, loc, seat);
  let val = 0;

  switch (bf.cardId) {
    case 'ogn-280-298': // Grove of the God-Willow: Hold -> Draw 1 (premium card advantage engine!)
      val += 78;
      break;
    case 'ogn-288-298': // Startipped Peak: Hold -> Channel 1 Rune (massive early ramp!)
      val += me.runes.length <= 6 ? 68 : 26;
      break;
    case 'ogn-275-298': // Altar to Unity: Hold -> Play 1M Recruit token
      val += me.deckId === 'viktor-arcane-swarm' ? 74 : 48;
      break;
    case 'ogn-283-298': // Navori Fighting Pit: Hold -> Buff a unit here
      val +=
        me.deckId === 'leesin-martial-focus' || me.deckId === 'sett-arena-boss' || me.deckId === 'leona-solari-dawn'
          ? 76
          : 52;
      break;
    case 'ogn-281-298': {
      // Hallowed Tomb: Hold -> Return Chosen Champion from Trash if Champion Zone empty
      const champInTrash =
        !me.championZone && me.trash.some((c) => c.cardId === me.chosenChampionCardId);
      val += champInTrash ? 90 : 20;
      break;
    }
    case 'ogn-286-298': {
      // Reckoner's Arena: Hold -> Activate Conquer effects of units here
      const hasConquerUnit = myUnits.some((u) => {
        const rt = CARDS[u.cardId]?.rulesText.toLowerCase() ?? '';
        return rt.includes('when i conquer');
      });
      val += hasConquerUnit ? 72 : 18;
      break;
    }
    case 'ogn-293-298': {
      // The Grand Plaza: Hold with 7+ units here = INSTANT WIN!
      if (myUnits.length >= 6) val += 500;
      else if (myUnits.length >= 4) val += 140;
      else val += 28;
      break;
    }
    case 'ogn-279-298': // Fortified Position: Defender gets Shield 2 (amazing to Hold!)
      val += 56;
      break;
    case 'ogn-294-298': // Trifarian War Camp: Units here have +1 Might (scales with unit count!)
      val += 24 + myUnits.length * 14;
      break;
    case 'ogn-297-298': // Windswept Hillock: Units here have Ganking (high tactical mobility)
      val += 34;
      break;
    case 'ogn-278-298': // Bandle Tree: Extra Hidden slot
      val += me.deckId === 'teemo-bandle-ambush' ? 62 : 16;
      break;
    case 'ogn-285-298': // Reaver's Row: Defender can rescue a unit to Base
      val += 32;
      break;
    case 'ogn-292-298': // The Dreaming Tree: First friendly spell targeting unit here draws 1!
      val += 40;
      break;
    case 'ogn-296-298': // Void Gate: Spells deal +1 Bonus Damage to units here (risky for fragile solo units!)
      val -= 14;
      break;
    default:
      break;
  }
  return val;
}

/** Immediate tactical value of Conquering a specific Battlefield right now. */
function battlefieldConquerBonus(state: GameState, seat: Seat, bfIdx: 0 | 1): number {
  const bf = state.battlefields[bfIdx];
  const me = state.players[seat];
  let bonus = Math.round(battlefieldHoldValue(state, seat, bfIdx) * 0.55);

  switch (bf.cardId) {
    case 'ogn-289-298': // Targon's Peak: Conquer -> Ready 2 Runes at EOT (Showdown mana!)
      bonus += 52;
      break;
    case 'ogn-298-298': // Zaun Warrens: Conquer -> Discard 1, Draw 1 (huge for Jinx!)
      bonus +=
        me.deckId === 'jinx-zaun-rush' ||
        me.hand.some((c) => c.cardId === 'ogn-182-298' || c.cardId === 'ogn-006-298')
          ? 62
          : 22;
      break;
    case 'ogn-291-298': // The Candlelit Sanctum: Conquer -> Scry 2
      bonus += 28;
      break;
    case 'ogn-282-298': // Monastery of Hirana: Conquer -> Spend buff to draw 1
      bonus += 26;
      break;
    default:
      break;
  }
  return bonus;
}

/** Extra Bonus Damage spells deal to units at a given Battlefield (Void Gate `ogn-296-298` = +1!). */
function battlefieldSpellDamageBonus(state: GameState, bfIdx: 0 | 1): number {
  return state.battlefields[bfIdx].cardId === 'ogn-296-298' ? 1 : 0;
}

/**
 * Estimate how much total enemy Might could realistically assault `bfIdx` on the opponent's next turn
 * (all enemy units in Base + enemy Ganking units on the other Battlefield!).
 */
function enemyThreatToBattlefield(state: GameState, seat: Seat, bfIdx: 0 | 1): number {
  const opp = opponentOf(seat);
  const oppBase = baseOf(opp);
  const otherBf = bfLoc(bfIdx === 0 ? 1 : 0);
  let threat = 0;

  for (const u of state.units) {
    if (u.controller !== opp) continue;
    const m = permanentMight(state, u);
    if (u.location === oppBase) {
      threat += m;
    } else if (u.location === otherBf && queryUnitKeywords(state, u).includes('Ganking')) {
      threat += m;
    }
  }
  return threat;
}

/**
 * Compute how much effective combat Might swing `seat` currently holds in affordable Showdown
 * Action/Reaction tricks & removal (plus ready face-down Hidden cards at `bfIdx`)!
 * This lets the AI HOLD BACK combat tricks AND confidently initiate Battlefield assaults that
 * win by springing those tricks inside the Combat Showdown!
 */
function estimateAffordableShowdownSwing(state: GameState, seat: Seat, bfIdx: 0 | 1): {
  totalSwing: number;
  bestCardId: string | null;
  energyNeeded: number;
} {
  const me = state.players[seat];
  let bestSwing = 0;
  let bestCardId: string | null = null;
  let bestEnergy = 0;
  let secondSwing = 0;
  const availE = availableEnergyNow(state, seat);
  const voidBonus = battlefieldSpellDamageBonus(state, bfIdx);

  // Ready face-down Hidden cards at this Battlefield cost 0 base energy!
  for (const h of state.battlefields[bfIdx].hiddenCards) {
    if (h.controller !== seat || state.turn <= h.hiddenOnTurn || h.cardId === 'HIDDEN') continue;
    const base = SHOWDOWN_SWING_BY_CARD[h.cardId] ?? (CARDS[h.cardId]?.cardType === 'Unit' ? CARDS[h.cardId].might : 2);
    if (base > bestSwing) {
      secondSwing = bestSwing;
      bestSwing = base;
      bestCardId = h.cardId;
      bestEnergy = 0;
    }
  }

  for (const c of me.hand) {
    const def = CARDS[c.cardId];
    if (!def) continue;
    const baseSwing = SHOWDOWN_SWING_BY_CARD[c.cardId];
    if (!baseSwing) continue;
    if (!def.keywords.includes('Action') && !def.keywords.includes('Reaction')) continue;

    // Check if actually payable (including Call to Glory free buff-spend option)
    const cost = queryCardCost(state, seat, c.cardId);
    const canPayNormal =
      solvePayment(state, seat, cost.energy, cost.power, cost.powerDomain, {
        isSpell: def.cardType === 'Spell',
        powerDomainsAllowed: cost.powerDomains,
      }) !== null;
    const canPayFree =
      c.cardId === 'ogn-207-298' && state.units.some((u) => u.controller === seat && u.buffs > 0);
    if (!canPayNormal && !canPayFree) continue;

    const effE = canPayFree && !canPayNormal ? 0 : cost.energy;
    const swing = baseSwing + (DAMAGE_SPELL_IDS.has(c.cardId) ? voidBonus : 0);
    if (swing > bestSwing) {
      if (bestEnergy + effE <= availE) secondSwing = Math.max(secondSwing, bestSwing);
      bestSwing = swing;
      bestCardId = c.cardId;
      bestEnergy = effE;
    } else if (bestEnergy + effE <= availE && swing > secondSwing) {
      secondSwing = swing;
    }
  }

  return {
    totalSwing: bestSwing + (secondSwing > 0 ? Math.min(secondSwing, 4) : 0),
    bestCardId,
    energyNeeded: bestEnergy,
  };
}

/** Extra permanent board value for synergy/card-advantage engines (both to deploy & to remove!). */
function unitEngineBonus(state: GameState, u: BoardUnit): number {
  const onBf = isBattlefieldLoc(u.location);
  const seat = u.controller;
  switch (u.cardId) {
    case 'ogn-236-298': return 44; // Karthus, Eternal (doubles Deathknells)
    case 'ogn-246-298': return 38; // Viktor, Leader (free Recruits on death)
    case 'ogn-118-298': return 36; // Wraith of Echoes (draw 1 on friendly death)
    case 'ogn-073-298': return onBf ? 48 : 14; // Sona, Harmonious (ready 4 Runes at EOT while at BF)
    case 'ogn-066a-298': return onBf ? 54 : 16; // Ahri, Alluring (+1 bonus VP on Hold!)
    case 'ogn-119a-298': return onBf ? 30 : 10; // Ahri, Inquisitive (-2M to attackers)
    case 'ogn-084-298': return onBf ? 36 : 14; // Eager Apprentice (-1E on spells at BF)
    case 'ogn-103-298': return 22; // Ravenbloom Student (grows on spells)
    case 'ogn-027-298': return 32; // Darius, Trifarian (+2M & ready on 2nd card)
    case 'ogn-243-298': return 26; // Darius, Executioner (+1M aura to allies here)
    case 'ogn-202a-298': return 28; // Jinx, Rebel (ready +1M on discard)
    case 'ogn-139-298': return 34; // Cithria of Cloudfield (buffs every subsequent unit)
    case 'ogn-151-298': return onBf ? 32 : 12; // Lee Sin, Centered (+2M aura to buffed allies)
    case 'ogn-078-298': return 22; // Lee Sin, Ascetic (stackable buffs)
    case 'ogn-232-298': return permanentMight(state, u) >= 5 ? 44 : 14; // Fiora, Victorious (Mighty = Deflect+Ganking+Shield!)
    case 'ogn-079a-298': return 30; // Leona, Zealot (-8M to stunned foes)
    case 'ogn-059-298': return 24; // Eclipse Herald (ready +1M on stun)
    case 'ogn-205-298': return 24 + Math.min(u.movedThisTurn, 3) * 18; // Yasuo, Windrider (3 moves = +1 VP!)
    case 'ogn-189-298': return 20 + (u.movedThisTurn >= 2 ? 34 : u.movedThisTurn * 12); // Kayn, Unleashed (2 moves = immune!)
    case 'ogn-159-298': return 32; // Warwick, Hunter (kills all damaged foes on attack!)
    case 'ogn-162a-298': return 30; // Miss Fortune, Captain (ready ally/Rune on move)
    case 'ogn-240-298': return 24; // Sett, Kingpin (+1M per buffed ally)
    case 'ogn-039-298': return 34; // Kai'Sa, Survivor (draw 1 on Conquer)
    case 'ogn-112a-298': return 36; // Kai'Sa, Evolutionary (free spell from Trash on Conquer)
    case 'ogn-055-298': return onBf && unitsAt(state, u.location, seat).length === 1 ? 24 : 4; // Wielder of Water (alone +2M)
    case 'ogn-167-298': return 18; // Ember Monk (+2M on Hidden reveal)
    case 'ogn-096-298': return 16; // Watchful Sentry (Deathknell: draw 1)
    case 'ogn-216-298': return 14; // Soaring Scout (Deathknell: channel 1 Rune)
    case 'ogn-239-298': return 22; // Machine Evangel (Deathknell: 3 Recruits)
    case 'ogn-065-298': return u.buffs > 0 ? 16 : 4; // Wizened Elder (bonus +1M when buffed)
    case 'sfd-085-221': return 38; // Ornn, Forge God (+1M per gear + free attach!)
    case 'sfd-026-221': return 34; // Rumble, Hotheaded (Mechs Assault 2)
    case 'sfd-089-221': return 30; // Rumble, Scrapper (Mechs +1M + Shield)
    case 'sfd-082-221': return 34; // Ezreal, Prodigy (spell discount + draw)
    case 'sfd-120-221': return 32; // Sivir, Mercenary (+2M & Ganking)
    case 'sfd-148-221': return 36; // Draven, Audacious (+1 VP on combat win!)
    case 'sfd-180-221': return 34; // Fiora, Peerless (1v1 double Might!)
    case 'sfd-050-221': return 36; // Azir, Ascendant (Sand Soldier engine)
    case 'sfd-088-221': return 30; // Renata Glasc, Industrialist (Gold engine)
    case 'sfd-119-221': return 30; // Jax, Unmatched (Equipment Weaponmaster)
    case 'sfd-141-221': return 30; // Irelia, Fervent (Blade dance ready)
    case 'sfd-113-221': return 30; // Lucian, Merciless (Equipment Assault + double attack)
    case 'sfd-029-221': return 28; // Rek'Sai, Breacher (Void Assault)
    default: return 0;
  }
}

/** Permanent card-advantage / tempo value for Gear in play. */
function gearEngineBonus(state: GameState, seat: Seat, cardId: string): number {
  switch (cardId) {
    case 'ogn-101-298': {
      const hiddenCount = state.battlefields.reduce(
        (n, bf) => n + bf.hiddenCards.filter((h) => h.controller === seat).length,
        0
      );
      return 30 + hiddenCount * 26;
    }
    case 'ogn-072-298': return 36; // Solari Shrine
    case 'ogn-063-298': return 34; // Spirit's Refuge
    case 'ogn-143-298': return 30; // Pirate's Haven
    case 'ogn-077-298': return 34; // Zhonya's Hourglass
    case 'ogn-124-298': return 30; // Arena Bar
    case 'ogn-032-298': return 24; // Ravenborn Tome
    case 'ogn-021-298': return 24; // Sun Disc
    case 'ogn-017-298': return 24; // Iron Ballista
    case 'ogn-212-298': return 14; // Forge of the Future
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

/**
 * Combat Forecast adjusted for Fortified Position (`ogn-279-298`: defender gains Shield 2 this combat!),
 * so the AI never walks blindly into a +2 Shield ambush!
 */
function previewCombatBattlefieldAware(state: GameState, movers: BoardUnit[], bfIdx: 0 | 1): CombatForecast {
  const bf = state.battlefields[bfIdx];
  if (bf.cardId === 'ogn-279-298' && movers.length > 0) {
    const opp = opponentOf(movers[0].controller);
    const foes = unitsAt(state, bfLoc(bfIdx), opp);
    if (foes.length > 0) {
      // Simulate defender putting Shield 2 on their strongest defender
      const topFoe = [...foes].sort((a, b) => queryUnitMight(state, b) - queryUnitMight(state, a))[0];
      const modFoe: BoardUnit = { ...topFoe, tempShieldCombat: topFoe.tempShieldCombat + 2 };
      const simState: GameState = {
        ...state,
        units: state.units.map((u) => (u.uid === topFoe.uid ? modFoe : u)),
      };
      return previewCombat(simState, movers, bfIdx);
    }
  }
  return previewCombat(state, movers, bfIdx);
}

/** Numeric combat outcome quality for threshold comparison (higher = better for attacker). */
function forecastQuality(fc: CombatForecast, seat: Seat, state: GameState, keyUnitUid?: string): number {
  const myLost = fc.attackers.reduce((s, a) => s + (a.willDie ? a.baseMight + 2 : 0), 0);
  const foeLost = fc.defenders.reduce((s, d) => s + (d.willDie ? d.baseMight + 2 : 0), 0);
  const keySurvives = keyUnitUid ? !fc.attackers.some((a) => a.uid === keyUnitUid && a.willDie) : true;
  let q = (foeLost - myLost) * 18;
  if (fc.outcome === 'attacker_wins') {
    q += 130;
    if (fc.willConquer) q += 65;
    if (keySurvives) q += 45;
    if (state.players[seat].points >= state.victoryScore - 1 && !fc.isFinalPointRestricted) q += 420;
  } else if (fc.outcome === 'mutual_wipe') {
    q += 10;
  } else if (fc.outcome === 'stalemate_recall') {
    q -= 40;
  } else {
    q -= 145;
  }
  return q;
}

/**
 * Exact combat-threshold oracle for ephemeral Might pumps (Vi, Destructive; Sett, Brawler).
 * Returns TRUE iff adding `minStep..maxTotalExtra` temporary Might genuinely flips a reachable
 * contested combat (or active Showdown) into a meaningfully better outcome that `unit` didn't
 * already achieve cleanly without pumping!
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

  if (state.showdown?.isCombat) {
    const bfIdx = state.showdown.battlefieldIndex;
    if (locToBfIndex(unit.location) !== bfIdx) return false;
    const foes = unitsAt(state, bfLoc(bfIdx), opp);
    if (foes.length === 0) return false;
    const baseFc = previewCombat(state, [], bfIdx);
    const isAttacker = state.showdown.attacker === seat;
    if (isAttacker && baseFc.outcome === 'attacker_wins' && !baseFc.attackers.some((a) => a.uid === unit.uid && a.willDie)) {
      return false;
    }
    const simFc = simulateUnitCombatWithExtraMight(state, unit, [], bfIdx, minStep);
    return forecastQuality(simFc, seat, state, unit.uid) > forecastQuality(baseFc, seat, state, unit.uid) + 15;
  }

  if (state.phase !== 'MAIN' || state.turnPlayer !== seat || unit.exhausted) return false;

  const dests = validStandardMoveDestinations(state, unit).filter(isBattlefieldLoc);
  for (const dest of dests) {
    const bfIdx = locToBfIndex(dest);
    if (bfIdx === null) continue;
    const foes = unitsAt(state, dest, opp);
    if (foes.length === 0) continue;

    const squad = state.units.filter(
      (u) => u.controller === seat && u.location === unit.location && !u.exhausted && !u.stunned
    );
    const groups = squad.length > 1 ? [[unit], squad] : [[unit]];

    for (const movers of groups) {
      const baseFc = previewCombatBattlefieldAware(state, movers, bfIdx);
      const unitAlreadySurvivesWin =
        baseFc.outcome === 'attacker_wins' && !baseFc.attackers.some((a) => a.uid === unit.uid && a.willDie);
      if (unitAlreadySurvivesWin) continue;

      const baseQ = forecastQuality(baseFc, seat, state, unit.uid);
      for (let extra = minStep; extra <= maxTotalExtra; extra += minStep) {
        const upFc = simulateUnitCombatWithExtraMight(state, unit, movers, bfIdx, extra);
        const upQ = forecastQuality(upFc, seat, state, unit.uid);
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

/**
 * Grandmaster Strategic State Evaluator for `seat` from visible information only (view-safe!).
 * Combines Riftbound Victory/Hold/Battlefield mechanics, Hearthstone board-presence tempo,
 * Legends of Runeterra Showdown/open-mana discipline, and Card Value Theory.
 */
export function evaluateState(state: GameState, seat: Seat): number {
  if (state.winner === seat) return 100_000;
  if (state.winner !== null) return -100_000;

  const opp = opponentOf(seat);
  const me = state.players[seat];
  const foe = state.players[opp];

  let score = 0;

  // 1. Victory Points & 8th-Point Urgency
  score += me.points * 290;
  score -= foe.points * 310;
  if (me.points >= state.victoryScore - 1) score += 260;
  if (foe.points >= state.victoryScore - 1) score -= 420;

  // 2. Battlefield Control, Specific Battlefield Conditions & Threat-Aware Hold Security!
  const hasReadyWarwick =
    state.phase === 'MAIN' &&
    state.turnPlayer === seat &&
    state.units.some((u) => u.controller === seat && u.cardId === 'ogn-159-298' && !u.exhausted && !u.stunned);

  let myControlledBfs = 0;

  for (const bf of state.battlefields) {
    const loc = bfLoc(bf.index);
    const myHere = unitsAt(state, loc, seat);
    const foeHere = unitsAt(state, loc, opp);
    const myMightHere = myHere.reduce((s, u) => s + permanentMight(state, u), 0);
    const foeMightHere = foeHere.reduce((s, u) => s + permanentMight(state, u), 0);
    const myBfVal = battlefieldHoldValue(state, seat, bf.index);
    const foeBfVal = battlefieldHoldValue(state, opp, bf.index);

    if (bf.controller === seat) {
      myControlledBfs++;
      score += 215 + myBfVal;
      if (me.points >= state.victoryScore - 1) score += 520; // Holding wins the game on our next Beginning Phase!

      // Threat-aware Hold security: strongly reward fortifying a controlled BF above opponent's visible crack-back!
      const foeThreat = enemyThreatToBattlefield(state, seat, bf.index);
      const fortifyShield = bf.cardId === 'ogn-279-298' && myHere.length > 0 ? 2 : 0;
      const physDef = myMightHere + fortifyShield;
      if (physDef >= foeThreat && myHere.length > 0) {
        score += 56; // Physically holds against opponent's visible board!
      } else if (myHere.length > 0 && physDef >= Math.ceil(foeThreat * 0.65)) {
        score += 22;
      }
    } else if (bf.controller === opp) {
      // Opponent scores +1 Hold Point IMMEDIATELY on their upcoming Beginning Phase if uncontested!
      score -= 245 + foeBfVal;
      if (foe.points >= state.victoryScore - 1) score -= 950; // LIFE-OR-DEATH: MUST break enemy Hold-for-win!
    }

    if (myHere.length > 0 && foeHere.length === 0) score += 26;
    if (foeHere.length > 0 && myHere.length === 0) score -= 34;

    // Grand Plaza (`ogn-293-298`) disruption urgency if opponent builds a swarm there!
    if (bf.cardId === 'ogn-293-298' && foeHere.length >= 5) {
      score -= foeHere.length * 65;
    }

    // Friendly Hidden cards at controlled Battlefields = ambush + card tempo
    const myHidden = bf.hiddenCards.filter((h) => h.controller === seat).length;
    const foeHidden = bf.hiddenCards.filter((h) => h.controller === opp).length;
    score += myHidden * 42 - foeHidden * 28;
    void foeMightHere;
  }

  // 3. Board Presence (Hearthstone Tempo: Units win Battlefields!) + Permanent vs Ephemeral Might Split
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

  let myUnitCount = 0;
  let foeUnitCount = 0;

  for (const u of state.units) {
    const permM = permanentMight(state, u);
    const tempM = u.tempMightTurn + u.tempMightCombat;
    const onBf = isBattlefieldLoc(u.location);
    const bfIdx = locToBfIndex(u.location);
    const inActiveCombat = Boolean(state.showdown?.isCombat && bfIdx === state.showdown.battlefieldIndex);

    if (u.controller === seat) myUnitCount++;
    else foeUnitCount++;

    // Permanent body value + buff value + engine/synergy value
    let val = permM * 19 + 24 + u.buffs * 16 + unitEngineBonus(state, u);
    if (onBf) {
      val += 18;
      // Extra battlefield positioning synergy
      if (bfIdx !== null) {
        const bfId = state.battlefields[bfIdx].cardId;
        if (bfId === 'ogn-296-298' && permM <= 3 && !u.isToken) val -= 10; // Void Gate exposes fragile units
        if (bfId === 'ogn-295-298' && BACKLINE_ENGINE_IDS.has(u.cardId)) val -= 12; // Vilemaw traps backline engines
      }
    }
    if (!u.exhausted) val += 10;

    // Sett Legend (The Boss): extra protection value for buffed friendly units!
    if (u.buffs > 0 && state.players[u.controller].legendCardId === 'ogn-269-298') {
      val += 14;
    }

    // Ephemeral Might: full value ONLY during active Combat! Tiny potential ONLY if ready to attack a foe!
    if (tempM !== 0) {
      if (inActiveCombat) {
        val += tempM * 17;
      } else if (
        u.controller === seat &&
        state.phase === 'MAIN' &&
        state.turnPlayer === seat &&
        !u.exhausted &&
        !u.stunned &&
        validStandardMoveDestinations(state, u).some((d) => isBattlefieldLoc(d) && unitsAt(state, d, opp).length > 0)
      ) {
        val += Math.min(tempM, 6) * 2;
      }
    }

    if (u.stunned) {
      val -= permM * 10 + 12;
      if (u.controller === opp && state.units.some((a) => a.controller === seat && a.cardId === 'ogn-079a-298')) {
        val -= 16;
      }
    }

    // Marked damage: Ending Phase heals all units! Only value damage in Combat, with Warwick, or reachable attack.
    if (u.damage > 0) {
      if (inActiveCombat) {
        val -= u.damage * 12;
      } else if (u.controller === opp && bfIdx !== null) {
        if (hasReadyWarwick) {
          val -= 42;
        } else if (myCanAttackBf.has(bfIdx)) {
          val -= u.damage * 4;
        }
      }
    }

    if (u.controller === seat) score += val;
    else score -= val * 1.08;
  }

  // Multi-Unit Army Presence Bonus (having 2–5 units unlocks split-lane assaults & Hold fortification!)
  score += Math.min(myUnitCount, 5) * 10 - Math.min(foeUnitCount, 5) * 10;

  // 4. Card Value Theory Economics: Card Advantage, Rune Economy, Reactive Open-Mana Reserve, Trash Value
  const runeVal = (count: number) => Math.min(count, 5) * 33 + Math.max(0, count - 5) * 19;
  score += runeVal(me.runes.length) - runeVal(foe.runes.length) * 0.94;

  const readyRunesCount = me.runes.filter((r) => !r.exhausted).length;
  score += readyRunesCount * 4;

  // Legends of Runeterra Open-Mana Discipline (active once board/Runes are established, Turn 3+):
  if (me.runes.length >= 4 && myControlledBfs > 0) {
    const heldReactive = me.hand.filter((c) => REACTIVE_ANSWER_IDS.has(c.cardId));
    if (heldReactive.length > 0 && readyRunesCount >= 1) {
      const canHoldBest = heldReactive.some((c) => {
        const cost = queryCardCost(state, seat, c.cardId);
        return cost.energy <= readyRunesCount;
      });
      if (canHoldBest) {
        score += 28; // Holds Showdown ambush mana behind a controlled Battlefield!
      }
    }
  }

  // Gear engines
  for (const g of me.gear) score += gearEngineBonus(state, seat, g.cardId);
  for (const g of foe.gear) score -= gearEngineBonus(state, opp, g.cardId);

  // Hand Card Advantage
  score += Math.min(me.hand.length, 7) * 28 - Math.min(foe.hand.length, 7) * 26;

  // Jinx Loose Cannon Legend: draws 1 at Beginning Phase if hand <= 1!
  if (me.legendCardId === 'ogn-251-298' && me.hand.length <= 1) score += 34;
  if (foe.legendCardId === 'ogn-251-298' && foe.hand.length <= 1) score -= 26;

  if (me.championZone) score += 26;
  if (foe.championZone) score -= 24;

  // Trash Value & Burn-Out Protection
  const myBurnOutMult = me.mainDeck.length <= 10 ? 7 : 3;
  score += Math.min(me.trash.length, 15) * myBurnOutMult;
  for (const c of me.trash) {
    if (TRASH_RECURSION_IDS.has(c.cardId)) score += 22;
  }
  if (me.deckId === 'kaisa-void-arcana') {
    const spellsInTrash = me.trash.filter((c) => CARDS[c.cardId]?.cardType === 'Spell').length;
    score += Math.min(spellsInTrash, 6) * 5;
  }

  // Active same-turn combo setup flags
  if (state.phase === 'MAIN' && state.turnPlayer === seat) {
    const hasHandUnit =
      me.hand.some((c) => CARDS[c.cardId]?.cardType === 'Unit') || Boolean(me.championZone);
    if (me.unitsEnterReadyThisTurn && hasHandUnit) score += 28;
    if (me.nextUnitEntersReady && hasHandUnit) score += 22;
    if (me.nextSpellBonusDamage > 0 && me.hand.some((c) => DAMAGE_SPELL_IDS.has(c.cardId))) {
      score += 24 * me.nextSpellBonusDamage;
    }
  }

  return score;
}

/**
 * Filter redundant manual Rune & auto-paid resource actions — solvePayment() invokes them optimally.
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
 * Deck-Archetype & Turn-Order-Aware Mulligan (keeps curve units, ramp, engines, and respects 1st vs 2nd Turn 1 Runes!).
 */
function chooseMulligan(state: GameState, seat: Seat, diff: AiDifficulty): Action {
  const me = state.players[seat];
  const hand = me.hand;
  if (diff === 'easy') {
    const high = hand.filter((c) => (CARDS[c.cardId]?.energy ?? 0) >= 6).slice(0, 1);
    return { type: 'MULLIGAN_SUBMIT', cardUids: high.map((c) => c.uid) };
  }

  const goingSecond = seat !== state.firstPlayer; // 3 Runes on Turn 1!
  const hasEarlyUnit = hand.some((c) => {
    const d = CARDS[c.cardId];
    return d?.cardType === 'Unit' && d.energy <= (goingSecond ? 3 : 2);
  });

  const scored = hand.map((c) => {
    const d = CARDS[c.cardId];
    if (!d) return { uid: c.uid, badness: 0 };
    let badness = 0;

    // Curve fundamentals adjusted for 1st (2E T1) vs 2nd (3E T1)
    if (d.energy >= 6) badness += 48;
    else if (d.energy === 5) badness += 24;
    else if (d.energy === 4 && !goingSecond) badness += 12;
    else if (d.cardType === 'Unit' && d.energy <= (goingSecond ? 3 : 2)) badness -= 36;
    else if (d.cardType === 'Unit' && d.energy === 3) badness -= 22;

    if (d.cardType === 'Spell' && d.energy >= 4) badness += 24;
    if (TEMP_COMBAT_TRICK_IDS.has(d.id)) badness += hasEarlyUnit ? 6 : 26; // Need units before tricks!

    // Archetype-specific keeps
    if (d.id === 'ogn-134-298' || d.id === 'ogn-138-298') badness -= 38; // Mobilize / Catalyst ramp
    if (d.id === 'ogn-182-298' || d.id === 'ogn-006-298') badness -= 28; // Scrapheap / Flame Chompers
    if (d.id === 'ogn-084-298' || d.id === 'ogn-103-298' || d.id === 'ogn-032-298') badness -= 26;
    if (d.id === 'ogn-139-298' || d.id === 'ogn-063-298') badness -= 28;
    if (d.id === 'ogn-072-298') badness -= 28;
    if (d.id === 'ogn-101-298' || d.keywords.includes('Hidden')) badness -= 24;
    if (d.id === 'ogn-096-298' || d.id === 'ogn-216-298') badness -= 26;
    if (d.id === 'ogn-124-298' || d.id === 'ogn-143-298') badness -= 24;
    if (d.id === 'ogn-021-298') badness -= 18;

    if (LEGION_PAYOFF_IDS.has(d.id) && d.energy >= 4) badness += 18;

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
 * buffs, self-sacrifices, damage targets, combat tricks, bounces, etc.).
 */
function choiceOptionBonus(
  state: GameState,
  seat: Seat,
  choice: PendingChoice,
  selectedIds: string[]
): number {
  const me = state.players[seat];
  const opp = opponentOf(seat);
  const rawOp = String(choice.resume?.op ?? '');
  const declaredOp = String((choice.resume?.declaredResume as Record<string, unknown> | undefined)?.op ?? '');
  const op = (rawOp === 'lock_chain_targets' || rawOp === 'lock_chain_first_of_two') && declaredOp ? declaredOp : rawOp;
  const promptLower = choice.prompt.toLowerCase();
  const isDiscard = op.includes('discard') || promptLower.includes('discard');
  const isRecycleTrash = op.includes('recycle') && choice.options.some((o) => o.zone === 'trash');
  const isBuff = op.includes('buff') || promptLower.includes('buff');
  const isSelfSac = op === 'cull_self' || op === 'cost_cruel_patron_sac' || op === 'cost_ekko_bounce' || op.includes('sacrifice') || promptLower.includes('your units to sacrifice');
  const isHiddenBlade = op === 'hidden_blade';
  const isSolariChief = choice.sourceCardId === 'ogn-225-298';
  const isTwoStepAllyFirst =
    rawOp === 'lock_chain_first_of_two' &&
    (declaredOp === 'alpha_strike_locked' ||
      declaredOp === 'realm_of_death_locked' ||
      declaredOp === 'ntofo_strikes_locked' ||
      declaredOp === 'fight_pair_locked' ||
      declaredOp === 'gentlemens_duel_locked' ||
      declaredOp === 'last_breath_locked' ||
      declaredOp === 'void_assault_locked');
  const isHarmTarget =
    !isTwoStepAllyFirst &&
    (op === 'dmg_unit' ||
      op === 'dmg_units_all' ||
      op === 'multi_dmg' ||
      op === 'falling_star_pair' ||
      op === 'kill_unit_final' ||
      op === 'guillotine' ||
      op === 'zenith_blade' ||
      op === 'sfd_arcane_shift_locked' ||
      op === 'shuriken_flip_locked' ||
      op === 'sfd_blood_money' ||
      op === 'sfd_hostile_takeover' ||
      op === 'curtain_call_locked' ||
      op === 'keepers_verdict_locked' ||
      op === 'alpha_strike_locked' ||
      op === 'realm_of_death_locked' ||
      op === 'ntofo_strikes_locked' ||
      op === 'encore_locked' ||
      op === 'void_assault_foe_only');
  const isCounterTarget = op === 'counter_chain_item' || op === 'counter_spell';
  const isPositiveMod =
    isTwoStepAllyFirst ||
    op === 'mod_might' ||
    op === 'mod_might_multi' ||
    op === 'sfd_boost_might' ||
    op === 'en_garde' ||
    op === 'block_spell' ||
    op === 'ready_unit' ||
    op === 'give_assault' ||
    op === 'give_shield' ||
    op === 'give_tank_turn' ||
    op === 'ksante_assault_shield' ||
    op === 'dominus_locked' ||
    op === 'chronobreak_locked' ||
    op === 'arcane_shift_heal' ||
    op === 'fortified_shield' ||
    op === 'highlander_save' ||
    op === 'sfd_counter_strike' ||
    op === 'sfd_attach_gear_to_unit' ||
    promptLower.includes('shield 2') ||
    promptLower.includes('gain shield');
  const isEquipPick = op === 'sfd_weaponmaster_pick' || op === 'sfd_jax_pick_unit';
  const isNegativeMod = op === 'debuff_might' || op === 'stun_unit' || op === 'bounce_unit' || op === 'move_to_base' || op === 'moonfall_pull' || op === 'shadow_dash_pull';

  let bonus = 0;

  // Strongly prefer attaching free/discounted Equipment over skipping on Weaponmaster / Quick-Draw!
  if (selectedIds.length === 0 && (isEquipPick || op === 'sfd_attach_gear_to_unit')) {
    return -55;
  }

  for (const id of selectedIds) {
    const opt: ChoiceOption | undefined = choice.options.find((o) => o.id === id);
    if (!opt) continue;

    // 0. EQUIPMENT SELECTION (Prefer highest +Might unattached Equipment!)
    if (isEquipPick && opt.cardId) {
      const d = CARDS[opt.cardId];
      const gearObj = me.gear.find((g) => g.uid === opt.uid);
      bonus += 75 + (d?.might ?? 1) * 24 + (gearObj && !gearObj.attachedToUnitUid ? 30 : -10);
      continue;
    }

    // 1. DISCARD PRIORITY (Jinx Card-Advantage Engine!)
    if (isDiscard && opt.cardId) {
      if (opt.cardId === 'ogn-182-298') {
        bonus += 130; // Scrapheap -> draw 1
      } else if (opt.cardId === 'ogn-006-298') {
        const hasFury = me.runes.some((r) => r.domain === 'Fury') || me.runePool.power.Fury > 0;
        bonus += hasFury ? 115 : 55;
      } else if (opt.cardId === 'ogn-252-298') {
        const canConquer = state.units.some((u) => u.controller === seat && !u.exhausted);
        bonus += canConquer ? 25 : -40;
      } else {
        const def = CARDS[opt.cardId];
        if (def) {
          const energyAvail = availableEnergyNow(state, seat);
          if (def.energy > energyAvail + 2) bonus += 24;
          else if (def.energy <= 2 && def.cardType === 'Unit') bonus -= 28;
          if (DAMAGE_SPELL_IDS.has(def.id) && def.energy <= energyAvail) bonus -= 20;
        }
      }
      continue;
    }

    // 2. RECYCLING FROM TRASH
    if (isRecycleTrash && opt.cardId) {
      if (TRASH_RECURSION_IDS.has(opt.cardId)) bonus -= 90;
      if (me.deckId === 'kaisa-void-arcana' && CARDS[opt.cardId]?.cardType === 'Spell') bonus -= 30;
      continue;
    }

    // 3. BUFF TARGETING
    if (isBuff && opt.uid) {
      const u = state.units.find((x) => x.uid === opt.uid);
      if (u && u.controller === seat) {
        if (u.cardId === 'ogn-232-298' && permanentMight(state, u) === 4) bonus += 115; // Fiora 4M -> 5M Mighty!
        if (u.cardId === 'ogn-065-298' && u.buffs === 0) bonus += 50;
        if (u.cardId === 'ogn-125-298' && u.buffs === 0) bonus += 38;
        if (u.cardId === 'ogn-078-298') bonus += 34;
        if (
          isBattlefieldLoc(u.location) &&
          unitsAt(state, u.location, seat).some((a) => a.uid !== u.uid && a.cardId === 'ogn-151-298')
        ) {
          bonus += 48;
        }
        // The Dreaming Tree (`ogn-292-298`): targeting a friendly unit here with a spell draws 1!
        const bfIdx = locToBfIndex(u.location);
        if (bfIdx !== null && state.battlefields[bfIdx].cardId === 'ogn-292-298' && !me.dreamingTreeDrawUsed) {
          bonus += 42;
        }
        if (isBattlefieldLoc(u.location)) bonus += 18;
        if (!u.exhausted) bonus += 12;
      }
      continue;
    }

    // 4. POSITIVE COMBAT TRICKS (Always target our unit in active Showdown or Dreaming Tree!)
    if (isPositiveMod && opt.uid) {
      const u = state.units.find((x) => x.uid === opt.uid);
      if (u) {
        if (u.controller === seat) {
          bonus += 35;
          const bfIdx = locToBfIndex(u.location);
          if (state.showdown && bfIdx === state.showdown.battlefieldIndex) bonus += 85;
          if (bfIdx !== null && state.battlefields[bfIdx].cardId === 'ogn-292-298' && !me.dreamingTreeDrawUsed) {
            bonus += 42;
          }
        } else {
          bonus -= 180; // Never buff the opponent!
        }
      }
      continue;
    }

    // 5. NEGATIVE DEBUFFS / STUNS / BOUNCES (Prioritize opponent's biggest combat threat!)
    if (isNegativeMod && opt.uid) {
      const u = state.units.find((x) => x.uid === opt.uid);
      if (u) {
        if (u.controller === opp) {
          bonus += 30 + permanentMight(state, u) * 10;
          const bfIdx = locToBfIndex(u.location);
          if (state.showdown && bfIdx === state.showdown.battlefieldIndex) bonus += 75;
        } else if (choice.sourceCardId !== 'ogn-104-298') {
          bonus -= 160; // Don't debuff/stun our own unit!
        }
      }
      continue;
    }

    // 6. SELF-SACRIFICE FODDER (Viktor Deathknell & Token Swarm!)
    if (isSelfSac && opt.uid) {
      const u = state.units.find((x) => x.uid === opt.uid);
      if (u && u.controller === seat) {
        if (u.cardId === 'ogn-096-298') bonus += 95;
        else if (u.cardId === 'ogn-239-298') bonus += 90;
        else if (u.cardId === 'ogn-216-298') bonus += 82;
        else if (u.isToken || u.cardId === 'tok-recruit') bonus += 70;
        else bonus -= permanentMight(state, u) * 14 + unitEngineBonus(state, u);
      }
      continue;
    }

    // 7. HIDDEN BLADE
    if (isHiddenBlade && opt.uid) {
      const u = state.units.find((x) => x.uid === opt.uid);
      if (u) {
        if (u.controller === seat) {
          if (u.isToken || u.cardId === 'ogn-096-298' || u.cardId === 'ogn-216-298') bonus += 85;
          else bonus -= permanentMight(state, u) * 18;
        } else {
          const threatVal = permanentMight(state, u) * 16 + unitEngineBonus(state, u);
          bonus += threatVal - 60;
        }
      }
      continue;
    }

    // 8. SOLARI CHIEF
    if (isSolariChief && opt.uid) {
      const u = state.units.find((x) => x.uid === opt.uid);
      if (u && u.controller === opp && u.stunned) {
        bonus += 100 + permanentMight(state, u) * 12;
      }
      continue;
    }

    // 9. CAST-TIME HARM / DAMAGE / KILL TARGETS
    if (isHarmTarget && opt.uid) {
      const u = state.units.find((x) => x.uid === opt.uid);
      if (u) {
        if (u.controller === opp) {
          bonus += 45 + permanentMight(state, u) * 14 + unitEngineBonus(state, u);
          if (isBattlefieldLoc(u.location)) bonus += 32;
        } else {
          bonus -= 260; // Never blast our own unit!
        }
      }
      continue;
    }

    // 10. COUNTERSPELL CHAIN TARGETS (Counter highest-energy enemy spell!)
    if (isCounterTarget && opt.uid) {
      const ci = state.chain.find((c) => c.uid === opt.uid);
      if (ci) {
        if (ci.controller === opp) {
          bonus += 60 + (CARDS[ci.sourceCardId]?.energy ?? 2) * 18;
        } else {
          bonus -= 240; // Never counter our own spell!
        }
      }
    }
  }

  return bonus;
}

/**
 * Resolve any pending choice chain opened by an action using exact Card Value Theory scoring.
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
 * CRITICAL ENGINE-AWARE RESOLUTION SIMULATOR:
 * Advances open Chains (and optionally closes an active Showdown) by resolving our own choices
 * and passing empty/masked opponent priority so EVERY spell, counter, bounce, stun, and combat trick
 * is evaluated on its ACTUAL RESOLVED POST-COMBAT BOARD — never while sitting unresolved on the Chain!
 */
function simulateToSettledState(
  state: GameState,
  seat: Seat,
  opts?: { resolveShowdown?: boolean; maxSteps?: number }
): GameState {
  let cur = resolveChoicesForSeat(state, seat, 3);
  const resolveShowdown = opts?.resolveShowdown ?? false;
  const maxSteps = opts?.maxSteps ?? 10;
  let guard = 0;

  while (cur.winner === null && guard++ < maxSteps) {
    if (cur.pendingChoice) {
      if (cur.pendingChoice.seat === seat) {
        cur = resolveChoicesForSeat(cur, seat, 2);
        continue;
      }
      // Opponent pending choice (e.g., Fortified Position Shield 2, Cull the Weak opponent sacrifice):
      // Assume the opponent picks the BEST option for THEMSELVES (minimax honesty!)
      cur = resolveChoicesForSeat(cur, cur.pendingChoice.seat, 1);
      continue;
    }

    if (cur.chain.length > 0) {
      // Pass priority so the spell/ability on top of the Chain actually RESOLVES!
      cur = apply(cur, { type: 'PASS_PRIORITY' });
      continue;
    }

    if (resolveShowdown && cur.showdown) {
      cur = apply(cur, { type: 'PASS_PRIORITY' });
      continue;
    }

    break;
  }

  return cur;
}

/**
 * Strategic Pre-Scorer combining all 24 Battlefields, Trick-Assisted Assaults, Hold Fortification,
 * Hearthstone/LoR Tempo, Deck Combos, and Anti-Waste Gates.
 */
function quickActionBonus(state: GameState, seat: Seat, act: Action): number {
  const opp = opponentOf(seat);
  const me = state.players[seat];

  // --- 0. PENDING CHOICE (CHOOSE) ---
  if (act.type === 'CHOOSE' && state.pendingChoice && state.pendingChoice.id === act.choiceId) {
    return choiceOptionBonus(state, seat, state.pendingChoice, act.selectedIds);
  }

  // --- 1. MOVE UNITS (Battlefield-Aware Assaults, Trick-Assisted Pushes & Hold Fortification!) ---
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

      // Yasuo / Kayn / MF / Back-Alley Bar mobility combos
      let moveComboBonus = 0;
      for (const m of movers) {
        if (m.cardId === 'ogn-205-298' && m.movedThisTurn === 2) moveComboBonus += 190;
        else if (m.cardId === 'ogn-205-298') moveComboBonus += 24;
        if (m.cardId === 'ogn-189-298' && m.movedThisTurn === 1) moveComboBonus += 68;
        if (m.cardId === 'ogn-162a-298' && !m.firstMoveTriggerUsed) moveComboBonus += 34;
        // Back-Alley Bar (`ogn-277-298`): leaving here grants +1 Might this turn!
        const origIdx = locToBfIndex(m.location);
        if (origIdx !== null && state.battlefields[origIdx].cardId === 'ogn-277-298') {
          moveComboBonus += 18;
        }
      }

      // Wielder of Water prefers fighting ALONE (+2M)
      const hasWielder = movers.some((m) => m.cardId === 'ogn-055-298');
      if (hasWielder) {
        if (movers.length === 1 && alliesAlreadyHere.length === 0) moveComboBonus += 38;
        else moveComboBonus -= 36;
      }

      // Kog'Maw, Caustic explodes for 4 to ALL units here on death
      if (movers.some((m) => m.cardId === 'ogn-190-298') && alliesAlreadyHere.some((a) => permanentMight(state, a) <= 4)) {
        moveComboBonus -= 48;
      }

      const bfConquerVal = battlefieldConquerBonus(state, seat, bfIdx);

      // A. EMPTY BATTLEFIELD
      if (foesHere.length === 0) {
        if (bf.controller !== seat) {
          // Free Conquer! Prefer 1 unit (or 2 if securing a key Hold BF / preventing easy retake)
          const squadPenalty = movers.length > 1 ? -58 * (movers.length - 1) : 0;
          const enemyWinStop =
            bf.controller === opp && state.players[opp].points >= state.victoryScore - 1 ? 380 : 0;
          return 255 + bfConquerVal + enemyWinStop + squadPenalty + moveComboBonus;
        }

        // Already control empty Battlefield: FORTIFY HOLD if opponent threatens to steal it!
        const curMight = alliesAlreadyHere.reduce((s, u) => s + permanentMight(state, u), 0);
        const addMight = movers.reduce((s, u) => s + permanentMight(state, u), 0);
        const foeThreat = enemyThreatToBattlefield(state, seat, bfIdx);
        const bfHoldVal = battlefieldHoldValue(state, seat, bfIdx);
        const holdingForWin = me.points >= state.victoryScore - 1;
        const grandPlazaPush = bf.cardId === 'ogn-293-298' && alliesAlreadyHere.length + movers.length >= 5;

        if (grandPlazaPush) return 180 + moveComboBonus;
        if (holdingForWin && curMight < Math.max(5, foeThreat)) {
          return 165 + moveComboBonus; // Fortify the game-winning Hold!
        }
        if (curMight < foeThreat && curMight + addMight >= foeThreat && bfHoldVal >= 45 && movers.length === 1) {
          return 85 + moveComboBonus; // Protect high-value Hold engine (Grove / Startipped / Altar / Navori)!
        }
        return -48 + moveComboBonus;
      }

      // B. CONTESTED BATTLEFIELD: Battlefield-Aware Combat Forecast + Trick-Assisted Assault Check!
      const damagedFoes = foesHere.filter((f) => f.damage > 0).length;
      if (damagedFoes > 0 && movers.some((m) => m.cardId === 'ogn-159-298')) {
        moveComboBonus += damagedFoes * 105; // Warwick sweeps damaged foes!
      }

      const fc = previewCombatBattlefieldAware(state, movers, bfIdx);
      const stopEnemyWin =
        state.players[opp].points >= state.victoryScore - 1 && bf.controller === opp ? 460 : 0;

      if (fc.outcome === 'attacker_wins') {
        let bonus = 275 + bfConquerVal + stopEnemyWin + moveComboBonus;
        if (fc.willConquer) bonus += 145;
        if (me.points >= state.victoryScore - 1 && !fc.isFinalPointRestricted) bonus += 680;
        return bonus;
      }

      // CHECK FOR TRICK-ASSISTED ASSAULT!
      // If we hold an affordable Showdown trick/removal (Call to Glory, Primal Strength, Smoke Screen,
      // Hextech Ray, Void Seeker, Rune Prison, Rebuke, etc.) that flips this assault into a WIN,
      // DO NOT prune it — promote it so Hard AI simulates MOVE -> SHOWDOWN TRICK -> CONQUER!
      const trickInfo = estimateAffordableShowdownSwing(state, seat, bfIdx);
      if (trickInfo.totalSwing > 0) {
        const deficit = fc.defenderTotalMight - fc.attackerTotalMight;
        if (trickInfo.totalSwing > deficit && deficit <= 7) {
          // Promising trick-assisted assault! Let 2-ply Showdown simulation verify exact win!
          return 175 + bfConquerVal + stopEnemyWin + moveComboBonus;
        }
      }

      if (fc.outcome === 'mutual_wipe') {
        const myLost = fc.attackers.reduce((s, a) => s + (a.willDie ? a.baseMight : 0), 0);
        const foeLost = fc.defenders.reduce((s, d) => s + (d.willDie ? d.baseMight : 0), 0);
        return (foeLost - myLost) * 32 + stopEnemyWin + moveComboBonus;
      }
      if (fc.outcome === 'defender_wins') {
        return -260 + Math.min(moveComboBonus, 40) + (stopEnemyWin > 0 ? 120 : 0);
      }
      return -95 + Math.min(moveComboBonus, 40);
    }

    const yasuoScore = movers.some((m) => m.cardId === 'ogn-205-298' && m.movedThisTurn === 2);
    if (yasuoScore) return 145;
    return -135;
  }

  // --- 2. ACTIVATE UNIT (Anti-Waste & Threshold Gates!) ---
  if (act.type === 'ACTIVATE_UNIT') {
    const u = state.units.find((x) => x.uid === act.unitUid);
    if (!u) return -80;

    if (u.cardId === 'ogn-036-298') {
      const recyclableCount = me.trash.filter((c) => !TRASH_RECURSION_IDS.has(c.cardId)).length;
      const maxPump = Math.min(recyclableCount > 0 ? recyclableCount : me.trash.length, 4);
      if (maxPump <= 0) return -220;
      return canUnitProfitablyUseTempMight(state, seat, u, 1, maxPump) ? 80 : -220;
    }

    if (u.cardId === 'ogn-164a-298') {
      return canUnitProfitablyUseTempMight(state, seat, u, 3, 3) ? 140 : -220;
    }

    if (u.cardId === 'ogn-078-298') {
      const canTakeEmptyBf = validStandardMoveDestinations(state, u).some((d) => {
        const idx = locToBfIndex(d);
        return idx !== null && state.battlefields[idx].controller !== seat && unitsAt(state, d, opp).length === 0;
      });
      return canTakeEmptyBf ? -70 : 58;
    }

    return 15;
  }

  // --- 3. ACTIVATE GEAR ---
  if (act.type === 'ACTIVATE_GEAR') {
    const g = me.gear.find((x) => x.uid === act.gearUid);
    if (!g) return -50;

    if (g.cardId === 'ogn-032-298') {
      const availE = availableEnergyNow(state, seat);
      const hasPlayableDmgSpell = me.hand.some(
        (c) => DAMAGE_SPELL_IDS.has(c.cardId) && queryCardCost(state, seat, c.cardId).energy <= availE
      );
      return hasPlayableDmgSpell && me.nextSpellBonusDamage === 0 ? 88 : -130;
    }

    if (g.cardId === 'ogn-021-298') {
      if (!isLegionActive(state, seat) || me.nextUnitEntersReady || me.unitsEnterReadyThisTurn) return -130;
      const availE = availableEnergyNow(state, seat);
      const hasPlayableUnit =
        me.hand.some((c) => CARDS[c.cardId]?.cardType === 'Unit' && queryCardCost(state, seat, c.cardId).energy <= availE) ||
        (me.championZone !== null && queryCardCost(state, seat, me.championZone.cardId).energy <= availE);
      return hasPlayableUnit ? 78 : -125;
    }

    if (g.cardId === 'ogn-017-298') {
      const foeBfUnits = state.units.filter((u) => u.controller === opp && isBattlefieldLoc(u.location));
      if (foeBfUnits.length === 0) return -180;
      const canKill = foeBfUnits.some((u) => {
        const bIdx = locToBfIndex(u.location);
        const dmg = 2 + (bIdx !== null ? battlefieldSpellDamageBonus(state, bIdx) : 0);
        return lethalDamageNeeded(state, u) <= dmg;
      });
      if (canKill) return 115;
      const hasWarwick = state.units.some(
        (u) => u.controller === seat && u.cardId === 'ogn-159-298' && !u.exhausted && !u.stunned
      );
      if (hasWarwick) return 100;
      if (hasReadyAttackerForContestedBf(state, seat)) return 48;
      return -35;
    }

    if (g.cardId === 'ogn-090-298') {
      const foeUseful = state.units.some(
        (u) => u.controller === opp && isBattlefieldLoc(u.location) && queryUnitMight(state, u) >= 2
      );
      return foeUseful && hasReadyAttackerForContestedBf(state, seat) ? 48 : -120;
    }

    if (g.cardId === 'ogn-124-298') {
      return state.units.some((u) => u.controller === seat && u.exhausted) ? 74 : -100;
    }

    if (g.cardId === 'ogn-184-298') {
      const hasMovePayoff = state.units.some(
        (u) =>
          u.controller === seat &&
          isBattlefieldLoc(u.location) &&
          ((u.cardId === 'ogn-205-298' && u.movedThisTurn >= 1) || (u.cardId === 'ogn-189-298' && u.movedThisTurn === 1))
      );
      return hasMovePayoff ? 55 : -130;
    }

    if (g.cardId === 'ogn-212-298') {
      const oppGraveThreat = state.players[opp].trash.some((c) => TRASH_RECURSION_IDS.has(c.cardId));
      if (me.mainDeck.length <= 5 && me.trash.length >= 3) return 75;
      if (oppGraveThreat) return 45;
      return -140;
    }

    return 10;
  }

  // --- 3b. EQUIP GEAR (Spiritforged Equipment Attachment!) ---
  if (act.type === 'EQUIP_GEAR') {
    const g = me.gear.find((x) => x.uid === act.gearUid);
    const target = state.units.find((u) => u.uid === act.unitUid);
    if (!g || !target) return -60;
    const def = CARDS[g.cardId];
    const bonusMight = def?.might ?? 1;
    // Avoid needlessly moving an already-equipped item onto an equal or weaker unit
    if (g.attachedToUnitUid) {
      const prev = state.units.find((u) => u.uid === g.attachedToUnitUid);
      if (prev && prev.location === target.location && permanentMight(state, prev) >= permanentMight(state, target)) {
        return -45;
      }
      return 18 + bonusMight * 10;
    }
    let b = 72 + bonusMight * 22;
    if (isBattlefieldLoc(target.location)) b += 24;
    if (!target.exhausted && !target.stunned) b += 18;
    if (CARDS[target.cardId]?.isChampion) b += 16;
    if (me.legendCardId === 'sfd-183-221' || me.legendCardId === 'sfd-189-221' || me.legendCardId === 'sfd-193-221') {
      b += 18; // Lucian / Ornn / Jax love equipping!
    }
    return b;
  }

  // --- 3c. EMPOWER UNIT / LEGEND (Vendetta & Radiance!) ---
  if (act.type === 'EMPOWER_UNIT') {
    const u = state.units.find((x) => x.uid === act.unitUid);
    if (!u || u.empowered) return -80;
    return 84 + (isBattlefieldLoc(u.location) ? 20 : 0);
  }
  if (act.type === 'EMPOWER_LEGEND') {
    return me.legendEmpowered ? -80 : 62;
  }

  // --- 4. ACTIVATE LEGEND ---
  if (act.type === 'ACTIVATE_LEGEND') {
    const lid = me.legendCardId;
    if (lid === 'ogn-265-298') return 72; // Viktor free Recruit!
    if (lid === 'ogn-257-298') {
      const hasFiora4 = state.units.some(
        (u) => u.controller === seat && u.cardId === 'ogn-232-298' && permanentMight(state, u) === 4
      );
      return hasFiora4 ? 120 : 72;
    }
    if (lid === 'ogn-267-298') {
      const goodGanker = state.units.some((u) => {
        if (u.controller !== seat || u.exhausted || u.stunned) return false;
        const curBf = locToBfIndex(u.location);
        if (curBf === null || queryUnitKeywords(state, u).includes('Ganking')) return false;
        const otherBf: 0 | 1 = curBf === 0 ? 1 : 0;
        const otherFoes = unitsAt(state, bfLoc(otherBf), opp);
        if (otherFoes.length === 0 && state.battlefields[otherBf].controller !== seat) return true;
        if (otherFoes.length > 0 && previewCombatBattlefieldAware(state, [u], otherBf).outcome === 'attacker_wins') return true;
        return false;
      });
      return goodGanker ? 80 : -130;
    }
    if (lid === 'ogn-259-298') {
      const myBase = baseOf(seat);
      const baseUnits = unitsAt(state, myBase, seat);
      const hasOpenOrWinnableBf = state.battlefields.some((bf) => {
        const foes = unitsAt(state, bfLoc(bf.index), opp);
        if (foes.length === 0 && bf.controller !== seat) return baseUnits.length > 0;
        return baseUnits.some((u) => previewCombatBattlefieldAware(state, [u], bf.index).outcome === 'attacker_wins');
      });
      const yasuoTrigger = state.units.some(
        (u) =>
          u.controller === seat &&
          ((u.cardId === 'ogn-205-298' && u.movedThisTurn >= 1) || (u.cardId === 'ogn-189-298' && u.movedThisTurn === 1))
      );
      return hasOpenOrWinnableBf || yasuoTrigger ? 82 : -75;
    }
    if (lid === 'ogn-263-298') {
      const teemoInChamp = me.championZone !== null && CARDS[me.championZone.cardId]?.tags.includes('Teemo');
      return teemoInChamp && state.battlefields.some((bf) => bf.controller === seat) ? 62 : -70;
    }
    return 40;
  }

  // --- 5. HIDE CARD ---
  if (act.type === 'HIDE_CARD') {
    let b = 44;
    if (me.gear.some((g) => g.cardId === 'ogn-101-298')) b += 68;
    if (me.freeHideThisTurn) b += 58;
    if (me.legendCardId === 'ogn-263-298') b += 34;
    if (state.units.some((u) => u.controller === seat && u.cardId === 'ogn-167-298')) b += 26;
    if (state.battlefields[act.battlefieldIndex].cardId === 'ogn-278-298') b += 22; // Bandle Tree
    if (me.runes.length <= 3 && me.legendCardId !== 'ogn-263-298' && !me.freeHideThisTurn) b -= 35;
    return b;
  }

  // --- 6. PLAY CARD ---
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

    // A. CHAIN REACTION COUNTERPLAY (`Defy`, `Wind Wall`, `Retreat`)
    if (state.chain.length > 0) {
      const top = state.chain[state.chain.length - 1];
      if (cardId === 'ogn-045-298' || cardId === 'ogn-064-298') {
        if (top && top.controller === opp) {
          const topDef = CARDS[top.sourceCardId];
          return (topDef?.energy ?? 0) >= 2 || topDef?.isSignature ? 150 : 60;
        }
        return -150;
      }
      if (cardId === 'ogn-104-298') {
        // Retreat on chain: strong when saving our unit from enemy removal!
        return top && top.controller === opp ? 95 : -120;
      }
    }

    // B. ACTIVE SHOWDOWN COMBAT TRICKS & HIDDEN AMBUSHES (Full priority!)
    if (state.showdown) {
      if (act.sourceZone === 'hidden') return 160;
      if (TEMP_COMBAT_TRICK_IDS.has(cardId) || SHOWDOWN_SWING_BY_CARD[cardId]) return 125;
      if (def.cardType === 'Spell') return 95;
    }

    // C. NEUTRAL OPEN MAIN PHASE — HOLD BACK SHOWDOWN TRICKS!!
    // In Riftbound (and LoR), Action/Reaction combat tricks belong INSIDE the Combat Showdown
    // (after moving in or when the opponent attacks!), NOT wasted in Neutral Open Main Phase!
    if (!state.showdown && TEMP_COMBAT_TRICK_IDS.has(cardId)) {
      if (cardId === 'ogn-004-298') {
        // Cleave (Action: Assault 3) — hold for Showdown! Only cast pre-combat if needed & ready attacker exists
        return hasReadyAttackerForContestedBf(state, seat) ? -35 : -190;
      }
      if (cardId === 'ogn-233-298') {
        const readyAttackers = state.units.filter((u) => u.controller === seat && !u.exhausted && !u.stunned).length;
        return readyAttackers >= 2 && hasReadyAttackerForContestedBf(state, seat) ? 90 : -150;
      }
      // ALL other Action/Reaction combat tricks: HOLD THEM BACK for Showdowns!
      // Exception: if we have 0 units on board & 0 units in hand with >=5 Runes, cycle cantrips (Stupefy/Discipline) to dig for threats!
      const isCantrip = cardId === 'ogn-058-298' || cardId === 'ogn-095-298';
      if (isCantrip) {
        const hasAnyUnit =
          state.units.some((u) => u.controller === seat) ||
          me.hand.some((c) => CARDS[c.cardId]?.cardType === 'Unit') ||
          me.championZone !== null;
        if (!hasAnyUnit && me.runes.length >= 5) return 38; // Dig for a threat!
        return -75;
      }
      return -170;
    }

    // Also hold back pure reactive bounce/save spells (`Retreat`, `Gust`, `Defy`, `Wind Wall`) outside Showdown/Chain!
    if (!state.showdown && state.chain.length === 0) {
      if (cardId === 'ogn-104-298' || cardId === 'ogn-045-298' || cardId === 'ogn-064-298' || cardId === 'ogn-169-298') {
        return -155;
      }
    }

    // D. Legion Sequencing (cheap enabler BEFORE Legion payoff!)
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
        if (TEMP_COMBAT_TRICK_IDS.has(id) || REACTIVE_ANSWER_IDS.has(id)) return false;
        return d2.energy <= 3 && queryCardCost(state, seat, id).energy <= availE;
      });

      if (LEGION_PAYOFF_IDS.has(cardId) && hasCheapEnablerInHand) {
        b -= cardId === 'ogn-254-298' || cardId === 'ogn-218-298' ? 150 : 110;
      } else if (!LEGION_PAYOFF_IDS.has(cardId) && hasLegionPayoffInHand && def.energy <= 3) {
        b += 68;
      }
    } else if (me.cardsPlayedThisTurn === 1) {
      if (state.units.some((u) => u.controller === seat && u.cardId === 'ogn-027-298')) b += 38;
    }

    // E. Archetype & Battlefield-Aware Spell/Combo Sequencing
    if (cardId === 'ogn-084-298' || cardId === 'ogn-103-298') {
      if (me.hand.some((c) => CARDS[c.cardId]?.cardType === 'Spell')) b += 44;
    }
    if (cardId === 'ogn-005-298') {
      // Disintegrate: account for Void Gate (+1 dmg) + Ravenborn Tome!
      const canKill = state.units.some((u) => {
        if (u.controller !== opp || !isBattlefieldLoc(u.location)) return false;
        const bIdx = locToBfIndex(u.location);
        const dmg = 3 + me.nextSpellBonusDamage + (bIdx !== null ? battlefieldSpellDamageBonus(state, bIdx) : 0);
        return lethalDamageNeeded(state, u) <= dmg;
      });
      b += canKill ? 85 : -68;
    }
    if (cardId === 'ogn-024-298') {
      const canKill = state.units.some((u) => {
        if (u.controller !== opp) return false;
        const bIdx = locToBfIndex(u.location);
        const dmg = 4 + me.nextSpellBonusDamage + (bIdx !== null ? battlefieldSpellDamageBonus(state, bIdx) : 0);
        return lethalDamageNeeded(state, u) <= dmg;
      });
      b += canKill ? 90 : 12;
    }
    if ((cardId === 'ogn-134-298' || cardId === 'ogn-138-298') && state.turn <= 6) b += 68;
    if (cardId === 'ogn-129-298') {
      const availE = availableEnergyNow(state, seat);
      const hasFollowUpUnit =
        me.hand.some((c) => c.uid !== act.cardUid && CARDS[c.cardId]?.cardType === 'Unit' && queryCardCost(state, seat, c.cardId).energy <= availE - 2) ||
        (me.championZone !== null && queryCardCost(state, seat, me.championZone.cardId).energy <= availE - 2);
      b += hasFollowUpUnit ? 80 : -25;
    }
    if (cardId === 'ogn-014-298') {
      const effE = queryCardCost(state, seat, cardId).energy;
      b += effE <= 2 ? 65 : effE >= 5 ? -40 : 10;
    }
    if (cardId === 'ogn-202a-298' && me.hand.some((c) => DISCARD_ENABLER_IDS.has(c.cardId))) b += 48;
    if (DISCARD_ENABLER_IDS.has(cardId)) {
      const hasFodder = me.hand.some((c) => c.uid !== act.cardUid && (c.cardId === 'ogn-182-298' || c.cardId === 'ogn-006-298'));
      if (hasFodder) b += 58;
      if (state.units.some((u) => u.controller === seat && (u.cardId === 'ogn-202a-298' || u.cardId === 'ogn-019-298'))) b += 26;
    }
    if (cardId === 'ogn-061-298') {
      const hasPoroOnBoard = state.units.some((u) => u.controller === seat && CARDS[u.cardId]?.tags.includes('Poro'));
      const hasPoroInHand = me.hand.some((c) => CARDS[c.cardId]?.tags.includes('Poro'));
      if (hasPoroOnBoard) b += 64;
      else if (hasPoroInHand) b -= 68;
    }
    if (def.tags.includes('Poro') && me.hand.some((c) => c.cardId === 'ogn-061-298')) b += 52;
    if (cardId === 'ogn-139-298' && me.hand.some((c) => c.uid !== act.cardUid && CARDS[c.cardId]?.cardType === 'Unit')) b += 54;
    if (cardId === 'ogn-225-298') {
      const foeStunned = state.units.some((u) => u.controller === opp && u.stunned);
      const hasStunnerInHand = me.hand.some((c) => STUN_ENABLER_IDS.has(c.cardId));
      if (foeStunned) b += 88;
      else if (hasStunnerInHand) b -= 68;
    }
    if (STUN_ENABLER_IDS.has(cardId)) {
      if (me.hand.some((c) => c.cardId === 'ogn-225-298')) b += 48;
      if (state.units.some((u) => u.controller === seat && (u.cardId === 'ogn-059-298' || u.cardId === 'ogn-079a-298'))) b += 32;
    }
    if (cardId === 'ogn-236-298' || cardId === 'ogn-246-298' || cardId === 'ogn-118-298') b += 48;
    if (cardId === 'ogn-209-298' || cardId === 'ogn-213-298') {
      const hasFodder = state.units.some(
        (u) => u.controller === seat && (u.isToken || u.cardId === 'ogn-096-298' || u.cardId === 'ogn-216-298' || u.cardId === 'ogn-239-298')
      );
      if (hasFodder) b += 48;
    }
    if (cardId === 'ogn-144-298') b += me.enemyUnitDiedThisTurn ? 88 : -30;
    if (cardId === 'ogn-044-298' && act.extraCost) b += me.runes.length >= 4 ? 40 : -30;
    if (cardId === 'ogn-254-298' && isLegionActive(state, seat)) b += 85;
    if (me.nextSpellBonusDamage > 0 && def.cardType === 'Spell' && !DAMAGE_SPELL_IDS.has(cardId)) b -= 48;

    // F. SMART UNIT DEPLOYMENT LOCATION (Fortify Controlled Hold Battlefields vs Stage in Base!)
    if (def.cardType === 'Unit') {
      b += 86 + def.might * 14; // Strong Hearthstone-style unit-first curve priority!
      if (act.accelerate) b += 34;

      if (act.location && isBattlefieldLoc(act.location)) {
        const bfIdx = locToBfIndex(act.location)!;
        const bf = state.battlefields[bfIdx];
        const alliesHere = unitsAt(state, act.location, seat);
        const curMight = alliesHere.reduce((s, u) => s + permanentMight(state, u), 0);
        const foeThreat = enemyThreatToBattlefield(state, seat, bfIdx);

        if (BACKLINE_ENGINE_IDS.has(cardId)) {
          // Keep Karthus / Viktor Leader / Wraith / Cithria safely in Base unless Grand Plaza!
          b -= bf.cardId === 'ogn-293-298' ? 0 : 28;
        } else if (cardId === 'ogn-055-298' && alliesHere.length > 0) {
          b -= 32; // Wielder of Water wants to be ALONE!
        } else {
          // Fortifying an under-defended controlled Battlefield is HUGE!
          b += 28;
          if (bf.controller === seat && curMight < Math.max(4, foeThreat)) {
            b += 44 + Math.round(battlefieldHoldValue(state, seat, bfIdx) * 0.45);
            if (me.points >= state.victoryScore - 1) b += 85; // Lock down Hold-for-Win!
          }
          if (bf.cardId === 'ogn-294-298') b += 22; // Trifarian War Camp (+1M!)
          if (bf.cardId === 'ogn-297-298') b += 18; // Windswept Hillock (Ganking!)
          if (bf.cardId === 'ogn-296-298' && def.might <= 3) b -= 22; // Void Gate fragility
          if (bf.cardId === 'ogn-293-298') b += 32; // Grand Plaza unit count!
        }
      }
      return b;
    }

    if (def.cardType === 'Gear') return b + 64;
    if (def.cardType === 'Spell') return b + 44;
  }

  if (act.type === 'END_TURN' || act.type === 'PASS_PRIORITY') return -5;
  return 0;
}

/**
 * Resolve an opened Combat Showdown optimally for `seat` (checking if our best Showdown trick/removal
 * flips the fight into a win, while also checking opponent's visible board/Hidden replies!).
 */
function resolveShowdownWithBestTrick(sdState: GameState, seat: Seat): GameState {
  let bestEnd = simulateToSettledState(sdState, seat, { resolveShowdown: true, maxSteps: 10 });
  let bestEv = evaluateState(bestEnd, seat);

  // Check if WE can spring an Action/Reaction trick or Hidden card inside this Showdown!
  let sdForMe = sdState;
  if (activeSeat(sdForMe) !== seat && sdForMe.showdown) {
    sdForMe = apply(sdForMe, { type: 'PASS_PRIORITY' });
  }
  if (sdForMe.showdown && activeSeat(sdForMe) === seat && sdForMe.winner === null) {
    const myTricks = candidateActions(sdForMe, seat)
      .filter((a) => a.type === 'PLAY_CARD')
      .sort((a, b) => quickActionBonus(sdForMe, seat, b) - quickActionBonus(sdForMe, seat, a))
      .slice(0, 3);

    for (const tr of myTricks) {
      const afterTr = simulateToSettledState(apply(sdForMe, tr), seat, { resolveShowdown: true, maxSteps: 10 });
      const ev = evaluateState(afterTr, seat);
      if (ev > bestEv) {
        bestEv = ev;
        bestEnd = afterTr;
      }
    }
  }

  // Minimax safety: check opponent's visible non-pass Showdown replies
  if (activeSeat(sdState) === opponentOf(seat)) {
    const opp = opponentOf(seat);
    const oppActs = candidateActions(sdState, opp)
      .filter((a) => a.type !== 'PASS_PRIORITY')
      .sort((a, b) => quickActionBonus(sdState, opp, b) - quickActionBonus(sdState, opp, a))
      .slice(0, 2);
    for (const oa of oppActs) {
      const sOpp = simulateToSettledState(apply(sdState, oa), seat, { resolveShowdown: true, maxSteps: 10 });
      if (evaluateState(sOpp, seat) < bestEv) {
        bestEv = evaluateState(sOpp, seat);
        bestEnd = sOpp;
      }
    }
  }

  return bestEnd;
}

/**
 * Same-Horizon End-of-Main-Phase Rollout (KB card-games.md §4):
 * Greedily completes up to `maxSteps` remaining high-value actions on OUR OWN turn (including
 * Conquer -> deploy onto newly conquered BF, split-lane Double Conquer, multi-spell burn kills
 * like Void Seeker + Falling Star, Legion chains, and Vi/Sett threshold pumps -> Conquer!).
 */
function rolloutRemainingTurn(startState: GameState, seat: Seat, maxSteps = 2): GameState {
  let cur = startState;
  for (let step = 0; step < maxSteps; step++) {
    if (
      cur.winner !== null ||
      cur.phase !== 'MAIN' ||
      cur.showdown !== null ||
      cur.chain.length > 0 ||
      cur.pendingChoice !== null ||
      activeSeat(cur) !== seat
    ) {
      break;
    }

    const baseEv = evaluateState(cur, seat);
    const nextActs = candidateActions(cur, seat)
      .filter((a) => {
        if (a.type === 'END_TURN' || a.type === 'PASS_PRIORITY') return false;
        const qb = quickActionBonus(cur, seat, a);
        if (qb > 0) return true;
        // Allow chaining a 2nd damage spell to finish a damaged enemy boss (e.g., Void Seeker + Falling Star!)
        if (a.type === 'PLAY_CARD' && a.sourceZone === 'hand') {
          const cid = cur.players[seat].hand.find((c) => c.uid === a.cardUid)?.cardId;
          if (cid && DAMAGE_SPELL_IDS.has(cid) && cur.units.some((u) => u.controller !== seat && u.damage > 0)) {
            return true;
          }
        }
        return false;
      })
      .sort((a, b) => quickActionBonus(cur, seat, b) - quickActionBonus(cur, seat, a))
      .slice(0, step === 0 ? 3 : 2);

    if (nextActs.length === 0) break;

    let bestNextState: GameState | null = null;
    let bestNextEv = baseEv + 4;

    for (const na of nextActs) {
      let s2 = simulateToSettledState(apply(cur, na), seat, { resolveShowdown: false, maxSteps: 8 });
      if (s2.showdown && s2.winner === null) {
        s2 = resolveShowdownWithBestTrick(s2, seat);
      }
      const ev = evaluateState(s2, seat);
      if (ev > bestNextEv) {
        bestNextEv = ev;
        bestNextState = s2;
      }
    }

    if (!bestNextState) break;
    cur = bestNextState;
  }
  return cur;
}

/**
 * Evaluate a single candidate action with FULL Chain & Showdown resolution + Same-Horizon Rollout on Hard!
 */
function scoreCandidate(state: GameState, seat: Seat, act: Action, diff: AiDifficulty): number {
  const after = apply(state, act);
  const qBonus = quickActionBonus(state, seat, act);

  const inShowdownAlready = state.showdown !== null || state.chain.length > 0;
  const cur = simulateToSettledState(after, seat, {
    resolveShowdown: inShowdownAlready,
    maxSteps: 10,
  });

  const qWeight = inShowdownAlready ? 0.14 : diff === 'hard' ? 0.28 : 0.38;
  let val = evaluateState(cur, seat) + qBonus * qWeight;

  // Hard AI: Same-Horizon End-of-Turn Planning (for MOVE_UNITS, PLAY_CARD, and ACTIVATE_* alike!)
  if (diff === 'hard' && cur.winner === null && !inShowdownAlready) {
    if (cur.showdown) {
      // 1. Resolve opened Combat Showdown (with our best Showdown trick/Hidden ambush + opponent reply safety!)
      const postCombat = resolveShowdownWithBestTrick(cur, seat);
      // 2. SAME HORIZON: also simulate remaining Main Phase follow-ups after combat (e.g., deploy onto newly conquered BF or 2nd-lane Double Conquer!)
      const endOfTurn = rolloutRemainingTurn(postCombat, seat, 2);
      const postEv = evaluateState(postCombat, seat);
      const eotEv = evaluateState(endOfTurn, seat);
      val = postEv * 0.45 + eotEv * 0.55 + qBonus * 0.12;
    } else if (
      qBonus > -100 && // NEVER let a rollout rescue an anti-waste gated action!
      !cur.pendingChoice &&
      cur.chain.length === 0 &&
      activeSeat(cur) === seat &&
      cur.phase === 'MAIN'
    ) {
      const endOfTurn = rolloutRemainingTurn(cur, seat, 2);
      const eotEv = evaluateState(endOfTurn, seat);
      val = evaluateState(cur, seat) * 0.45 + eotEv * 0.55 + qBonus * 0.22;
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

  // Direct PendingChoice handling (discard Scrapheap, buff Fiora, sacrifice Watchful Sentry, target spells!)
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
      const nxt = simulateToSettledState(apply(safeState, act), seat, {
        resolveShowdown: safeState.showdown !== null,
        maxSteps: 8,
      });
      const cb = act.type === 'CHOOSE' ? choiceOptionBonus(safeState, seat, ch, act.selectedIds) * 0.7 : 0;
      const sc = evaluateState(nxt, seat) + cb + deterministicHash(safeState.seed + safeState.turn * 19, i) * 0.01;
      if (sc > bestScore) {
        bestScore = sc;
        bestAct = act;
      }
    }
    return bestAct;
  }

  // Easy AI: avoids absurd anti-waste bugs while keeping controlled noise for casual players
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

  // Cap search breadth deterministically while keeping top strategic moves + baseline PASS/END_TURN
  const maxEval = difficulty === 'hard' ? 28 : 16;
  const preSorted = [...candidates].sort(
    (a, b) => quickActionBonus(safeState, seat, b) - quickActionBonus(safeState, seat, a)
  );
  const toEval: Action[] = preSorted.slice(0, maxEval);

  const passAct = candidates.find((a) => a.type === 'END_TURN' || a.type === 'PASS_PRIORITY');
  if (passAct && !toEval.includes(passAct)) toEval.push(passAct);

  const baselineEval = evaluateState(safeState, seat);

  let bestAct = toEval[0];
  let bestScore = -Infinity;

  for (let i = 0; i < toEval.length; i++) {
    const act = toEval[i];
    let sc: number;
    if (act.type === 'END_TURN' && !safeState.showdown && safeState.chain.length === 0) {
      // Do-nothing baseline at current horizon
      sc = baselineEval - 6;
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
