// ONE DOOR FOR STATS, LAYERS, KEYWORDS, COSTS & MOVEMENT LEGALITY (Core Rules 475, 144, 355)
import { CARDS } from '../data/cards.ts';
import type {
  BoardUnit,
  CardDef,
  Domain,
  GameState,
  Keyword,
  LocationId,
  Seat,
} from './types.ts';

export function opponentOf(seat: Seat): Seat {
  return seat === 0 ? 1 : 0;
}

export function baseOf(seat: Seat): LocationId {
  return seat === 0 ? 'base-0' : 'base-1';
}

export function bfLoc(index: 0 | 1): LocationId {
  return index === 0 ? 'bf-0' : 'bf-1';
}

export function isBattlefieldLoc(loc: LocationId): boolean {
  return loc === 'bf-0' || loc === 'bf-1';
}

export function locToBfIndex(loc: LocationId): 0 | 1 | null {
  if (loc === 'bf-0') return 0;
  if (loc === 'bf-1') return 1;
  return null;
}

export function unitsAt(state: GameState, loc: LocationId, controller?: Seat): BoardUnit[] {
  return state.units.filter(
    (u) => u.location === loc && (controller === undefined || u.controller === controller)
  );
}

export function getUnit(state: GameState, uid: string): BoardUnit | undefined {
  return state.units.find((u) => u.uid === uid);
}

export function hasTag(card: CardDef, tag: string): boolean {
  return card.tags.includes(tag);
}

export function isLegionActive(state: GameState, seat: Seat): boolean {
  return state.players[seat].cardsPlayedThisTurn > 0;
}

/**
 * Evaluate Layer 3 (Ability-Altering) + Layer 4 (Arithmetic) with dependency recursion
 * per Core Rules 478.4 (e.g. Fiora, Victorious gains Deflect/Ganking/Shield while Mighty).
 */
