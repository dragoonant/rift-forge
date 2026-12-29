#!/usr/bin/env node
/**
 * Batch 3x3 Card Sheet Generator for Rift Forge via Gemini Image API.
 * Generates 9 bespoke Rule 41 painterly fantasy TCG illustrations per API call (25 calls for 219 cards!).
 * Usage:
 *   node tools/art/gen-gemini-sheets.mjs --only sheet-01
 *   node tools/art/gen-gemini-sheets.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const envPath = path.resolve('.env');
if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) {
  console.error('Missing GEMINI_API_KEY in .env');
  process.exit(1);
}

const args = process.argv.slice(2);
const onlyIdx = args.indexOf('--only');
const onlyId = onlyIdx >= 0 ? args[onlyIdx + 1] : null;
const force = args.includes('--force');

const plan = JSON.parse(fs.readFileSync(path.resolve('tools/art/scenes.json'), 'utf8'));
const targets = onlyId ? plan.sheets.filter((s) => s.id === onlyId) : plan.sheets;

function buildSheetPrompt(sheet) {
  const lines = [
    'An exact, rigid, edge-to-edge 3 columns by 3 rows (3x3) grid sheet containing 9 completely separate, independent 4:3 rectangular high-craft painterly fantasy TCG illustrations, separated strictly by razor-thin uniform solid black (#000000) straight grid divider lines (4 pixels wide) with zero outer margin, zero padding, zero borders, zero rounded corners, zero text, zero letters, zero numbers, completely wordless and untitled. Every single one of the 9 panels is an exact equal one-third width by one-third height rectangle filled edge-to-edge with its own distinct scene, lighting, and environment.',
    '',
    'Unified style across all 9 panels: lush high-craft painterly fantasy illustration with rich brushwork, bold iconic silhouettes, dramatic volumetric lighting, crisp atmospheric depth, completely wordless.',
    '',
    'Exact 9 panels (left-to-right, top-to-bottom):',
  ];

  for (let i = 0; i < 9; i++) {
    const r = Math.floor(i / 3) + 1;
    const c = (i % 3) + 1;
    if (i < sheet.cards.length) {
      const card = sheet.cards[i];
      lines.push(`Row ${r} Column ${c}: ${card.subject}. Setting: ${card.setting}. Lighting: ${card.light}. Framing: ${card.camera}.`);
    } else {
      lines.push(`Row ${r} Column ${c}: Solid uniform flat pitch-black (#000000) empty panel.`);
    }
  }
  return lines.join('\n');
}

const MODELS = ['gemini-3.1-flash-image-preview', 'gemini-2.5-flash-image', 'gemini-3-pro-image-preview'];

async function callGeminiImage(prompt) {
  let lastErr = null;
  for (const model of MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseModalities: ['IMAGE'],
          imageConfig: { aspectRatio: '4:3' },
        },
      }),
    });
    if (!res.ok) {
      const txt = await res.text();
      lastErr = `${model} HTTP ${res.status}: ${txt.slice(0, 260)}`;
      if (res.status === 429 && txt.toLowerCase().includes('spending')) {
        throw new Error(lastErr);
      }
      continue;
    }
    const json = await res.json();
    const parts = json?.candidates?.[0]?.content?.parts || [];
    const imgPart = parts.find((p) => p.inlineData?.data);
    if (!imgPart) {
      lastErr = `${model}: no inlineData image returned`;
      continue;
    }
    return { buf: Buffer.from(imgPart.inlineData.data, 'base64'), model };
  }
  throw new Error(lastErr || 'All Gemini image models failed');
}

async function runPool(items, concurrency = 2) {
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const sheet = items[idx++];
      const outPath = path.resolve(sheet.file);
      if (!force && fs.existsSync(outPath) && fs.statSync(outPath).size > 120_000) {
        console.log(`  [CACHED] ${sheet.id}`);
        continue;
      }
      const t0 = Date.now();
      const prompt = buildSheetPrompt(sheet);
      const { buf, model } = await callGeminiImage(prompt);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, buf);
      console.log(`  [OK] ${sheet.id} (${(buf.length / 1024).toFixed(0)} KB, ${((Date.now() - t0) / 1000).toFixed(1)}s via ${model})`);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
}

await runPool(targets, 2);
console.log(`Done: ${targets.length} sheet(s) processed.`);
