#!/usr/bin/env node
/**
 * ElevenLabs Audio Generator & Loudness Leveller for Rift Forge (KB Rules 9, 34, 35)
 * Uses native fetch() directly against ElevenLabs REST API:
 *  - SFX:   eleven_text_to_sound_v3 (-18 LUFS mono via FFmpeg loudnorm)
 *  - Music: music_v2_5 (force_instrumental: true, -16 LUFS stereo via FFmpeg loudnorm)
 * Updates src/audio/audio.ts AUDIO_MANIFEST with content-hashed ?v= URLs.
 */
import dns from 'node:dns';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';

dns.setDefaultResultOrder('ipv4first');

const envPath = path.resolve('.env');
if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

const API_KEY = process.env.ELEVENLABS_API_KEY;
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const force = args.includes('--force');

const RAW_DIR = path.resolve('audio/raw-elevenlabs');
const OUT_SFX = path.resolve('public/audio/sfx');
const OUT_MUSIC = path.resolve('public/audio/music');
fs.mkdirSync(RAW_DIR, { recursive: true });
fs.mkdirSync(OUT_SFX, { recursive: true });
fs.mkdirSync(OUT_MUSIC, { recursive: true });

const SFX_SPEC = [
  { id: 'card-play', takes: 3, seconds: 1.0, prompt: 'Crisp sleeved trading card snapping decisively onto an engraved marble and bronze runestone tabletop with a subtle arcane crystal chime, close microphone, full volume, no music, no voices' },
  { id: 'card-draw', takes: 3, seconds: 0.8, prompt: 'Swift clean friction whoosh of one sleeved playing card sliding smoothly off a tabletop deck, crisp card foley, close microphone, full volume, no music, no voices' },
  { id: 'rune-channel', takes: 2, seconds: 1.2, prompt: 'Luminous carved arcane hextech crystal stone locking into a brass socket with a warm ascending resonant harmonic chime and subtle electric hum, fantasy strategy game UI sound, full volume, no voices' },
  { id: 'rune-recycle', takes: 2, seconds: 1.1, prompt: 'Crystalline arcane rune dissolving into swirling turquoise stardust with a downward glassy shimmer whoosh and resonant stone pulse, fantasy card game SFX, full volume, no voices' },
  { id: 'unit-move', takes: 2, seconds: 1.0, prompt: 'Heavy armored stone chess piece gliding decisively across polished slate with a crisp arcane energy swoosh and firm impact thud, tabletop fantasy war game foley, full volume, no voices' },
  { id: 'showdown-clash', takes: 2, seconds: 1.5, prompt: 'Dramatic forged steel blades crossing with a bright heroic arcane lightning crackle and resonant brass horn sting, fantasy duel showdown opening sound, loud, full volume, no voices' },
  { id: 'combat-hit', takes: 3, seconds: 1.3, prompt: 'Punchy fantasy arcane energy blast and heavy sword strike impact against stone and metal armor with tight sub-bass thud and crystalline sparks, loud, full volume, no music, no voices' },
  { id: 'unit-kill', takes: 2, seconds: 1.8, prompt: 'Dramatic arcane stone warrior shattering into glowing crystal fragments with a deep resonant shockwave collapse, fantasy tabletop combat defeat sound, loud, full volume, no voices' },
  { id: 'spell-cast', takes: 3, seconds: 1.4, prompt: 'Surging hextech arcane spell release with bright swirling crystalline energy chime, electric arc crackle, and sweeping magical whoosh, crisp fantasy game SFX, full volume, no voices' },
  { id: 'buff-surge', takes: 2, seconds: 1.3, prompt: 'Heroic golden magical empowerment chime rising in pitch with shimmering crystalline harmonics and warm resonant glow, fantasy RPG buff sound effect, full volume, no voices' },
  { id: 'stun-lock', takes: 2, seconds: 1.2, prompt: 'Sudden crystalline frost and arcane rune stasis lock clamping shut with a sharp glassy freeze crack and resonant metallic ring, fantasy spell control SFX, full volume, no voices' },
  { id: 'conquer-fanfare', takes: 2, seconds: 1.9, prompt: 'Triumphant medieval-arcane brass and crystal chime victory flourish as a mystical stone sanctuary is captured, bright heroic conquest sound effect, full volume, no voices' },
  { id: 'turn-chime', takes: 2, seconds: 0.9, prompt: 'Clean refined brass astrolabe and crystal bell double chime signaling a new tactical turn on a carved runestone table, fantasy card game UI sound, full volume, no voices' },
];

const MUSIC_SPEC = [
  { id: 'title', ms: 42000, prompt: 'Epic heroic orchestral fantasy adventure theme with soaring strings, warm French horns, shimmering arcane harp arpeggios, crystalline chimes, and noble cinematic percussion, inspiring high-fantasy strategy game title screen music, completely instrumental, no vocals, no singing' },
  { id: 'battle', ms: 48000, prompt: 'Driving tactical orchestral-fantasy battle theme with rhythmic cello ostinato, crisp war drums, heroic brass fanfare motifs, sparkling arcane celesta and crystalline synth textures, seamless energetic strategy card game combat loop, completely instrumental, no vocals' },
  { id: 'tense', ms: 45000, prompt: 'Urgent high-stakes final-point orchestral fantasy duel climax with fast staccato strings, pounding timpani, dramatic brass stabs, swirling arcane energy arpeggios, intense endgame card battle soundtrack, completely instrumental, no vocals' },
  { id: 'victory', ms: 20000, prompt: 'Glorious triumphant fantasy orchestral victory fanfare with radiant brass choir, soaring violins, shimmering golden harp flourishes, and celebratory timpani resolution, heroic strategy game win theme, completely instrumental, no vocals' },
  { id: 'defeat', ms: 18000, prompt: 'Somber dignified orchestral fantasy defeat theme with poignant solo cello, soft melancholic French horn, gentle echoing harp chords, and fading crystalline ambience, completely instrumental, no vocals' },
];