export function queryUnitKeywords(state: GameState, unit: BoardUnit): Keyword[] {
  const def = CARDS[unit.cardId];
  const kws = new Set<Keyword>([...def.keywords, ...unit.tempKeywordsTurn]);
  const seat = unit.controller;
  const opp = opponentOf(seat);
  const bfIdx = locToBfIndex(unit.location);
  const bf = bfIdx !== null ? state.battlefields[bfIdx] : null;
  const player = state.players[seat];

  // Battlefield static keyword grants
  if (bf && bf.cardId === 'ogn-297-298') {
    // Windswept Hillock: Units here have Ganking.
    kws.add('Ganking');
  }
  if (bf && bf.cardId === 'unl-208-219' && kws.has('Temporary')) {
    // Black Flame Altar: Units here with Temporary have Shield.
    kws.add('Shield');
  }

  // Unleashed / Vendetta / Radiance unit & Legend keyword grants
  const xp = player.xp || 0;
  if (unit.cardId === 'unl-113-219' && xp >= 6) {
    // Master Yi, Tempered: Level 6 -> Deflect and Ganking
    kws.add('Deflect');
    kws.add('Ganking');
  }
  if (unit.cardId === 'unl-047-219' && xp >= 3) {
    // Mosstomper: Level 3 -> Deflect
    kws.add('Deflect');
  }
  if (unit.isToken && state.units.some((u) => u.controller === seat && u.cardId === 'unl-058a-219')) {
    // Lillia, Protector of Dreams: Your token units have Tank
    kws.add('Tank');
  }
  if (unit.cardId === 'ven-092a-166' && unit.empowered) {
    // Renekton, Brute: Empowered -> Deflect and Ganking
    kws.add('Deflect');
    kws.add('Ganking');
  }
  if (unit.cardId === 'ven-136-166' && unit.empowered) {
    // Ambessa, Respected and Feared: Empowered -> Assault 2
    kws.add('Assault');
  }
  if (unit.grantAssaultEqualShieldTurn && queryShieldValue(state, unit) > 0) {
    kws.add('Assault');
  }

  // Gear & Legend passive keyword grants (Spiritforged Equipment, Mechs, Sand Soldiers)
  if (unit.buffs > 0 && player.gear.some((g) => g.cardId === 'ogn-063-298')) {
    // Spirit's Refuge: Friendly buffed units have Deflect.
    kws.add('Deflect');
  }
  const attachedEquip = player.gear.filter((g) => g.attachedToUnitUid === unit.uid);
  if (attachedEquip.length > 0 && player.legendCardId === 'sfd-183-221') {
    // Lucian Legend: Your Equipment each give Assault
    kws.add('Assault');
  }
  if (def.tags.includes('Mech')) {
    if (player.legendCardId === 'sfd-181-221') kws.add('Shield'); // Rumble Legend
    if (state.units.some((u) => u.controller === seat && u.cardId === 'sfd-026-221')) kws.add('Assault'); // Rumble, Hotheaded
    if (state.units.some((u) => u.controller === seat && u.cardId === 'sfd-065-221')) kws.add('Vision'); // Forecaster
  }
  if (def.tags.includes('Sand Soldier') && player.legendCardId === 'sfd-197-221') {
    // Azir Legend: Your Sand Soldiers have Weaponmaster
    kws.add('Weaponmaster');
  }
  if (unit.cardId === 'sfd-143-221' && (player.powerSpentThisTurn || 0) >= 2) {
    // Sivir, Mercenary: If you've spent 2+ Power this turn, +2 Might and Ganking
    kws.add('Ganking');
  }

  // Friendly unit aura keyword grants
  for (const other of state.units) {
    if (other.controller !== seat || other.uid === unit.uid) continue;
    if (other.cardId === 'ogn-015-298' && other.location === unit.location) {
      // Captain Farron: Other friendly units here have Assault.
      kws.add('Assault');
    }
    if (other.cardId === 'ogn-074-298' && other.location === unit.location) {
      // Taric, Protector: Other friendly units here have Shield.
      kws.add('Shield');
    }
    if (other.cardId === 'ogn-100-298') {
      // Gemcraft Seer: Other friendly units have Vision.
      kws.add('Vision');
    }
  }

  // Self conditional keyword grants
  if (unit.cardId === 'ogn-019-298' && player.discardedThisTurn) {
    // Raging Soul: If you've discarded a card this turn, Assault and Ganking.
    kws.add('Assault');
    kws.add('Ganking');
  }
  if (unit.cardId === 'ogn-125-298' && unit.buffs > 0) {
    // Bilgewater Bully: While buffed, Ganking.
    kws.add('Ganking');
  }
  if (unit.cardId === 'ogn-232-298') {
    // Fiora, Victorious: While Mighty (5+ Might), Deflect, Ganking, Shield.
    if (queryUnitBaseArithmeticMight(state, unit, false) >= 5) {
      kws.add('Deflect');
      kws.add('Ganking');
      kws.add('Shield');
    }
  }

  // Granted Assault / Shield values imply having the keyword
  if (unit.tempAssaultTurn > 0) kws.add('Assault');
  if ((unit.tempDeflectTurn ?? 0) > 0) kws.add('Deflect');
  if (unit.tempShieldTurn > 0 || unit.tempShieldCombat > 0) kws.add('Shield');

  // Unused opp ref check
  void opp;
  return [...kws];
}

export function queryAssaultValue(state: GameState, unit: BoardUnit): number {
  const def = CARDS[unit.cardId];
  let val = def.assaultValue ?? 0;
  val += unit.tempAssaultTurn;
  const seat = unit.controller;
  if (unit.cardId === 'ogn-019-298' && state.players[seat].discardedThisTurn) {
    val += 1;
  }
  for (const other of state.units) {
    if (other.controller === seat && other.uid !== unit.uid && other.location === unit.location && other.cardId === 'ogn-015-298') {
      val += 1;
    }
  }
  const player = state.players[seat];
  if (player.legendCardId === 'sfd-183-221') {
    val += player.gear.filter((g) => g.attachedToUnitUid === unit.uid).length;
  }
  if (def.tags.includes('Mech') && state.units.some((u) => u.controller === seat && u.cardId === 'sfd-026-221')) {
    val += 1;
  }
  if (unit.cardId === 'ven-136-166' && unit.empowered) {
    val += 2; // Ambessa, Respected and Feared
  }
  if (unit.grantAssaultEqualShieldTurn) {
    val += queryShieldValue(state, unit); // K'Sante Legend
  }
  return val;
}

