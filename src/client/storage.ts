// Rule 22 Autosave & Persistent Storage (per-game `rf-` prefix on shared github.io origin)
import { CARDS } from '../data/cards.ts';
import type { AiDifficulty, CupState, DeckPreset, GameState, MatchConfig } from '../engine/index.ts';

export const SAVE_KEY = 'rf-save';
export const CUP_KEY = 'rf-cup';
export const DECKS_KEY = 'rf-decks';
export const PREFS_KEY = 'rf-prefs';
export const TUTORIAL_KEY = 'rf-tutorial';
export const SAVE_VERSION = 1;

export interface SavedMatchEnvelope {
  version: number;
  savedAt: string;
  mode: 'duel' | 'cup';
  difficulty: AiDifficulty;
  config: MatchConfig;
  state: GameState;
}

export interface UserPrefs {
  muted: boolean;
  speed: 'full' | 'quick' | 'instant';
}

export interface StorageReadResult<T> {
  value: T | null;
  error: string | null;
}

export function readSave(): StorageReadResult<SavedMatchEnvelope> {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return { value: null, error: null };
    const parsed = JSON.parse(raw) as SavedMatchEnvelope;
    if (!parsed || parsed.version !== SAVE_VERSION || !parsed.state || !parsed.state.players) {
      return { value: null, error: 'Saved match format is incompatible or corrupted.' };
    }
    for (const p of parsed.state.players) {
      for (const c of [...p.hand, ...p.mainDeck, ...p.trash, ...p.banishment]) {
        if (!CARDS[c.cardId]) {
          return { value: null, error: `Saved match references unknown card ${c.cardId}.` };
        }
      }
    }
    if (parsed.state.winner !== null) {
      window.localStorage.removeItem(SAVE_KEY);
      return { value: null, error: null };
    }
    return { value: parsed, error: null };
  } catch {
    return { value: null, error: 'Saved match could not be read (corrupt JSON in browser storage).' };
  }
}

export function writeSave(env: SavedMatchEnvelope): string | null {
  try {
    if (env.state.winner !== null) {
      window.localStorage.removeItem(SAVE_KEY);
      return null;
    }
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(env));
    return null;
  } catch {
    return 'Browser storage refused to save match progress (private mode or quota full).';
  }
}

export function clearSave(): void {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}

export function readCup(): CupState | null {
  try {
    const raw = window.localStorage.getItem(CUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CupState;
    return parsed && parsed.version === 1 && Array.isArray(parsed.rounds) ? parsed : null;
  } catch {
    return null;
  }
}

export function writeCup(cup: CupState | null): void {
  try {
    if (!cup) window.localStorage.removeItem(CUP_KEY);
    else window.localStorage.setItem(CUP_KEY, JSON.stringify(cup));
  } catch {
    // ignore
  }
}

export function readCustomDecks(): DeckPreset[] {
  try {
    const raw = window.localStorage.getItem(DECKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DeckPreset[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeCustomDecks(decks: DeckPreset[]): void {
  try {
    window.localStorage.setItem(DECKS_KEY, JSON.stringify(decks));
  } catch {
    // ignore
  }
}

export function readPrefs(): UserPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { muted: false, speed: 'full' };
    const parsed = JSON.parse(raw) as Partial<UserPrefs>;
    return {
      muted: Boolean(parsed.muted),
      speed: parsed.speed === 'quick' || parsed.speed === 'instant' ? parsed.speed : 'full',
    };
  } catch {
    return { muted: false, speed: 'full' };
  }
}

export function writePrefs(prefs: UserPrefs): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function readTutorialProgress(): string[] {
  try {
    const raw = window.localStorage.getItem(TUTORIAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function markTutorialComplete(lessonId: string): string[] {
  const cur = new Set(readTutorialProgress());
  cur.add(lessonId);
  const arr = [...cur];
  try {
    window.localStorage.setItem(TUTORIAL_KEY, JSON.stringify(arr));
  } catch {
    // ignore
  }
  return arr;
}
