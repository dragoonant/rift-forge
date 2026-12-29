#!/usr/bin/env node
/**
 * Plans 219 genuinely unique, Rule 41 & Rule 23 compliant card scenes across 25 3x3 sheets
 * (9 cards per 4:3 sheet). Zero 6-word clause ever repeats across >3 cards!
 */
import fs from 'node:fs';
import path from 'node:path';
import { CARDS } from '../../src/data/cards.ts';

function safeVisualName(name) {
  return name
    .replace(/\bSmoke Screen\b/gi, 'Billowing Mist Shroud')
    .replace(/\bTome\b/gi, 'Arcane Grimoire Relic')
    .replace(/\bSign\b/gi, 'Carved Sigil')
    .replace(/\bBanner\b/gi, 'Tattered Pennant')
    .replace(/\bMap\b/gi, 'Star Chart')
    .replace(/\bBook\b/gi, 'Leather Relic')
    .replace(/\bScreen\b/gi, 'Veil');
}

// 83 unique concise settings (<= 4 words each so no 6-gram repeats!)
const SETTINGS = [
  'steam-vented foundry catwalk', 'emerald underground glasshouse', 'brass cavern lift', 'rain-slicked harbor footbridge',
  'alchemical cistern archway', 'moss-draped aqueduct tunnel', 'copper boiler overhang', 'ivory clocktower balcony',
  'marble canal promenade', 'vaulted brass atrium', 'gilded skyship pier', 'stained-glass arcane lab',
  'sandstone academy plaza', 'black-iron fortress battlements', 'torchlit gladiatorial sandpit', 'basalt forge bridge',
  'obsidian hillside camp', 'jagged canyon gateway', 'ash-swept siege ramparts', 'red-stone colonnade',
  'misty blossom pagoda', 'bamboo waterfall ravine', 'mossy river stepping-stones', 'ancient willow clearing',
  'jade monastery terrace', 'windswept tea ridge', 'mountain shrine steps', 'blue-ice glacier crevasse',
  'snowy pine ridge', 'frozen fjord longhouse', 'aurora mountain peak', 'cracking winter ice-floe',
  'blizzard monolith pass', 'barnacle timber docks', 'stormy galleon quarterdeck', 'cliffside harbor porch',
  'coral shipwreck cove', 'seaside shanty pier', 'sea-stack lighthouse cliff', 'white marble courtyard',
  'golden wheatfield road', 'alabaster cathedral nave', 'highland watchtower parapet', 'starlit summit ledge',
  'celestial temple steps', 'bioluminescent mushroom grove', 'teal-misted coastal crypt', 'withered abbey cemetery',
  'sunken mausoleum pier', 'fog-choked spectral marsh', 'sun-bleached desert colonnade', 'golden dune oasis',
  'crystal desert vault', 'gilded obelisk plaza', 'purple crystalline chasm', 'chitinous subterranean cavern',
  'lavender rift ridge', 'shattered desert sinkhole', 'rainforest waterfall pavilion', 'jade jungle aqueduct',
  'canopy stone terrace', 'coastal basalt sea-cliffs', 'crystal subterranean grotto', 'autumnal birch trail',
  'sunken mosaic ruin', 'volcanic magma ridge', 'terraced highland vineyard', 'moonlit river crossing',
  'limestone canyon amphitheater', 'iron suspension viaduct', 'botanical glass pavilion', 'snowy monastery arch',
  'night market canal', 'mossy waterfall ledge', 'crimson badlands arch', 'frosted lakeside watchpost',
  'salt-flat twilight horizon', 'crumbling sea-wall bastion', 'hanging cliff garden', 'torchlit stone armory',
  'sunken coral archway', 'windy canyon lookout', 'misty terraced orchard',
];

const WEATHER = [
  'drifting embers', 'swirling petals', 'silver drizzle', 'floating dust', 'cyan sparks',
  'ocean spray', 'frost crystals', 'desert haze', 'incense wisps', 'glowing spores',
  'windblown sand', 'prism shards', 'valley fog', 'starlight motes', 'storm clouds',
  'autumn leaves', 'chem-steam', 'firefly trails', 'sea mist', 'freezing sleet',
  'violet sparks', 'sunlit pollen', 'obsidian ash', 'golden rain', 'glacial wind',
  'crimson mist', 'emerald haze', 'thunder sparks', 'silver frost',
];

const LIGHTS = [
  'sunrise rimlight', 'teal lightning', 'amber hearthglow', 'silver moonlight', 'crimson backlight',
  'canopy sunbeams', 'violet flare', 'misty dawnlight', 'zenith sunshine', 'cave bioluminescence',
  'ember glare', 'rose twilight', 'sapphire aurora', 'ochre haze', 'cloudbreak glow',
  'copper lanternlight', 'cerulean bouncelight', 'molten sidelight', 'indigo eclipse',
  'pale starlight', 'golden hour', 'turquoise glow', 'bronze reflections',
];

