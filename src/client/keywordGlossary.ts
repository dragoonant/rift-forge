// Automatic Keyword & Mechanic Glossary Pop-Out for CardZoom (KB Rule 32 & 38)
import type { CardDef } from '../engine/types.ts';

export interface GlossaryItem {
  term: string;
  summary: string;
}

export const KEYWORD_GLOSSARY: Record<string, string> = {
  Accelerate: 'Optional additional cost (+1 Energy + 1 Domain Power) as you play this unit to have it enter Ready instead of Exhausted.',
  Action: 'May be played or activated during Showdowns on any player’s turn (as well as during your Main Phase).',
  Reaction: 'Fastest timing — may be played or activated during Showdowns AND in response to Spells/Abilities on the Chain.',
  Assault: 'Grants bonus Might (+X) while this unit is an Attacker during Combat.',
  Shield: 'Grants bonus Might (+X) while this unit is a Defender during Combat.',
  Tank: 'Must be assigned lethal combat damage before any friendly unit without Tank at the same Battlefield.',
  Backline: 'Must be assigned combat damage last among friendly units at the same Battlefield.',
  Ganking: 'Allows this unit to Standard Move directly from one Battlefield to the other Battlefield.',
  Hidden: 'Pay 1 Power during your Main Phase to place face-down at a Battlefield you control. Starting next turn, flip as a Reaction ignoring base cost!',
  Legion: 'Bonus effect activates if you have already played another card earlier this turn.',
  Deathknell: 'Triggers automatically when this unit is killed and sent to Trash.',
  Deflect: 'Opponents must pay +X extra Power (any Domain) whenever they target this permanent with a Spell or Ability.',
  Temporary: 'Killed automatically at the start of your Beginning Phase, BEFORE Hold scoring.',
  Vision: 'When played, look at the top card of your Main Deck; you may recycle it to the bottom.',
  Mighty: 'A unit is Mighty whenever its effective Might is 5 or greater.',
  Buff: 'A +1 Might counter placed on a unit. Most units hold at most 1 Buff unless noted otherwise.',
  Stun: 'Stunned units contribute 0 Might during Combat Damage this turn (they still require full Might damage to kill).',
  Conquer: 'Seize control of a Battlefield you haven’t scored this turn to gain +1 Victory Point (8th point requires scoring all Battlefields this turn, else draw 1).',
  Hold: 'Maintain control of a Battlefield into your Beginning Phase to score +1 Victory Point (always wins at 7→8!).',
};

export function extractGlossaryForCard(card: CardDef): GlossaryItem[] {
  const seen = new Set<string>();
  const items: GlossaryItem[] = [];
  const add = (term: string) => {
    if (seen.has(term) || !KEYWORD_GLOSSARY[term]) return;
    seen.add(term);
    items.push({ term, summary: KEYWORD_GLOSSARY[term] });
  };

  for (const kw of card.keywords) add(kw);
  const txt = card.rulesText || '';
  for (const key of ['Mighty', 'Buff', 'Stun', 'Conquer', 'Hold', 'Hidden', 'Legion', 'Ganking', 'Shield', 'Assault', 'Tank', 'Deflect', 'Temporary']) {
    if (new RegExp(`\\b${key}`, 'i').test(txt)) add(key);
  }
  return items.slice(0, 6);
}