export function queryShieldValue(state: GameState, unit: BoardUnit): number {
  const def = CARDS[unit.cardId];
  let val = def.shieldValue ?? 0;
  val += unit.tempShieldTurn + unit.tempShieldCombat;
  const seat = unit.controller;
  for (const other of state.units) {
    if (other.controller === seat && other.uid !== unit.uid && other.location === unit.location && other.cardId === 'ogn-074-298') {
      val += 1;
    }
  }
  if (unit.cardId === 'ogn-232-298' && queryUnitBaseArithmeticMight(state, unit, false) >= 5) {
    val += 1;
  }
  if (def.tags.includes('Mech') && state.players[seat].legendCardId === 'sfd-181-221') {
    val += 1;
  }
  const bfIdx = locToBfIndex(unit.location);
  if (bfIdx !== null && state.battlefields[bfIdx].cardId === 'unl-208-219' && (def.keywords.includes('Temporary') || unit.tempKeywordsTurn.includes('Temporary'))) {
    val += 1; // Black Flame Altar
  }
  return val;
}

export function queryDeflectValue(state: GameState, unit: BoardUnit): number {
  const def = CARDS[unit.cardId];
  let val = (def.deflectValue ?? 0) + (unit.tempDeflectTurn ?? 0);
  const player = state.players[unit.controller];
  // Fiora, Victorious gains Deflect 1 while Mighty (check before Spirit's Refuge "if they didn't already")
  if (unit.cardId === 'ogn-232-298' && queryUnitBaseArithmeticMight(state, unit, false) >= 5) {
    val += 1;
  }
  // Spirit's Refuge grants Deflect (1) ONLY if the unit didn't already have Deflect
  if (val === 0 && unit.buffs > 0 && player.gear.some((g) => g.cardId === 'ogn-063-298')) {
    val = 1;
  }
  const xp = player.xp || 0;
  if (unit.cardId === 'unl-113-219' && xp >= 6) val += 1;
  if (unit.cardId === 'unl-047-219' && xp >= 3) val += 1;
  if (unit.cardId === 'ven-092a-166' && unit.empowered) val += 1;
  // Heisho, Shell of the World (`ven-158-166`): ignore Deflect here
  const bfIdx = locToBfIndex(unit.location);
  if (bfIdx !== null && state.battlefields[bfIdx].cardId === 'ven-158-166') return 0;
  return val;
}

