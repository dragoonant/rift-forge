// Pure Battle Beat Planner (KB Rule 40 & Gundam Forge v0.14.0 standard)
// Splits newly appended engine log events into 3-tier readable beats:
//   - Spotlight beats (Spells, Hidden reveals, Enemy card plays, Showdowns, Conquer/Hold, Burn Out, Effect Damage)
//   - Floating on-board stamps (Combat damage, Buffs, Stuns, Ready, Kills, Recalls)
//   - Recap pills (non-blocking 2-pill recent history)
import { CARDS } from '../data/cards.ts';
import type { LocationId, LogEvent, Seat } from '../engine/types.ts';

export interface SpotlightBeat {
  id: string;
  eventId: number;
  seat: Seat;
  headline: string;
  detail: string;
  cardId?: string;
  targetCardId?: string;
  targetUid?: string;
  targetLocation?: LocationId;
  battlefieldIndex?: 0 | 1;
  tone: 'gold' | 'cyan' | 'crimson' | 'violet';
  durationMs: number;
}

export interface FloatPop {
  id: string;
  anchorKey: string;
  text: string;
  tone: 'dmg' | 'buff' | 'stun' | 'kill' | 'score' | 'info';
  expiresAt: number;
}

export function computeBeatDurationMs(text: string, speed: 'full' | 'quick' | 'instant', isMajor: boolean): number {
  if (speed === 'instant') return 0;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const base = isMajor ? 3400 : 2500;
  const full = Math.min(5400, base + words * 155);
  return speed === 'quick' ? Math.round(full * 0.56) : full;
}

export function planBeatsFromLog(
  events: LogEvent[],
  speed: 'full' | 'quick' | 'instant',
  now: number
): { spotlights: SpotlightBeat[]; pops: FloatPop[] } {
  const spotlights: SpotlightBeat[] = [];
  const pops: FloatPop[] = [];

  for (const ev of events) {
    const srcName = ev.sourceCardId ? CARDS[ev.sourceCardId]?.fullName : undefined;
    const isSpellOrHidden =
      ev.type === 'HIDDEN_REVEAL' ||
      (ev.type === 'CARD_PLAY' && (ev.seat === 1 || (ev.sourceCardId && CARDS[ev.sourceCardId]?.cardType === 'Spell')));
    const isMajor =
      ev.type === 'CONQUER' ||
      ev.type === 'HOLD' ||
      ev.type === 'FINAL_POINT_DRAW' ||
      ev.type === 'COMBAT_OPEN' ||
      ev.type === 'HIDDEN_REVEAL' ||
      ev.type === 'SPELL_COUNTER' ||
      ev.type === 'BURN_OUT';
    const isEffectDamage = ev.type === 'DAMAGE_UNIT' && Boolean(ev.sourceCardId);

    if (speed !== 'instant' && (isSpellOrHidden || isMajor || isEffectDamage)) {
      let headline = srcName || 'Rift Event';
      let tone: SpotlightBeat['tone'] = ev.seat === 0 ? 'cyan' : 'crimson';
      if (ev.type === 'CONQUER') {
        headline = ev.seat === 0 ? 'BATTLEFIELD CONQUERED!' : 'ENEMY CONQUERED!';
        tone = 'gold';
      } else if (ev.type === 'HOLD') {
        headline = ev.seat === 0 ? 'BATTLEFIELD HELD!' : 'ENEMY HELD!';
        tone = 'gold';
      } else if (ev.type === 'FINAL_POINT_DRAW') {
        headline = 'FINAL POINT RULE — DREW 1';
        tone = 'violet';
      } else if (ev.type === 'COMBAT_OPEN') {
        headline = 'COMBAT SHOWDOWN!';
        tone = 'crimson';
      } else if (ev.type === 'HIDDEN_REVEAL') {
        headline = `HIDDEN TRAP REVEALED — ${srcName || 'AMBUSH'}`;
        tone = 'violet';
      } else if (ev.type === 'SPELL_COUNTER') {
        headline = `COUNTERED — ${srcName || 'SPELL'}`;
        tone = 'violet';
      } else if (ev.type === 'BURN_OUT') {
        headline = 'BURN OUT — +1 POINT';
        tone = 'crimson';
      } else if (isEffectDamage) {
        headline = `${srcName || 'EFFECT'} — ${ev.amount ?? 0} DMG`;
        tone = 'crimson';
      } else if (ev.type === 'CARD_PLAY') {
        headline = `${ev.seat === 0 ? 'PLAYED' : 'OPPONENT PLAYED'} — ${srcName || 'CARD'}`;
      }

      spotlights.push({
        id: `sp-${ev.id}`,
        eventId: ev.id,
        seat: ev.seat,
        headline,
        detail: ev.text,
        cardId: ev.sourceCardId,
        targetCardId: ev.targetCardId,
        targetUid: ev.targetUid,
        targetLocation: ev.targetLocation,
        battlefieldIndex: ev.battlefieldIndex,
        tone,
        durationMs: computeBeatDurationMs(ev.text, speed, isMajor),
      });
    }

    // Floating on-board numbers & stamps
    const anchor =
      ev.targetUid
        ? `unit:${ev.targetUid}`
        : ev.battlefieldIndex !== undefined
        ? `bf:${ev.battlefieldIndex}`
        : ev.targetLocation
        ? `loc:${ev.targetLocation}`
        : null;

    if (anchor) {
      let popText = '';
      let popTone: FloatPop['tone'] = 'info';
      if (ev.type === 'DAMAGE_UNIT' && ev.amount) {
        popText = `-${ev.amount} DMG`;
        popTone = 'dmg';
      } else if (ev.type === 'UNIT_BUFF') {
        popText = '+1 BUFF';
        popTone = 'buff';
      } else if (ev.type === 'UNIT_STUN') {
        popText = 'STUNNED!';
        popTone = 'stun';
      } else if (ev.type === 'UNIT_KILL') {
        popText = 'KILLED!';
        popTone = 'kill';
      } else if (ev.type === 'CONQUER') {
        popText = '+1 CONQUER!';
        popTone = 'score';
      } else if (ev.type === 'HOLD') {
        popText = '+1 HOLD!';
        popTone = 'score';
      } else if (ev.type === 'STAT_MOD' && ev.amount) {
        popText = `${ev.amount > 0 ? '+' : ''}${ev.amount} MIGHT`;
        popTone = ev.amount > 0 ? 'buff' : 'dmg';
      }

      if (popText) {
        pops.push({
          id: `pop-${ev.id}`,
          anchorKey: anchor,
          text: popText,
          tone: popTone,
          expiresAt: now + 2200,
        });
      }
    }
  }

  return { spotlights, pops };
}
