// ONE DOOR FOR RUNE POOL, ENERGY, POWER & AUTO-PAY SOLVER (Core Rules 160–168)
import { CARDS } from '../data/cards.ts';
import type { BoardRune, Domain, GameState, RunePool, Seat } from './types.ts';

export const ALL_DOMAINS: Domain[] = ['Fury', 'Calm', 'Mind', 'Body', 'Chaos', 'Order'];

export function emptyRunePool(): RunePool {
  return {
    energy: 0,
    power: { Fury: 0, Calm: 0, Mind: 0, Body: 0, Chaos: 0, Order: 0 },
    anyPower: 0,
    spellOnlyEnergy: 0,
    spellOnlyPower: 0,
    gearOnlyPower: 0,
  };
}

export function clearRunePool(pool: RunePool): void {
  pool.energy = 0;
  for (const d of ALL_DOMAINS) pool.power[d] = 0;
  pool.anyPower = 0;
  pool.spellOnlyEnergy = 0;
  pool.spellOnlyPower = 0;
  pool.gearOnlyPower = 0;
}

export interface PaymentPlan {
  poolEnergy: number;
  poolSpellEnergy: number;
  tapLuxUnits: string[];
  tapRunes: string[];
  tapEnergyGears: string[];
  useDariusLegend: boolean;
  useDianaLegend: boolean;
  poolDomainPower: number;
  poolAnyPower: number;
  poolSpellPower: number;
  poolGearPower: number;
  useKaisaLegend: boolean;
  useOrnnLegend: boolean;
  useMordeLegend: boolean;
  tapSealGears: string[];
  tapGoldGears: string[];
  recycleRunes: string[];
}

/**
 * Compute whether `seat` can pay `energyCost` Energy + `powerCost` Power (of `powerDomain`, or 'Any')
 * using current Rune Pool + ready Runes + recyclable Runes + free reaction resource abilities
 * (Seals, Energy Conduit, Kai'Sa Legend for Spells, Darius Legend when Legion is active).
 *
 * CRITICAL RIFTBOUND RULE (Core Rules 164.2.a & 164.2.b):
 * A Basic Rune can be EXHAUSTED for [1] Energy AND STILL RECYCLED (even while exhausted!) for [C] Power!
 * Therefore our solver taps ready runes for Energy first, and when recycling for Power prefers ALREADY-EXHAUSTED
 * matching runes first before touching ready runes — 100% optimal and 100% rules-legal!
 */
