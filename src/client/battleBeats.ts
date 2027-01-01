// Pure Battle Beat & Kinetic Hextech FX Planner (KB Rule 40 & Gundam Forge v0.14.0 standard)
// Splits newly appended engine log events into 4 readable layers:
//   - HeroCutIn: full-screen Champion / Signature Spell cut-in video (when available & speed !== 'instant')
//   - Spotlight beats: Spells, Hidden reveals, Enemy card plays, Showdowns, Conquer/Hold, Burn Out, Effect Damage
//   - KineticFx: arcane spell bolts, melee clash X-slashes, Conquer shockwaves, unit shatters, buff/stun rings
//   - FloatPop: bold on-board floating numbers & stamps
import { CARDS } from '../data/cards.ts';
import type { LocationId, LogEvent, Seat } from '../engine/types.ts';
import { heroVideoUrl } from './heroVideos.ts';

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

export type KineticFxKind =
  | 'arcane-bolt'
  | 'clash-slash'
  | 'conquer-wave'
  | 'unit-shatter'
  | 'buff-ring'
  | 'stun-cage'
  | 'deploy-ring';

export interface KineticFx {
  id: string;
  kind: KineticFxKind;
  seat: Seat;
  anchorKey: string;
  sourceAnchorKey?: string;
  tone: 'gold' | 'cyan' | 'crimson' | 'violet';
  expiresAt: number;
}

export interface HeroCutIn {
  id: string;
  cardId: string;
  videoUrl: string;
  title: string;
  subtitle: string;
  seat: Seat;
  tone: 'gold' | 'cyan' | 'crimson' | 'violet';
  durationMs: number;
}

export function computeBeatDurationMs(text: string, speed: 'full' | 'quick' | 'instant', isMajor: boolean): number {
  if (speed === 'instant') return 0;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const base = isMajor ? 3200 : 2350;
  const full = Math.min(5000, base + words * 145);
  return speed === 'quick' ? Math.round(full * 0.54) : full;
}

