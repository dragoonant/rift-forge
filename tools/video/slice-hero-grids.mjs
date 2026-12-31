#!/usr/bin/env node
/**
 * Matches downloaded Google Flow / Gemini 2x2 MP4s to sheet-01..sheet-06 by Frame-0 RGB L1 distance,
 * slices all 4 quadrants into muted fast-start 640x360 H.264 MP4s in public/video/cutins/<cardId>.mp4,
 * optimizes title loops in public/video/title/hextech-1..3.mp4, and writes content-hashed
 * src/client/heroVideos.ts and src/client/titleVideos.ts!
 *
 * Usage:
 *   node tools/video/slice-hero-grids.mjs [--ingest-downloads] [--force]
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const args = new Set(process.argv.slice(2));
const INGEST_DOWNLOADS = args.has('--ingest-downloads');
const FORCE = args.has('--force');

const PLAN_PATH = path.resolve('video/raw/hero-grids/plan.json');
const RAW_DIR = path.resolve('video/raw/hero-grids/raw');
const OUT_CUTIN_DIR = path.resolve('public/video/cutins');
const OUT_TITLE_DIR = path.resolve('public/video/title');
fs.mkdirSync(RAW_DIR, { recursive: true });
fs.mkdirSync(OUT_CUTIN_DIR, { recursive: true });
fs.mkdirSync(OUT_TITLE_DIR, { recursive: true });

const plan = JSON.parse(fs.readFileSync(PLAN_PATH, 'utf8'));

function extractThumbRgb(inputPath, isVideo = false) {
  const ffArgs = ['-hide_banner', '-loglevel', 'error', '-i', inputPath];
  if (isVideo) ffArgs.push('-frames:v', '1');
  ffArgs.push('-vf', 'scale=64:36:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1');
  return execFileSync('ffmpeg', ffArgs, { maxBuffer: 1024 * 1024 });
}

function l1Distance(bufA, bufB) {
  const len = Math.min(bufA.length, bufB.length);
  let sum = 0;
  for (let i = 0; i < len; i++) sum += Math.abs(bufA[i] - bufB[i]);
  return sum / len;
}

if (INGEST_DOWNLOADS) {
  const dlDir = path.join(os.homedir(), 'Downloads');
  const sheetThumbs = plan.sheets.map((s) => ({
    sheet: s,
    rgb: extractThumbRgb(s.sheetPng, false),
  }));

  const candidates = fs
    .readdirSync(dlDir)
    .filter((f) => f.toLowerCase().endsWith('.mp4'))
    .map((f) => {
      const full = path.join(dlDir, f);
      const st = fs.statSync(full);
      return { name: f, full, size: st.size, mtimeMs: st.mtimeMs };
    })
    .filter((c) => c.size > 300_000 && c.size < 45_000_000)
    .sort((a, b) => b.mtimeMs - a.mtimeMs);

  let matchedCount = 0;
  for (const cand of candidates) {
    let rgb;
    try {
      rgb = extractThumbRgb(cand.full, true);
    } catch {
      continue;
    }
    let best = null;
    let second = Infinity;
    for (const st of sheetThumbs) {
      const dist = l1Distance(rgb, st.rgb);
      if (!best || dist < best.dist) {
        if (best) second = Math.min(second, best.dist);
        best = { sheet: st.sheet, dist };
      } else {
        second = Math.min(second, dist);
      }
    }
    if (best && best.dist < 22 && second - best.dist > 6) {
      const target = best.sheet.rawMp4;
      if (!fs.existsSync(target) || FORCE) {
        fs.copyFileSync(cand.full, target);
        matchedCount++;
        console.log(`[MATCH] ${cand.name} -> ${best.sheet.id}.mp4 (L1=${best.dist.toFixed(2)}, next=${second.toFixed(2)})`);
      }
    }
  }
  console.log(`Ingested ${matchedCount} new hero sheet MP4(s) from Downloads.`);
}

const QUADS_720 = [
  { crop: 'crop=620:340:6:6' },
  { crop: 'crop=620:340:654:6' },
  { crop: 'crop=620:340:6:374' },
  { crop: 'crop=620:340:654:374' },
];
const QUADS_1080 = [
  { crop: 'crop=932:512:8:8' },
  { crop: 'crop=932:512:980:8' },
  { crop: 'crop=932:512:8:560' },
  { crop: 'crop=932:512:980:560' },
];

const cutinHashes = {};
let presentSheets = 0;

for (const sheet of plan.sheets) {
  if (!fs.existsSync(sheet.rawMp4)) continue;
  presentSheets++;
  const probe = execFileSync(
    'ffprobe',
    ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', sheet.rawMp4],
    { encoding: 'utf8' }
  ).trim();
  const [wStr] = probe.split(',');
  const quads = Number(wStr) >= 1600 ? QUADS_1080 : QUADS_720;

  for (let q = 0; q < sheet.panels.length; q++) {
    const panel = sheet.panels[q];
    const outPath = path.join(OUT_CUTIN_DIR, `${panel.cardId}.mp4`);
    if (!fs.existsSync(outPath) || FORCE) {
      execFileSync(
        'ffmpeg',
        [
          '-y',
          '-hide_banner',
          '-loglevel',
          'error',
          '-i',
          sheet.rawMp4,
          '-an',
          '-vf',
          `${quads[q].crop},scale=640:360:flags=lanczos`,
          '-c:v',
          'libx264',
          '-profile:v',
          'high',
          '-pix_fmt',
          'yuv420p',
          '-crf',
          '24',
          '-movflags',
          '+faststart',
          outPath,
        ],
        { stdio: 'inherit' }
      );
    }
    const hash = crypto.createHash('sha256').update(fs.readFileSync(outPath)).digest('hex').slice(0, 8);
    cutinHashes[panel.cardId] = `./video/cutins/${panel.cardId}.mp4?v=${hash}`;
  }
}

// Map each Champion Legend to its Chosen Champion's cut-in video for Deck Picker & Finale!
const LEGEND_TO_CHAMP = {
  'ogn-247-298': 'ogn-039-298',
  'ogn-249-298': 'ogn-041-298',
  'ogn-251-298': 'ogn-030-298',
  'ogn-253-298': 'ogn-027-298',
  'ogn-255-298': 'ogn-119a-298',
  'ogn-257-298': 'ogn-078-298',
  'ogn-259-298': 'ogn-205-298',
  'ogn-261-298': 'ogn-238a-298',
  'ogn-263-298': 'ogn-197-298',
  'ogn-265-298': 'ogn-246-298',
  'ogn-267-298': 'ogn-162a-298',
  'ogn-269-298': 'ogn-164a-298',
};
for (const [legId, champId] of Object.entries(LEGEND_TO_CHAMP)) {
  if (cutinHashes[champId]) cutinHashes[legId] = cutinHashes[champId];
}

// Write src/client/heroVideos.ts
const heroTs = `// Auto-generated by tools/video/slice-hero-grids.mjs — Champion & Signature Spell Cut-In Videos
export const HERO_VIDEOS: Record<string, string> = ${JSON.stringify(cutinHashes, null, 2)};

export function heroVideoUrl(cardId: string): string | null {
  return HERO_VIDEOS[cardId] ?? null;
}
`;
fs.writeFileSync(path.resolve('src/client/heroVideos.ts'), heroTs);

// Scan title videos in public/video/title/hextech-1..3.mp4
const TITLE_DEFS = [
  { id: 'hextech-1', file: 'hextech-1.mp4', leftCardId: 'ogn-247-298', leftSubId: 'ogn-039-298', rightCardId: 'ogn-251-298', rightSubId: 'ogn-030-298' },
  { id: 'hextech-2', file: 'hextech-2.mp4', leftCardId: 'ogn-265-298', leftSubId: 'ogn-246-298', rightCardId: 'ogn-259-298', rightSubId: 'ogn-205-298' },
  { id: 'hextech-3', file: 'hextech-3.mp4', leftCardId: 'ogn-253-298', leftSubId: 'ogn-027-298', rightCardId: 'ogn-255-298', rightSubId: 'ogn-119a-298' },
];
const titleScenes = TITLE_DEFS.map((t) => {
  const fp = path.join(OUT_TITLE_DIR, t.file);
  let url = '';
  if (fs.existsSync(fp) && fs.statSync(fp).size > 50_000) {
    const hash = crypto.createHash('sha256').update(fs.readFileSync(fp)).digest('hex').slice(0, 8);
    url = `./video/title/${t.file}?v=${hash}`;
  }
  return {
    id: t.id,
    url,
    leftCardId: t.leftCardId,
    leftSubId: t.leftSubId,
    rightCardId: t.rightCardId,
    rightSubId: t.rightSubId,
  };
});

const titleTs = `// Auto-generated by tools/video/slice-hero-grids.mjs — Hextech Title Screen Battle Loops
export interface TitleVideoScene {
  id: string;
  url: string;
  leftCardId: string;
  leftSubId: string;
  rightCardId: string;
  rightSubId: string;
}

export const TITLE_VIDEO_SCENES: TitleVideoScene[] = ${JSON.stringify(titleScenes, null, 2)};
`;
fs.writeFileSync(path.resolve('src/client/titleVideos.ts'), titleTs);

console.log(`Processed ${presentSheets}/${plan.sheets.length} hero sheets -> ${Object.keys(cutinHashes).length} hero mappings; ${titleScenes.filter((t) => t.url).length}/3 title videos ready.`);
