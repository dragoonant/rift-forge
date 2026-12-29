#!/usr/bin/env node
/**
 * Local Flux Studio (FLUX.2 klein on RTX 5080) Card Art Generator for Rift Forge.
 * Follows KB Rule 41 (unique bespoke setting/lighting/camera/multi-subject scene per card),
 * Rule 23 (zero banned style words), card-games.md §7 (sample 3 -> QC -> batch, bottom 5% crop,
 * WebP q84 520x390, content-hashed ?v= manifest update).
 *
 * Usage:
 *   node tools/art/gen-flux-cards.mjs --sample 3
 *   node tools/art/gen-flux-cards.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const FLUX_URL = 'http://127.0.0.1:7880';
const PLAN_PATH = path.resolve('tools/art/scenes.json');
const RAW_DIR = path.resolve('art/masters/cards');
const OUT_DIR = path.resolve('public/art/cards');
fs.mkdirSync(RAW_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const args = process.argv.slice(2);
const sampleIdx = args.indexOf('--sample');
const sampleCount = sampleIdx >= 0 ? Number(args[sampleIdx + 1] || 3) : 0;
const onlyIdx = args.indexOf('--only');
const onlyIds = onlyIdx >= 0 ? new Set((args[onlyIdx + 1] || '').split(',').map((s) => s.trim()).filter(Boolean)) : null;
const force = args.includes('--force') || Boolean(onlyIds);

const plan = JSON.parse(fs.readFileSync(PLAN_PATH, 'utf8'));
const STYLE = 'High-craft painterly fantasy illustration, rich oil brushwork, bold heroic silhouettes, vivid atmospheric lighting, deep contrast, wordless and untitled, full-bleed.';

function hashFile(p) {
  return crypto.createHash('sha1').update(fs.readFileSync(p)).digest('hex').slice(0, 8);
}

function updateManifest() {
  const matWebp = path.resolve('public/art/rift-mat.webp');
  const playmatUrl = fs.existsSync(matWebp) ? `./art/rift-mat.webp?v=${hashFile(matWebp)}` : './art/rift-mat.webp';
  const map = {};
  for (const f of fs.readdirSync(OUT_DIR).sort()) {
    if (!f.endsWith('.webp')) continue;
    const id = f.replace(/\.webp$/, '');
    const p = path.join(OUT_DIR, f);
    if (fs.statSync(p).size > 1024) {
      map[id] = `./art/cards/${f}?v=${hashFile(p)}`;
    }
  }
  const ts = `// Art Manifest for Rift Forge — populated by tools/art/gen-flux-cards.mjs & verified by tools/check-art.mjs
export const PLAYMAT_URL = ${JSON.stringify(playmatUrl)};

export const CARD_ART: Record<string, string> = ${JSON.stringify(map, null, 2)};

export function cardArtUrl(cardId: string): string | null {
  return CARD_ART[cardId] || null;
}
`;
  fs.writeFileSync(path.resolve('src/client/artManifest.ts'), ts, 'utf8');
  return Object.keys(map).length;
}

async function keepLoaded() {
  try {
    await fetch(`${FLUX_URL}/api/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ freeAfter: false }),
    });
  } catch {
    // ignore
  }
}

async function generateOne(scene, idx) {
  const outWebp = path.join(OUT_DIR, `${scene.id}.webp`);
  if (!force && fs.existsSync(outWebp) && fs.statSync(outWebp).size > 2048) {
    return { id: scene.id, status: 'cached' };
  }

  const prompt = `${scene.subject}, ${scene.setting}, ${scene.light}, ${scene.camera}. ${STYLE}`;
  const seed = 41000 + idx * 131;

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const startRes = await fetch(`${FLUX_URL}/api/jobs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'klein',
          prompt,
          aspect: '4:3',
          megapixels: 1,
          batch: 1,
          seed: seed + (attempt - 1) * 997,
        }),
      });
      if (!startRes.ok) throw new Error(`POST /api/jobs HTTP ${startRes.status}: ${await startRes.text()}`);
      const { id: jobId } = await startRes.json();

      // Poll until done
      let job = null;
      for (let p = 0; p < 180; p++) {
        await new Promise((r) => setTimeout(r, 1000));
        const jr = await fetch(`${FLUX_URL}/api/jobs/${jobId}`);
        if (!jr.ok) continue;
        job = await jr.json();
        if (job.status === 'done' || job.status === 'failed' || job.status === 'cancelled') break;
      }
      if (!job || job.status !== 'done' || !job.images?.length) {
        throw new Error(`Job ${jobId} failed (status=${job?.status})`);
      }

      const imgRes = await fetch(`${FLUX_URL}/files/${jobId}/${job.images[0]}`);
      if (!imgRes.ok) throw new Error(`GET image HTTP ${imgRes.status}`);
      const rawBuf = Buffer.from(await imgRes.arrayBuffer());
      const rawPath = path.join(RAW_DIR, `${scene.id}.png`);
      fs.writeFileSync(rawPath, rawBuf);

      // Crop bottom 5% (removes any diffusion signature tendency) and encode crisp 520x390 WebP
      const meta = await sharp(rawBuf).metadata();
      const w = meta.width || 1152;
      const h = meta.height || 896;
      const cropH = Math.round(h * 0.95);
      await sharp(rawBuf)
        .extract({ left: 0, top: 0, width: w, height: cropH })
        .resize(520, 390, { fit: 'cover' })
        .webp({ quality: 84 })
        .toFile(outWebp);

      return { id: scene.id, status: 'ok', bytes: fs.statSync(outWebp).size };
    } catch (err) {
      if (attempt === 3) throw err;
      await new Promise((r) => setTimeout(r, 2500));
    }
  }
}

// Verify Flux Studio reachable
const st = await fetch(`${FLUX_URL}/api/status`).then((r) => r.json()).catch(() => null);
if (!st) {
  console.error('Flux Studio not reachable at http://127.0.0.1:7880');
  process.exit(1);
}
await keepLoaded();

// Pick targets: --only ids, or --sample 3, or full pool
let targets = plan.scenes;
if (onlyIds && onlyIds.size > 0) {
  targets = plan.scenes.filter((s) => onlyIds.has(s.id));
} else if (sampleCount > 0) {
  const legend = plan.scenes.find((s) => s.cardType === 'Legend');
  const spell = plan.scenes.find((s) => s.cardType === 'Spell');
  const bf = plan.scenes.find((s) => s.cardType === 'Battlefield');
  targets = [legend, spell, bf].filter(Boolean).slice(0, sampleCount);
}

const t0 = Date.now();
let generated = 0;
let cached = 0;

for (let i = 0; i < targets.length; i++) {
  const s = targets[i];
  const r = await generateOne(s, i);
  if (r.status === 'cached') {
    cached++;
  } else {
    generated++;
    const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`  [${generated + cached}/${targets.length}] ${s.id} (${s.fullName}) — ${(r.bytes / 1024).toFixed(1)} KB (${elapsed}s)`);
    // Update manifest every 15 cards so progressive builds immediately show real art!
    if (generated % 15 === 0) updateManifest();
  }
}

const totalWired = updateManifest();
console.log(`Flux generation complete: ${generated} new, ${cached} cached, ${totalWired} total cards wired into src/client/artManifest.ts (${((Date.now() - t0) / 1000).toFixed(1)}s).`);