function queryUnitBaseArithmeticMight(
  state: GameState,
  unit: BoardUnit,
  includeCombatKeywords: boolean,
  roleOverride?: 'attacker' | 'defender' | 'none'
): number {
  const def = CARDS[unit.cardId];
  const seat = unit.controller;
  const opp = opponentOf(seat);
  const player = state.players[seat];
  const bfIdx = locToBfIndex(unit.location);
  const bf = bfIdx !== null ? state.battlefields[bfIdx] : null;
  const role = roleOverride ?? unit.combatRole;

  let might = def.might;

  // Attached Equipment Might bonus (Spiritforged Set 2)
  for (const g of player.gear) {
    if (g.attachedToUnitUid === unit.uid) {
      might += CARDS[g.cardId]?.might ?? 0;
    }
  }

  // Buffs (+1 each, plus Stand United extra +1 per buff this turn)
  if (unit.buffs > 0) {
    might += unit.buffs * (1 + player.buffBonusMightThisTurn);
  }

  // Self static arithmetic modifiers
  if (unit.cardId === 'ogn-028-298') {
    // Draven, Showboat: +points
    might += player.points;
  }
  if (unit.cardId === 'ogn-065-298' && unit.buffs > 0) {
    // Wizened Elder: While buffed, additional +1 Might
    might += 1;
  }
  if (unit.cardId === 'ogn-055-298' && (role === 'attacker' || role === 'defender')) {
    // Wielder of Water: While attacking or defending alone, +2 Might
    if (unitsAt(state, unit.location, seat).length === 1) {
      might += 2;
    }
  }
  if (unit.cardId === 'ogn-240-298' && bfIdx !== null) {
    // Sett, Kingpin: +1 for each buffed friendly unit at my battlefield
    might += unitsAt(state, unit.location, seat).filter((u) => u.buffs > 0).length;
  }
  if (unit.cardId === 'ogn-109-298') {
    // Dr. Mundo, Expert: +1 for each card in your trash
    might += player.trash.length;
  }
  if (unit.cardId === 'ogs-004-024' && player.runes.length >= 8) {
    // Master Yi, Meditative: While you have 8+ runes, +4 Might
    might += 4;
  }
  if (unit.cardId === 'sfd-085-221') {
    // Ornn, Forge God: +1 Might for each friendly gear
    might += player.gear.length;
  }
  if (unit.cardId === 'sfd-143-221' && (player.powerSpentThisTurn || 0) >= 2) {
    // Sivir, Mercenary: +2 Might if 2+ Power spent this turn
    might += 2;
  }
  if (def.tags.includes('Mech')) {
    // Rumble, Scrapper (`sfd-089-221`): Your Mechs have +1 Might (including me)
    might += state.units.filter((u) => u.controller === seat && u.cardId === 'sfd-089-221').length;
  }
  if (player.legendCardId === 'ogs-019-024' && role === 'defender' && bfIdx !== null) {
    // Wuju Bladesman (Master Yi Legend): While a friendly unit defends alone, +2 Might
    if (unitsAt(state, unit.location, seat).length === 1) {
      might += 2;
    }
  }

  // Battlefield static Might aura
  if (bf && bf.cardId === 'ogn-294-298') {
    // Trifarian War Camp: Units here have +1 Might
    might += 1;
  }
  if (bf && bf.cardId === 'unl-t03') {
    // Brush Battlefield Token: Bird, Cat, Dog, Poro, and Ivern units here have +1 Might
    const allTags = [...def.tags, ...(unit.customTags ?? [])];
    if (allTags.some((t) => ['Bird', 'Cat', 'Dog', 'Poro', 'Ivern'].includes(t))) {
      might += 1;
    }
  }
  if (bf && bf.cardId === 'unl-210-219' && role === 'defender' && unitsAt(state, unit.location, seat).length === 1) {
    // Forbidding Waste: While defending alone here, -2 Might
    might -= 2;
  }
  if (bf && bf.cardId === 'ven-159-166' && (def.keywords.includes('Tank') || unit.tempKeywordsTurn.includes('Tank'))) {
    // Kinkou Temple: Units here with Tank have +1 Might
    might += 1;
  }
  if (bf && bf.cardId === 'rad-164-167' && def.isChampion) {
    // Packed Amphitheater: Champion units here have +1 Might
    might += 1;
  }

  // Unleashed / Vendetta / Radiance unit & Legend static Might modifiers
  const xp = player.xp || 0;
  if (player.legendCardId === 'unl-191-219' && xp >= 6) {
    might += 1; // Wuju Master (UNL Master Yi): Level 6 -> Your units have +1 Might
  }
  if (unit.cardId === 'unl-047-219' && xp >= 3) {
    might += 1; // Mosstomper: Level 3 -> +1 Might
  }
  if (unit.cardId === 'unl-154-219' && role === 'attacker' && unitsAt(state, unit.location, seat).length > 1) {
    might += 2; // Crimson Pigeons: +2 Might while attacking with another unit
  }
  if (unit.cardId === 'ven-021-166' && unit.empowered) {
    might += 1; // Akali, Deadly Weapon: Empowered -> +1 Might
  }
  if (unit.cardId === 'ven-084a-166' && unit.empowered) {
    might += 3; // Ambessa, The Wolf: Empowered -> +3 Might
  }
  if (unit.cardId === 'ven-135a-166' && bfIdx !== null && unitsAt(state, unit.location, opp).some((u) => u.stunned)) {
    might += 2; // Kennen, Keeper of Balance: +2 Might while enemy stunned here
  }
  if (unit.cardId === 'rad-sp5-005') {
    // Seraphine, Not Alone: +1 Might for each other exhausted friendly unit
    might += state.units.filter((u) => u.controller === seat && u.uid !== unit.uid && u.exhausted).length;
  }

  // Friendly unit aura Might boosts
  for (const other of state.units) {
    if (other.controller !== seat || other.uid === unit.uid || other.location !== unit.location) continue;
    if (other.cardId === 'ogn-243-298' || other.cardId === 'ogs-013-024') {
      // Darius, Executioner / Garen, Commander: Other friendly units here have +1 Might
      might += 1;
    }
    if (other.cardId === 'ogn-151-298' && unit.buffs > 0 && bfIdx !== null) {
      // Lee Sin, Centered: Other buffed friendly units at my battlefield have +2 Might
      might += 2;
    }
  }

  // Combat keywords (Assault while attacker, Shield while defender)
  if (includeCombatKeywords) {
    if (role === 'attacker') {
      might += queryAssaultValue(state, unit);
    } else if (role === 'defender') {
      might += queryShieldValue(state, unit);
    }
  }

  // Temporary increases first, then decreases (Core Rules 479.4.e)
  might += unit.tempMightTurn + unit.tempMightCombat;

  // Fiora, Peerless (`sfd-110-221`): When I attack or defend one-on-one, double my Might this combat
  if (
    unit.cardId === 'sfd-110-221' &&
    (role === 'attacker' || role === 'defender') &&
    bfIdx !== null &&
    unitsAt(state, unit.location, seat).length === 1 &&
    unitsAt(state, unit.location, opp).length === 1
  ) {
    might *= 2;
  }

  // Leona, Zealot: Stunned enemy units here have -8 Might, to a minimum of 1
  if (unit.stunned && bfIdx !== null) {
    const hasEnemyLeona = unitsAt(state, unit.location, opp).some((u) => u.cardId === 'ogn-079a-298');
    if (hasEnemyLeona) {
      might = Math.max(1, might - 8);
    }
  }

  return Math.max(0, might);
}