export function solvePayment(
  state: GameState,
  seat: Seat,
  energyCost: number,
  powerCost: number,
  powerDomain: Domain | 'Any',
  opts?: { isSpell?: boolean; isGear?: boolean; powerDomainsAllowed?: Domain[] }
): PaymentPlan | null {
  const player = state.players[seat];
  const pool = player.runePool;
  const plan: PaymentPlan = {
    poolEnergy: 0,
    poolSpellEnergy: 0,
    tapLuxUnits: [],
    tapRunes: [],
    tapEnergyGears: [],
    useDariusLegend: false,
    useDianaLegend: false,
    poolDomainPower: 0,
    poolAnyPower: 0,
    poolSpellPower: 0,
    poolGearPower: 0,
    useKaisaLegend: false,
    useOrnnLegend: false,
    useMordeLegend: false,
    tapSealGears: [],
    tapGoldGears: [],
    recycleRunes: [],
  };

  // --- STEP 1: ENERGY ---
  let remEnergy = Math.max(0, energyCost);
  // Spell-only energy in pool first when playing a Spell
  if (opts?.isSpell && (pool.spellOnlyEnergy || 0) > 0) {
    const takeSpellE = Math.min(remEnergy, pool.spellOnlyEnergy);
    plan.poolSpellEnergy = takeSpellE;
    remEnergy -= takeSpellE;
  }
  // Ready Lux, Crownguard (`ogs-014-024`): [T]: [Reaction] — Add [2] spell-only energy
  if (opts?.isSpell && remEnergy > 0) {
    for (const u of state.units) {
      if (remEnergy <= 0) break;
      if (u.controller === seat && !u.exhausted && u.cardId === 'ogs-014-024') {
        plan.tapLuxUnits.push(u.uid);
        remEnergy = Math.max(0, remEnergy - 2);
      }
    }
  }
  const fromPoolE = Math.min(remEnergy, pool.energy);
  plan.poolEnergy = fromPoolE;
  remEnergy -= fromPoolE;

  // Ready Energy Conduit gear first (doesn't consume rune flexibility)
  if (remEnergy > 0) {
    for (const g of player.gear) {
      if (remEnergy <= 0) break;
      if (!g.exhausted && g.cardId === 'ogn-098-298') {
        plan.tapEnergyGears.push(g.uid);
        remEnergy--;
      }
    }
  }

  // Darius Legend: [T]: [Reaction], [Legion] — Add [1]
  if (remEnergy > 0 && player.legendCardId === 'ogn-253-298' && !player.legendExhausted && player.cardsPlayedThisTurn > 0) {
    plan.useDariusLegend = true;
    remEnergy--;
  }

  // Diana Legend (`unl-197-219`): [Reaction] [T]: Add [1] during showdowns
  if (remEnergy > 0 && state.showdown !== null && player.legendCardId === 'unl-197-219' && !player.legendExhausted) {
    plan.useDianaLegend = true;
    remEnergy--;
  }

  // Ready Gold tokens when Renata Glasc Legend (`sfd-201-221`) is within 3 points of victory (Gold also adds [1] Energy!)
  const renataGoldEnergy =
    player.legendCardId === 'sfd-201-221' && player.points >= state.victoryScore - 3;
  if (remEnergy > 0 && renataGoldEnergy) {
    for (const g of player.gear) {
      if (remEnergy <= 0) break;
      if (!g.exhausted && g.cardId === 'tok-gold') {
        plan.tapGoldGears.push(g.uid);
        remEnergy--;
      }
    }
  }

  // Ready Runes tapped for Energy (prefer tapping runes that match needed powerDomain first so we can recycle them!)
  const readyRunes = player.runes.filter((r) => !r.exhausted);
  const domainSet = new Set<Domain>(
    opts?.powerDomainsAllowed ?? (powerDomain === 'Any' ? ALL_DOMAINS : [powerDomain])
  );
  const sortedReady = [...readyRunes].sort((a, b) => {
    const aMatch = domainSet.has(a.domain) ? 0 : 1;
    const bMatch = domainSet.has(b.domain) ? 0 : 1;
    return aMatch - bMatch;
  });

  if (remEnergy > 0) {
    for (const r of sortedReady) {
      if (remEnergy <= 0) break;
      plan.tapRunes.push(r.uid);
      remEnergy--;
    }
  }
  if (remEnergy > 0) return null;

  // --- STEP 2: POWER ---
  let remPower = Math.max(0, powerCost);
  if (remPower === 0) return plan;

  // 2a. Spell-only power in pool (if playing a Spell)
  if (opts?.isSpell && pool.spellOnlyPower > 0) {
    const take = Math.min(remPower, pool.spellOnlyPower);
    plan.poolSpellPower = take;
    remPower -= take;
  }

  // 2b. Kai'Sa Legend ([T]: Add [A] for spells only) & Ornn Legend ([T]: Add [A] for gear/gear abilities)
  if (remPower > 0 && opts?.isSpell && player.legendCardId === 'ogn-247-298' && !player.legendExhausted) {
    plan.useKaisaLegend = true;
    remPower--;
  }
  if (remPower > 0 && opts?.isGear && (pool.gearOnlyPower || 0) > 0) {
    const take = Math.min(remPower, pool.gearOnlyPower);
    plan.poolGearPower = take;
    remPower -= take;
  }
  if (remPower > 0 && opts?.isGear && player.legendCardId === 'sfd-189-221' && !player.legendExhausted) {
    plan.useOrnnLegend = true;
    remPower--;
  }
  // Mordekaiser Legend (`rad-143-167`): Banish a unit or gear from trash, [T]: Add [A] for units or gear
  if (
    remPower > 0 &&
    !opts?.isSpell &&
    player.legendCardId === 'rad-143-167' &&
    !player.legendExhausted &&
    player.trash.some((c) => CARDS[c.cardId]?.cardType === 'Unit' || CARDS[c.cardId]?.cardType === 'Gear')
  ) {
    plan.useMordeLegend = true;
    remPower--;
  }
  // If Renata Glasc already tapped Gold tokens for Energy above, those Gold tokens also provide 1 Any Power each!
  if (remPower > 0 && plan.tapGoldGears.length > 0) {
    const take = Math.min(remPower, plan.tapGoldGears.length);
    remPower -= take;
  }

  // 2c. Matching domain power already in Rune Pool
  if (remPower > 0) {
    if (opts?.powerDomainsAllowed && opts.powerDomainsAllowed.length > 0) {
      let avail = 0;
      for (const d of opts.powerDomainsAllowed) avail += pool.power[d] || 0;
      const take = Math.min(remPower, avail);
      plan.poolDomainPower = take;
      remPower -= take;
    } else if (powerDomain !== 'Any') {
      const avail = pool.power[powerDomain] || 0;
      const take = Math.min(remPower, avail);
      plan.poolDomainPower = take;
      remPower -= take;
    } else {
      let avail = 0;
      for (const d of domainSet) avail += pool.power[d] || 0;
      const take = Math.min(remPower, avail);
      plan.poolDomainPower = take;
      remPower -= take;
    }
  }

  // 2d. Universal (Any) power already in pool
  if (remPower > 0 && pool.anyPower > 0) {
    const take = Math.min(remPower, pool.anyPower);
    plan.poolAnyPower = take;
    remPower -= take;
  }

  // 2e. Ready Domain Seal gear (free exhaust instead of recycling a Rune!)
  if (remPower > 0) {
    for (const g of player.gear) {
      if (remPower <= 0) break;
      if (g.exhausted) continue;
      const gDef = CARDS[g.cardId];
      const isSeal =
        g.cardId === 'ogn-040-298' ||
        g.cardId === 'ogn-081-298' ||
        g.cardId === 'ogn-120-298' ||
        g.cardId === 'ogn-163-298' ||
        g.cardId === 'ogn-204-298' ||
        g.cardId === 'ogn-245-298';
      if (isSeal && gDef.domains.some((d) => domainSet.has(d))) {
        plan.tapSealGears.push(g.uid);
        remPower--;
      }
    }
  }

  // 2e2. Ready Gold gear tokens (Kill + Exhaust: Add 1 Any Power — preferred before recycling Runes!)
  if (remPower > 0) {
    const usedGold = new Set(plan.tapGoldGears);
    for (const g of player.gear) {
      if (remPower <= 0) break;
      if (!g.exhausted && g.cardId === 'tok-gold' && !usedGold.has(g.uid)) {
        plan.tapGoldGears.push(g.uid);
        remPower--;
      }
    }
  }

  // 2f. Recycle Runes (prefer already-exhausted or just-tapped runes first!)
  if (remPower > 0) {
    const tappedSet = new Set(plan.tapRunes);
    const candidates = player.runes.filter((r) => domainSet.has(r.domain));
    // Sort: exhausted or tapped-for-this-cost first, ready runes last
    candidates.sort((a, b) => {
      const aEx = a.exhausted || tappedSet.has(a.uid) ? 0 : 1;
      const bEx = b.exhausted || tappedSet.has(b.uid) ? 0 : 1;
      return aEx - bEx;
    });
    for (const r of candidates) {
      if (remPower <= 0) break;
      plan.recycleRunes.push(r.uid);
      remPower--;
    }
  }

  if (remPower > 0) return null;
  return plan;
}

