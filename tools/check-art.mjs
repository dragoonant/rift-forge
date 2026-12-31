#!/usr/bin/env node
/**
 * Art Verification Gate for Rift Forge (KB card-games.md §7).
 * Checks that every wired asset in src/client/artManifest.ts exists on disk,
 * is non-empty, has valid RIFF/WEBP magic bytes, and matches exact filename case.
 */
import fs from 'node:fs';
import path from 'node:path';

const manifestPath = path.resolve('src/client/artManifest.ts');
const src = fs.readFileSync(manifestPath, 'utf8');
const heroVidSrc = fs.existsSync(path.resolve('src/client/heroVideos.ts'))
  ? fs.readFileSync(path.resolve('src/client/heroVideos.ts'), 'utf8')
  : '';
const titleVidSrc = fs.existsSync(path.resolve('src/client/titleVideos.ts'))
  ? fs.readFileSync(path.resolve('src/client/titleVideos.ts'), 'utf8')
  : '';

const artUrls = [...src.matchAll(/['"](\.\/art\/[^'"?]+)(?:\?[^'"]*)?['"]/g)].map((m) => m[1]);
const vidUrls = [
  ...heroVidSrc.matchAll(/['"](\.\/video\/[^'"?]+)(?:\?[^'"]*)?['"]/g),
  ...titleVidSrc.matchAll(/['"](\.\/video\/[^'"?]+)(?:\?[^'"]*)?['"]/g),
].map((m) => m[1]);
const errors = [];
let checkedArt = 0;
let checkedVid = 0;

for (const rel of new Set([...artUrls, ...vidUrls])) {
  const cleanRel = rel.replace(/^\.\//, '');
  const diskPath = path.resolve('public', cleanRel);
  if (!fs.existsSync(diskPath)) {
    errors.push(`Missing media asset: ${diskPath}`);
    continue;
  }
  const dir = path.dirname(diskPath);
  const base = path.basename(diskPath);
  if (!fs.readdirSync(dir).includes(base)) {
    errors.push(`Filename case mismatch: ${diskPath}`);
    continue;
  }
  const buf = fs.readFileSync(diskPath);
  if (buf.length < 1024) {
    errors.push(`Asset too small / truncated (${buf.length} B): ${diskPath}`);
    continue;
  }
  if (diskPath.endsWith('.webp')) {
    const riff = buf.subarray(0, 4).toString('ascii');
    const webp = buf.subarray(8, 12).toString('ascii');
    if (riff !== 'RIFF' || webp !== 'WEBP') {
      errors.push(`Invalid WebP header (${riff}/${webp}): ${diskPath}`);
      continue;
    }
    checkedArt++;
  } else if (diskPath.endsWith('.mp4')) {
    const ftyp = buf.subarray(4, 8).toString('ascii');
    if (ftyp !== 'ftyp') {
      errors.push(`Invalid MP4 header (${ftyp}): ${diskPath}`);
      continue;
    }
    checkedVid++;
  }
}

if (errors.length > 0) {
  console.error(`check-art FAILED (${errors.length} errors):`);
  for (const e of errors.slice(0, 20)) console.error('  -', e);
  process.exit(1);
}

console.log(`check-art OK: ${checkedArt} WebP art + ${checkedVid} MP4 video assets verified (presence, non-zero, magic bytes, exact case).`);