/**
 * Effective Might of a unit on the board (Core Rules 143.2.c: <0 treated as 0).
 */
export function queryUnitMight(
  state: GameState,
  unit: BoardUnit,
  roleOverride?: 'attacker' | 'defender' | 'none'
): number {
  return queryUnitBaseArithmeticMight(state, unit, true, roleOverride);
}

/**
 * Core Rules 706–711: A unit is Mighty while its Might is 5 or greater.
 */
export function isMighty(state: GameState, unit: BoardUnit): boolean {
  return queryUnitMight(state, unit) >= 5;
}

/**
 * Compute effective Energy & Power cost to play a card (including reductions, Accelerate, etc.).
 */
export function queryCardCost(
  state: GameState,
  seat: Seat,
  cardId: string,
  opts?: {
    fromHidden?: boolean;
    accelerate?: boolean;
    extraCost?: boolean;
    repeat?: boolean;
    ignoreEnergy?: boolean;
    ignoreAll?: boolean;
    location?: LocationId;
    sourceZone?: 'hand' | 'champion' | 'hidden' | 'trash';
  }
): { energy: number; power: number; powerDomain: Domain | 'Any'; powerDomains?: Domain[] } {
  const def = CARDS[cardId];
  if (!def) {
    return { energy: 0, power: 0, powerDomain: 'Any' };
  }
  const player = state.players[seat];
  const opp = opponentOf(seat);
  const primaryDomain: Domain | 'Any' = def.domains.length === 1 ? def.domains[0] : (def.domains[0] ?? 'Any');
  const powerDomains: Domain[] | undefined = def.domains.length > 0 ? def.domains : undefined;

  if (opts?.ignoreAll || opts?.fromHidden) {
    // Hidden cards played from facedown ignore base cost (Core Rules 811.1.b)
    let e = 0;
    let p = 0;
    if (opts?.accelerate && def.keywords.includes('Accelerate')) {
      e += 1;
      p += 1;
    }
    return { energy: e, power: p, powerDomain: primaryDomain, powerDomains };
  }

  let energy = opts?.ignoreEnergy ? 0 : def.energy;
  let power = def.power;

  // Card-specific cost modifiers
  if (!opts?.ignoreEnergy) {
    if (cardId === 'ogn-012-298' && isLegionActive(state, seat)) {
      // Noxus Hopeful: Legion — costs [2] less
      energy = Math.max(0, energy - 2);
    }
    if (cardId === 'ogn-144-298' && player.enemyUnitDiedThisTurn) {
      // Spoils of War: If an enemy unit died this turn, costs [2] less
      energy = Math.max(0, energy - 2);
    }
    if (cardId === 'ogn-014-298') {
      // Sky Splitter: Energy cost reduced by highest Might among friendly units
      const maxMight = state.units
        .filter((u) => u.controller === seat)
        .reduce((mx, u) => Math.max(mx, queryUnitMight(state, u)), 0);
      energy = Math.max(0, energy - maxMight);
    }
    if (cardId === 'ogn-047-298' && state.players[opp].points >= state.victoryScore - 3) {
      // Find Your Center: costs [2] less if opp within 3 of Victory Score
      energy = Math.max(0, energy - 2);
    }
    if (cardId === 'ogn-195-298') {
      // Rhasa the Sunderer: costs [1] less for each card in your trash
      energy = Math.max(0, energy - player.trash.length);
    }

    // Spell cost reductions
    if (def.cardType === 'Spell') {
      // Eager Apprentice: while at a battlefield, spells cost [1] less to a minimum of [1]
      const apprentices = state.units.filter(
        (u) => u.controller === seat && u.cardId === 'ogn-084-298' && isBattlefieldLoc(u.location)
      ).length;
      if (apprentices > 0 && energy > 1) {
        energy = Math.max(1, energy - apprentices);
      }
      if (player.nextSpellCostReduction > 0) {
        energy = Math.max(0, energy - player.nextSpellCostReduction);
      }
    }

    // Ornn's Forge (`sfd-213-221`): first friendly non-token gear played each turn costs [1] less
    if (
      def.cardType === 'Gear' &&
      !def.isToken &&
      !player.playedNonTokenGearThisTurn &&
      state.battlefields.some((bf) => bf.controller === seat && bf.cardId === 'sfd-213-221')
    ) {
      energy = Math.max(0, energy - 1);
    }

    // Unleashed / Vendetta / Radiance cost modifiers
    const xp = player.xp || 0;
    if (cardId === 'unl-059-219') {
      // Master Yi, Unstoppable: Level 3 (-2E -1P), Level 6 (-4E -2P), Level 11 (-6E -3P)
      if (xp >= 11) {
        energy = Math.max(0, energy - 6);
        power = Math.max(0, power - 3);
      } else if (xp >= 6) {
        energy = Math.max(0, energy - 4);
        power = Math.max(0, power - 2);
      } else if (xp >= 3) {
        energy = Math.max(0, energy - 2);
        power = Math.max(0, power - 1);
      }
    }
    if (cardId === 'unl-089-219' && player.spent4OnSpellThisTurn) {
      // Jhin, Meticulous Killer: play for [C] if spent 4+ on a spell this turn
      energy = 0;
      power = 1;
    }
    if (cardId === 'unl-196-219') {
      // Daisy!: -1E for each of Bird, Cat, Dog, Poro among friendly units
      const seen = new Set<string>();
      for (const u of state.units) {
        if (u.controller !== seat) continue;
        const tlist = [...CARDS[u.cardId].tags, ...(u.customTags ?? [])];
        for (const k of ['Bird', 'Cat', 'Dog', 'Poro']) {
          if (tlist.includes(k)) seen.add(k);
        }
      }
      energy = Math.max(0, energy - seen.size);
    }
    if (cardId === 'unl-178-219' && xp >= 3 && opts?.extraCost) {
      // Poppy, Defender of the Meek: spend 3 XP -> -3E
      energy = Math.max(0, energy - 3);
    }
    if (def.cardType === 'Unit' && (player.nextUnitDiscountEnergy || 0) > 0) {
      energy = Math.max(0, energy - (player.nextUnitDiscountEnergy || 0));
      power = Math.max(0, power - (player.nextUnitDiscountPower || 0));
    }
    if (
      def.cardType === 'Gear' &&
      !player.oriannaDiscountUsed &&
      state.units.some((u) => u.controller === seat && u.cardId === 'rad-068a-167' && isBattlefieldLoc(u.location))
    ) {
      energy = Math.max(0, energy - 1);
      power = Math.max(0, power - 1);
    }
    // Hunters' Circle (`rad-163-167`): first unit or gear played here on your turn costs 1E less
    if (
      (def.cardType === 'Unit' || def.cardType === 'Gear') &&
      !player.huntersCircleUsed &&
      opts?.location &&
      isBattlefieldLoc(opts.location) &&
      state.battlefields[locToBfIndex(opts.location)!].cardId === 'rad-163-167'
    ) {
      energy = Math.max(0, energy - 1);
    }
    // Irelia, Graceful (`sfd-141-221`): your spells cost 1E or 1P less when you control her
    if (
      def.cardType === 'Spell' &&
      state.units.some((u) => u.controller === seat && u.cardId === 'sfd-141-221')
    ) {
      if (energy > 0) energy = Math.max(0, energy - 1);
      else if (power > 0) power = Math.max(0, power - 1);
    }
    // Sandswept Tomb (`ven-164-166`): spells cost 1P less while you have a friendly unit here
    if (
      def.cardType === 'Spell' &&
      power > 0 &&
      state.battlefields.some(
        (bf) => bf.cardId === 'ven-164-166' && unitsAt(state, bfLoc(bf.index), seat).length > 0
      )
    ) {
      power = Math.max(0, power - 1);
    }
    // Starry-Eyed Songstress (`rad-151-167`): exhaust Legend + 3 ready friendly units for -2E on spells
    if (
      def.cardType === 'Spell' &&
      opts?.extraCost &&
      player.legendCardId === 'rad-151-167' &&
      !player.legendExhausted &&
      state.units.filter((u) => u.controller === seat && !u.exhausted).length >= 3
    ) {
      energy = Math.max(0, energy - 2);
    }
  }

  // Optional additional costs (Accelerate, Repeat)
  const hasEzrealProdigy = state.units.some((u) => u.controller === seat && u.cardId === 'sfd-149-221');
  const hasRekSaiBreacher =
    opts?.sourceZone !== undefined &&
    opts.sourceZone !== 'hand' &&
    state.units.some((u) => u.controller === seat && u.cardId === 'sfd-029-221');
  if (opts?.accelerate && (def.keywords.includes('Accelerate') || hasRekSaiBreacher)) {
    energy += hasEzrealProdigy ? 0 : 1;
    power += 1;
  }
  if (opts?.repeat && (def.keywords.includes('Repeat') || player.nextSpellFreeRepeat)) {
    let rE = def.keywords.includes('Repeat') ? (def.repeatCostEnergy ?? 0) : def.energy;
    const rP = def.keywords.includes('Repeat') ? (def.repeatCostPower ?? 0) : def.power;
    if (hasEzrealProdigy && rE > 0) rE = Math.max(0, rE - 1);
    energy += rE;
    power += rP;
  }
  if (opts?.extraCost) {
    if (cardId === 'ogn-044-298' || cardId === 'unl-028a-219') {
      // Clockwork Keeper / Pyke, Dockside Butcher: pay +1 Power additional cost
      power += 1;
    }
    if (cardId === 'ogn-146-298' || cardId === 'ogn-207-298') {
      // Wallop / Call to Glory: spend a buff to ignore cost
      energy = 0;
      power = 0;
    }
  }

  return { energy, power, powerDomain: primaryDomain, powerDomains };
}

