// Rift Forge — Audio Director (KB Rules 9, 34, 35)
// Single AudioContext, iOS Safari unlock, seamless equal-power crossfade looping music,
// and multi-take non-repeating Runeterra arcane SFX. Populated by tools/audio/gen-elevenlabs.mjs.
import type { LogEvent } from '../engine/types.ts';

export type SfxKind =
  | 'card-play'
  | 'card-draw'
  | 'rune-channel'
  | 'rune-recycle'
  | 'unit-move'
  | 'showdown-clash'
  | 'combat-hit'
  | 'unit-kill'
  | 'spell-cast'
  | 'buff-surge'
  | 'stun-lock'
  | 'conquer-fanfare'
  | 'turn-chime';

export type MusicTrackId = 'title' | 'battle' | 'tense' | 'victory' | 'defeat';

export interface AudioManifest {
  sfx: Record<SfxKind, string[]>;
  music: Record<MusicTrackId, string>;
}

// Populated by tools/audio/gen-elevenlabs.mjs with content-hashed ?v= URLs
export const AUDIO_MANIFEST: AudioManifest = {
  "sfx": {
    "card-play": [
      "./audio/sfx/card-play-1.mp3?v=85fbcb61",
      "./audio/sfx/card-play-2.mp3?v=16adbe4f",
      "./audio/sfx/card-play-3.mp3?v=2dce7407"
    ],
    "card-draw": [
      "./audio/sfx/card-draw-1.mp3?v=4cbf2595",
      "./audio/sfx/card-draw-2.mp3?v=7c185cc9",
      "./audio/sfx/card-draw-3.mp3?v=38e07a20"
    ],
    "rune-channel": [
      "./audio/sfx/rune-channel-1.mp3?v=6122f68c",
      "./audio/sfx/rune-channel-2.mp3?v=f9512a28"
    ],
    "rune-recycle": [
      "./audio/sfx/rune-recycle-1.mp3?v=9daf2371",
      "./audio/sfx/rune-recycle-2.mp3?v=51a4c234"
    ],
    "unit-move": [
      "./audio/sfx/unit-move-1.mp3?v=367a1af5",
      "./audio/sfx/unit-move-2.mp3?v=389b61a7"
    ],
    "showdown-clash": [
      "./audio/sfx/showdown-clash-1.mp3?v=92a7b372",
      "./audio/sfx/showdown-clash-2.mp3?v=f44ff3fe"
    ],
    "combat-hit": [
      "./audio/sfx/combat-hit-1.mp3?v=b6d44209",
      "./audio/sfx/combat-hit-2.mp3?v=176d8a5b",
      "./audio/sfx/combat-hit-3.mp3?v=210aae05"
    ],
    "unit-kill": [
      "./audio/sfx/unit-kill-1.mp3?v=8429f52e",
      "./audio/sfx/unit-kill-2.mp3?v=f6c386ad"
    ],
    "spell-cast": [
      "./audio/sfx/spell-cast-1.mp3?v=4be8ada1",
      "./audio/sfx/spell-cast-2.mp3?v=e5802ee7",
      "./audio/sfx/spell-cast-3.mp3?v=ddbd75f0"
    ],
    "buff-surge": [
      "./audio/sfx/buff-surge-1.mp3?v=062bffcc",
      "./audio/sfx/buff-surge-2.mp3?v=0350c5f6"
    ],
    "stun-lock": [
      "./audio/sfx/stun-lock-1.mp3?v=8a64d364",
      "./audio/sfx/stun-lock-2.mp3?v=b8995cd6"
    ],
    "conquer-fanfare": [
      "./audio/sfx/conquer-fanfare-1.mp3?v=166facd9",
      "./audio/sfx/conquer-fanfare-2.mp3?v=8360aea6"
    ],
    "turn-chime": [
      "./audio/sfx/turn-chime-1.mp3?v=0a932f32",
      "./audio/sfx/turn-chime-2.mp3?v=58612de1"
    ]
  },
  "music": {
    "title": "./audio/music/title.mp3?v=64765c22",
    "battle": "./audio/music/battle.mp3?v=211f41bc",
    "victory": "./audio/music/victory.mp3?v=644cdac9",
    "tense": "./audio/music/tense.mp3?v=661ce6ca",
    "defeat": "./audio/music/defeat.mp3?v=e768743e"
  }
};