export function executePayment(
  state: GameState,
  seat: Seat,
  plan: PaymentPlan,
  powerDomain: Domain | 'Any',
  powerDomainsAllowed?: Domain[]
): void {
  const player = state.players[seat];
  const pool = player.runePool;

  // Spend spell-only energy & tap Lux, Crownguard units (each yields +2 spell-only Energy; leftover stays in pool)
  if (plan.tapLuxUnits.length > 0) {
    for (const uuid of plan.tapLuxUnits) {
      const u = state.units.find((x) => x.uid === uuid);
      if (u) u.exhausted = true;
    }
  }
  pool.spellOnlyEnergy = Math.max(0, (pool.spellOnlyEnergy || 0) - plan.poolSpellEnergy);

  // Spend pool energy
  pool.energy = Math.max(0, pool.energy - plan.poolEnergy);

  // Tap Energy Conduit gears
  for (const guid of plan.tapEnergyGears) {
    const g = player.gear.find((x) => x.uid === guid);
    if (g) g.exhausted = true;
  }

  // Darius / Diana Legend
  if (plan.useDariusLegend || plan.useDianaLegend) {
    player.legendExhausted = true;
  }

  // Tap Runes for Energy
  for (const ruid of plan.tapRunes) {
    const r = player.runes.find((x) => x.uid === ruid);
    if (r) r.exhausted = true;
  }

  // Spend spell-only & gear-only power
  pool.spellOnlyPower = Math.max(0, pool.spellOnlyPower - plan.poolSpellPower);
  pool.gearOnlyPower = Math.max(0, (pool.gearOnlyPower || 0) - plan.poolGearPower);

  // Kai'Sa / Ornn / Mordekaiser Legend
  if (plan.useKaisaLegend || plan.useOrnnLegend) {
    player.legendExhausted = true;
  }
  if (plan.useMordeLegend) {
    player.legendExhausted = true;
    const tIdx = player.trash.findIndex((c) => CARDS[c.cardId]?.cardType === 'Unit' || CARDS[c.cardId]?.cardType === 'Gear');
    if (tIdx >= 0) {
      const [ban] = player.trash.splice(tIdx, 1);
      player.banishment.push(ban);
    }
  }

  // Spend pool domain power
  let remDom = plan.poolDomainPower;
  if (remDom > 0) {
    if (powerDomainsAllowed && powerDomainsAllowed.length > 0) {
      for (const d of powerDomainsAllowed) {
        if (remDom <= 0) break;
        const take = Math.min(remDom, pool.power[d]);
        pool.power[d] -= take;
        remDom -= take;
      }
    } else if (powerDomain !== 'Any') {
      const take = Math.min(remDom, pool.power[powerDomain]);
      pool.power[powerDomain] -= take;
      remDom -= take;
    } else {
      for (const d of ALL_DOMAINS) {
        if (remDom <= 0) break;
        const take = Math.min(remDom, pool.power[d]);
        pool.power[d] -= take;
        remDom -= take;
      }
    }
  }

  // Spend universal power
  pool.anyPower = Math.max(0, pool.anyPower - plan.poolAnyPower);

  // Tap Seals
  for (const guid of plan.tapSealGears) {
    const g = player.gear.find((x) => x.uid === guid);
    if (g) g.exhausted = true;
  }

  // Sacrifice used Gold gear tokens
  for (const guid of plan.tapGoldGears) {
    const gIdx = player.gear.findIndex((x) => x.uid === guid);
    if (gIdx >= 0) player.gear.splice(gIdx, 1);
  }

  // Track total power spent this turn (Sivir, Mercenary `sfd-143-221`)
  const totalPowerPaid =
    plan.poolSpellPower +
    plan.poolGearPower +
    (plan.useKaisaLegend ? 1 : 0) +
    (plan.useOrnnLegend ? 1 : 0) +
    (plan.useMordeLegend ? 1 : 0) +
    plan.poolDomainPower +
    plan.poolAnyPower +
    plan.tapSealGears.length +
    plan.tapGoldGears.length +
    plan.recycleRunes.length;
  player.powerSpentThisTurn = (player.powerSpentThisTurn || 0) + totalPowerPaid;

  // Recycle Runes to bottom of Rune Deck (Core Rules 417.1.b)
  for (const ruid of plan.recycleRunes) {
    const idx = player.runes.findIndex((x) => x.uid === ruid);
    if (idx >= 0) {
      const [rune] = player.runes.splice(idx, 1);
      rune.exhausted = false;
      player.runeDeck.push(rune);
    }
  }

  // Sivir Legend (`sfd-203-221`): When you recycle a rune, exhaust me to play a Gold gear token exhausted
  if (plan.recycleRunes.length > 0 && player.legendCardId === 'sfd-203-221' && !player.legendExhausted) {
    player.legendExhausted = true;
    const entersReady = state.units.some((u) => u.controller === seat && u.cardId === 'sfd-171-221');
    player.gear.push({
      uid: `g${state.nextUid++}`,
      cardId: 'tok-gold',
      owner: seat,
      controller: seat,
      exhausted: !entersReady,
      isToken: true,
      playedThisTurn: true,
    });
  }
}