/**
 * Valid locations where a seat can deploy a Unit (Core Rules 355.2 + card exceptions).
 */
export function validUnitDeployLocations(state: GameState, seat: Seat, cardId: string): LocationId[] {
  const locs: LocationId[] = [baseOf(seat)];
  const opp = opponentOf(seat);

  // Mageseeker Warden (opponent at battlefield): opponents can only play units to their base
  const enemyWardenOnBf = state.units.some(
    (u) => u.controller === opp && u.cardId === 'ogn-070-298' && isBattlefieldLoc(u.location)
  );
  if (enemyWardenOnBf) return locs;

  const hasMissFortuneBuccaneer = state.units.some(
    (u) => u.controller === seat && u.cardId === 'ogn-193-298'
  );
  const canPlayToOpenBf =
    cardId === 'ogn-174-298' || // Sai Scout
    cardId === 'ogn-176-298' || // Sneaky Deckhand
    cardId === 'ogn-193-298' || // Miss Fortune, Buccaneer
    hasMissFortuneBuccaneer;
  const def = CARDS[cardId];
  const isAmbush = Boolean(def?.keywords.includes('Ambush'));
  const isRengarTrophy = cardId === 'unl-120a-219';
  const anyBfBuff = Boolean(state.players[seat].nextUnitAnyBfAndBuff);

  // During Showdown/Chain, Ambush units can ONLY deploy directly to legal Ambush Battlefields
  const inReactionWindow = state.showdown !== null || state.chain.length > 0;
  if (inReactionWindow && isAmbush) {
    const ambushLocs: LocationId[] = [];
    for (const bf of state.battlefields) {
      const loc = bfLoc(bf.index);
      if (unitsAt(state, loc, seat).length > 0 || (isRengarTrophy && unitsAt(state, loc, opp).length > 0)) {
        ambushLocs.push(loc);
      }
    }
    return ambushLocs;
  }

  for (const bf of state.battlefields) {
    const loc = bfLoc(bf.index);
    if (bf.controller === seat || anyBfBuff) {
      locs.push(loc);
    } else if (isAmbush && (unitsAt(state, loc, seat).length > 0 || (isRengarTrophy && unitsAt(state, loc, opp).length > 0))) {
      locs.push(loc);
    } else if (canPlayToOpenBf && unitsAt(state, loc).length === 0) {
      locs.push(loc);
    }
  }

  return locs;
}

