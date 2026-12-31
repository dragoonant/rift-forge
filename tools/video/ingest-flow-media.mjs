#!/usr/bin/env node
/**
 * Ingests the Hextech Steamworks Playmat image and the 3 looping Hextech Title Videos
 * from Downloads into public/art/rift-mat.webp & public/video/title/hextech-1..3.mp4,
 * updating content-hashed manifests cleanly.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const dl = path.join(os.homedir(), 'Downloads');
const files = fs.readdirSync(dl);

const matSrc = files.find((f) => f.startsWith('Hextech_steamworks_tabletop'));
if (matSrc) {
  execFileSync('ffmpeg', [
    '-y',
    '-hide_banner',
    '-loglevel',
    'error',
    '-i',
    path.join(dl, matSrc),
    '-vf',
    'scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080',
    '-c:v',
    'libwebp',
    '-quality',
    '88',
    'public/art/rift-mat.webp',
  ]);
  const mh = crypto.createHash('sha256').update(fs.readFileSync('public/art/rift-mat.webp')).digest('hex').slice(0, 8);
  let am = fs.readFileSync('src/client/artManifest.ts', 'utf8');
  am = am.replace(/PLAYMAT_URL = "[^"]+"/, `PLAYMAT_URL = "./art/rift-mat.webp?v=${mh}"`);
  fs.writeFileSync('src/client/artManifest.ts', am);
  console.log(`Playmat updated: ${matSrc} -> public/art/rift-mat.webp?v=${mh} (${(fs.statSync('public/art/rift-mat.webp').size / 1024).toFixed(0)} KB)`);
}

const vids = [
  ['Hextech_crystal_pulsing_in_chamber', 'public/video/title/hextech-1.mp4'],
  ['Hextech_energy_duel_in_arena', 'public/video/title/hextech-2.mp4'],
  ['Brass_astrolabe_rings_rotating', 'public/video/title/hextech-3.mp4'],
];
fs.mkdirSync('public/video/title', { recursive: true });
for (const [pfx, dst] of vids) {
  const src = files.find((f) => f.startsWith(pfx) && f.endsWith('.mp4'));
  if (src) {
    execFileSync('ffmpeg', [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-i',
      path.join(dl, src),
      '-an',
      '-vf',
      'scale=1280:720:flags=lanczos',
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
      dst,
    ]);
    console.log(`Title video ready: ${dst} (${(fs.statSync(dst).size / 1024).toFixed(0)} KB)`);
  }
}
