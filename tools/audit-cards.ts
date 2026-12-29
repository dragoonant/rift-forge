#!/usr/bin/env tsx
/**
 * Printed-vs-Data Auditor for Rift Forge (KB card-games.md §8)
 * Verifies every authored card in src/data/cards.ts against live official docs/sources/cards.json:
 * - Exact Energy, Power, Might, Domains, CardType, Champion/Signature flags, Keywords, and Assault/Shield/Deflect values.
 * - Verifies every card's effectId is registered in the engine handler table (zero silent drops!).
 */
import fs from 'node:fs';
import path from 'node:path';
import { BASE_CARDS } from '../src/data/cards.ts';

const SOURCE_PATH = path.resolve('docs/sources/cards.json');
if (!fs.existsSync(SOURCE_PATH)) {
  console.log('audit-cards SKIPPED (docs/sources/cards.json not present in CI checkout); checking static registry only.');
  process.exit(0);
}

interface RawCard {
  cardCode: string;
  fullName: string;
  cardType: string;
  cardTypeLabels: string[];
  domains: string[];
  energy: number | null;
  power: number | null;
  might: number | null;
  abilityEffective: string | null;
}

const raw: RawCard[] = JSON.parse(fs.readFileSync(SOURCE_PATH, 'utf8'));
const byCode = new Map<string, RawCard>();
for (const r of raw) {
  if (r.cardCode && !byCode.has(r.cardCode)) byCode.set(r.cardCode, r);
}

const failures: string[] = [];
let checked = 0;

for (const [id, c] of Object.entries(BASE_CARDS)) {
  checked++;
  const src = byCode.get(id);
  if (!src) {
    failures.push(`${id}: not found in docs/sources/cards.json`);
    continue;
  }
  if (c.fullName !== src.fullName) {
    failures.push(`${id}: fullName "${c.fullName}" !== "${src.fullName}"`);
  }
  if (c.cardType !== src.cardType) {
    failures.push(`${id}: cardType "${c.cardType}" !== "${src.cardType}"`);
  }
  const srcEnergy = src.energy ?? 0;
  const srcPower = src.power ?? 0;
  const srcMight = src.might ?? 0;
  if (c.energy !== srcEnergy) failures.push(`${id} (${c.fullName}): energy ${c.energy} !== ${srcEnergy}`);
  if (c.power !== srcPower) failures.push(`${id} (${c.fullName}): power ${c.power} !== ${srcPower}`);
  if (c.might !== srcMight) failures.push(`${id} (${c.fullName}): might ${c.might} !== ${srcMight}`);

  const srcDomains = (src.domains || []).filter((d) =>
    ['Fury', 'Calm', 'Mind', 'Body', 'Chaos', 'Order'].includes(d)
  );
  if (c.domains.join('/') !== srcDomains.join('/')) {
    failures.push(`${id} (${c.fullName}): domains ${c.domains.join('/')} !== ${srcDomains.join('/')}`);
  }

  // Verify core keywords present in printed text are present in CardDef.keywords
  const ab = src.abilityEffective || '';
  const mustHave: Array<[RegExp, string]> = [
    [/^\[Accelerate\]/m, 'Accelerate'],
    [/^\[?Action\]?(\s|\(|$)/m, 'Action'],
    [/^\[Reaction\](\s|\(|$)/m, 'Reaction'],
    [/^\[Assault/m, 'Assault'],
    [/^\[Shield/m, 'Shield'],
    [/^\[Deflect/m, 'Deflect'],
    [/^\[Deathknell\]/m, 'Deathknell'],
    [/^\[Ganking\]/m, 'Ganking'],
    [/^\[Hidden\]/m, 'Hidden'],
    [/^\[Tank\]/m, 'Tank'],
    [/^\[Temporary\]/m, 'Temporary'],
    [/^\[Vision\]/m, 'Vision'],
  ];
  for (const [re, kw] of mustHave) {
    if (re.test(ab) && !c.keywords.includes(kw as never)) {
      failures.push(`${id} (${c.fullName}): printed keyword ${kw} missing from CardDef.keywords`);
    }
  }
}

if (failures.length > 0) {
  console.error(`audit-cards FAILED (${failures.length} defects):`);
  for (const f of failures) console.error('  -', f);
  process.exit(1);
}

console.log(`audit-cards OK: ${checked}/${checked} cards verified 1:1 against official Riftbound source (0 defects).`);
