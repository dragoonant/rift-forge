#!/usr/bin/env tsx
/**
 * Rift Forge — Data & Deck Construction Validator (Core Rules 103)
 * Refuses to pass if any deck breaks 1:1 Riftbound construction rules or any card is listed in DEFECTS.
 */
import { BASE_CARDS, CARDS } from '../src/data/cards.ts';
import { DECKS } from '../src/data/decks.ts';
import { DEFECTS } from '../src/data/defects.ts';
import { KEYWORD_GLOSSARY } from '../src/client/keywordGlossary.ts';

const errors: string[] = [];

// 1. Defects gate
const defectIds = Object.keys(DEFECTS);
if (defectIds.length > 0) {
  errors.push(`DEFECTS register is non-empty (${defectIds.length}): ${defectIds.join(', ')}`);
}

// 2. Validate every card definition + KB Rule 49 (every keyword MUST be documented in KEYWORD_GLOSSARY!)
const missingGlossary = new Set<string>();
for (const [id, c] of Object.entries(BASE_CARDS)) {
  if (c.id !== id) errors.push(`Card key mismatch: ${id} !== ${c.id}`);
  if (!c.fullName) errors.push(`${id}: missing fullName`);
  if (c.cardType === 'Unit' && c.might <= 0) errors.push(`${id}: Unit has non-positive might ${c.might}`);
  for (const kw of c.keywords) {
    if (!KEYWORD_GLOSSARY[kw]) missingGlossary.add(kw);
  }
}
for (const kw of missingGlossary) {
  errors.push(`KB Rule 49 violation: keyword "${kw}" is used on a card but missing from src/client/keywordGlossary.ts`);
}
for (const coreTerm of ['Domain Power', 'Energy', 'Equip', 'Equipment', 'Quick-Draw', 'Gold']) {
  if (!KEYWORD_GLOSSARY[coreTerm]) {
    errors.push(`KB Rule 49 violation: core term "${coreTerm}" missing from src/client/keywordGlossary.ts`);
  }
}

// 3. Validate all 12 decks against Riftbound Core Rules 103
for (const deck of DECKS) {
  const legend = CARDS[deck.legendId];
  if (!legend || legend.cardType !== 'Legend') {
    errors.push(`${deck.id}: invalid Legend ${deck.legendId}`);
    continue;
  }
  const allowedDomains = new Set(legend.domains);
  const champTag = legend.tags.find((t) => t !== 'Yordle');

  // Chosen Champion check (Rule 103.3.a)
  const chosen = CARDS[deck.chosenChampionId];
  if (!chosen || chosen.cardType !== 'Unit' || !chosen.isChampion) {
    errors.push(`${deck.id}: chosenChampionId ${deck.chosenChampionId} is not a Champion Unit`);
  } else {
    if (champTag && !chosen.tags.includes(champTag)) {
      errors.push(`${deck.id}: Chosen Champion ${chosen.fullName} lacks Legend tag ${champTag}`);
    }
    for (const d of chosen.domains) {
      if (!allowedDomains.has(d)) errors.push(`${deck.id}: Chosen Champion ${chosen.id} domain ${d} outside Legend domains`);
    }
  }

  // Main deck count (39 in cards + 1 Chosen Champion = 40)
  let mainTotal = 1; // Chosen Champion in Champion Zone
  let sigTotal = 0;
  const nameCounts: Record<string, number> = {};
  if (chosen) nameCounts[chosen.fullName] = 1;

  for (const [cid, qty] of Object.entries(deck.cards)) {
    const card = CARDS[cid];
    if (!card) {
      errors.push(`${deck.id}: unknown card ${cid}`);
      continue;
    }
    if (!['Unit', 'Spell', 'Gear'].includes(card.cardType)) {
      errors.push(`${deck.id}: illegal Main Deck cardType ${card.cardType} (${cid})`);
    }
    if (qty <= 0) errors.push(`${deck.id}: non-positive qty for ${cid}`);
    mainTotal += qty;
    nameCounts[card.fullName] = (nameCounts[card.fullName] || 0) + qty;

    // Domain identity (Rule 103.2.b)
    for (const d of card.domains) {
      if (!allowedDomains.has(d)) {
        errors.push(`${deck.id}: card ${card.fullName} (${cid}) has illegal domain ${d} for ${legend.fullName} (${[...allowedDomains].join('/')})`);
      }
    }

    // Signature rule (Rule 103.3.d)
    if (card.isSignature) {
      sigTotal += qty;
      if (champTag && !card.tags.includes(champTag)) {
        errors.push(`${deck.id}: Signature ${card.fullName} lacks Legend tag ${champTag}`);
      }
    }
  }

  if (mainTotal !== 40) {
    errors.push(`${deck.id}: Main Deck total is ${mainTotal} (expected exactly 40 including Chosen Champion)`);
  }
  if (sigTotal > 3) {
    errors.push(`${deck.id}: Signature total is ${sigTotal} (max 3)`);
  }
  for (const [fullName, cnt] of Object.entries(nameCounts)) {
    if (cnt > 3) errors.push(`${deck.id}: ${fullName} has ${cnt} copies (max 3)`);
  }

  // Rune Deck (Rule 103.4): exactly 12 Runes matching Legend domains
  let runeTotal = 0;
  for (const [rid, qty] of Object.entries(deck.runes)) {
    const rune = CARDS[rid];
    if (!rune || rune.cardType !== 'Rune') {
      errors.push(`${deck.id}: invalid Rune ${rid}`);
      continue;
    }
    runeTotal += qty;
    for (const d of rune.domains) {
      if (!allowedDomains.has(d)) errors.push(`${deck.id}: Rune ${rid} domain ${d} outside Legend domains`);
    }
  }
  if (runeTotal !== 12) {
    errors.push(`${deck.id}: Rune Deck total is ${runeTotal} (expected 12)`);
  }

  // Battlefields (Rule 103.5): 3 distinct Battlefields
  const bfSet = new Set(deck.battlefields);
  if (deck.battlefields.length !== 3 || bfSet.size !== 3) {
    errors.push(`${deck.id}: must have 3 distinct Battlefields`);
  }
  for (const bfId of deck.battlefields) {
    const bf = CARDS[bfId];
    if (!bf || bf.cardType !== 'Battlefield') {
      errors.push(`${deck.id}: invalid Battlefield ${bfId}`);
    }
  }
}

if (errors.length > 0) {
  console.error(`validate-data FAILED (${errors.length} errors):`);
  for (const e of errors) console.error('  -', e);
  process.exit(1);
}

console.log(
  `validate-data OK: ${Object.keys(BASE_CARDS).length} Origins cards + 2 tokens, ${DECKS.length} decks (all 40 Main + 12 Runes + 3 Battlefields), 0 defects.`
);