export function logEventToSfx(ev: LogEvent): SfxKind | null {
  switch (ev.type) {
    case 'CARD_PLAY':
    case 'TOKEN_PLAY':
    case 'CARD_HIDE':
      return 'card-play';
    case 'DRAW':
    case 'FINAL_POINT_DRAW':
      return 'card-draw';
    case 'RUNE_CHANNEL':
    case 'RUNE_EXHAUST':
      return 'rune-channel';
    case 'RUNE_RECYCLE':
    case 'RECYCLE':
      return 'rune-recycle';
    case 'UNIT_MOVE':
    case 'UNIT_RECALL':
    case 'UNIT_BOUNCE':
      return 'unit-move';
    case 'SHOWDOWN_OPEN':
    case 'COMBAT_OPEN':
    case 'HIDDEN_REVEAL':
      return 'showdown-clash';
    case 'COMBAT_DAMAGE':
    case 'DAMAGE_UNIT':
      return 'combat-hit';
    case 'UNIT_KILL':
    case 'GEAR_KILL':
      return 'unit-kill';
    case 'SPELL_RESOLVE':
    case 'SPELL_COUNTER':
    case 'ABILITY_ACTIVATE':
    case 'TRIGGER_FIRE':
      return 'spell-cast';
    case 'UNIT_BUFF':
    case 'STAT_MOD':
    case 'UNIT_READY':
    case 'HEAL_ALL':
      return 'buff-surge';
    case 'UNIT_STUN':
      return 'stun-lock';
    case 'CONQUER':
    case 'HOLD':
    case 'SCORE_POINT':
      return 'conquer-fanfare';
    case 'TURN_START':
      return 'turn-chime';
    default:
      return null;
  }
}