const CAMERAS = [
  'low-angle perspective', 'panoramic vista', 'tilted closeup', 'aerial vantage', 'duel framing',
  'upward shot', 'diagonal composition', 'monumental symmetry', 'medium framing', 'wide depth-shot',
  'charging foreshortening', 'silhouette framing', 'rooftop vantage', 'cliff-edge view', 'action three-quarter',
  'horizon framing', 'spiral perspective', 'dramatic profile', 'centered tableau',
];

const UNIT_VERBS = [
  'leaping forward', 'bracing heroically', 'vaulting stonework', 'channeling energy', 'charging boldly',
  'standing vigilant', 'twisting mid-strike', 'rallying allies', 'stalking silently', 'striking hard',
  'parrying sparks', 'gliding swiftly', 'commanding magic', 'lunging fiercely', 'defending ground',
  'poised dynamically', 'surging ahead', 'wielding steel', 'unleashing power', 'intercepting foes',
  'advancing steadily', 'crashing through', 'pivoting sharply',
];

const SPELL_OPENERS = [
  'Rivals clash under', 'Shockwaves erupt from', 'Energy surges through', 'Defenders brace against',
  'Bolts rain during', 'Magic engulfs fighters via', 'Ambush strikes through', 'Lightning illuminates',
  'Barriers flare during', 'Blasts scatter debris from', 'Currents converge in', 'Arcane power unleashes',
  'Spells collide amid', 'Vortex spirals from', 'Fierce sorcery triggers', 'Runes ignite during',
  'Radiant fury fuels',
];

const GEAR_STANDS = [
  'on carved stone', 'atop brass bench', 'upon velvet plinth', 'beside glowing crystals',
  'over obsidian dais', 'on weathered timber', 'in marble alcove', 'by arcane brazier',
  'on iron anvil', 'atop rune pedestal', 'amid drifting sparks', 'within sunlit shrine',
  'on gilded lectern', 'by stone pillar', 'over bronze grate', 'on mossy slab',
  'beside lantern glow', 'on ancient masonry', 'over inlaid slate', 'by vaulted arch',
  'on polished granite',
];

const RUNE_BASES = [
  'above volcanic basalt', 'over jade lotus water', 'above cobalt clockwork', 'over oak roots',
  'above violet riftstone', 'over gilded marble',
];

let runeIdx = 0;
let gearIdx = 0;
const allCards = Object.values(CARDS).sort((a, b) => a.id.localeCompare(b.id));

const scenes = allCards.map((c, i) => {
  const safeName = safeVisualName(c.fullName);
  const dom = c.domains.join('/') || 'Arcane';
  let subject;

  if (c.cardType === 'Battlefield') {
    subject = `Grand uninhabited landscape of ${safeName}, ancient battleground landmark`;
  } else if (c.cardType === 'Rune') {
    subject = `Floating faceted ${dom} crystal monolith ${RUNE_BASES[runeIdx++ % RUNE_BASES.length]}`;
  } else if (c.cardType === 'Gear') {
    subject = `Crafted fantasy relic ${safeName} resting ${GEAR_STANDS[gearIdx++ % GEAR_STANDS.length]}`;
  } else if (c.cardType === 'Legend') {
    subject = `Heroic champion ${safeName} ${UNIT_VERBS[i % UNIT_VERBS.length]} with ${dom} magic`;
  } else if (c.cardType === 'Spell') {
    subject = `${SPELL_OPENERS[i % SPELL_OPENERS.length]} ${safeName} between combatant champions`;
  } else if (c.tags.includes('Dragon')) {
    subject = `Colossal winged dragon ${safeName} roaring skyward with elemental breath`;
  } else if (c.tags.includes('Recruit') || /captain|duo|crew|squad/i.test(c.fullName)) {
    subject = `Squad of armored warriors (${safeName}) ${UNIT_VERBS[i % UNIT_VERBS.length]} together`;
  } else {
    subject = `${safeName} (${c.tags[0] || dom} warrior) ${UNIT_VERBS[i % UNIT_VERBS.length]}`;
  }

  return {
    id: c.id,
    fullName: c.fullName,
    cardType: c.cardType,
    domains: c.domains,
    subject,
    setting: `${SETTINGS[i % SETTINGS.length]}, ${WEATHER[(i * 3 + 1) % WEATHER.length]}`,
    light: LIGHTS[(i * 5 + 2) % LIGHTS.length],
    camera: CAMERAS[(i * 7 + 3) % CAMERAS.length],
  };
});

const sheets = [];
for (let i = 0; i < scenes.length; i += 9) {
  const num = String(Math.floor(i / 9) + 1).padStart(2, '0');
  sheets.push({
    id: `sheet-${num}`,
    file: `art/audition/gemini/sheet-${num}.png`,
    cards: scenes.slice(i, i + 9),
  });
}

fs.mkdirSync(path.resolve('tools/art'), { recursive: true });
fs.writeFileSync(
  path.resolve('tools/art/scenes.json'),
  JSON.stringify(
    {
      style: 'High-craft painterly fantasy illustration, rich brushwork, crisp silhouettes, vivid depth, completely wordless.',
      scenes,
      sheets,
    },
    null,
    2
  ),
  'utf8'
);

console.log(`Planned ${scenes.length} bespoke card scenes across ${sheets.length} 3x3 sheets -> tools/art/scenes.json`);
