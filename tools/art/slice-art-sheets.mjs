#!/usr/bin/env node
/**
 * Slices generated 3x3 PNG sheets (art/audition/gemini/sheet-XX.png) and playmat (art/masters/rift-mat.png)
 * into optimized WebP files under public/art/ and updates src/client/artManifest.ts with content-hashed ?v= URLs.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const PLAN_PATH = path.resolve('tools/art/scenes.json');
const OUT_DIR = path.resolve('public/art');
const CARDS_OUT = path.join(OUT_DIR, 'cards');
fs.mkdirSync(CARDS_OUT, { recursive: true });

function hashFile(p) {
  return crypto.createHash('sha1').update(fs.readFileSync(p)).digest('hex').slice(0, 8);
}

// 1. Convert playmat if present
const matMaster = path.resolve('art/masters/rift-mat.png');
const matWebp = path.join(OUT_DIR, 'rift-mat.webp');
let playmatUrl = './art/rift-mat.webp';
if (fs.existsSync(matMaster)) {
  await sharp(matMaster).resize(1920, 1080, { fit: 'cover' }).webp({ quality: 86 }).toFile(matWebp);
  playmatUrl = `./art/rift-mat.webp?v=${hashFile(matWebp)}`;
  console.log(`Encoded playmat -> ${matWebp} (${(fs.statSync(matWebp).size / 1024).toFixed(1)} KB)`);
} else if (fs.existsSync(matWebp)) {
  playmatUrl = `./art/rift-mat.webp?v=${hashFile(matWebp)}`;
}

// 2. Slice any available 3x3 sheets
const plan = JSON.parse(fs.readFileSync(PLAN_PATH, 'utf8'));
const cardArtMap = {};
let slicedCount = 0;

for (const sheet of plan.sheets) {
  const sheetPath = path.resolve(sheet.file);
  if (!fs.existsSync(sheetPath)) continue;

  const meta = await sharp(sheetPath).metadata();
  const w = meta.width || 0;
  const h = meta.height || 0;
  if (w < 600 || h < 450) {
    console.warn(`Skipping ${sheet.id}: dimensions too small (${w}x${h})`);
    continue;
  }

  const cellW = Math.floor(w / 3);
  const cellH = Math.floor(h / 3);
  // Trim 2.5% inset from each cell edge to cleanly eliminate any grid divider pixels
  const padX = Math.max(4, Math.round(cellW * 0.025));
  const padY = Math.max(4, Math.round(cellH * 0.025));

  for (let idx = 0; idx < sheet.cards.length; idx++) {
    const card = sheet.cards[idx];
    const row = Math.floor(idx / 3);
    const col = idx % 3;
    const left = col * cellW + padX;
    const top = row * cellH + padY;
    const cropW = Math.min(w - left, cellW - padX * 2);
    const cropH = Math.min(h - top, cellH - padY * 2);
    const outPath = path.join(CARDS_OUT, `${card.id}.webp`);

    const sheetMtime = fs.statSync(sheetPath).mtimeMs;
    const needsSlice = !fs.existsSync(outPath) || fs.statSync(outPath).mtimeMs < sheetMtime;
    if (needsSlice) {
      const buf = await sharp(sheetPath)
        .extract({ left, top, width: cropW, height: cropH })
        .resize(520, 390, { fit: 'cover' })
        .webp({ quality: 84 })
        .toBuffer();
      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          fs.writeFileSync(outPath, buf);
          break;
        } catch (err) {
          if (attempt === 4) throw err;
          await new Promise((r) => setTimeout(r, 120 * (attempt + 1)));
        }
      }
    }

    cardArtMap[card.id] = `./art/cards/${card.id}.webp?v=${hashFile(outPath)}`;
    slicedCount++;
  }
}

// Preserve any individually generated card WebPs already in public/art/cards/
if (fs.existsSync(CARDS_OUT)) {
  for (const f of fs.readdirSync(CARDS_OUT)) {
    if (!f.endsWith('.webp')) continue;
    const id = f.replace(/\.webp$/, '');
    if (!cardArtMap[id]) {
      const p = path.join(CARDS_OUT, f);
      cardArtMap[id] = `./art/cards/${f}?v=${hashFile(p)}`;
    }
  }
}

const manifestTs = `// Art Manifest for Rift Forge — populated by tools/art/slice-art-sheets.mjs & verified by tools/check-art.mjs
export const PLAYMAT_URL = ${JSON.stringify(playmatUrl)};

export const CARD_ART: Record<string, string> = ${JSON.stringify(cardArtMap, null, 2)};

export function cardArtUrl(cardId: string): string | null {
  return CARD_ART[cardId] || null;
}
`;

fs.writeFileSync(path.resolve('src/client/artManifest.ts'), manifestTs, 'utf8');
console.log(`Sliced ${slicedCount} card illustrations; manifest now wires ${Object.keys(cardArtMap).length} cards + playmat.`);