class AudioDirector {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private loopBuffers = new Map<string, AudioBuffer>();
  private loading = new Map<string, Promise<AudioBuffer | null>>();
  private lastTake = new Map<SfxKind, number>();
  private lastPlayedAt = new Map<SfxKind, number>();
  private currentTrack: MusicTrackId | null = null;
  private currentSource: AudioBufferSourceNode | null = null;
  private muted = false;
  private unlocked = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const unlock = () => this.wake();
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') this.wake();
      });
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.42;
      this.musicGain.connect(this.masterGain);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.78;
      this.sfxGain.connect(this.masterGain);
    }
    return this.ctx;
  }

  public wake(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!this.unlocked) {
      this.unlocked = true;
      if (this.currentTrack && !this.currentSource) {
        const t = this.currentTrack;
        this.currentTrack = null;
        this.playMusic(t);
      }
    }
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.04);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private async loadBuffer(url: string): Promise<AudioBuffer | null> {
    if (!url) return null;
    const cached = this.buffers.get(url);
    if (cached) return cached;
    const existing = this.loading.get(url);
    if (existing) return existing;
    const ctx = this.ensureContext();
    if (!ctx) return null;
    const p = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((ab) => (ab ? ctx.decodeAudioData(ab) : null))
      .then((buf) => {
        if (buf) this.buffers.set(url, buf);
        this.loading.delete(url);
        return buf;
      })
      .catch(() => {
        this.loading.delete(url);
        return null;
      });
    this.loading.set(url, p);
    return p;
  }

  /** Bake seamless 3.0s equal-power crossfade loop into looping music tracks (Gundam Forge M8 standard). */
  private buildSeamlessLoop(ctx: AudioContext, buf: AudioBuffer): AudioBuffer {
    const sr = buf.sampleRate;
    const fadeSec = Math.min(3.0, buf.duration * 0.2);
    const fadeSamples = Math.floor(fadeSec * sr);
    if (buf.length <= fadeSamples * 2 + sr) return buf;
    const outLen = buf.length - fadeSamples;
    const out = ctx.createBuffer(buf.numberOfChannels, outLen, sr);
    for (let ch = 0; ch < buf.numberOfChannels; ch++) {
      const src = buf.getChannelData(ch);
      const dst = out.getChannelData(ch);
      for (let i = 0; i < outLen; i++) {
        if (i < fadeSamples) {
          const t = i / fadeSamples;
          const a = Math.sin(t * Math.PI * 0.5);
          const b = Math.cos(t * Math.PI * 0.5);
          dst[i] = src[i] * a + src[outLen + i] * b;
        } else {
          dst[i] = src[i];
        }
      }
    }
    return out;
  }

  public playSfx(kind: SfxKind): void {
    if (this.muted) return;
    const now = performance.now();
    const prev = this.lastPlayedAt.get(kind) ?? 0;
    if (now - prev < 90) return; // rate-limit rapid triggers
    this.lastPlayedAt.set(kind, now);

    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running' || !this.sfxGain) return;

    const takes = AUDIO_MANIFEST.sfx[kind] || [];
    if (takes.length === 0) {
      this.playFallbackTone(ctx, kind);
      return;
    }
    const last = this.lastTake.get(kind) ?? -1;
    let idx = Math.floor(Math.random() * takes.length);
    if (takes.length > 1 && idx === last) idx = (idx + 1) % takes.length;
    this.lastTake.set(kind, idx);

    const url = takes[idx];
    const buf = this.buffers.get(url);
    if (buf) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.sfxGain);
      src.start();
    } else {
      void this.loadBuffer(url).then((loaded) => {
        if (!loaded || !this.sfxGain || this.muted) return;
        const src = ctx.createBufferSource();
        src.buffer = loaded;
        src.connect(this.sfxGain);
        src.start();
      });
    }
  }

  /** Clean subtle crystalline WebAudio fallback ONLY when MP3 manifest is empty (e.g. before M6 audio gen). */
  private playFallbackTone(ctx: AudioContext, kind: SfxKind): void {
    if (!this.sfxGain) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const freqMap: Record<SfxKind, number> = {
      'card-play': 320,
      'card-draw': 440,
      'rune-channel': 520,
      'rune-recycle': 390,
      'unit-move': 280,
      'showdown-clash': 210,
      'combat-hit': 140,
      'unit-kill': 110,
      'spell-cast': 620,
      'buff-surge': 560,
      'stun-lock': 480,
      'conquer-fanfare': 680,
      'turn-chime': 500,
    };
    osc.type = kind === 'combat-hit' || kind === 'unit-kill' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freqMap[kind] || 420, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime((freqMap[kind] || 420) * 1.15, ctx.currentTime + 0.12);
    g.gain.setValueAtTime(0.08, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start();
    osc.stop(ctx.currentTime + 0.17);
  }

  public playMusic(track: MusicTrackId): void {
    if (this.currentTrack === track && this.currentSource) return;
    this.currentTrack = track;
    const url = AUDIO_MANIFEST.music[track];
    if (!url) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const want = track;
    void this.loadBuffer(url).then((buf) => {
      if (!buf || this.currentTrack !== want || !this.ctx || !this.musicGain) return;
      if (this.currentSource) {
        try {
          this.currentSource.stop();
        } catch {
          // ignore
        }
        this.currentSource = null;
      }
      const isLoop = want === 'title' || want === 'battle' || want === 'tense';
      let playBuf = buf;
      if (isLoop) {
        const cachedLoop = this.loopBuffers.get(url);
        if (cachedLoop) {
          playBuf = cachedLoop;
        } else {
          playBuf = this.buildSeamlessLoop(this.ctx, buf);
          this.loopBuffers.set(url, playBuf);
        }
      }
      const src = this.ctx.createBufferSource();
      src.buffer = playBuf;
      src.loop = isLoop;
      src.connect(this.musicGain);
      src.start();
      this.currentSource = src;
    });
  }

  public stopMusic(): void {
    this.currentTrack = null;
    if (this.currentSource) {
      try {
        this.currentSource.stop();
      } catch {
        // ignore
      }
      this.currentSource = null;
    }
  }
}

export const audio = new AudioDirector();