/**
 * Valid Standard Move destinations for a ready friendly unit (Core Rules 144.4 + Vilemaw's Lair).
 */
export function validStandardMoveDestinations(state: GameState, unit: BoardUnit): LocationId[] {
  if (unit.exhausted) return [];
  const seat = unit.controller;
  const myBase = baseOf(seat);
  const kws = queryUnitKeywords(state, unit);
  const dests: LocationId[] = [];

  if (unit.location === myBase) {
    dests.push('bf-0', 'bf-1');
  } else {
    const curBfIdx = locToBfIndex(unit.location);
    if (curBfIdx !== null) {
      // Vilemaw's Lair: Units can't move from here to base
      const curBf = state.battlefields[curBfIdx];
      if (curBf.cardId !== 'ogn-295-298') {
        dests.push(myBase);
      }
      // Ganking: can move from battlefield to the other battlefield
      if (kws.includes('Ganking')) {
        dests.push(curBfIdx === 0 ? 'bf-1' : 'bf-0');
      }
    }
  }
  return dests;
}

/**
 * Returns whether a unit's Controller currently controls the Battlefield where it stands.
 */
export function canHideAtBattlefield(state: GameState, seat: Seat, bfIdx: 0 | 1): boolean {
  const bf = state.battlefields[bfIdx];
  if (bf.controller !== seat) return false;
  const maxOccupancy = bf.cardId === 'ogn-278-298' ? 2 : 1; // Bandle Tree allows +1 hidden card
  return bf.hiddenCards.filter((h) => h.controller === seat).length < maxOccupancy;
}

