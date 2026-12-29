import { describe, expect, it } from 'vitest';
import { AUDIO_MANIFEST, logEventToSfx } from '../src/audio/audio.ts';
import type { LogEvent } from '../src/engine/types.ts';

describe('Audio Manifest & Log Mapping', () => {
  it('maps core log events to valid SfxKind keys in AUDIO_MANIFEST', () => {
    const sampleTypes: LogEvent['type'][] = [
      'CARD_PLAY',
      'DRAW',
      'RUNE_CHANNEL',
      'RUNE_RECYCLE',
      'UNIT_MOVE',
      'COMBAT_OPEN',
      'DAMAGE_UNIT',
      'UNIT_KILL',
      'SPELL_RESOLVE',
      'UNIT_BUFF',
      'UNIT_STUN',
      'CONQUER',
      'HOLD',
      'TURN_START',
    ];
    for (const type of sampleTypes) {
      const kind = logEventToSfx({ id: 1, turn: 1, phase: 'MAIN', seat: 0, type, text: '' });
      expect(kind).not.toBeNull();
      expect(AUDIO_MANIFEST.sfx[kind!]).toBeDefined();
    }
  });
});
