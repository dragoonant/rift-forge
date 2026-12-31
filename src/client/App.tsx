// Rift Forge — Root App Router & Persistent Autosave Controller (KB Rules 22, 24, 32, 38)
import { useCallback, useEffect, useState } from 'react';
import { audio } from '../audio/audio.ts';
import { DECK_BY_ID, DECKS } from '../data/decks.ts';
import { apply, createGame, recordCupResult } from '../engine/index.ts';
import type { Action, AiDifficulty, CupState, DeckPreset, GameState } from '../engine/types.ts';
import { TUTORIAL_LESSONS, type TutorialLesson } from '../tutorial/lessons.ts';
import { BattleArena } from './BattleArena.tsx';
import { CardAnatomyLesson } from './CardAnatomyLesson.tsx';
import type { ZoomRequest } from './CardFace.tsx';
import { CardZoom } from './CardZoom.tsx';
import { CoinFlipModal } from './CoinFlipModal.tsx';
import { CupBracket } from './CupBracket.tsx';
import { DeckBuilder } from './DeckBuilder.tsx';
import { DeckPicker } from './DeckPicker.tsx';
import { HowToPlayModal } from './HowToPlayModal.tsx';
import {
  clearSave,
  markTutorialComplete,
  readCup,
  readCustomDecks,
  readPrefs,
  readSave,
  readTutorialProgress,
  SAVE_VERSION,
  writeCup,
  writeCustomDecks,
  writePrefs,
  writeSave,
  type SavedMatchEnvelope,
} from './storage.ts';
import { TitleScreen } from './TitleScreen.tsx';
import { TutorialDojo } from './TutorialDojo.tsx';

type Screen = 'title' | 'picker' | 'battle' | 'dojo' | 'primer' | 'cup' | 'builder';