/**
 * Check if a unit can be dealt combat damage (Kayn, Unleashed moved twice is immune).
 */
export function unitImmuneToDamage(unit: BoardUnit): boolean {
  return unit.cardId === 'ogn-189-298' && unit.movedThisTurn >= 2;
}

/**
 * Check if spell/ability damage is prevented this turn.
 */
export function isSpellDamagePrevented(state: GameState): boolean {
  return state.players[0].preventSpellDamageThisTurn || state.players[1].preventSpellDamageThisTurn;
}

/**
 * Total Might contributed in Combat Damage step (Stunned units contribute 0 — Core Rules 424.1.b).
 */
export function sumCombatMight(
  state: GameState,
  units: BoardUnit[],
  roleOverride?: 'attacker' | 'defender'
): number {
  let total = 0;
  for (const u of units) {
    if (u.stunned) continue;
    if (u.cardId === 'sfd-082-221') continue; // Ezreal, Dashing: I don't deal combat damage
    if (u.cardId === 'rad-042-167') {
      // Orianna, Exquisite: doesn't deal combat damage unless friendly gear is at her battlefield
      const hasGearHere = state.players[u.controller].gear.some((g) => g.location === u.location || (g.attachedToUnitUid && state.units.some((x) => x.uid === g.attachedToUnitUid && x.location === u.location)));
      if (!hasGearHere) continue;
    }
    total += queryUnitMight(state, u, roleOverride);
  }
  return total;
}

/**
 * Remaining damage required to constitute lethal damage on a unit (Core Rules 467.2.c.4).
 */
export function lethalDamageNeeded(
  state: GameState,
  unit: BoardUnit,
  roleOverride?: 'attacker' | 'defender'
): number {
  if (unitImmuneToDamage(unit)) return 0;
  const m = queryUnitMight(state, unit, roleOverride);
  return Math.max(0, m - unit.damage);
}

/**
 * Partition opposing units by damage assignment priority tier (Tank first -> Normal -> Backline last).
 */
export function sortUnitsByDamageTier(state: GameState, units: BoardUnit[]): {
  tanks: BoardUnit[];
  normal: BoardUnit[];
  backline: BoardUnit[];
} {
  const tanks: BoardUnit[] = [];
  const normal: BoardUnit[] = [];
  const backline: BoardUnit[] = [];
  for (const u of units) {
    if (unitImmuneToDamage(u)) continue;
    const kws = queryUnitKeywords(state, u);
    const isTank = kws.includes('Tank');
    const isBack = kws.includes('Backline');
    if (isTank) tanks.push(u);
    else if (isBack) backline.push(u);
    else normal.push(u);
  }
  return { tanks, normal, backline };
}
