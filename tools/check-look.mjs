#!/usr/bin/env node
/**
 * Rule 21 + Rule 8 + Rule 24 + Rule 29 automated look & UI hygiene check.
 * Ensures Rift Forge's Arcane Hextech Runesmith Arena skin is visually unique
 * (distinct from Gundam Forge, Poke Forge, Lorecannae, Magitek Wars, Xross Forge, Weiss Forge),
 * has zero pixel-look fonts, obeys Rule 24 mobile no-select, and has zero Rule 8 native tooltips.
 */
import fs from 'node:fs';
import path from 'node:path';

const errors = [];

const cssFiles = ['src/client/styles.css', 'src/client/board.css', 'src/client/hextech.css'].filter((f) => fs.existsSync(f));
if (cssFiles.length === 0) {
  errors.push('Missing src/client/styles.css');
} else {
  let combinedCss = '';
  for (const cssPath of cssFiles) {
    const css = fs.readFileSync(cssPath, 'utf8');
    combinedCss += '\n' + css;
    const bannedCss = [
      { pattern: /Cinzel|Chakra Petch|Alegreya|Press Start 2P|Silkscreen|VT323/i, why: 'Sibling/pixel typeface not allowed in Arcane Hextech Runesmith Arena UI' },
      { pattern: /image-rendering:\s*pixelated/i, why: 'Rule 29: never pixel-look interface' },
      { pattern: /filigree|parchment|clockface|rec-ticker|pokeball|stadium-ring|hangar-bay|v-crest|cockpit-hud/i, why: 'Rule 21: must not reuse sibling game skin tokens' },
    ];
    for (const b of bannedCss) {
      if (b.pattern.test(css)) errors.push(`${cssPath} matched ${b.pattern}: ${b.why}`);
    }
  }
  if (!combinedCss.includes('user-select: none') || !combinedCss.includes('-webkit-touch-callout: none')) {
    errors.push('CSS missing Rule 24 mobile no-select block');
  }
}

function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p);
    else if (ent.name.endsWith('.tsx')) {
      const txt = fs.readFileSync(p, 'utf8');
      if (/\btitle\s*=\s*["'{]/.test(txt)) {
        errors.push(`${p}: contains native title= tooltip attribute (Rule 8 violation)`);
      }
      if (/<title[\s>]/.test(txt)) {
        errors.push(`${p}: contains SVG/HTML <title> tooltip tag (Rule 8 violation)`);
      }
    }
  }
}
walk('src');

if (errors.length > 0) {
  console.error(`check-look FAILED (${errors.length} errors):`);
  for (const e of errors) console.error('  -', e);
  process.exit(1);
}
console.log('check-look OK: Arcane Hextech Runesmith Arena skin unique (Rule 21), zero native tooltips (Rule 8), Rule 24/29 verified.');