export function planBeatsFromLog(
  events: LogEvent[],
  speed: 'full' | 'quick' | 'instant',
  now: number
): { spotlights: SpotlightBeat[]; pops: FloatPop[]; kineticFx: KineticFx[]; cutIns: HeroCutIn[]; shake: boolean } {
  const spotlights: SpotlightBeat[] = [];
  const pops: FloatPop[] = [];
  const kineticFx: KineticFx[] = [];
  const cutIns: HeroCutIn[] = [];
  let shake = false;

  const resolvedSpellCardIds = new Set(
    events
      .filter((e) => (e.type === 'SPELL_RESOLVE' || e.type === 'SPELL_COUNTER') && e.sourceCardId)
      .map((e) => e.sourceCardId!)
  );

  for (const ev of events) {
    const srcDef = ev.sourceCardId ? CARDS[ev.sourceCardId] : undefined;
    const srcName = srcDef?.fullName;

    // 0. Full-Screen Champion / Signature Spell Cut-In Video (Tier 2!)
    if (speed !== 'instant' && ev.sourceCardId) {
      const vidUrl = heroVideoUrl(ev.sourceCardId);
      const isHeroMoment =
        (ev.type === 'CARD_PLAY' && (srcDef?.isSignature || srcDef?.isChampion)) ||
        (ev.type === 'CONQUER' && srcDef?.isChampion);
      if (vidUrl && isHeroMoment && cutIns.length === 0) {
        cutIns.push({
          id: `cut-${ev.id}`,
          cardId: ev.sourceCardId,
          videoUrl: vidUrl,
          title: srcName ?? 'CHAMPION ASCENSION',
          subtitle: srcDef?.isSignature
            ? ev.seat === 0
              ? 'YOUR SIGNATURE SPELL'
              : 'ENEMY SIGNATURE SPELL'
            : ev.type === 'CONQUER'
            ? 'CHAMPION CONQUER!'
            : ev.seat === 0
            ? 'CHAMPION DEPLOYED'
            : 'ENEMY CHAMPION DEPLOYED',
          seat: ev.seat,
          tone: srcDef?.isSignature ? 'violet' : ev.seat === 0 ? 'cyan' : 'crimson',
          durationMs: speed === 'quick' ? 1900 : 2850,
        });
        shake = true;
      }
    }

    // Spells are now showcased directly by the LoR Spell Chain Overlay & 3s Target Tendril Beat,
    // so skip redundant full-screen Spotlight banners for Spell casts / Spell-sourced damage in the same batch.
    const isSpellCardPlay = ev.type === 'CARD_PLAY' && srcDef?.cardType === 'Spell';
    const isSpellOrHidden =
      ev.type === 'HIDDEN_REVEAL' ||
      (ev.type === 'CARD_PLAY' && ev.seat === 1 && !isSpellCardPlay);
    const isMajor =
      ev.type === 'CONQUER' ||
      ev.type === 'HOLD' ||
      ev.type === 'FINAL_POINT_DRAW' ||
      ev.type === 'COMBAT_OPEN' ||
      ev.type === 'HIDDEN_REVEAL' ||
      ev.type === 'SPELL_COUNTER' ||
      ev.type === 'BURN_OUT';
    const isEffectDamage =
      ev.type === 'DAMAGE_UNIT' &&
      Boolean(ev.sourceCardId) &&
      !resolvedSpellCardIds.has(ev.sourceCardId!);

    if (speed !== 'instant' && (isSpellOrHidden || isMajor || isEffectDamage)) {
      let headline = srcName || 'Rift Event';
      let tone: SpotlightBeat['tone'] = ev.seat === 0 ? 'cyan' : 'crimson';
      if (ev.type === 'CONQUER') {
        headline = ev.seat === 0 ? 'BATTLEFIELD CONQUERED!' : 'ENEMY CONQUERED!';
        tone = 'gold';
        shake = true;
      } else if (ev.type === 'HOLD') {
        headline = ev.seat === 0 ? 'BATTLEFIELD HELD!' : 'ENEMY HELD!';
        tone = 'gold';
      } else if (ev.type === 'FINAL_POINT_DRAW') {
        headline = 'FINAL POINT RULE — DREW 1';
        tone = 'violet';
      } else if (ev.type === 'COMBAT_OPEN') {
        headline = 'COMBAT SHOWDOWN!';
        tone = 'crimson';
        shake = true;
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
        if ((ev.amount ?? 0) >= 4) shake = true;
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

    const anchor =
      ev.targetUid
        ? `unit:${ev.targetUid}`
        : ev.battlefieldIndex !== undefined
        ? `bf:${ev.battlefieldIndex}`
        : ev.targetLocation
        ? `loc:${ev.targetLocation}`
        : null;

    // Kinetic Hextech Board FX (beams, slashes, shatter bursts, conquer shockwaves, buff/stun rings!)
    if (anchor && speed !== 'instant') {
      const fxTone: KineticFx['tone'] =
        ev.type === 'CONQUER' || ev.type === 'HOLD' || ev.type === 'UNIT_BUFF'
          ? 'gold'
          : ev.type === 'UNIT_STUN' || ev.type === 'HIDDEN_REVEAL'
          ? 'violet'
          : ev.seat === 0
          ? 'cyan'
          : 'crimson';

      if (ev.type === 'DAMAGE_UNIT' && ev.sourceCardId) {
        kineticFx.push({
          id: `fx-bolt-${ev.id}`,
          kind: 'arcane-bolt',
          seat: ev.seat,
          anchorKey: anchor,
          sourceAnchorKey: ev.sourceUid ? `unit:${ev.sourceUid}` : undefined,
          tone: ev.seat === 0 ? 'cyan' : 'crimson',
          expiresAt: now + 900,
        });
      } else if (ev.type === 'COMBAT_OPEN' || ev.type === 'COMBAT_DAMAGE') {
        kineticFx.push({
          id: `fx-slash-${ev.id}`,
          kind: 'clash-slash',
          seat: ev.seat,
          anchorKey: anchor,
          tone: 'gold',
          expiresAt: now + 950,
        });
      } else if (ev.type === 'CONQUER' || ev.type === 'HOLD') {
        kineticFx.push({
          id: `fx-wave-${ev.id}`,
          kind: 'conquer-wave',
          seat: ev.seat,
          anchorKey: anchor,
          tone: ev.seat === 0 ? 'cyan' : 'crimson',
          expiresAt: now + 1250,
        });
      } else if (ev.type === 'UNIT_KILL') {
        kineticFx.push({
          id: `fx-shatter-${ev.id}`,
          kind: 'unit-shatter',
          seat: ev.seat,
          anchorKey: anchor,
          tone: 'crimson',
          expiresAt: now + 1000,
        });
        shake = true;
      } else if (ev.type === 'UNIT_BUFF') {
        kineticFx.push({
          id: `fx-buff-${ev.id}`,
          kind: 'buff-ring',
          seat: ev.seat,
          anchorKey: anchor,
          tone: 'gold',
          expiresAt: now + 950,
        });
      } else if (ev.type === 'UNIT_STUN') {
        kineticFx.push({
          id: `fx-stun-${ev.id}`,
          kind: 'stun-cage',
          seat: ev.seat,
          anchorKey: anchor,
          tone: 'violet',
          expiresAt: now + 1100,
        });
      } else if (ev.type === 'CARD_PLAY' && srcDef?.cardType === 'Unit') {
        kineticFx.push({
          id: `fx-deploy-${ev.id}`,
          kind: 'deploy-ring',
          seat: ev.seat,
          anchorKey: anchor,
          tone: fxTone,
          expiresAt: now + 850,
        });
      }
    }

    // Floating on-board numbers & stamps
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
        popText = 'DESTROYED!';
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

  return { spotlights, pops, kineticFx, cutIns, shake };
}