export function totalAvailableEnergy(state: GameState, seat: Seat): number {
  const p = state.players[seat];
  let total = p.runePool.energy;
  total += p.runes.filter((r) => !r.exhausted).length;
  total += p.gear.filter((g) => !g.exhausted && g.cardId === 'ogn-098-298').length;
  if (p.legendCardId === 'ogn-253-298' && !p.legendExhausted && p.cardsPlayedThisTurn > 0) total += 1;
  return total;
}

export function totalAvailablePower(state: GameState, seat: Seat, domain: Domain | 'Any'): number {
  const p = state.players[seat];
  let total = p.runePool.anyPower;
  if (domain === 'Any') {
    for (const d of ALL_DOMAINS) total += p.runePool.power[d];
    total += p.runes.length;
  } else {
    total += p.runePool.power[domain];
    total += p.runes.filter((r) => r.domain === domain).length;
  }
  for (const g of p.gear) {
    if (g.exhausted) continue;
    const def = CARDS[g.cardId];
    const isSeal =
      g.cardId === 'ogn-040-298' ||
      g.cardId === 'ogn-081-298' ||
      g.cardId === 'ogn-120-298' ||
      g.cardId === 'ogn-163-298' ||
      g.cardId === 'ogn-204-298' ||
      g.cardId === 'ogn-245-298';
    if (isSeal && (domain === 'Any' || def.domains.includes(domain))) total += 1;
    if (g.cardId === 'tok-gold') total += 1;
  }
  return total;
}

export function countRecyclableRunes(runes: BoardRune[], domain: Domain | 'Any'): number {
  return domain === 'Any' ? runes.length : runes.filter((r) => r.domain === domain).length;
}
