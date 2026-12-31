// Automatic Keyword & Mechanic Glossary Pop-Out for CardZoom & HowToPlayModal (KB Rule 32, 38 & 49)
// Single source of truth enforced by tools/validate-data.ts — every keyword on every card MUST appear here!
import type { CardDef } from '../engine/types.ts';

export interface GlossaryItem {
  term: string;
  summary: string;
}

export const KEYWORD_GLOSSARY: Record<string, string> = {
  // Core Resources & Scoring
  'Domain Power':
    'Colored Domain cost (Fury, Calm, Mind, Body, Order, Chaos) or Any Power ([A]). Pay by Recycling a matching Rune from your board to the bottom of your Rune Deck (even while exhausted!), or by exhausting & sacrificing a Gold token or Seal.',
  Energy:
    'Numeric cost paid by exhausting ready Runes (1 Energy each) or spending Energy in your Rune Pool. Unused Energy empties at the end of Draw and Ending phases.',
  Conquer:
    'Seize control of a Battlefield you haven’t scored this turn to gain +1 Victory Point (8th point requires scoring all Battlefields this turn, else draw 1).',
  Hold:
    'Maintain control of a Battlefield into your Beginning Phase to score +1 Victory Point (always wins at 7→8!).',

  // Timing Keywords
  Action:
    'May be played or activated during Showdowns on any player’s turn (as well as during your Main Phase).',
  Reaction:
    'Fastest timing — may be played or activated during Showdowns AND in response to Spells/Abilities on the Chain.',

  // Origins Core Keywords
  Accelerate:
    'Optional additional cost (+1 Energy + 1 Domain Power) as you play this unit to have it enter Ready instead of Exhausted.',
  Assault:
    'Grants bonus Might (+X) while this unit is an Attacker during Combat.',
  Shield:
    'Grants bonus Might (+X) while this unit is a Defender during Combat.',
  Tank:
    'Must be assigned lethal combat damage before any friendly unit without Tank at the same Battlefield.',
  Backline:
    'Must be assigned combat damage last among friendly units at the same Battlefield.',
  Ganking:
    'Allows this unit to Standard Move directly from one Battlefield to the other Battlefield.',
  Hidden:
    'Pay 1 Power during your Main Phase to place face-down at a Battlefield you control. Starting next turn, flip as a Reaction ignoring base cost!',
  Legion:
    'Bonus effect activates if you have already played another card earlier this turn.',
  Deathknell:
    'Triggers automatically when this unit is killed and sent to Trash.',
  Deflect:
    'Opponents must pay +X extra Power (any Domain) whenever they target this permanent with a Spell or Ability.',
  Temporary:
    'Killed automatically at the start of your Beginning Phase, BEFORE Hold scoring.',
  Vision:
    'When played, look at the top card of your Main Deck; you may recycle it to the bottom.',
  Mighty:
    'A unit is Mighty whenever its effective Might is 5 or greater.',
  Buff:
    'A +1 Might counter placed on a unit. Most units hold at most 1 Buff unless noted otherwise.',
  Stun:
    'Stunned units contribute 0 Might during Combat Damage this turn (they still require full Might damage to kill).',

  // Spiritforged Set 2 Keywords & Mechanics
  Equipment:
    'Attachable Gear that grants its printed Might bonus (and abilities) to the equipped unit. If the equipped unit dies, the Equipment stays safely in your Base.',
  Equip:
    'Pay the Equip cost during your Main Phase to attach this Equipment from your Base to a friendly unit (click Equip on the Gear in your Base).',
  'Quick-Draw':
    'This Equipment has Reaction timing! When played, it immediately attaches to a friendly unit for free (ignoring its Equip cost).',
  Weaponmaster:
    'When you play this unit, you may immediately Equip one of your Equipment to it for 1 less Power (even if already attached to another unit).',
  Repeat:
    'Optional additional cost as you cast this Spell to trigger its full effect a second time.',
  Unique:
    'A unit may have at most one copy of this Equipment attached to it at a time.',
  Gold:
    'An exhausted Gear token with "Reaction — Kill this, Exhaust: Add 1 Any Power." Auto-spent when paying Domain Power costs!',

  // Unleashed Set 3 Keywords & Mechanics
  Ambush:
    'You may play this unit as a Reaction directly to a Battlefield where you already control units.',
  Hunt:
    'When this unit Conquers or Holds a Battlefield, you gain +X XP toward your Level thresholds and XP abilities.',
  'XP / Level':
    'Experience counter earned via Hunt and combat triggers. Level X abilities stay active whenever you have X+ XP, and some abilities spend XP as a cost.',
  Predict:
    'Look at the top card of your Main Deck; you may recycle it to the bottom.',

  // Vendetta Set 4 Keywords & Mechanics
  Empower:
    'Pay the Empower cost to flip this permanent into its Empowered state, unlocking upgraded stats or abilities (some effects Disempower it for a burst).',
  Flow:
    'You may cast this Spell directly from your Trash by paying its Flow cost, then Banish it after it resolves.',
  Burn:
    'Put the top X cards of your Main Deck directly into your Trash to fuel Flow and graveyard synergies.',

  // Radiance Set 5 Keywords & Mechanics
  Deploy:
    'Play this Gear directly to a Battlefield instead of your Base. If an opponent Holds that Battlefield, Deployed Gear there is killed.',
  Disarm:
    'When this unit attacks, give an enemy unit at the same Battlefield -X Might this turn.',
};