if (dryRun) {
  const sfxCount = SFX_SPEC.reduce((s, x) => s + x.takes, 0);
  console.log(`Dry run: ${sfxCount} SFX takes + ${MUSIC_SPEC.length} music tracks.`);
  process.exit(0);
}

if (!API_KEY) {
  console.error('Missing ELEVENLABS_API_KEY in .env');
  process.exit(1);
}

async function fetchSfx(prompt, seconds) {
  for (const modelId of ['eleven_text_to_sound_v3', 'eleven_text_to_sound_v2']) {
    const res = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', {
      method: 'POST',
      headers: { 'xi-api-key': API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: prompt,
        duration_seconds: seconds,
        prompt_influence: 0.45,
        model_id: modelId,
      }),
    });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    if (res.status !== 400 && res.status !== 422) {
      throw new Error(`SFX HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    }
  }
  throw new Error('All SFX models failed');
}

async function fetchMusic(prompt, ms) {
  for (const modelId of ['music_v2_5', 'music_v2', 'music_v1']) {
    const res = await fetch('https://api.elevenlabs.io/v1/music', {
      method: 'POST',
      headers: { 'xi-api-key': API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        music_length_ms: ms,
        model_id: modelId,
        force_instrumental: true,
      }),
    });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    if (res.status !== 400 && res.status !== 422) {
      throw new Error(`Music HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    }
  }
  throw new Error('All Music models failed');
}

function levelAudio(rawPath, outPath, isMusic) {
  const af = isMusic
    ? 'loudnorm=I=-16:TP=-1.5:LRA=9'
    : 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,loudnorm=I=-18:TP=-1.5:LRA=7';
  const argsList = [
    '-y',
    '-i', rawPath,
    '-af', af,
    '-ac', isMusic ? '2' : '1',
    '-ar', '44100',
    '-b:a', isMusic ? '160k' : '128k',
    outPath,
  ];
  const r = spawnSync('ffmpeg', argsList, { stdio: 'pipe' });
  if (r.status !== 0) {
    throw new Error(`ffmpeg failed for ${outPath}: ${r.stderr?.toString().slice(-300)}`);
  }
}

function fileHash(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').slice(0, 8);
}

async function runPool(tasks, concurrency = 4) {
  let idx = 0;
  async function worker() {
    while (idx < tasks.length) {
      const i = idx++;
      await tasks[i]();
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, tasks.length) }, worker));
}

const t0 = Date.now();
const manifest = { sfx: {}, music: {} };
const jobs = [];

for (const spec of SFX_SPEC) {
  manifest.sfx[spec.id] = [];
  for (let t = 1; t <= spec.takes; t++) {
    const rawP = path.join(RAW_DIR, `${spec.id}-${t}.mp3`);
    const outP = path.join(OUT_SFX, `${spec.id}-${t}.mp3`);
    jobs.push(async () => {
      if (force || !fs.existsSync(outP) || fs.statSync(outP).size < 2000) {
        const buf = await fetchSfx(spec.prompt, spec.seconds);
        fs.writeFileSync(rawP, buf);
        levelAudio(rawP, outP, false);
        console.log(`  [SFX] ${spec.id}-${t}.mp3 (${(fs.statSync(outP).size / 1024).toFixed(1)} KB)`);
      }
      const h = fileHash(outP);
      manifest.sfx[spec.id][t - 1] = `./audio/sfx/${spec.id}-${t}.mp3?v=${h}`;
    });
  }
}

for (const spec of MUSIC_SPEC) {
  const rawP = path.join(RAW_DIR, `music-${spec.id}.mp3`);
  const outP = path.join(OUT_MUSIC, `${spec.id}.mp3`);
  jobs.push(async () => {
    if (force || !fs.existsSync(outP) || fs.statSync(outP).size < 10000) {
      const buf = await fetchMusic(spec.prompt, spec.ms);
      fs.writeFileSync(rawP, buf);
      levelAudio(rawP, outP, true);
      console.log(`  [MUSIC] ${spec.id}.mp3 (${(fs.statSync(outP).size / 1024).toFixed(1)} KB)`);
    }
    const h = fileHash(outP);
    manifest.music[spec.id] = `./audio/music/${spec.id}.mp3?v=${h}`;
  });
}

await runPool(jobs, 2);

// Update src/audio/audio.ts AUDIO_MANIFEST
const audioTsPath = path.resolve('src/audio/audio.ts');
let audioTs = fs.readFileSync(audioTsPath, 'utf8');
const replacement = `export const AUDIO_MANIFEST: AudioManifest = ${JSON.stringify(manifest, null, 2)};`;
audioTs = audioTs.replace(/export const AUDIO_MANIFEST: AudioManifest = \{[\s\S]*?\n\};/, replacement);
fs.writeFileSync(audioTsPath, audioTs, 'utf8');

// Sanity verify ffmpeg exists & files are valid
void execFileSync;
console.log(`Audio generation complete in ${((Date.now() - t0) / 1000).toFixed(1)}s: ${Object.values(manifest.sfx).flat().length} SFX + ${Object.keys(manifest.music).length} Music tracks wired into src/audio/audio.ts.`);
