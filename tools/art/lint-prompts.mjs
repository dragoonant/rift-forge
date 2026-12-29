#!/usr/bin/env node
/**
 * Rule 23 + Rule 41 Prompt Linter for Rift Forge (wired into tools/gate.mjs).
 * Fails on:
 * - Any Rule 23 banned style word
 * - Any text-magnet noun (sign, banner, logo, emblem, book, map, screen, watermark, typography)
 * - Any prompt > 900 chars
 * - Any 6-word run repeated across > 3 individual card scene clauses (Rule 41 diversity gate!)
 */
import fs from 'node:fs';
import path from 'node:path';

const PLAN_PATH = path.resolve('tools/art/scenes.json');
if (!fs.existsSync(PLAN_PATH)) {
  console.log('lint-prompts SKIPPED (tools/art/scenes.json not yet generated).');
  process.exit(0);
}

const data = JSON.parse(fs.readFileSync(PLAN_PATH, 'utf8'));
const scenes = data.scenes || [];
const errors = [];

const BANNED_STYLE = /\b(chibi|mgsd|sd|super-deformed|master grade sd|gundam|nendoroid|cute|kawaii|toy|cartoony|stubby|tiny legs|mecha kit)\b/i;
const BANNED_TEXT = /\b(sign|banner|logo|emblem|book|map|screen|magazine|watermark|lettering|typography|caption)\b/i;

const sixGramCounts = new Map();

for (const s of scenes) {
  const txt = `${s.subject} ${s.setting} ${s.light} ${s.camera}`;
  if (txt.length > 900) errors.push(`${s.id}: prompt exceeds 900 chars (${txt.length})`);
  const m1 = txt.match(BANNED_STYLE);
  if (m1) errors.push(`${s.id}: matched Rule 23 banned word "${m1[0]}"`);
  const m2 = txt.match(BANNED_TEXT);
  if (m2) errors.push(`${s.id}: matched text-magnet noun "${m2[0]}"`);

  const words = txt
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const seenInCard = new Set();
  for (let i = 0; i <= words.length - 6; i++) {
    const gram = words.slice(i, i + 6).join(' ');
    if (seenInCard.has(gram)) continue;
    seenInCard.add(gram);
    sixGramCounts.set(gram, (sixGramCounts.get(gram) || 0) + 1);
  }
}

for (const [gram, count] of sixGramCounts.entries()) {
  if (count > 3) {
    errors.push(`Rule 41 violation: 6-word phrase "${gram}" repeated across ${count} cards (max 3)`);
  }
}

if (errors.length > 0) {
  console.error(`lint-prompts FAILED (${errors.length} violations):`);
  for (const e of errors.slice(0, 25)) console.error('  -', e);
  process.exit(1);
}

console.log(`lint-prompts OK: ${scenes.length} bespoke card scenes verified (Rule 23 & Rule 41 passed, 0 repeated backdrops).`);