export function App() {
  const [screen, setScreen] = useState<Screen>('title');
  const [prefs, setPrefs] = useState(() => readPrefs());
  const [customDecks, setCustomDecks] = useState<DeckPreset[]>(() => readCustomDecks());
  const [cup, setCup] = useState<CupState | null>(() => readCup());
  const [tutCompleted, setTutCompleted] = useState<string[]>(() => readTutorialProgress());
  const [activeLesson, setActiveLesson] = useState<TutorialLesson | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [zoomReq, setZoomReq] = useState<ZoomRequest | null>(null);

  const initialSave = readSave();
  const [savedMatch, setSavedMatch] = useState<SavedMatchEnvelope | null>(initialSave.value);
  const [saveError, setSaveError] = useState<string | null>(initialSave.error);

  const [matchMode, setMatchMode] = useState<'duel' | 'cup'>('duel');
  const [difficulty, setDifficulty] = useState<AiDifficulty>('normal');
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [autoPlay, setAutoPlay] = useState(false);
  const [pendingCoinFlip, setPendingCoinFlip] = useState<{
    p0: DeckPreset;
    p1: DeckPreset;
    diff: AiDifficulty;
    mode: 'duel' | 'cup';
    seed: number;
    playerWonFlip: boolean;
    aiChosenFirstSeat: 0 | 1;
  } | null>(null);

  // Sync audio mute pref
  useEffect(() => {
    audio.setMuted(prefs.muted);
    writePrefs(prefs);
  }, [prefs]);

  // Title & Runeterra Map Room music on non-battle screens
  useEffect(() => {
    if (screen === 'picker' || screen === 'builder' || screen === 'cup' || screen === 'dojo') {
      audio.playMusic('picker');
    } else if (screen !== 'battle') {
      audio.playMusic('title');
    }
  }, [screen]);

  // Rule 24 document-level fallback preventing mobile long-press text selection / context menu
  useEffect(() => {
    const isEditable = (t: EventTarget | null) =>
      t instanceof HTMLElement &&
      (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    const onSelect = (e: Event) => {
      if (!isEditable(e.target)) e.preventDefault();
    };
    const onCtx = (e: Event) => {
      if (!isEditable(e.target)) e.preventDefault();
    };
    let orientTimer: number | null = null;
    const onOrientationChange = () => {
      setZoomReq(null);
      window.scrollTo(0, 0);
      if (orientTimer !== null) window.clearTimeout(orientTimer);
      orientTimer = window.setTimeout(() => {
        window.scrollTo(0, 0);
        orientTimer = null;
      }, 140);
    };
    document.addEventListener('selectstart', onSelect);
    document.addEventListener('contextmenu', onCtx);
    window.addEventListener('orientationchange', onOrientationChange);
    return () => {
      document.removeEventListener('selectstart', onSelect);
      document.removeEventListener('contextmenu', onCtx);
      window.removeEventListener('orientationchange', onOrientationChange);
      if (orientTimer !== null) window.clearTimeout(orientTimer);
    };
  }, []);

  // Support Playwright URL flags `?auto&fast&p0=...&p1=...` for automated multi-deck E2E sweeps
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has('auto')) {
      const p0Id = params.get('p0') || DECKS[0].id;
      const p1Id = params.get('p1') || DECKS[1].id;
      const seed = Number(params.get('seed') || 4242);
      if (params.has('fast')) setPrefs((p) => ({ ...p, speed: 'instant' }));
      setAutoPlay(true);
      setActiveLesson(null);
      setGameState(createGame({ seed, p0DeckId: p0Id, p1DeckId: p1Id }));
      setScreen('battle');
    }
  }, []);

  // Commit match creation after Coin Flip (or directly on rematch) & autosave immediately (Rule 22)
  const commitStartMatch = useCallback(
    (
      p0: DeckPreset,
      p1: DeckPreset,
      diff: AiDifficulty,
      mode: 'duel' | 'cup' = 'duel',
      seed?: number,
      firstPlayer?: 0 | 1
    ) => {
      const isP0Custom = !DECK_BY_ID[p0.id];
      const isP1Custom = !DECK_BY_ID[p1.id];
      const config = {
        seed: seed ?? ((Date.now() ^ 0x5a5a5a) >>> 0),
        p0DeckId: p0.id,
        p1DeckId: p1.id,
        ...(firstPlayer !== undefined ? { firstPlayer } : {}),
        ...(isP0Custom ? { p0Custom: p0 } : {}),
        ...(isP1Custom ? { p1Custom: p1 } : {}),
      };
      const st = createGame(config);
      setPendingCoinFlip(null);
      setAutoPlay(false);
      setActiveLesson(null);
      setMatchMode(mode);
      setDifficulty(diff);
      setGameState(st);
      const env: SavedMatchEnvelope = {
        version: SAVE_VERSION,
        savedAt: new Date().toISOString(),
        mode,
        difficulty: diff,
        config,
        state: st,
      };
      const err = writeSave(env);
      setSaveError(err);
      setSavedMatch(err ? null : env);
      setScreen('battle');
    },
    []
  );

  // Open Hextech Coin Flip before starting a fresh Duel / Cup match
  const startMatch = useCallback(
    (p0: DeckPreset, p1: DeckPreset, diff: AiDifficulty, mode: 'duel' | 'cup' = 'duel', seed?: number) => {
      const s = seed ?? ((Date.now() ^ 0x5a5a5a) >>> 0);
      const playerWonFlip = ((s >>> 3) & 1) === 0;
      const aiChosenFirstSeat: 0 | 1 = 1; // AI prefers going first when it wins the flip
      setPendingCoinFlip({ p0, p1, diff, mode, seed: s, playerWonFlip, aiChosenFirstSeat });
    },
    []
  );

  // Dispatch action + Rule 22 autosave (tutorial matches NEVER overwrite rf-save!)
  const handleDispatch = useCallback(
    (action: Action) => {
      setGameState((prev) => {
        if (!prev) return prev;
        const next = apply(prev, action);
        if (!activeLesson && !autoPlay) {
          if (next.winner !== null) {
            clearSave();
            setSavedMatch(null);
            if (matchMode === 'cup' && cup) {
              const updatedCup = recordCupResult(cup, next.winner);
              setCup(updatedCup);
              writeCup(updatedCup);
            }
          } else {
            const env: SavedMatchEnvelope = {
              version: SAVE_VERSION,
              savedAt: new Date().toISOString(),
              mode: matchMode,
              difficulty,
              config: next.meta,
              state: next,
            };
            const err = writeSave(env);
            if (err) setSaveError(err);
            else setSavedMatch(env);
          }
        }
        return next;
      });
    },
    [activeLesson, autoPlay, matchMode, cup, difficulty]
  );

  const launchLesson = useCallback((lesson: TutorialLesson) => {
    setZoomReq(null);
    setActiveLesson(lesson);
    if (lesson.kind === 'primer') {
      setScreen('primer');
    } else if (lesson.buildState) {
      setAutoPlay(false);
      setGameState(lesson.buildState());
      setScreen('battle');
    }
  }, []);

  const handleLessonComplete = useCallback((lessonId: string) => {
    setTutCompleted(markTutorialComplete(lessonId));
  }, []);

  return (
    <div className="rf-app-shell">
      {screen === 'title' && (
        <TitleScreen
          savedMatch={savedMatch}
          saveError={saveError}
          tutorialDoneCount={tutCompleted.length}
          tutorialTotalCount={TUTORIAL_LESSONS.length}
          muted={prefs.muted}
          onToggleMute={() => setPrefs((p) => ({ ...p, muted: !p.muted }))}
          onContinue={() => {
            if (!savedMatch) return;
            setActiveLesson(null);
            setAutoPlay(false);
            setMatchMode(savedMatch.mode);
            setDifficulty(savedMatch.difficulty);
            setGameState(savedMatch.state);
            setScreen('battle');
          }}
          onDiscardSave={() => {
            clearSave();
            setSavedMatch(null);
            setSaveError(null);
          }}
          onQuickDuel={() => setScreen('picker')}
          onOpenDojo={() => setScreen('dojo')}
          onOpenCup={() => setScreen('cup')}
          onOpenBuilder={() => setScreen('builder')}
          onOpenHelp={() => setShowHelp(true)}
          onInspect={setZoomReq}
        />
      )}

      {screen === 'picker' && (
        <DeckPicker
          customDecks={customDecks}
          initialP0Id={DECKS[0].id}
          initialP1Id={DECKS[2].id}
          initialDifficulty={difficulty}
          onStart={(p0, p1, diff) => startMatch(p0, p1, diff, 'duel')}
          onBack={() => setScreen('title')}
          onInspect={setZoomReq}
        />
      )}

      {screen === 'dojo' && (
        <TutorialDojo
          completedIds={tutCompleted}
          onSelectLesson={launchLesson}
          onBack={() => setScreen('title')}
        />
      )}

      {screen === 'primer' && (
        <CardAnatomyLesson
          onComplete={() => {
            handleLessonComplete(TUTORIAL_LESSONS[0].id);
            launchLesson(TUTORIAL_LESSONS[1]);
          }}
          onBack={() => setScreen('dojo')}
          onInspect={setZoomReq}
        />
      )}

      {screen === 'cup' && (
        <CupBracket
          cup={cup}
          customDecks={customDecks}
          onStartCup={(newCup) => {
            setCup(newCup);
            writeCup(newCup);
          }}
          onPlayRound={(curCup) => {
            const round = curCup.rounds[curCup.currentRound];
            if (!round) return;
            const p0 = curCup.playerCustom ?? DECK_BY_ID[curCup.playerDeckId] ?? DECKS[0];
            const p1 = DECK_BY_ID[round.opponentDeckId] ?? DECKS[1];
            startMatch(p0, p1, round.difficulty, 'cup', round.seed);
          }}
          onResetCup={() => {
            setCup(null);
            writeCup(null);
          }}
          onBack={() => setScreen('title')}
          onInspect={setZoomReq}
        />
      )}

      {screen === 'builder' && (
        <DeckBuilder
          customDecks={customDecks}
          onSaveDecks={(next) => {
            setCustomDecks(next);
            writeCustomDecks(next);
          }}
          onBack={() => setScreen('title')}
          onInspect={setZoomReq}
        />
      )}

      {screen === 'battle' && gameState && (
        <BattleArena
          state={gameState}
          difficulty={difficulty}
          speed={prefs.speed}
          autoPlay={autoPlay}
          muted={prefs.muted}
          tutorialLesson={activeLesson}
          onDispatch={handleDispatch}
          onToggleMute={() => setPrefs((p) => ({ ...p, muted: !p.muted }))}
          onChangeSpeed={(speed) => setPrefs((p) => ({ ...p, speed }))}
          onExit={() => {
            setZoomReq(null);
            if (activeLesson) setScreen('dojo');
            else if (matchMode === 'cup') setScreen('cup');
            else setScreen('title');
          }}
          onRematch={() => {
            const p0 = gameState.meta.p0Custom ?? DECK_BY_ID[gameState.meta.p0DeckId] ?? DECKS[0];
            const p1 = gameState.meta.p1Custom ?? DECK_BY_ID[gameState.meta.p1DeckId] ?? DECKS[1];
            startMatch(p0, p1, difficulty, matchMode);
          }}
          onReplayLesson={activeLesson ? () => launchLesson(activeLesson) : undefined}
          onKeepPlayingLesson={
            activeLesson
              ? () => {
                  setActiveLesson(null);
                }
              : undefined
          }
          onNextLesson={
            activeLesson
              ? () => {
                  const idx = TUTORIAL_LESSONS.findIndex((l) => l.id === activeLesson.id);
                  const nxt = TUTORIAL_LESSONS[idx + 1];
                  if (nxt) launchLesson(nxt);
                  else setScreen('dojo');
                }
              : undefined
          }
          onTutorialComplete={handleLessonComplete}
          onInspect={setZoomReq}
        />
      )}

      {showHelp && <HowToPlayModal onClose={() => setShowHelp(false)} />}

      {pendingCoinFlip && (
        <CoinFlipModal
          playerWonFlip={pendingCoinFlip.playerWonFlip}
          aiChosenFirstSeat={pendingCoinFlip.aiChosenFirstSeat}
          playerDeckName={pendingCoinFlip.p0.name}
          oppDeckName={pendingCoinFlip.p1.name}
          onChooseFirstSeat={(firstSeat) =>
            commitStartMatch(
              pendingCoinFlip.p0,
              pendingCoinFlip.p1,
              pendingCoinFlip.diff,
              pendingCoinFlip.mode,
              pendingCoinFlip.seed,
              firstSeat
            )
          }
        />
      )}
      <CardZoom req={zoomReq} onDismiss={() => setZoomReq(null)} />
    </div>
  );
}