const TEXT_PATTERNS: Array<{ term: string; re: RegExp }> = [
  { term: 'Quick-Draw', re: /\bquick-draw\b/i },
  { term: 'Weaponmaster', re: /\bweaponmaster\b/i },
  { term: 'Equipment', re: /\bequipment\b/i },
  { term: 'Equip', re: /\bequip\b/i },
  { term: 'Repeat', re: /\brepeat\b/i },
  { term: 'Unique', re: /\bunique\b/i },
  { term: 'Gold', re: /\bgold\b/i },
  { term: 'Ambush', re: /\bambush\b/i },
  { term: 'Backline', re: /\bbackline\b/i },
  { term: 'Hunt', re: /\bhunt\b/i },
  { term: 'XP / Level', re: /\b(xp|level \d+)\b/i },
  { term: 'Predict', re: /\bpredict\b/i },
  { term: 'Empower', re: /\b(empower|empowered|disempower)\b/i },
  { term: 'Flow', re: /\bflow\b/i },
  { term: 'Burn', re: /\bburn \d+\b/i },
  { term: 'Deploy', re: /\bdeploy\b/i },
  { term: 'Disarm', re: /\bdisarm\b/i },
  { term: 'Mighty', re: /\bmighty\b/i },
  { term: 'Buff', re: /\bbuff\b/i },
  { term: 'Stun', re: /\bstun\b/i },
  { term: 'Conquer', re: /\bconquer\b/i },
  { term: 'Hold', re: /\bhold\b/i },
  { term: 'Hidden', re: /\bhidden\b/i },
  { term: 'Legion', re: /\blegion\b/i },
  { term: 'Ganking', re: /\bganking\b/i },
  { term: 'Shield', re: /\bshield\b/i },
  { term: 'Assault', re: /\bassault\b/i },
  { term: 'Tank', re: /\btank\b/i },
  { term: 'Deflect', re: /\bdeflect\b/i },
  { term: 'Temporary', re: /\btemporary\b/i },
  { term: 'Vision', re: /\bvision\b/i },
  { term: 'Deathknell', re: /\bdeathknell\b/i },
  { term: 'Accelerate', re: /\baccelerate\b/i },
];

export function extractGlossaryForCard(card: CardDef): GlossaryItem[] {
  const seen = new Set<string>();
  const items: GlossaryItem[] = [];
  const add = (term: string) => {
    if (seen.has(term) || !KEYWORD_GLOSSARY[term]) return;
    seen.add(term);
    items.push({ term, summary: KEYWORD_GLOSSARY[term] });
  };

  // 1. All explicit card keywords
  for (const kw of card.keywords) add(kw);

  // 2. Card subtype & resource indicators (Equipment, Gold token, Domain Power!)
  if (card.isEquipment || card.tags.includes('Equipment')) {
    add('Equipment');
    add('Equip');
  }
  if (card.id === 'tok-gold') add('Gold');

  const txt = card.rulesText || '';
  const hasPowerCost =
    card.power > 0 ||
    (card.equipCostPower ?? 0) > 0 ||
    (card.repeatCostPower ?? 0) > 0 ||
    /\[[ACFMBOX]\]|\bpower\b/i.test(txt);
  if (hasPowerCost) add('Domain Power');

  // 3. Rules text keyword detection across all sets
  for (const { term, re } of TEXT_PATTERNS) {
    if (re.test(txt)) add(term);
  }

  return items.slice(0, 8);
}
