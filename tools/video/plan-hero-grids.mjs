#!/usr/bin/env node
/**
 * Builds 6 2x2 (1920x1080) starting-frame PNG sheets + tailored Arcane Sculpted Gouache
 * action prompts covering all 12 Chosen Champions and all 12 Signature Spells (24 hero clips).
 *
 * Output (gitignored): video/raw/hero-grids/
 *   - sheets/sheet-01.png .. sheet-06.png
 *   - raw/sheet-01.mp4 .. sheet-06.mp4 (placed by download ingestion)
 *   - plan.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ART_DIR = path.resolve('public/art/cards');
const OUT_DIR = path.resolve('video/raw/hero-grids');
const SHEETS_DIR = path.join(OUT_DIR, 'sheets');
const RAW_DIR = path.join(OUT_DIR, 'raw');
fs.mkdirSync(SHEETS_DIR, { recursive: true });
fs.mkdirSync(RAW_DIR, { recursive: true });

const HERO_ITEMS = [
  // Sheet 01 — Chosen Champions (1–4)
  {
    cardId: 'ogn-039-298',
    name: "Kai'Sa, Survivor",
    action: 'flares her twin violet Void shoulder cannons open and unleashes a blazing stream of plasma missiles with glowing magenta energy rings',
  },
  {
    cardId: 'ogn-041-298',
    name: 'Volibear, Furious',
    action: 'roars skyward as crackling ice-blue storm lightning erupts from his fur and crashes down in a blinding thunderbolt shockwave',
  },
  {
    cardId: 'ogn-030-298',
    name: 'Jinx, Demolitionist',
    action: 'laughs wildly as she fires a blazing neon-pink and cyan hextech rocket salvo from her shark cannon amid chaotic sparks and smoke',
  },
  {
    cardId: 'ogn-027-298',
    name: 'Darius, Trifarian',
    action: 'leaps forward swinging his massive obsidian battleaxe downward in a roaring crimson steel arc that splits the ground with sparks',
  },
  // Sheet 02 — Chosen Champions (5–8)
  {
    cardId: 'ogn-119a-298',
    name: 'Ahri, Inquisitive',
    action: 'spins gracefully with nine luminous white tails flaring as her glowing sapphire spirit orb launches radiant fox-fire wisps forward',
  },
  {
    cardId: 'ogn-078-298',
    name: 'Lee Sin, Ascetic',
    action: 'ignites blazing golden-amber dragon chi around his fists and unleashes a thunderous spinning dragon kick with concentric sonic rings',
  },
  {
    cardId: 'ogn-205-298',
    name: 'Yasuo, Windrider',
    action: 'draws his katana in a flash of turquoise wind, slicing upward to unleash a swirling tempest tornado of silver blades and leaves',
  },
  {
    cardId: 'ogn-238a-298',
    name: 'Leona, Determined',
    action: 'raises her gilded solar blade and shield skyward as a blinding pillar of golden sunlight erupts around her in radiant rays',
  },
  // Sheet 03 — Chosen Champions (9–12)
  {
    cardId: 'ogn-197-298',
    name: 'Teemo, Scout',
    action: 'darts swiftly forward firing glowing emerald-violet poison darts from his blowgun while tossing a glowing mushroom trap in a puff of spores',
  },
  {
    cardId: 'ogn-246-298',
    name: 'Viktor, Leader',
    action: 'extends his brass hextech shoulder claw and fires a scorching crimson-gold hex-laser beam carving a glowing arcane trench forward',
  },
  {
    cardId: 'ogn-162a-298',
    name: 'Miss Fortune, Captain',
    action: 'spins with coat billowing and unleashes a rapid twin barrage of glowing golden-amber flintlock blasts amid swirling cannon smoke',
  },
  {
    cardId: 'ogn-164a-298',
    name: 'Sett, Brawler',
    action: 'ignites roaring golden-orange grit energy around his gauntlets and slams a colossal haymaker punch forward with shattering shockwaves',
  },
  // Sheet 04 — Signature Spells (1–4)
  {
    cardId: 'ogn-248-298',
    name: 'Icathian Rain',
    action: 'dozens of luminous violet-magenta Void plasma missiles streak across the sky and rain down in dazzling concentric arcane bursts',
  },
  {
    cardId: 'ogn-250-298',
    name: 'Stormbringer',
    action: 'colossal ice-blue Freljordian lightning bolts tear out of swirling storm clouds and shatter the stone arena in blinding electric arcs',
  },
  {
    cardId: 'ogn-252-298',
    name: 'Super Mega Death Rocket',
    action: 'a grinning neon-cyan and magenta shark-faced rocket rockets straight forward leaving blazing graffiti exhaust flames and a huge starburst blast',
  },
  {
    cardId: 'ogn-254-298',
    name: 'Noxian Guillotine',
    action: 'a colossal glowing crimson battleaxe slams vertically from above cleaving the air in a ferocious dark-red and molten-gold shockwave',
  },
  // Sheet 05 — Signature Spells (5–8)
  {
    cardId: 'ogn-256-298',
    name: 'Fox-Fire',
    action: 'swirling luminous sapphire and pearl-white spirit flames dance in a spiral and streak forward leaving glittering arcane trails',
  },
  {
    cardId: 'ogn-258-298',
    name: "Dragon's Rage",
    action: 'a blazing spectral golden dragon surges forward in a spiral of fire and wind energy shattering the air with radiant chi shockwaves',
  },
  {
    cardId: 'ogn-260-298',
    name: 'Last Breath',
    action: 'razor-sharp turquoise wind arcs and glowing steel slashes criss-cross rapidly inside a raging vortex of silver-blue storm mist',
  },
  {
    cardId: 'ogn-262-298',
    name: 'Zenith Blade',
    action: 'a spear of blinding golden solar light lances diagonally through darkness bursting into a radiant sunburst halo of golden sparks',
  },
  // Sheet 06 — Signature Spells (9–12)
  {
    cardId: 'ogn-264-298',
    name: 'Guerilla Warfare',
    action: 'glowing purple-emerald toxic spores and luminescent jungle traps detonate simultaneously in vibrant swirling bioluminescent mist',
  },
  {
    cardId: 'ogn-266-298',
    name: 'Siphon Power',
    action: 'crackling turquoise hextech energy arcs and golden arcane runes swirl rapidly into a blazing central crystal core with electric steam',
  },
  {
    cardId: 'ogn-268-298',
    name: 'Bullet Time',
    action: 'a sweeping cone of dozens of glowing molten-gold cannon and pistol tracer streaks roars forward through billowing sea-spray and sparks',
  },
  {
    cardId: 'ogn-270-298',
    name: 'Showstopper',
    action: 'a blazing meteoric slam crashes downward into a gilded pit arena unleashing a golden-crimson radial shockwave and flying stone fragments',
  },
];

const POSITIONS = ['Top-left', 'Top-right', 'Bottom-left', 'Bottom-right'];
const sheets = [];

for (let i = 0; i < HERO_ITEMS.length; i += 4) {
  const sheetNum = Math.floor(i / 4) + 1;
  const id = `sheet-${String(sheetNum).padStart(2, '0')}`;
  const group = HERO_ITEMS.slice(i, i + 4);
  const panels = group.map((item, idx) => ({
    index: idx,
    pos: POSITIONS[idx],
    cardId: item.cardId,
    name: item.name,
    artPath: path.join(ART_DIR, `${item.cardId}.webp`),
    action: item.action,
  }));

  const sheetPng = path.join(SHEETS_DIR, `${id}.png`);
  const filter = [
    '[0:v]scale=948:528:force_original_aspect_ratio=increase,crop=948:528,setsar=1[p0]',
    '[1:v]scale=948:528:force_original_aspect_ratio=increase,crop=948:528,setsar=1[p1]',
    '[2:v]scale=948:528:force_original_aspect_ratio=increase,crop=948:528,setsar=1[p2]',
    '[3:v]scale=948:528:force_original_aspect_ratio=increase,crop=948:528,setsar=1[p3]',
    'color=c=black:s=1920x1080[bg]',
    '[bg][p0]overlay=0:0[b1]',
    '[b1][p1]overlay=972:0[b2]',
    '[b2][p2]overlay=0:552[b3]',
    '[b3][p3]overlay=972:552[out]',
  ].join(';');

  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-i',
      panels[0].artPath,
      '-i',
      panels[1].artPath,
      '-i',
      panels[2].artPath,
      '-i',
      panels[3].artPath,
      '-filter_complex',
      filter,
      '-map',
      '[out]',
      '-frames:v',
      '1',
      sheetPng,
    ],
    { stdio: 'inherit' }
  );

  const prompt = [
    'Use this 2x2 split-screen image as the exact starting frame.',
    'In a single unbroken painterly Arcane sculpted gouache 2.5D animation with NO scene cuts, keep the four quadrants strictly separated by the completely motionless, locked solid-black cross-shaped dividing bars at all times — never move, zoom, or shift the dividing lines, and never let energy beams, sparks, or magic cross into neighboring panels.',
    'Inside each independent panel simultaneously, animate that exact fantasy scene bursting into dynamic magical combat straight out of its starting pose with rich hand-painted gouache brushwork, glowing rim light, and dramatic energy:',
    ...panels.map((p) => `${p.pos} (${p.name}): ${p.action}.`),
    'Painterly Arcane sculpted gouache animation matching the exact starting frame style. Zero text, zero UI, zero logos, no dialogue.',
  ].join(' ');

  sheets.push({
    id,
    sheetNum,
    sheetPng,
    rawMp4: path.join(RAW_DIR, `${id}.mp4`),
    panels,
    prompt,
  });
}

const planPath = path.join(OUT_DIR, 'plan.json');
fs.writeFileSync(planPath, JSON.stringify({ totalItems: HERO_ITEMS.length, totalSheets: sheets.length, sheets }, null, 2));
console.log(`Built ${sheets.length} 2x2 hero cut-in sheets covering ${HERO_ITEMS.length} Champions & Signatures -> ${planPath}`);
