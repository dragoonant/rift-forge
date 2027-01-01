// Arcane Hextech Runesmith Arena — Main Battle Screen (KB Rules 8, 21–24, 28–36, 38–40)
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { requestAiAction } from '../ai/index.ts';
import { audio, domainToBattleTrack, logEventToSfx, MUSIC_LABELS, type MusicTrackId } from '../audio/audio.ts';
import { CARDS } from '../data/cards.ts';
import {
  activeSeat,
  bfLoc,
  canHideAtBattlefield,
  legalActions,
  previewCombat,
  queryCardCost,
  queryUnitMight,
  totalAvailableEnergy,
  totalAvailablePower,
  unitsAt,
  validStandardMoveDestinations,
  whyNotPlayCard,
} from '../engine/index.ts';
import type {
  Action,
  AiDifficulty,
  BoardUnit,
  CombatForecast,
  GameState,
  LocationId,
  Seat,
} from '../engine/types.ts';
import type { TutorialLesson } from '../tutorial/lessons.ts';
import { cardArtUrl, PLAYMAT_URL } from './artManifest.ts';
import {
  type FloatPop,
  type HeroCutIn,
  type KineticFx,
  planBeatsFromLog,
  type SpotlightBeat,
} from './battleBeats.ts';
import { BattleFxLayer } from './BattleFxLayer.tsx';
import { BattlefieldRuleTicker } from './BattlefieldRuleTicker.tsx';
import { BattlefieldUnitRow, type UnitStackGroup } from './BattlefieldUnitRow.tsx';
import { ArenaBackdrop, HexcoreConduit, PileStack } from './BoardParts.tsx';
import { CardBack } from './CardBack.tsx';
import { CardFace, formatXpBadge, isXpCardDef, type ZoomRequest } from './CardFace.tsx';
import type { ArrowLine } from './CombatArrows.tsx';
import { CombatForecastModal } from './CombatForecastModal.tsx';
import { DomainIcon } from './DomainIcon.tsx';
import { LogMessage } from './LogMessage.tsx';
import { MatchEndFinale } from './MatchEndFinale.tsx';
import { type ChainDisplayItem, SpellChainOverlay } from './SpellChainOverlay.tsx';

interface BattleArenaProps {
  state: GameState;
  difficulty: AiDifficulty;
  speed: 'full' | 'quick' | 'instant';
  autoPlay?: boolean;
  muted: boolean;
  tutorialLesson?: TutorialLesson | null;
  onDispatch: (action: Action) => void;
  onToggleMute: () => void;
  onChangeSpeed: (s: 'full' | 'quick' | 'instant') => void;
  onExit: () => void;
  onRematch: () => void;
  onNextLesson?: () => void;
  onReplayLesson?: () => void;
  onKeepPlayingLesson?: () => void;
  onTutorialComplete?: (lessonId: string) => void;
  onInspect: (req: ZoomRequest | null) => void;
}

type PileView = {
  title: string;
  subtitle: string;
  cardIds: string[];
  isMyTrash?: boolean;
};

const TURN_PHASES = [
  { id: 'AWAKEN', label: 'Awaken', short: 'AWK' },
  { id: 'BEGINNING', label: 'Begin', short: 'BEG' },
  { id: 'CHANNEL', label: 'Channel', short: 'CHN' },
  { id: 'DRAW', label: 'Draw', short: 'DRW' },
  { id: 'MAIN', label: 'Main', short: 'MAIN' },
  { id: 'SHOWDOWN', label: 'Showdown', short: 'SHW' },
  { id: 'ENDING', label: 'End', short: 'END' },
] as const;

export function BattleArena({
  state,
  difficulty,
  speed,
  autoPlay = false,
  muted,
  tutorialLesson = null,
  onDispatch,
  onToggleMute,
  onChangeSpeed,
  onExit,
  onRematch,
  onNextLesson,
  onReplayLesson,
  onKeepPlayingLesson,
  onTutorialComplete,
  onInspect,
}: BattleArenaProps) {
  const [logOpen, setLogOpen] = useState(false);
  const [pileView, setPileView] = useState<PileView | null>(null);
  const [inspectBf, setInspectBf] = useState<0 | 1 | null>(null);
  const [bfOverflow, setBfOverflow] = useState<[[boolean, boolean], [boolean, boolean]]>([
    [false, false],
    [false, false],
  ]);
  const bfOverflowHandlers = useMemo(() => {
    const mk = (bfIdx: 0 | 1, sideIdx: 0 | 1) => (ov: boolean) =>
      setBfOverflow((prev) => {
        if (prev[bfIdx][sideIdx] === ov) return prev;
        const next: [[boolean, boolean], [boolean, boolean]] = [
          [prev[0][0], prev[0][1]],
          [prev[1][0], prev[1][1]],
        ];
        next[bfIdx][sideIdx] = ov;
        return next;
      });
    return [
      [mk(0, 0), mk(0, 1)],
      [mk(1, 0), mk(1, 1)],
    ] as const;
  }, []);
  const [toast, setToast] = useState<string | null>(null);
  const [hideChoiceModal, setHideChoiceModal] = useState(false);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [selectedSquad, setSelectedSquad] = useState<string[]>([]);
  const [playmatFailed, setPlaymatFailed] = useState(false);
  const [pendingForecast, setPendingForecast] = useState<{
    forecast: CombatForecast;
    action: Action;
    bfCardId: string;
  } | null>(null);
  const [acceleratePrompt, setAcceleratePrompt] = useState<{
    sourceZone: 'hand' | 'champion';
    cardUid: string;
    cardId: string;
    location: LocationId;
  } | null>(null);
  const [repeatPrompt, setRepeatPrompt] = useState<{
    sourceZone: 'hand' | 'champion';
    cardUid: string;
    cardId: string;
  } | null>(null);
  const [equipPromptGearUid, setEquipPromptGearUid] = useState<string | null>(null);

  // Drag state (Rule 31: drag-to-play only from hand, plus drag-to-move for units!)
  const [dragCard, setDragCard] = useState<{
    kind: 'card' | 'unit';
    sourceZone?: 'hand' | 'champion';
    uid: string;
    cardId: string;
    x: number;
    y: number;
    originX: number;
    originY: number;
  } | null>(null);
  const suppressClickUntilRef = useRef(0);

  // FX Queue & Beat Playback (Rule 34 & 40)
  const lastLogIdRef = useRef(state.log.length > 0 ? state.log[state.log.length - 1].id : 0);
  const [cutInQueue, setCutInQueue] = useState<HeroCutIn[]>([]);
  const [spotQueue, setSpotQueue] = useState<SpotlightBeat[]>([]);
  const [pops, setPops] = useState<FloatPop[]>([]);
  const [kineticFx, setKineticFx] = useState<KineticFx[]>([]);
  const [recapPills, setRecapPills] = useState<SpotlightBeat[]>([]);
  const [arenaShake, setArenaShake] = useState(false);

  // LoR-style 3-second click-to-skip Spell Chain Beat for uncontested spells
  const [chainBeat, setChainBeat] = useState<{ items: ChainDisplayItem[]; key: number; durationMs: number } | null>(null);
  const chainBeatTimerRef = useRef<number | null>(null);
  const chainBeatMetaRef = useRef<{ key: number; startedAt: number; remainingMs: number; paused: boolean } | null>(null);
  const hadLiveLockedChainRef = useRef(false);

  const dismissChainBeat = useCallback(() => {
    if (chainBeatTimerRef.current !== null) {
      window.clearTimeout(chainBeatTimerRef.current);
      chainBeatTimerRef.current = null;
    }
    chainBeatMetaRef.current = null;
    setChainBeat(null);
  }, []);

  const handleChainBeatHoldChange = useCallback((holding: boolean) => {
    const meta = chainBeatMetaRef.current;
    if (!meta) return;
    if (holding) {
      if (meta.paused) return;
      if (chainBeatTimerRef.current !== null) {
        window.clearTimeout(chainBeatTimerRef.current);
        chainBeatTimerRef.current = null;
      }
      const elapsed = Date.now() - meta.startedAt;
      meta.remainingMs = Math.max(450, meta.remainingMs - elapsed);
      meta.paused = true;
    } else {
      if (!meta.paused) return;
      meta.paused = false;
      meta.startedAt = Date.now();
      const beatKey = meta.key;
      chainBeatTimerRef.current = window.setTimeout(() => {
        chainBeatTimerRef.current = null;
        chainBeatMetaRef.current = null;
        setChainBeat((cur) => (cur && cur.key === beatKey ? null : cur));
      }, meta.remainingMs);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (chainBeatTimerRef.current !== null) {
        window.clearTimeout(chainBeatTimerRef.current);
      }
    };
  }, []);

  // Track whether a live Chain with locked targets is currently on screen
  useEffect(() => {
    if (state.chain.length > 0) {
      if (state.chain.some((c) => !c.awaitingTargets)) {
        hadLiveLockedChainRef.current = true;
      }
      dismissChainBeat();
    }
  }, [state.chain, dismissChainBeat]);

  // Turn-transition banner (announces Enemy Turn Ended -> Your Turn & vice versa)
  const latestLogRef = useRef(state.log);
  latestLogRef.current = state.log;
  const turnBannerTimerRef = useRef<number | null>(null);
  const prevTurnRef = useRef<{ turn: number; turnPlayer: Seat; phase: GameState['phase'] }>({
    turn: state.turn,
    turnPlayer: state.turnPlayer,
    phase: state.phase,
  });
  const [turnBanner, setTurnBanner] = useState<{
    id: number;
    seat: Seat;
    turn: number;
    tag: string;
    headline: string;
    subline: string;
    quick: boolean;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (turnBannerTimerRef.current !== null) {
        window.clearTimeout(turnBannerTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const prev = prevTurnRef.current;
    if (state.phase === 'MULLIGAN') {
      prevTurnRef.current = { turn: state.turn, turnPlayer: state.turnPlayer, phase: state.phase };
      return;
    }
    const isTransition =
      state.winner === null &&
      state.phase === 'MAIN' &&
      (prev.phase === 'MULLIGAN' || prev.turn !== state.turn || prev.turnPlayer !== state.turnPlayer);
    if (!isTransition) return;

    prevTurnRef.current = { turn: state.turn, turnPlayer: state.turnPlayer, phase: state.phase };
    if (autoPlay || speed === 'instant') return;

    const holdPoints = latestLogRef.current.filter(
      (e) => e.turn === state.turn && e.type === 'HOLD' && e.seat === state.turnPlayer
    ).length;
    const holdNote =
      holdPoints > 0
        ? state.turnPlayer === 0
          ? `+${holdPoints} Hold Point${holdPoints > 1 ? 's' : ''} Scored • `
          : `Foe Scored +${holdPoints} Hold Point${holdPoints > 1 ? 's' : ''} • `
        : '';

    const isQuick = speed === 'quick';
    const banner =
      state.turnPlayer === 0
        ? {
            id: Date.now(),
            seat: 0 as Seat,
            turn: state.turn,
            tag: prev.phase === 'MULLIGAN' ? 'MATCH START' : 'ENEMY TURN ENDED',
            headline: `YOUR TURN — TURN ${state.turn}`,
            subline: `${holdNote}Awaken → Channel → Draw → Main Phase`,
            quick: isQuick,
          }
        : {
            id: Date.now(),
            seat: 1 as Seat,
            turn: state.turn,
            tag: prev.phase === 'MULLIGAN' ? 'MATCH START' : 'YOUR TURN ENDED',
            headline: `OPPONENT'S TURN — TURN ${state.turn}`,
            subline: `${holdNote}Opponent Channeling Runes & Acting`,
            quick: isQuick,
          };

    if (turnBannerTimerRef.current !== null) {
      window.clearTimeout(turnBannerTimerRef.current);
    }
    setTurnBanner(banner);
    const dur = isQuick ? 1050 : 1650;
    turnBannerTimerRef.current = window.setTimeout(() => {
      turnBannerTimerRef.current = null;
      setTurnBanner((cur) => (cur && cur.id === banner.id ? null : cur));
    }, dur);
  }, [state.turn, state.turnPlayer, state.phase, state.winner, speed, autoPlay]);

  // Tutorial step tracking (Rule 38)
  const [tutDoneNotified, setTutDoneNotified] = useState(false);
  const activeTutStep = tutorialLesson?.steps?.[0] ?? null;
  const tutCompleted = Boolean(activeTutStep && activeTutStep.done(state));

  useEffect(() => {
    if (tutCompleted && tutorialLesson && !tutDoneNotified) {
      setTutDoneNotified(true);
      onTutorialComplete?.(tutorialLesson.id);
    }
  }, [tutCompleted, tutorialLesson, tutDoneNotified, onTutorialComplete]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Reset transient UI whenever choice or turn changes
  useEffect(() => {
    setPickedIds([]);
    setHideChoiceModal(false);
    setSelectedSquad([]);
    setEquipPromptGearUid(null);
    setRepeatPrompt(null);
    suppressClickUntilRef.current = 0;
    onInspect(null);
  }, [state.pendingChoice?.id, state.turn, onInspect]);

  // Sweeper for expired floating pops & kinetic FX
  useEffect(() => {
    const iv = window.setInterval(() => {
      const now = Date.now();
      setPops((prev) => (prev.some((p) => p.expiresAt <= now) ? prev.filter((p) => p.expiresAt > now) : prev));
      setKineticFx((prev) => (prev.some((k) => k.expiresAt <= now) ? prev.filter((k) => k.expiresAt > now) : prev));
    }, 300);
    return () => window.clearInterval(iv);
  }, []);

  // Process newly appended engine log events into Beats, Kinetic FX, Hero Cut-Ins & SFX
  useEffect(() => {
    const newEvents = state.log.filter((e) => e.id > lastLogIdRef.current);
    if (newEvents.length === 0) return;
    lastLogIdRef.current = newEvents[newEvents.length - 1].id;

    // Play deduplicated SFX
    const playedSfx = new Set<string>();
    for (const ev of newEvents) {
      const sfx = logEventToSfx(ev);
      if (sfx && !playedSfx.has(sfx)) {
        playedSfx.add(sfx);
        audio.playSfx(sfx);
      }
    }

    const effSpeed = autoPlay ? 'instant' : speed;
    const { spotlights, pops: newPops, kineticFx: newFx, cutIns, shake } = planBeatsFromLog(newEvents, effSpeed, Date.now());
    if (cutIns.length > 0) {
      setCutInQueue((prev) => [...prev, ...cutIns]);
    }
    if (spotlights.length > 0) {
      setSpotQueue((prev) => [...prev, ...spotlights]);
      setRecapPills((prev) => [...prev, ...spotlights].slice(-4));
    }
    if (newPops.length > 0) {
      setPops((prev) => [...prev, ...newPops].slice(-12));
    }
    if (newFx.length > 0) {
      setKineticFx((prev) => [...prev, ...newFx].slice(-10));
    }
    if (shake && effSpeed !== 'instant') {
      setArenaShake(true);
      window.setTimeout(() => setArenaShake(false), 380);
    }

    // Trigger 3-second click-to-skip Spell Chain Beat when uncontested spell(s) resolve immediately
    if (state.chain.length === 0) {
      const resolvedSpells = newEvents.filter(
        (ev) => (ev.type === 'SPELL_RESOLVE' || ev.type === 'SPELL_COUNTER') && Boolean(ev.sourceCardId)
      );
      if (effSpeed !== 'instant' && resolvedSpells.length > 0 && !hadLiveLockedChainRef.current) {
        const beatItems: ChainDisplayItem[] = resolvedSpells.map((ev) => ({
          uid: ev.sourceUid ?? `beat-${ev.id}`,
          cardId: ev.sourceCardId!,
          label: CARDS[ev.sourceCardId!]?.fullName ?? 'Spell',
          controller: ev.seat,
          targetUids: ev.targetUids ?? (ev.targetUid ? [ev.targetUid] : []),
          targetChainUid: ev.targetChainUid,
          targetLocations: ev.targetLocations ?? (ev.targetLocation ? [ev.targetLocation] : undefined),
          targetBattlefield: ev.battlefieldIndex,
          countered: ev.type === 'SPELL_COUNTER',
        }));
        const dur = effSpeed === 'quick' ? 1800 : 3000;
        if (chainBeatTimerRef.current !== null) {
          window.clearTimeout(chainBeatTimerRef.current);
        }
        const key = Date.now();
        chainBeatMetaRef.current = { key, startedAt: key, remainingMs: dur, paused: false };
        setChainBeat({ items: beatItems, key, durationMs: dur });
        chainBeatTimerRef.current = window.setTimeout(() => {
          chainBeatTimerRef.current = null;
          chainBeatMetaRef.current = null;
          setChainBeat((cur) => (cur && cur.key === key ? null : cur));
        }, dur);
      }
      hadLiveLockedChainRef.current = false;
    }
  }, [state.log, state.chain.length, speed, autoPlay]);

  // Regional Runeterra battle music + climax escalation + manual track switcher
  const [manualTrack, setManualTrack] = useState<MusicTrackId | null>(null);
  const [trackLabel, setTrackLabel] = useState<string>(() => audio.getCurrentTrackLabel());

  useEffect(() => {
    return audio.subscribe(() => {
      setTrackLabel(audio.getCurrentTrackLabel());
    });
  }, []);

  // Reset manual track override when starting a brand-new match seed
  useEffect(() => {
    setManualTrack(null);
  }, [state.meta.seed]);

  useEffect(() => {
    if (state.winner === 0) {
      audio.playMusic('victory');
    } else if (state.winner === 1) {
      audio.playMusic('defeat');
    } else if (manualTrack) {
      audio.playMusic(manualTrack);
    } else {
      const maxPts = Math.max(state.players[0].points, state.players[1].points);
      if (maxPts >= state.victoryScore - 2) {
        audio.playMusic(Math.abs(state.meta.seed) % 2 === 0 ? 'tense-showdown' : 'tense');
      } else {
        const myDom = CARDS[state.players[0].legendCardId]?.domains[0] ?? 'Mind';
        const foeDom = CARDS[state.players[1].legendCardId]?.domains[0] ?? 'Fury';
        const regionDom = Math.abs(state.meta.seed) % 2 === 0 ? myDom : foeDom;
        audio.playMusic(domainToBattleTrack(regionDom));
      }
    }
  }, [state.winner, state.players, state.victoryScore, state.meta.seed, manualTrack]);

  // Keyboard shortcuts (`L` toggles Log Drawer, `Escape` cancels drag/zoom/modals)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'l' || e.key === 'L') {
        if (document.activeElement?.tagName !== 'INPUT') {
          setLogOpen((o) => !o);
        }
      } else if (e.key === 'Escape') {
        dismissChainBeat();
        setDragCard(null);
        setSelectedSquad([]);
        setPileView(null);
        setAcceleratePrompt(null);
        onInspect(null);
      } else if ((e.key === ' ' || e.key === 'Enter') && chainBeat) {
        e.preventDefault();
        dismissChainBeat();
      }
    };
    const onBlur = () => {
      setDragCard(null);
      onInspect(null);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('blur', onBlur);
    };
  }, [onInspect, chainBeat, dismissChainBeat]);

  const activeCutIn = cutInQueue[0] ?? null;
  const advanceCutIn = useCallback(() => {
    setCutInQueue((prev) => prev.slice(1));
  }, []);
  const activeSpotlight = spotQueue[0] ?? null;
  const visibleSpotlight = state.chain.length > 0 || chainBeat ? null : activeSpotlight;
  const advanceSpotlight = useCallback(() => {
    setSpotQueue((prev) => prev.slice(1));
  }, []);
  const skipAllSpotlights = useCallback(() => {
    setSpotQueue([]);
    setCutInQueue([]);
  }, []);

  // Switching to Instant speed or Auto-Play immediately clears any queued visual beats
  useEffect(() => {
    if (speed === 'instant' || autoPlay) {
      setSpotQueue([]);
      setCutInQueue([]);
      dismissChainBeat();
    }
  }, [speed, autoPlay, dismissChainBeat]);

  // Safe dispatch gate (enforces Tutorial Dojo coach filter if active)
  const safeDispatch = useCallback(
    (action: Action) => {
      if (activeTutStep && !tutCompleted && !activeTutStep.allow(action, state)) {
        showToast(activeTutStep.nudge);
        return;
      }
      dismissChainBeat();
      onInspect(null);
      onDispatch(action);
    },
    [activeTutStep, tutCompleted, state, showToast, dismissChainBeat, onInspect, onDispatch]
  );

  // Legal actions for current state
  const acts = useMemo(() => legalActions(state), [state]);
  const seatNow = activeSeat(state);
  const isHumanTurn = !autoPlay && seatNow === 0 && state.winner === null;

  // Web Worker AI turn driver (pauses while cut-ins, spell beats & visible spotlights display so player reads every enemy move!)
  const aiBusyRef = useRef(false);
  useEffect(() => {
    if (state.winner !== null) return;
    if (!autoPlay && (visibleSpotlight || activeCutIn || chainBeat)) return;
    const needAi = autoPlay ? true : seatNow === 1;
    if (!needAi) return;
    if (aiBusyRef.current) return;

    // Tutorial scenario opponent simply passes Showdowns/turns cleanly
    if (tutorialLesson && !tutCompleted && seatNow === 1) {
      const t = window.setTimeout(() => {
        const pass = acts.find((a) => a.type === 'PASS_PRIORITY' || a.type === 'END_TURN');
        if (pass) onDispatch(pass);
        else if (acts[0]) onDispatch(acts[0]);
      }, 360);
      return () => window.clearTimeout(t);
    }

    let cancelled = false;
    aiBusyRef.current = true;
    const delay = autoPlay ? 15 : speed === 'instant' ? 120 : speed === 'quick' ? 320 : 520;
    const timer = window.setTimeout(() => {
      void requestAiAction(state, seatNow, difficulty).then((act) => {
        if (cancelled) return;
        aiBusyRef.current = false;
        onDispatch(act);
      });
    }, delay);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      aiBusyRef.current = false;
    };
  }, [state, seatNow, difficulty, autoPlay, speed, visibleSpotlight, activeCutIn, chainBeat, tutorialLesson, tutCompleted, acts, onDispatch]);

  // Helper: check playable hand / champion / hidden / trash Flow cards
  const playableCardUids = useMemo(() => {
    const s = new Set<string>();
    if (!isHumanTurn) return s;
    for (const a of acts) {
      if (a.type === 'PLAY_CARD' && a.sourceZone !== 'trash') s.add(a.cardUid);
    }
    return s;
  }, [acts, isHumanTurn]);

  const playableTrashFlowUids = useMemo(() => {
    const s = new Set<string>();
    if (!isHumanTurn) return s;
    for (const a of acts) {
      if (a.type === 'PLAY_CARD' && a.sourceZone === 'trash') s.add(a.cardUid);
    }
    return s;
  }, [acts, isHumanTurn]);

  const hideableCardUids = useMemo(() => {
    const map = new Map<string, (0 | 1)[]>();
    if (!isHumanTurn) return map;
    for (const a of acts) {
      if (a.type === 'HIDE_CARD') {
        const arr = map.get(a.cardUid) ?? [];
        arr.push(a.battlefieldIndex);
        map.set(a.cardUid, arr);
      }
    }
    return map;
  }, [acts, isHumanTurn]);

  // Option A direct on-board targeting check (Gundam Forge M10 standard!):
  // When all options of a SELECT_TARGET / assign_damage_order choice are units currently on the board
  // OR spells currently on the Chain (for counterspells), skip covering the board with a modal!
  const onBoardChoice = useMemo(() => {
    const ch = state.pendingChoice;
    if (!ch || ch.seat !== 0) return null;
    if (ch.kind !== 'select_target' && ch.kind !== 'assign_damage_order') return null;
    if (ch.options.length === 0) return null;
    const allOnBoard = ch.options.every((o) => o.zone === 'board' && o.uid && state.units.some((u) => u.uid === o.uid));
    const allOnChain = ch.options.every((o) => o.zone === 'chain' && o.uid && state.chain.some((c) => c.uid === o.uid));
    return allOnBoard || allOnChain ? ch : null;
  }, [state.pendingChoice, state.units, state.chain]);

  const selectableChainUids = useMemo(() => {
    const s = new Set<string>();
    if (!onBoardChoice) return s;
    for (const o of onBoardChoice.options) {
      if (o.zone === 'chain' && o.uid) s.add(o.uid);
    }
    return s;
  }, [onBoardChoice]);

  const liveChainItems: ChainDisplayItem[] = useMemo(
    () =>
      state.chain.map((ci) => ({
        uid: ci.uid,
        cardId: ci.sourceCardId,
        label: ci.label,
        controller: ci.controller,
        targetUids:
          ci.awaitingTargets && onBoardChoice && selectableChainUids.size === 0 && pickedIds.length > 0
            ? pickedIds
            : ci.targetUids,
        targetChainUid:
          ci.awaitingTargets && onBoardChoice && selectableChainUids.size > 0 && pickedIds[0]
            ? pickedIds[0]
            : ci.targetChainUid,
        targetLocations: ci.targetLocations,
        targetBattlefield: ci.targetBattlefield,
        countered: ci.countered,
        awaitingTargets: ci.awaitingTargets,
      })),
    [state.chain, onBoardChoice, selectableChainUids, pickedIds]
  );

  const handleOnBoardPick = (uid: string) => {
    if (!onBoardChoice) return;
    if (!onBoardChoice.options.some((o) => o.id === uid)) return;
    if (onBoardChoice.max === 1) {
      if (pickedIds[0] === uid) {
        // Option A: 2nd click on same unit immediately commits!
        safeDispatch({ type: 'CHOOSE', choiceId: onBoardChoice.id, selectedIds: [uid] });
      } else {
        setPickedIds([uid]);
      }
    } else {
      setPickedIds((prev) =>
        prev.includes(uid) ? prev.filter((x) => x !== uid) : prev.length < onBoardChoice.max ? [...prev, uid] : prev
      );
    }
  };

  // Commit moving unit(s) to a destination (opens Combat Forecast Modal if destination has enemy units!)
  const initiateMove = useCallback(
    (unitUids: string[], destination: LocationId) => {
      const moving = unitUids
        .map((id) => state.units.find((u) => u.uid === id))
        .filter((x): x is BoardUnit => Boolean(x));
      if (moving.length === 0) return;
      const act: Action = { type: 'MOVE_UNITS', unitUids, destination };
      if (destination === 'bf-0' || destination === 'bf-1') {
        const bfIdx: 0 | 1 = destination === 'bf-0' ? 0 : 1;
        const foes = unitsAt(state, destination, 1);
        if (foes.length > 0) {
          const fc = previewCombat(state, moving, bfIdx);
          setPendingForecast({ forecast: fc, action: act, bfCardId: state.battlefields[bfIdx].cardId });
          setSelectedSquad([]);
          return;
        }
      }
      setSelectedSquad([]);
      safeDispatch(act);
    },
    [state, safeDispatch]
  );

  // Resolve dropping a dragged Hand / Champion card onto a drop target element
  const finishCardDrop = useCallback(
    (sourceZone: 'hand' | 'champion', cardUid: string, cardId: string, clientX: number, clientY: number) => {
      const els = document.elementsFromPoint(clientX, clientY);
      // Dropped back onto hand -> cancel cleanly!
      if (els.some((e) => e.closest('.rf-hand-dock'))) return;

      const hiddenSlotEl = els.find((e) => e.hasAttribute('data-drop-hidden'));
      if (hiddenSlotEl) {
        const bfIdx = Number(hiddenSlotEl.getAttribute('data-drop-hidden')) as 0 | 1;
        if (hideableCardUids.get(cardUid)?.includes(bfIdx)) {
          safeDispatch({ type: 'HIDE_CARD', sourceZone, cardUid, battlefieldIndex: bfIdx });
          return;
        }
      }

      const def = CARDS[cardId];
      if (!playableCardUids.has(cardUid)) {
        showToast(whyNotPlayCard(state, 0, cardId) || 'Cannot play this card right now.');
        return;
      }

      const locEl = els.find((e) => e.hasAttribute('data-drop-loc'));
      const dropLoc = (locEl?.getAttribute('data-drop-loc') as LocationId | null) ?? null;

      if (def.cardType === 'Unit') {
        const legalPlayLocs = acts
          .filter((a): a is Extract<Action, { type: 'PLAY_CARD' }> => a.type === 'PLAY_CARD' && a.cardUid === cardUid)
          .map((a) => a.location)
          .filter((x): x is LocationId => Boolean(x));
        const chosenLoc = dropLoc && legalPlayLocs.includes(dropLoc) ? dropLoc : legalPlayLocs[0] ?? 'base-0';

        // Check if Accelerate is legally affordable -> offer crisp choice!
        const hasAcc = acts.some((a) => a.type === 'PLAY_CARD' && a.cardUid === cardUid && a.accelerate === true);
        if (hasAcc) {
          setAcceleratePrompt({ sourceZone, cardUid, cardId, location: chosenLoc });
          return;
        }
        safeDispatch({ type: 'PLAY_CARD', sourceZone, cardUid, location: chosenLoc, accelerate: false });
        return;
      }

      // Spells & Gear play when dropped anywhere on the arena
      if (els.some((e) => e.closest('.rf-arena-stage'))) {
        const hasRepeat = acts.some((a) => a.type === 'PLAY_CARD' && a.cardUid === cardUid && a.repeat === true);
        const hasNormal = acts.some((a) => a.type === 'PLAY_CARD' && a.cardUid === cardUid && !a.repeat);
        if (hasRepeat && hasNormal) {
          setRepeatPrompt({ sourceZone, cardUid, cardId });
          return;
        }
        const freeBuffCast = acts.some((a) => a.type === 'PLAY_CARD' && a.cardUid === cardUid && a.extraCost === true);
        const normalCast = acts.some((a) => a.type === 'PLAY_CARD' && a.cardUid === cardUid && !a.extraCost);
        safeDispatch({
          type: 'PLAY_CARD',
          sourceZone,
          cardUid,
          extraCost: !normalCast && freeBuffCast,
          repeat: hasRepeat && !hasNormal,
        });
      }
    },
    [acts, hideableCardUids, playableCardUids, safeDispatch, showToast, state]
  );

  // Synchronous pointerdown drag initiation (Rule 31: 6px mouse / 10px touch threshold)
  const startCardDrag = (
    e: React.PointerEvent,
    sourceZone: 'hand' | 'champion',
    cardUid: string,
    cardId: string
  ) => {
    if (!isHumanTurn || e.button === 2) return;
    const isMouse = e.pointerType === 'mouse';
    const threshold = isMouse ? 6 : 10;
    const startX = e.clientX;
    const startY = e.clientY;
    let dragging = false;

    const onMove = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
      if (!dragging && dist >= threshold) {
        dragging = true;
        onInspect(null);
      }
      if (dragging) {
        setDragCard({ kind: 'card', sourceZone, uid: cardUid, cardId, x: ev.clientX, y: ev.clientY, originX: startX, originY: startY });
      }
    };
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      if (dragging) {
        suppressClickUntilRef.current = Date.now() + 260;
        setDragCard(null);
        finishCardDrop(sourceZone, cardUid, cardId, ev.clientX, ev.clientY);
      }
    };
    const onCancel = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      setDragCard(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  };

  // Drag directly from a ready friendly Unit onto a Battlefield or Base!
  const startUnitDrag = (
    e: React.PointerEvent,
    unit: BoardUnit,
    opts?: { deferHorizontalScroll?: boolean; groupUids?: string[] }
  ) => {
    if (!isHumanTurn || unit.controller !== 0 || unit.exhausted || onBoardChoice || e.button === 2) return;
    const dests = validStandardMoveDestinations(state, unit);
    if (dests.length === 0) return;
    const threshold = e.pointerType === 'mouse' ? 6 : 10;
    const startX = e.clientX;
    const startY = e.clientY;
    let dragging = false;

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      const dist = Math.hypot(dx, dy);
      // On touch inside a scrollable Battlefield row, let horizontal swipes scroll the row smoothly!
      if (!dragging && opts?.deferHorizontalScroll && e.pointerType !== 'mouse' && dist >= threshold) {
        if (Math.abs(dx) > Math.abs(dy) * 1.25) {
          onCancel();
          return;
        }
      }
      if (!dragging && dist >= threshold) {
        dragging = true;
        onInspect(null);
      }
      if (dragging) {
        setDragCard({ kind: 'unit', uid: unit.uid, cardId: unit.cardId, x: ev.clientX, y: ev.clientY, originX: startX, originY: startY });
      }
    };
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      if (dragging) {
        suppressClickUntilRef.current = Date.now() + 260;
        setDragCard(null);
        const els = document.elementsFromPoint(ev.clientX, ev.clientY);
        const locEl = els.find((el) => el.hasAttribute('data-drop-loc'));
        const dest = locEl?.getAttribute('data-drop-loc') as LocationId | null;
        if (dest && dests.includes(dest)) {
          const baseUids = opts?.groupUids && opts.groupUids.length > 0 ? opts.groupUids : [unit.uid];
          const squad = selectedSquad.includes(unit.uid)
            ? selectedSquad.filter((id) => {
                const u = state.units.find((x) => x.uid === id);
                return u && validStandardMoveDestinations(state, u).includes(dest);
              })
            : baseUids;
          initiateMove(squad.length > 0 ? squad : [unit.uid], dest);
        }
      }
    };
    const onCancel = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      setDragCard(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
  };

  // Dragging arrow line for visual feedback
  const dragArrow: ArrowLine | null =
    dragCard && dragCard.kind === 'unit'
      ? { id: 'drag-unit-arrow', x1: dragCard.originX, y1: dragCard.originY, x2: dragCard.x, y2: dragCard.y, tone: 'gold' }
      : null;

  const p0 = state.players[0];
  const p1 = state.players[1];
  const p0Energy = totalAvailableEnergy(state, 0);
  const p1Energy = totalAvailableEnergy(state, 1);
  const canEndTurn = isHumanTurn && acts.some((a) => a.type === 'END_TURN');
  const canPassPriority = isHumanTurn && acts.some((a) => a.type === 'PASS_PRIORITY');
  const canActivateLegend = isHumanTurn && acts.some((a) => a.type === 'ACTIVATE_LEGEND');
  const canEmpowerLegend = isHumanTurn && acts.some((a) => a.type === 'EMPOWER_LEGEND');
  const canUseLegend = canActivateLegend || canEmpowerLegend;

  const renderVictorySpire = (seat: Seat, pts: number) => (
    <div className={`rf-spire rf-spire-${seat}`} data-testid={`victory-spire-${seat}`}>
      <div className="rf-spire-label">{seat === 0 ? 'YOU' : 'FOE'}</div>
      <div className="rf-spire-num">
        {pts}
        <span>/{state.victoryScore}</span>
      </div>
      <div className="rf-spire-pips">
        {Array.from({ length: state.victoryScore }).map((_, i) => (
          <span key={i} className={`rf-spire-pip ${i < pts ? 'rf-pip-lit' : ''}`} />
        ))}
      </div>
    </div>
  );

  const renderUnitOnBoard = (
    u: BoardUnit,
    opts?: { stackGroup?: UnitStackGroup; overlapPx?: number; isScrollable?: boolean; inModal?: boolean }
  ) => {
    const groupUids = opts?.stackGroup ? opts.stackGroup.units.map((x) => x.uid) : [u.uid];
    const stackCount = groupUids.length;
    const might = queryUnitMight(state, u);
    const isPickable = Boolean(onBoardChoice && onBoardChoice.options.some((o) => o.id === u.uid));
    const isPicked = pickedIds.includes(u.uid);
    const isSquadSel = groupUids.some((id) => selectedSquad.includes(id));
    const canMove = isHumanTurn && u.controller === 0 && !u.exhausted && !onBoardChoice && !equipPromptGearUid && validStandardMoveDestinations(state, u).length > 0;
    const canAct = isHumanTurn && u.controller === 0 && !equipPromptGearUid && acts.some((a) => a.type === 'ACTIVATE_UNIT' && a.unitUid === u.uid);
    const canEmpower = isHumanTurn && u.controller === 0 && !equipPromptGearUid && acts.some((a) => a.type === 'EMPOWER_UNIT' && a.unitUid === u.uid);
    const canEquipTarget = Boolean(
      equipPromptGearUid &&
      u.controller === 0 &&
      acts.some((a) => a.type === 'EQUIP_GEAR' && a.gearUid === equipPromptGearUid && a.unitUid === u.uid)
    );
    const attachedGear = state.players[u.controller].gear.filter((g) => g.attachedToUnitUid === u.uid);
    const equipBonus = attachedGear.reduce((sum, g) => sum + (CARDS[g.cardId]?.might ?? 0), 0);

    return (
      <div
        key={opts?.stackGroup ? opts.stackGroup.key : u.uid}
        className={[
          'rf-board-unit-slot',
          isPickable || canEquipTarget ? 'rf-unit-pickable' : '',
          isSquadSel ? 'rf-unit-slot-selected' : '',
          canMove ? 'rf-unit-ready-march' : '',
          opts?.overlapPx ? 'rf-unit-fanned' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        style={opts?.overlapPx ? { marginLeft: -opts.overlapPx } : undefined}
        data-fx-anchor={`unit:${u.uid}`}
      >
        <CardFace
          cardId={u.cardId}
          unit={u}
          liveMight={might}
          ownerXp={state.players[u.controller].xp ?? 0}
          compact={!opts?.inModal}
          playable={canMove || canAct || canEquipTarget}
          className={canMove || canAct || canEquipTarget ? 'rf-unit-playable-card' : ''}
          selected={isSquadSel || isPicked}
          targetable={isPickable || canEquipTarget}
          dimmed={Boolean((onBoardChoice && !isPickable) || (equipPromptGearUid && !canEquipTarget))}
          countBadge={stackCount > 1 ? stackCount : undefined}
          onInspect={onInspect}
          onPointerDown={
            opts?.inModal
              ? undefined
              : (e) => startUnitDrag(e, u, { deferHorizontalScroll: opts?.isScrollable, groupUids })
          }
          onClick={(e) => {
            e.stopPropagation();
            if (equipPromptGearUid) {
              if (canEquipTarget) {
                const gearUid = equipPromptGearUid;
                setEquipPromptGearUid(null);
                safeDispatch({ type: 'EQUIP_GEAR', gearUid, unitUid: u.uid });
              }
              return;
            }
            if (onBoardChoice) {
              handleOnBoardPick(u.uid);
              return;
            }
            if (Date.now() < suppressClickUntilRef.current) return;
            if (canMove) {
              setSelectedSquad((prev) => {
                const allSel = groupUids.every((id) => prev.includes(id));
                return allSel ? prev.filter((x) => !groupUids.includes(x)) : Array.from(new Set([...prev, ...groupUids]));
              });
            } else if (canAct) {
              safeDispatch({ type: 'ACTIVATE_UNIT', unitUid: u.uid });
            }
          }}
        />
        {attachedGear.length > 0 && (
          <span className="rf-unit-equip-badge" data-testid="unit-equip-badge">
            ⚔ {equipBonus > 0 ? `+${equipBonus}` : attachedGear.length}
          </span>
        )}
        {(canAct || canEmpower) && !onBoardChoice && !equipPromptGearUid && (
          <div className="rf-unit-act-stack">
            {canAct && (
              <button
                type="button"
                className="rf-unit-act-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  safeDispatch({ type: 'ACTIVATE_UNIT', unitUid: u.uid });
                }}
              >
                Ability
              </button>
            )}
            {canEmpower && (
              <button
                type="button"
                className="rf-unit-act-btn rf-gear-equip-btn"
                data-testid={`unit-empower-${u.uid}`}
                onClick={(e) => {
                  e.stopPropagation();
                  safeDispatch({ type: 'EMPOWER_UNIT', unitUid: u.uid });
                }}
              >
                Empower
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  const modalChoice = state.pendingChoice && state.pendingChoice.seat === 0 && !onBoardChoice && !hideChoiceModal ? state.pendingChoice : null;

  const p0Domain = CARDS[p0.legendCardId]?.domains[0] ?? 'Mind';
  const p1Domain = CARDS[p1.legendCardId]?.domains[0] ?? 'Fury';
  const isShowdownActive = Boolean(state.showdown || state.chain.length > 0);
  const activePhaseId = state.phase === 'MULLIGAN' ? 'MULLIGAN' : isShowdownActive ? 'SHOWDOWN' : state.phase;
  const canPlayChamp = Boolean(p0.championZone && playableCardUids.has(p0.championZone.uid));
  const isChampUnplayableOnMyTurn = Boolean(isHumanTurn && p0.championZone && !canPlayChamp);

  const deployChosenChampion = () => {
    if (!p0.championZone) return;
    if (canPlayChamp) {
      const hasAcc = acts.some(
        (a) => a.type === 'PLAY_CARD' && a.cardUid === p0.championZone!.uid && a.accelerate === true
      );
      if (hasAcc) {
        setAcceleratePrompt({
          sourceZone: 'champion',
          cardUid: p0.championZone.uid,
          cardId: p0.championZone.cardId,
          location: 'base-0',
        });
      } else {
        safeDispatch({
          type: 'PLAY_CARD',
          sourceZone: 'champion',
          cardUid: p0.championZone.uid,
          location: 'base-0',
        });
      }
    } else {
      showToast(whyNotPlayCard(state, 0, p0.championZone.cardId) || 'Drag Chosen Champion to deploy.');
    }
  };

  return (
    <div className={`rf-battle-root ${arenaShake ? 'rf-arena-shake' : ''}`} data-testid="battle-arena">
      {/* Piltover Hextech Steamworks Living Backdrop: Playmat <img> + Pulsing Hexcore + Turning Gears + Steam + Sparks */}
      <ArenaBackdrop
        playmatUrl={PLAYMAT_URL}
        playmatFailed={playmatFailed}
        onPlaymatError={() => setPlaymatFailed(true)}
        myDomain={p0Domain}
        foeDomain={p1Domain}
        myLegendId={p0.legendCardId}
        foeLegendId={p1.legendCardId}
        isShowdown={Boolean(state.showdown)}
      />

      {/* Top HUD Bar */}
      <header className="rf-battle-topbar">
        <div className="rf-top-left">
          <button type="button" className="rf-btn rf-btn-ghost rf-btn-xs" onClick={onExit}>
            Menu
          </button>
          <div className="rf-phase-track-wrap" data-testid="turn-phase-pill">
            <span
              className={`rf-turn-owner-chip ${state.turnPlayer === 0 ? 'is-you' : 'is-foe'} ${
                state.phase === 'MULLIGAN' ? 'is-mulligan' : ''
              }`}
              data-testid="turn-owner-badge"
            >
              T{state.turn} •{' '}
              {state.phase === 'MULLIGAN' ? 'MULLIGAN' : state.turnPlayer === 0 ? 'YOUR TURN' : 'FOE TURN'}
            </span>
            {state.phase !== 'MULLIGAN' && (
              <div className="rf-phase-track" data-testid="phase-track" role="status" aria-label="Turn Phases">
                {TURN_PHASES.map((ph) => {
                  const isActive = activePhaseId === ph.id;
                  return (
                    <span
                      key={ph.id}
                      data-phase={ph.id}
                      className={[
                        'rf-phase-step',
                        isActive ? 'is-active' : '',
                        isActive && ph.id === 'SHOWDOWN' ? 'is-showdown' : '',
                        isActive && state.turnPlayer === 1 && ph.id !== 'SHOWDOWN' ? 'is-foe' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      <span className="rf-phase-step-full">{ph.label}</span>
                      <span className="rf-phase-step-short">{ph.short}</span>
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Opponent Countable Card Backs (Rule 30) */}
        <div className="rf-foe-hand" data-testid="foe-hand">
          <span className="rf-foe-hand-label">FOE HAND ({p1.hand.length})</span>
          <div className="rf-foe-backs">
            {p1.hand.slice(0, 10).map((c) => (
              <div key={c.uid} className="rf-foe-back-mini">
                <CardBack variant="main" />
              </div>
            ))}
          </div>
        </div>

        <div className="rf-top-right">
          <div className="rf-speed-group">
            {(['full', 'quick', 'instant'] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                className={`rf-btn-mini ${speed === sp ? 'rf-speed-active' : ''}`}
                onClick={() => onChangeSpeed(sp)}
              >
                {sp[0].toUpperCase() + sp.slice(1)}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="rf-btn rf-btn-ghost rf-btn-xs rf-music-btn"
            data-testid="btn-next-track"
            onClick={() => {
              const next = audio.cycleBattleMusic();
              setManualTrack(next);
              showToast(`Now Playing: ${MUSIC_LABELS[next]}`);
            }}
          >
            <span className="rf-music-glyph" aria-hidden="true">♪</span>
            <span className="rf-music-label">{trackLabel}</span>
          </button>
          <button type="button" className="rf-btn rf-btn-ghost rf-btn-xs" onClick={onToggleMute}>
            {muted ? 'Muted' : 'SFX'}
          </button>
          <button type="button" className="rf-btn rf-btn-ghost rf-btn-xs" onClick={() => setLogOpen((o) => !o)} data-testid="btn-toggle-log">
            Log ({state.log.length})
          </button>
        </div>
      </header>

      {/* Tutorial Dojo Coach Strip (Rule 38) */}
      {tutorialLesson && activeTutStep && (
        <div className={`rf-coach-bar ${tutCompleted ? 'rf-coach-done' : ''}`} data-testid="dojo-coach-bar">
          <div className="rf-coach-copy">
            <strong>
              Lesson {tutorialLesson.number}: {tutCompleted ? 'Complete!' : activeTutStep.title}
            </strong>
            <span>{tutCompleted ? 'Great work — you mastered this Riftbound mechanic!' : activeTutStep.coach}</span>
          </div>
          {tutCompleted && (
            <div className="rf-coach-actions">
              {onReplayLesson && (
                <button type="button" className="rf-btn rf-btn-ghost rf-btn-xs" onClick={onReplayLesson}>
                  Replay
                </button>
              )}
              {onKeepPlayingLesson && (
                <button type="button" className="rf-btn rf-btn-secondary rf-btn-xs" onClick={onKeepPlayingLesson}>
                  Keep Playing
                </button>
              )}
              {onNextLesson && (
                <button type="button" className="rf-btn rf-btn-gold rf-btn-xs" onClick={onNextLesson} data-testid="dojo-next-lesson">
                  Next Lesson →
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Main 3-Column Arena Grid */}
      <main className="rf-arena-stage">
        {/* LEFT RAIL: Victory Spires & Legends / Champion Zones */}
        <aside className="rf-rail rf-rail-left">
          {renderVictorySpire(1, p1.points)}

          <div className="rf-legend-pair rf-foe-legends">
            <div className="rf-zone-mini-card" data-testid="legend-zone-1">
              <div className="rf-zone-tag">FOE LEGEND</div>
              <CardFace
                cardId={p1.legendCardId}
                compact
                exhausted={p1.legendExhausted}
                ownerXp={isXpCardDef(CARDS[p1.legendCardId]) || (p1.xp ?? 0) > 0 ? (p1.xp ?? 0) : undefined}
                className={p1.legendEmpowered ? 'rf-legend-is-empowered' : ''}
                onInspect={onInspect}
              />
              {(p1.legendEmpowered || isXpCardDef(CARDS[p1.legendCardId]) || (p1.xp ?? 0) > 0) && (
                <div className="rf-legend-action-pills">
                  {p1.legendEmpowered && (
                    <span className="rf-legend-empowered-tag" data-testid="legend-empowered-pill-1">
                      ★ EMP
                    </span>
                  )}
                  {(isXpCardDef(CARDS[p1.legendCardId]) || (p1.xp ?? 0) > 0) && (() => {
                    const badge = formatXpBadge(p1.legendCardId, p1.xp ?? 0);
                    return (
                      <span
                        className={`rf-legend-xp-tag ${badge.maxed ? 'is-ready' : ''}`}
                        data-testid="legend-xp-pill-1"
                      >
                        ✦ {badge.label}
                      </span>
                    );
                  })()}
                </div>
              )}
            </div>
            <div className="rf-zone-mini-card">
              <div className="rf-zone-tag">CHAMP ZONE</div>
              {p1.championZone ? (
                <CardFace cardId={p1.championZone.cardId} compact onInspect={onInspect} />
              ) : (
                <div className="rf-empty-mini">Deployed</div>
              )}
            </div>
          </div>

          <div className="rf-rail-divider" />

          <div className="rf-legend-pair rf-my-legends">
            <div
              className={`rf-zone-mini-card ${canUseLegend ? 'rf-legend-ready-slot' : ''}`}
              data-testid="legend-zone-0"
              onClick={() => {
                if (canActivateLegend) safeDispatch({ type: 'ACTIVATE_LEGEND' });
                else if (canEmpowerLegend) safeDispatch({ type: 'EMPOWER_LEGEND' });
              }}
            >
              <div className="rf-zone-tag">YOUR LEGEND</div>
              <CardFace
                cardId={p0.legendCardId}
                compact
                exhausted={p0.legendExhausted}
                ownerXp={isXpCardDef(CARDS[p0.legendCardId]) || (p0.xp ?? 0) > 0 ? (p0.xp ?? 0) : undefined}
                playable={canUseLegend}
                className={[
                  canUseLegend ? 'rf-legend-ability-ready' : '',
                  p0.legendEmpowered ? 'rf-legend-is-empowered' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onInspect={onInspect}
              />
              {(p0.legendEmpowered || canActivateLegend || canEmpowerLegend || isXpCardDef(CARDS[p0.legendCardId]) || (p0.xp ?? 0) > 0) && (
                <div className="rf-legend-action-pills">
                  {p0.legendEmpowered && (
                    <span className="rf-legend-empowered-tag" data-testid="legend-empowered-pill-0">
                      ★ EMP
                    </span>
                  )}
                  {(isXpCardDef(CARDS[p0.legendCardId]) || (p0.xp ?? 0) > 0) && (() => {
                    const badge = formatXpBadge(p0.legendCardId, p0.xp ?? 0);
                    return (
                      <span
                        className={`rf-legend-xp-tag ${badge.maxed ? 'is-ready' : ''}`}
                        data-testid="legend-xp-pill-0"
                      >
                        ✦ {badge.label}
                      </span>
                    );
                  })()}
                  {canActivateLegend && (
                    <button
                      type="button"
                      className="rf-legend-ready-pill"
                      data-testid="legend-ready-badge"
                      onClick={(e) => {
                        e.stopPropagation();
                        safeDispatch({ type: 'ACTIVATE_LEGEND' });
                      }}
                    >
                      READY
                    </button>
                  )}
                  {canEmpowerLegend && (
                    <button
                      type="button"
                      className="rf-legend-empower-pill"
                      data-testid="legend-empower-badge"
                      onClick={(e) => {
                        e.stopPropagation();
                        safeDispatch({ type: 'EMPOWER_LEGEND' });
                      }}
                    >
                      EMPOWER
                    </button>
                  )}
                </div>
              )}
            </div>

            <div
              className={`rf-zone-mini-card ${canPlayChamp ? 'rf-champ-ready-slot' : ''}`}
              data-testid="champion-zone-0"
            >
              <div className="rf-zone-tag">CHAMP ZONE</div>
              {p0.championZone ? (
                <>
                  <CardFace
                    cardId={p0.championZone.cardId}
                    compact
                    playable={canPlayChamp}
                    className={
                      canPlayChamp
                        ? 'rf-champ-playable-card'
                        : isChampUnplayableOnMyTurn
                          ? 'rf-card-unplayable-turn'
                          : ''
                    }
                    onInspect={onInspect}
                    onPointerDown={(e) => startCardDrag(e, 'champion', p0.championZone!.uid, p0.championZone!.cardId)}
                    onClick={() => {
                      if (Date.now() < suppressClickUntilRef.current || !p0.championZone) return;
                      deployChosenChampion();
                    }}
                  />
                  {canPlayChamp && (
                    <button
                      type="button"
                      className="rf-champ-ready-pill"
                      data-testid="champion-ready-badge"
                      onClick={(e) => {
                        e.stopPropagation();
                        deployChosenChampion();
                      }}
                    >
                      DEPLOY
                    </button>
                  )}
                </>
              ) : (
                <div className="rf-empty-mini">Deployed</div>
              )}
            </div>
          </div>

          {renderVictorySpire(0, p0.points)}
        </aside>

        {/* CENTER COLUMN: Foe Base → Twin Battlefields → Your Base */}
        <section className="rf-board-center">
          {/* OPPONENT BASE */}
          <div className="rf-base-row rf-foe-base" data-fx-anchor="loc:base-1">
            <div className="rf-base-header">
              <span className="rf-zone-label">OPPONENT BASE</span>
              <span className="rf-res-summary">
                ⚡ {p1Energy} Energy • Runes {p1.runes.length} (Deck {p1.runeDeck.length})
                {(isXpCardDef(CARDS[p1.legendCardId]) || (p1.xp ?? 0) > 0) && ` • ✦ ${p1.xp ?? 0} XP`}
              </span>
            </div>
            <div className="rf-base-contents">
              <div className="rf-runes-strip">
                {p1.runes.map((r) => (
                  <div key={r.uid} className={`rf-rune-chip ${r.exhausted ? 'rf-rune-ex' : ''}`}>
                    <DomainIcon domain={r.domain} size={14} />
                  </div>
                ))}
              </div>
              <div className="rf-units-row">
                {p1.gear.map((g) => (
                  <div key={g.uid} className="rf-gear-slot">
                    <CardFace cardId={g.cardId} compact exhausted={g.exhausted} onInspect={onInspect} />
                  </div>
                ))}
                {unitsAt(state, 'base-1', 1).map((u) => renderUnitOnBoard(u))}
              </div>
            </div>
          </div>

          {/* TWIN CENTRAL BATTLEFIELD SANCTUMS */}
          <div className="rf-battlefields-row">
            {state.battlefields.map((bf) => {
              const loc = bfLoc(bf.index);
              const def = CARDS[bf.cardId];
              const foeUnits = unitsAt(state, loc, 1);
              const myUnits = unitsAt(state, loc, 0);
              const isShowdownHere = state.showdown?.battlefieldIndex === bf.index;
              const ctrlClass =
                bf.controller === 0 ? 'rf-bf-mine' : bf.controller === 1 ? 'rf-bf-foe' : 'rf-bf-neutral';
              const squadCanMoveHere =
                selectedSquad.length > 0 &&
                selectedSquad.some((id) => {
                  const u = state.units.find((x) => x.uid === id);
                  return u && validStandardMoveDestinations(state, u).includes(loc);
                });
              const canHideHere = isHumanTurn && canHideAtBattlefield(state, 0, bf.index);
              const myHiddenReady = bf.hiddenCards.filter((h) => h.controller === 0 && state.turn > h.hiddenOnTurn);
              const hasBothSides = foeUnits.length > 0 && myUnits.length > 0;
              const totalUnitsHere = foeUnits.length + myUnits.length;
              const foeMightSum = foeUnits.reduce((s, u) => s + queryUnitMight(state, u), 0);
              const myMightSum = myUnits.reduce((s, u) => s + queryUnitMight(state, u), 0);
              const showExpandBtn = totalUnitsHere >= 4 || bfOverflow[bf.index][0] || bfOverflow[bf.index][1];
              const hideEmptyTrap = hasBothSides && bf.hiddenCards.length === 0 && !canHideHere;
              const draggingHideableHere = Boolean(
                dragCard &&
                dragCard.kind === 'card' &&
                hideableCardUids.get(dragCard.uid)?.includes(bf.index)
              );
              const draggingPlayableHere = Boolean(
                dragCard &&
                dragCard.kind === 'card' &&
                playableCardUids.has(dragCard.uid) &&
                (CARDS[dragCard.cardId]?.cardType !== 'Unit' ||
                  acts.some((a) => a.type === 'PLAY_CARD' && a.cardUid === dragCard.uid && a.location === loc))
              );
              const dragCardType = dragCard?.kind === 'card' ? CARDS[dragCard.cardId]?.cardType : undefined;
              const hideCostLabel = p0.freeHideThisTurn
                ? 'Free'
                : p0.legendCardId === 'ogn-263-298'
                  ? '1 Energy or 1 Power'
                  : '1 Power';

              return (
                <div
                  key={bf.index}
                  className={[
                    'rf-bf-sanctum',
                    ctrlClass,
                    isShowdownHere ? 'rf-bf-showdown' : '',
                    squadCanMoveHere ? 'rf-bf-drop-ready' : '',
                    hasBothSides ? 'rf-bf-both-sides' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  data-drop-loc={loc}
                  data-fx-anchor={`bf:${bf.index}`}
                  data-testid={`battlefield-${bf.index}`}
                  onClick={() => {
                    if (squadCanMoveHere) {
                      const valid = selectedSquad.filter((id) => {
                        const u = state.units.find((x) => x.uid === id);
                        return u && validStandardMoveDestinations(state, u).includes(loc);
                      });
                      initiateMove(valid, loc);
                    }
                  }}
                >
                  {/* Living Battlefield 2K Arcane Gouache Artwork + Controller Aura & Brass Corner Filigree */}
                  <div className="rf-bf-art-backdrop" aria-hidden="true">
                    {cardArtUrl(bf.cardId) && (
                      <img
                        className="rf-bf-art-img"
                        src={cardArtUrl(bf.cardId)!}
                        alt=""
                        draggable={false}
                      />
                    )}
                    <div className="rf-bf-art-scrim" />
                    <div className="rf-bf-aura-glow" />
                    <span className="rf-bf-corner c-tl" />
                    <span className="rf-bf-corner c-tr" />
                    <span className="rf-bf-corner c-bl" />
                    <span className="rf-bf-corner c-br" />
                  </div>

                  <div className="rf-bf-head">
                    <div
                      className="rf-bf-title-wrap"
                      onPointerEnter={(e) => {
                        if (e.pointerType === 'mouse') {
                          onInspect({
                            cardId: bf.cardId,
                            rect: e.currentTarget.getBoundingClientRect(),
                            pointerX: e.clientX,
                            pointerY: e.clientY,
                          });
                        }
                      }}
                      onPointerLeave={(e) => {
                        if (e.pointerType === 'mouse') onInspect(null);
                      }}
                    >
                      <span className="rf-bf-num">BF {bf.index === 0 ? 'I' : 'II'}</span>
                      <strong>{def?.fullName}</strong>
                    </div>
                    <div className="rf-bf-status-badges">
                      {showExpandBtn && (
                        <button
                          type="button"
                          className="rf-bf-expand-btn"
                          data-testid={`bf-expand-${bf.index}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setInspectBf(bf.index);
                          }}
                        >
                          All ({totalUnitsHere})
                        </button>
                      )}
                      {isShowdownHere && (
                        <span className="rf-sd-badge">{state.showdown?.isCombat ? 'COMBAT' : 'SHOWDOWN'}</span>
                      )}
                      <span className="rf-ctrl-badge">
                        {bf.controller === 0 ? 'YOURS' : bf.controller === 1 ? 'FOE' : 'OPEN'}
                      </span>
                    </div>
                  </div>
                  {!hasBothSides && def?.rulesText && (
                    <BattlefieldRuleTicker text={def.rulesText} testId={`bf-rule-${bf.index}`} />
                  )}

                  {/* Split-Half Battlefield Drop Overlay when dragging a Hidden card: Left = Deploy/Play, Right = Purple Hide Facedown */}
                  {draggingHideableHere && (
                    <div className="rf-bf-hidden-split-overlay" data-testid={`bf-hidden-split-${bf.index}`}>
                      <div
                        className={`rf-bf-split-half is-deploy ${draggingPlayableHere ? 'is-ready' : 'is-dim'}`}
                        data-drop-loc={loc}
                        data-testid={`bf-split-deploy-${bf.index}`}
                      >
                        <span className="rf-bf-split-icon" aria-hidden="true">⚡</span>
                        <strong>
                          {draggingPlayableHere
                            ? dragCardType === 'Unit'
                              ? 'DEPLOY HERE'
                              : 'PLAY FACE-UP'
                            : 'CANNOT DEPLOY'}
                        </strong>
                        <small>{draggingPlayableHere ? 'Regular play' : 'Need more Energy'}</small>
                      </div>
                      <div
                        className="rf-bf-split-half is-hide"
                        data-drop-hidden={bf.index}
                        data-testid={`bf-split-hide-${bf.index}`}
                      >
                        <span className="rf-bf-split-icon" aria-hidden="true">✦</span>
                        <strong>HIDE FACEDOWN</strong>
                        <small>{hideCostLabel}</small>
                      </div>
                    </div>
                  )}

                  {/* Hidden Facedown Trap Slot (auto-collapses when empty during active 2-sided combat for extra unit room!) */}
                  {!hideEmptyTrap && (
                    <div
                      className={`rf-bf-hidden-strip ${canHideHere ? 'rf-hidden-accept' : ''}`}
                      data-drop-hidden={bf.index}
                      data-testid={`hidden-slot-${bf.index}`}
                    >
                      {bf.hiddenCards.length === 0 ? (
                        <span className="rf-hidden-empty">{canHideHere ? 'Drop Hidden Card Here' : 'Facedown Slot'}</span>
                      ) : (
                        bf.hiddenCards.map((h) => {
                          const canReveal = isHumanTurn && h.controller === 0 && myHiddenReady.some((x) => x.uid === h.uid);
                          return (
                            <button
                              key={h.uid}
                              type="button"
                              className={`rf-hidden-chip ${canReveal ? 'rf-hidden-ready' : ''}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (canReveal) {
                                  safeDispatch({
                                    type: 'PLAY_CARD',
                                    sourceZone: 'hidden',
                                    cardUid: h.uid,
                                    battlefieldIndex: bf.index,
                                    location: loc,
                                  });
                                }
                              }}
                              onPointerEnter={(e) => {
                                if (e.pointerType === 'mouse' && h.controller === 0 && h.cardId !== 'HIDDEN') {
                                  onInspect({
                                    cardId: h.cardId,
                                    rect: e.currentTarget.getBoundingClientRect(),
                                    pointerX: e.clientX,
                                    pointerY: e.clientY,
                                  });
                                }
                              }}
                              onPointerLeave={(e) => {
                                if (e.pointerType === 'mouse') onInspect(null);
                              }}
                            >
                              ✦ {h.controller === 0 ? (canReveal ? `Flip ${CARDS[h.cardId]?.name}` : `Hidden: ${CARDS[h.cardId]?.name}`) : 'Foe Hidden Trap'}
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}

                  {/* Battlefield Units (Opponent top, Player bottom — Auto-Fan + Token Stacking + Scroll Chevrons) */}
                  <div className="rf-bf-combat-sides">
                    <BattlefieldUnitRow
                      testIdPrefix={`bf-${bf.index}-foe`}
                      sideClass="rf-bf-side-foe"
                      units={foeUnits}
                      allowStacking={!onBoardChoice}
                      totalMight={foeMightSum}
                      sideLabel="enemy"
                      onOverflowChange={bfOverflowHandlers[bf.index][0]}
                      renderGroup={(grp, _idx, overlapPx, isScrollable) =>
                        renderUnitOnBoard(grp.lead, { stackGroup: grp, overlapPx, isScrollable })
                      }
                    />
                    <BattlefieldUnitRow
                      testIdPrefix={`bf-${bf.index}-mine`}
                      sideClass="rf-bf-side-mine"
                      units={myUnits}
                      allowStacking={!onBoardChoice}
                      totalMight={myMightSum}
                      sideLabel="friendly"
                      onOverflowChange={bfOverflowHandlers[bf.index][1]}
                      renderGroup={(grp, _idx, overlapPx, isScrollable) =>
                        renderUnitOnBoard(grp.lead, { stackGroup: grp, overlapPx, isScrollable })
                      }
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* PLAYER BASE */}
          <div
            className="rf-base-row rf-my-base"
            data-drop-loc="base-0"
            data-fx-anchor="loc:base-0"
            onClick={() => {
              if (selectedSquad.length > 0) {
                const valid = selectedSquad.filter((id) => {
                  const u = state.units.find((x) => x.uid === id);
                  return u && validStandardMoveDestinations(state, u).includes('base-0');
                });
                if (valid.length > 0) initiateMove(valid, 'base-0');
              }
            }}
          >
            <div className="rf-base-header">
              <span className="rf-zone-label">YOUR BASE</span>
              <span className="rf-res-summary">
                ⚡ {p0Energy} Energy • Runes {p0.runes.length} • Pool: {p0.runePool.energy}E / {totalAvailablePower(state, 0, 'Any')}P avail
                {(isXpCardDef(CARDS[p0.legendCardId]) || (p0.xp ?? 0) > 0) && ` • ✦ ${p0.xp ?? 0} XP`}
              </span>
              {selectedSquad.length > 0 && (
                <span className="rf-squad-hint">
                  {selectedSquad.length} unit{selectedSquad.length > 1 ? 's' : ''} selected — click a Battlefield to march together!
                </span>
              )}
            </div>

            <div className="rf-base-contents">
              <div className="rf-units-row">
                {p0.gear.map((g) => {
                  const canAct = isHumanTurn && acts.some((a) => a.type === 'ACTIVATE_GEAR' && a.gearUid === g.uid);
                  const equipActs = isHumanTurn
                    ? acts.filter((a): a is Extract<Action, { type: 'EQUIP_GEAR' }> => a.type === 'EQUIP_GEAR' && a.gearUid === g.uid)
                    : [];
                  const canEquip = equipActs.length > 0;
                  const isEquipped = Boolean(g.attachedToUnitUid);
                  const isEquipPicking = equipPromptGearUid === g.uid;
                  const triggerEquip = () => {
                    if (isEquipPicking) {
                      setEquipPromptGearUid(null);
                    } else if (equipActs.length > 0) {
                      setEquipPromptGearUid(g.uid);
                    }
                  };
                  return (
                    <div key={g.uid} className={`rf-gear-slot ${isEquipped ? 'rf-gear-equipped' : ''}`}>
                      <CardFace
                        cardId={g.cardId}
                        compact
                        exhausted={g.exhausted}
                        playable={canAct || canEquip}
                        selected={isEquipPicking}
                        onInspect={onInspect}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (canAct) safeDispatch({ type: 'ACTIVATE_GEAR', gearUid: g.uid });
                          else if (canEquip) triggerEquip();
                        }}
                      />
                      {isEquipped && !canEquip && (
                        <span className="rf-gear-attached-pill">⚔ Equipped</span>
                      )}
                      {canEquip && (
                        <button
                          type="button"
                          className="rf-unit-act-btn rf-gear-equip-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            triggerEquip();
                          }}
                        >
                          {isEquipPicking ? 'Cancel' : isEquipped ? 'Re-Equip' : 'Equip'}
                        </button>
                      )}
                    </div>
                  );
                })}
                {unitsAt(state, 'base-0', 0).map((u) => renderUnitOnBoard(u))}
                {unitsAt(state, 'base-0', 0).length === 0 && p0.gear.length === 0 && (
                  <div className="rf-base-empty-hint">Drag Units or Gear here from your Hand</div>
                )}
              </div>

              {/* Interactive Rune Row (click ready Rune to exhaust for Energy; Recycle button for Power) */}
              <div className="rf-runes-strip rf-my-runes">
                {p0.runes.map((r) => (
                  <button
                    key={r.uid}
                    type="button"
                    className={`rf-rune-chip rf-rune-interactive ${r.exhausted ? 'rf-rune-ex' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isHumanTurn) return;
                      if (!r.exhausted) safeDispatch({ type: 'TAP_RUNE', runeUid: r.uid });
                      else safeDispatch({ type: 'RECYCLE_RUNE', runeUid: r.uid });
                    }}
                    onPointerEnter={(e) => {
                      if (e.pointerType === 'mouse') {
                        onInspect({ cardId: r.cardId, rect: e.currentTarget.getBoundingClientRect() });
                      }
                    }}
                    onPointerLeave={(e) => {
                      if (e.pointerType === 'mouse') onInspect(null);
                    }}
                  >
                    <DomainIcon domain={r.domain} size={15} />
                    <span>{r.exhausted ? '↻' : '⚡'}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT RAIL: Physical 3D Pile Stacks & Sculpted Piltover Hexcore Conduit */}
        <aside className="rf-rail rf-rail-right">
          <div className="rf-piles-group rf-piles-3d">
            <PileStack
              kind="trash"
              label="FOE TRASH"
              count={p1.trash.length}
              topCardId={p1.trash[p1.trash.length - 1]?.cardId}
              foe
              compact
              onClick={() =>
                setPileView({
                  title: "Opponent's Trash",
                  subtitle: `${p1.trash.length} cards (public info)`,
                  cardIds: p1.trash.map((c) => c.cardId),
                })
              }
            />
            <PileStack
              kind="main"
              label="FOE DECK"
              count={p1.mainDeck.length}
              foe
              compact
            />
          </div>

          {/* Sculpted Piltover Hextech Hexcore Conduit (End Turn / Pass Priority) */}
          <div className="rf-lever-box">
            {(state.showdown || (state.chain.length > 0 && state.chainPriority !== null)) && (
              <div className="rf-showdown-status">
                {state.chain.length > 0 && state.chainPriority !== null
                  ? state.chainPriority === 0
                    ? 'YOUR REACT'
                    : 'FOE REACT'
                  : state.showdown!.priority === 0
                    ? 'YOUR FOCUS'
                    : 'FOE FOCUS'}
              </div>
            )}
            {canPassPriority ? (
              <HexcoreConduit
                mode="pass"
                disabled={false}
                testId="btn-pass-priority"
                onClick={() => safeDispatch({ type: 'PASS_PRIORITY' })}
              />
            ) : (
              <HexcoreConduit
                mode={canEndTurn ? 'end' : 'wait'}
                disabled={!canEndTurn}
                testId="btn-end-turn"
                onClick={() => safeDispatch({ type: 'END_TURN' })}
              />
            )}
          </div>

          <div className="rf-piles-group rf-piles-3d">
            <div className={`rf-trash-pile-wrap ${playableTrashFlowUids.size > 0 ? 'has-flow' : ''}`}>
              <PileStack
                kind="trash"
                label="TRASH"
                count={p0.trash.length}
                topCardId={p0.trash[p0.trash.length - 1]?.cardId}
                compact
                testId="pile-my-trash"
                onClick={() =>
                  setPileView({
                    title: 'Your Trash',
                    subtitle:
                      playableTrashFlowUids.size > 0
                        ? `${p0.trash.length} cards • ${playableTrashFlowUids.size} Flow spell${playableTrashFlowUids.size > 1 ? 's' : ''} ready to cast!`
                        : `${p0.trash.length} cards (in play order)`,
                    cardIds: p0.trash.map((c) => c.cardId),
                    isMyTrash: true,
                  })
                }
              />
              {playableTrashFlowUids.size > 0 && (
                <button
                  type="button"
                  className="rf-trash-flow-pill"
                  data-testid="trash-flow-badge"
                  onClick={() =>
                    setPileView({
                      title: 'Your Trash — Flow Ready',
                      subtitle: `${playableTrashFlowUids.size} Flow spell${playableTrashFlowUids.size > 1 ? 's' : ''} can be cast from Trash (then banished).`,
                      cardIds: p0.trash.map((c) => c.cardId),
                      isMyTrash: true,
                    })
                  }
                >
                  ✦ FLOW ({playableTrashFlowUids.size})
                </button>
              )}
            </div>
            <PileStack
              kind="banish"
              label="BANISH"
              count={p0.banishment.length}
              topCardId={p0.banishment[p0.banishment.length - 1]?.cardId}
              compact
              onClick={() =>
                setPileView({
                  title: 'Your Banishment',
                  subtitle: `${p0.banishment.length} banished cards`,
                  cardIds: p0.banishment.map((c) => c.cardId),
                })
              }
            />
          </div>
        </aside>
      </main>

      {/* BOTTOM DOCK: Physical 3D Deck & Rune Stacks Left — Centered Hand — Status Right (Rule 30 & 31) */}
      <footer className="rf-hand-dock">
        <div className="rf-dock-piles-left">
          <PileStack
            kind="main"
            label="DECK"
            count={p0.mainDeck.length}
            testId="pile-my-deck"
            onClick={() =>
              setPileView({
                title: 'Your Main Deck (Sorted)',
                subtitle: `${p0.mainDeck.length} cards remaining — sorted alphabetically so draw order stays hidden`,
                cardIds: [...p0.mainDeck].map((c) => c.cardId).sort(),
              })
            }
          />

          <PileStack
            kind="rune"
            label="RUNES"
            count={p0.runeDeck.length}
            testId="pile-my-runes"
            onClick={() =>
              setPileView({
                title: 'Your Rune Deck',
                subtitle: `${p0.runeDeck.length} Runes remaining (channel 2 per turn)`,
                cardIds: [...p0.runeDeck].map((r) => r.cardId).sort(),
              })
            }
          />
        </div>

        {/* Centered Player Hand (Rule 30: separated when space permits, Rule 31: drag-to-play only!) */}
        <div className="rf-hand-center" data-testid="player-hand">
          {p0.hand.map((c) => {
            const isPlayable = playableCardUids.has(c.uid);
            const hideBfs = hideableCardUids.get(c.uid);
            const hasHideBtn = Boolean(hideBfs && hideBfs.length > 0);
            const isHideOnly = !isPlayable && hasHideBtn;
            const isTrickWindow = isPlayable && isShowdownActive;
            const isUnplayableOnMyTurn = isHumanTurn && !isPlayable && !hasHideBtn;
            const isDraggingThis = dragCard?.uid === c.uid;
            return (
              <div
                key={c.uid}
                className={[
                  'rf-hand-card-wrap',
                  isPlayable || isHideOnly ? 'rf-hand-playable' : '',
                  isTrickWindow ? 'rf-hand-trick' : '',
                  isHideOnly ? 'rf-hand-hide-only' : '',
                  isUnplayableOnMyTurn ? 'rf-hand-unplayable' : '',
                  isDraggingThis ? 'rf-dragging-ghost' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {isPlayable && !hasHideBtn && (
                  <span
                    className={`rf-hand-play-tag ${isTrickWindow ? 'is-trick' : 'is-play'}`}
                    data-testid="hand-playable-tag"
                  >
                    {isTrickWindow ? 'TRICK' : 'PLAY'}
                  </span>
                )}
                <CardFace
                  cardId={c.cardId}
                  fromHand
                  playable={isPlayable || hasHideBtn}
                  className={
                    isTrickWindow
                      ? 'rf-playable-trick'
                      : isPlayable
                        ? 'rf-playable-main'
                        : isHideOnly
                          ? 'rf-playable-hide'
                          : isUnplayableOnMyTurn
                            ? 'rf-card-unplayable-turn'
                            : ''
                  }
                  onInspect={onInspect}
                  onPointerDown={(e) => startCardDrag(e, 'hand', c.uid, c.cardId)}
                  onClick={() => {
                    if (Date.now() < suppressClickUntilRef.current) return;
                    // Rule 31: Clicking a hand card NEVER plays it! Show helpful drag hint or whyNot!
                    if (isPlayable) {
                      showToast(`Drag ${CARDS[c.cardId].fullName} onto the board to play it.`);
                    } else {
                      showToast(whyNotPlayCard(state, 0, c.cardId) || 'Drag onto the board when playable.');
                    }
                  }}
                />
                {hideBfs && hideBfs.length > 0 && (
                  <button
                    type="button"
                    className="rf-hand-hide-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      safeDispatch({ type: 'HIDE_CARD', sourceZone: 'hand', cardUid: c.uid, battlefieldIndex: hideBfs[0] });
                    }}
                  >
                    Hide BF {hideBfs[0] === 0 ? 'I' : 'II'}
                  </button>
                )}
                {isPlayable && hasHideBtn && (
                  <span
                    className={`rf-hand-play-tag rf-hand-play-tag-dual ${isTrickWindow ? 'is-trick' : 'is-play'}`}
                    data-testid="hand-playable-tag"
                  >
                    {isTrickWindow ? 'TRICK' : 'PLAY'}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="rf-dock-right-info">
          <div className="rf-dock-hint">
            Drag cards to play • Drag units to march • Hover / Hold to zoom
          </div>
        </div>
      </footer>

      {/* Direct On-Board Equipment Targeting Bar */}
      {equipPromptGearUid && !onBoardChoice && (() => {
        const g = p0.gear.find((x) => x.uid === equipPromptGearUid);
        const gDef = g ? CARDS[g.cardId] : null;
        return (
          <div className="rf-onboard-pick-bar" data-testid="equip-pick-bar">
            <div>
              <strong>Equip {gDef?.name ?? 'Equipment'}</strong>
              <small>Click any highlighted friendly unit to attach this Equipment</small>
            </div>
            <div className="rf-onboard-pick-btns">
              <button
                type="button"
                className="rf-btn rf-btn-ghost rf-btn-sm"
                onClick={() => setEquipPromptGearUid(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        );
      })()}

      {/* Option A Midline Direct On-Board Picking Bar */}
      {onBoardChoice && (
        <div className="rf-onboard-pick-bar" data-testid="onboard-pick-bar">
          <div>
            <strong>{onBoardChoice.prompt}</strong>
            {onBoardChoice.detail && <small>{onBoardChoice.detail}</small>}
          </div>
          <div className="rf-onboard-pick-btns">
            {onBoardChoice.min === 0 && (
              <button
                type="button"
                className="rf-btn rf-btn-ghost rf-btn-sm"
                onClick={() => safeDispatch({ type: 'CHOOSE', choiceId: onBoardChoice.id, selectedIds: [] })}
              >
                Skip / Decline
              </button>
            )}
            <button
              type="button"
              className="rf-btn rf-btn-gold rf-btn-sm"
              disabled={pickedIds.length < onBoardChoice.min}
              onClick={() => safeDispatch({ type: 'CHOOSE', choiceId: onBoardChoice.id, selectedIds: pickedIds })}
              data-testid="onboard-pick-confirm"
            >
              Confirm ({pickedIds.length}/{onBoardChoice.max})
            </button>
          </div>
        </div>
      )}

      {/* Floating Pill when Choice Modal is hidden to peek at board (Rule 33) */}
      {state.pendingChoice && state.pendingChoice.seat === 0 && !onBoardChoice && hideChoiceModal && (
        <button type="button" className="rf-restore-choice-pill" onClick={() => setHideChoiceModal(false)}>
          Return to Choice: {state.pendingChoice.prompt}
        </button>
      )}

      {/* Visual Card-Grid Choice Modal (Mulligan / Hand / Trash / Deck / Modes — Rule 33) */}
      {modalChoice && (
        <div className="rf-modal-backdrop" data-testid="choice-modal">
          <div className="rf-choice-modal">
            <div className="rf-modal-head">
              <div>
                {modalChoice.kind === 'mulligan' && (
                  <div
                    className={`rf-mulligan-order-pill ${state.firstPlayer === 0 ? 'is-first' : 'is-second'}`}
                    data-testid="mulligan-turn-order"
                  >
                    <span className="rf-mulligan-order-glyph">{state.firstPlayer === 0 ? '◈' : '✦'}</span>
                    <strong>{state.firstPlayer === 0 ? 'GOING FIRST' : 'GOING SECOND'}</strong>
                    <span>{state.firstPlayer === 0 ? '• 2 Runes on Turn 1' : '• 3 Runes on Turn 1'}</span>
                  </div>
                )}
                <h3>{modalChoice.prompt}</h3>
                {modalChoice.detail && <small>{modalChoice.detail}</small>}
              </div>
              <button type="button" className="rf-btn rf-btn-ghost rf-btn-sm" onClick={() => setHideChoiceModal(true)}>
                Hide — Check Board
              </button>
            </div>

            <div className="rf-choice-options">
              {modalChoice.options.map((opt) => {
                const isSel = pickedIds.includes(opt.id);
                const toggle = () => {
                  if (modalChoice.max === 1) {
                    setPickedIds([opt.id]);
                  } else {
                    setPickedIds((prev) =>
                      prev.includes(opt.id) ? prev.filter((x) => x !== opt.id) : prev.length < modalChoice.max ? [...prev, opt.id] : prev
                    );
                  }
                };
                if (opt.cardId && CARDS[opt.cardId]) {
                  return (
                    <div key={opt.id} className="rf-choice-card-slot" onClick={toggle}>
                      <CardFace cardId={opt.cardId} selected={isSel} onInspect={onInspect} />
                      <div className="rf-choice-cap">{opt.label}</div>
                    </div>
                  );
                }
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`rf-btn ${isSel ? 'rf-btn-gold' : 'rf-btn-secondary'}`}
                    onClick={toggle}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="rf-choice-footer">
              <button
                type="button"
                className="rf-btn rf-btn-primary rf-btn-lg"
                disabled={pickedIds.length < modalChoice.min}
                onClick={() => {
                  if (modalChoice.kind === 'mulligan') {
                    safeDispatch({ type: 'MULLIGAN_SUBMIT', cardUids: pickedIds });
                  } else {
                    safeDispatch({ type: 'CHOOSE', choiceId: modalChoice.id, selectedIds: pickedIds });
                  }
                }}
                data-testid="choice-confirm-btn"
              >
                {modalChoice.kind === 'mulligan'
                  ? pickedIds.length === 0
                    ? 'Keep Opening 4'
                    : `Mulligan ${pickedIds.length} Card${pickedIds.length > 1 ? 's' : ''}`
                  : pickedIds.length === 0 && modalChoice.min === 0
                  ? 'Decline / Skip'
                  : `Confirm Selection (${pickedIds.length})`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Accelerate Optional Cost Prompt */}
      {acceleratePrompt && (
        <div className="rf-modal-backdrop" onClick={() => setAcceleratePrompt(null)}>
          <div className="rf-acc-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Deploy {CARDS[acceleratePrompt.cardId]?.fullName}</h3>
            <p>Pay Accelerate (+1 Energy, +1 Domain Power) so this unit enters Ready?</p>
            <div className="rf-acc-btns">
              <button
                type="button"
                className="rf-btn rf-btn-secondary"
                onClick={() => {
                  const p = acceleratePrompt;
                  setAcceleratePrompt(null);
                  safeDispatch({ type: 'PLAY_CARD', sourceZone: p.sourceZone, cardUid: p.cardUid, location: p.location, accelerate: false });
                }}
              >
                Normal ({queryCardCost(state, 0, acceleratePrompt.cardId).energy}E / {queryCardCost(state, 0, acceleratePrompt.cardId).power}P — Exhausted)
              </button>
              <button
                type="button"
                className="rf-btn rf-btn-gold"
                onClick={() => {
                  const p = acceleratePrompt;
                  setAcceleratePrompt(null);
                  safeDispatch({ type: 'PLAY_CARD', sourceZone: p.sourceZone, cardUid: p.cardUid, location: p.location, accelerate: true });
                }}
              >
                Accelerate ({queryCardCost(state, 0, acceleratePrompt.cardId, { accelerate: true }).energy}E / {queryCardCost(state, 0, acceleratePrompt.cardId, { accelerate: true }).power}P — READY!)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Repeat Spell Choice Modal (Spiritforged Repeat mechanic!) */}
      {repeatPrompt && (
        <div className="rf-modal-backdrop" onClick={() => setRepeatPrompt(null)}>
          <div className="rf-confirm-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Repeat Spell?</h3>
            <p>
              <strong>{CARDS[repeatPrompt.cardId]?.fullName}</strong> has <strong>Repeat</strong>. Cast once or pay the Repeat cost to trigger its effect twice?
            </p>
            <div className="rf-modal-actions">
              <button
                type="button"
                className="rf-btn rf-btn-ghost"
                onClick={() => {
                  const p = repeatPrompt;
                  setRepeatPrompt(null);
                  safeDispatch({ type: 'PLAY_CARD', sourceZone: p.sourceZone, cardUid: p.cardUid, repeat: false });
                }}
              >
                Normal Cast ({queryCardCost(state, 0, repeatPrompt.cardId).energy}E)
              </button>
              <button
                type="button"
                className="rf-btn rf-btn-gold"
                onClick={() => {
                  const p = repeatPrompt;
                  setRepeatPrompt(null);
                  safeDispatch({ type: 'PLAY_CARD', sourceZone: p.sourceZone, cardUid: p.cardUid, repeat: true });
                }}
              >
                Repeat ×2 ({queryCardCost(state, 0, repeatPrompt.cardId, { repeat: true }).energy}E / {queryCardCost(state, 0, repeatPrompt.cardId, { repeat: true }).power}P)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Combat Forecast Modal */}
      {pendingForecast && (
        <CombatForecastModal
          forecast={pendingForecast.forecast}
          battlefieldCardId={pendingForecast.bfCardId}
          onConfirm={() => {
            const act = pendingForecast.action;
            setPendingForecast(null);
            safeDispatch(act);
          }}
          onCancel={() => setPendingForecast(null)}
          onInspect={onInspect}
        />
      )}

      {/* Open-Information Pile Viewer (Rule 30 & 33) */}
      {pileView && (
        <div className="rf-modal-backdrop" onClick={() => setPileView(null)} data-testid="pile-viewer">
          <div className="rf-peek-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rf-modal-head">
              <div>
                <h3>{pileView.title}</h3>
                <small>{pileView.subtitle}</small>
              </div>
              <button type="button" className="rf-btn rf-btn-ghost" onClick={() => setPileView(null)}>
                Close
              </button>
            </div>
            <div className="rf-peek-scroll">
              {pileView.isMyTrash ? (
                p0.trash.length === 0 ? (
                  <p className="rf-muted">This pile is currently empty.</p>
                ) : (
                  <div className="rf-card-grid">
                    {p0.trash.map((c) => {
                      const cDef = CARDS[c.cardId];
                      const isFlowCard = Boolean(cDef?.keywords.includes('Flow'));
                      const canCastFlow = playableTrashFlowUids.has(c.uid);
                      const fE = cDef?.flowCostEnergy ?? 0;
                      const fP = cDef?.flowCostPower ?? 1;
                      return (
                        <div key={c.uid} className={`rf-trash-card-slot ${canCastFlow ? 'is-flow-ready' : ''}`}>
                          <CardFace
                            cardId={c.cardId}
                            playable={canCastFlow}
                            onInspect={onInspect}
                            onClick={
                              canCastFlow
                                ? () => {
                                    setPileView(null);
                                    safeDispatch({ type: 'PLAY_CARD', sourceZone: 'trash', cardUid: c.uid });
                                  }
                                : undefined
                            }
                          />
                          {canCastFlow ? (
                            <button
                              type="button"
                              className="rf-btn rf-btn-gold rf-btn-xs rf-trash-flow-cast-btn"
                              data-testid={`btn-play-flow-${c.uid}`}
                              onClick={() => {
                                setPileView(null);
                                safeDispatch({ type: 'PLAY_CARD', sourceZone: 'trash', cardUid: c.uid });
                              }}
                            >
                              ✦ Cast Flow ({fE}E / {fP}P)
                            </button>
                          ) : isFlowCard ? (
                            <span className="rf-trash-flow-hint">Flow ({fE}E / {fP}P)</span>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )
              ) : pileView.cardIds.length === 0 ? (
                <p className="rf-muted">This pile is currently empty.</p>
              ) : (
                <div className="rf-card-grid">
                  {pileView.cardIds.map((cid, i) => (
                    <CardFace key={`${cid}-${i}`} cardId={cid} onInspect={onInspect} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Battlefield Unit Inspector Modal (Crowded Battlefield Full-Grid View) */}
      {inspectBf !== null && (() => {
        const bf = state.battlefields[inspectBf];
        const bfDef = CARDS[bf.cardId];
        const loc = bfLoc(bf.index);
        const foeU = unitsAt(state, loc, 1);
        const myU = unitsAt(state, loc, 0);
        const foeM = foeU.reduce((s, u) => s + queryUnitMight(state, u), 0);
        const myM = myU.reduce((s, u) => s + queryUnitMight(state, u), 0);
        const myReadyUids = myU
          .filter((u) => !u.exhausted && validStandardMoveDestinations(state, u).length > 0)
          .map((u) => u.uid);

        return (
          <div className="rf-modal-backdrop" onClick={() => setInspectBf(null)} data-testid="bf-inspector-modal">
            <div className="rf-peek-modal rf-bf-inspect-modal" onClick={(e) => e.stopPropagation()}>
              <div className="rf-peek-head">
                <div>
                  <h3>
                    Battlefield {bf.index === 0 ? 'I' : 'II'} — {bfDef?.fullName}
                  </h3>
                  <p className="rf-muted">{bfDef?.rulesText}</p>
                </div>
                <button type="button" className="rf-btn rf-btn-ghost" onClick={() => setInspectBf(null)}>
                  Close
                </button>
              </div>
              <div className="rf-peek-scroll rf-bf-inspect-body">
                <section className="rf-bf-inspect-sec">
                  <div className="rf-bf-inspect-sec-head">
                    <span>Enemy Units ({foeU.length})</span>
                    <strong>{foeM} Total Might</strong>
                  </div>
                  {foeU.length === 0 ? (
                    <p className="rf-muted">No enemy units at this Battlefield.</p>
                  ) : (
                    <div className="rf-bf-inspect-grid">
                      {foeU.map((u) => renderUnitOnBoard(u, { inModal: true }))}
                    </div>
                  )}
                </section>

                <section className="rf-bf-inspect-sec">
                  <div className="rf-bf-inspect-sec-head">
                    <span>Your Units ({myU.length})</span>
                    <div className="rf-bf-inspect-actions">
                      <strong>{myM} Total Might</strong>
                      {isHumanTurn && !onBoardChoice && myReadyUids.length > 0 && (
                        <button
                          type="button"
                          className="rf-btn rf-btn-secondary rf-btn-xs"
                          onClick={() => {
                            setSelectedSquad(myReadyUids);
                            setInspectBf(null);
                            showToast(`Selected ${myReadyUids.length} ready units — click a Battlefield or Base to move!`);
                          }}
                        >
                          Select All Ready ({myReadyUids.length})
                        </button>
                      )}
                    </div>
                  </div>
                  {myU.length === 0 ? (
                    <p className="rf-muted">No friendly units at this Battlefield.</p>
                  ) : (
                    <div className="rf-bf-inspect-grid">
                      {myU.map((u) => renderUnitOnBoard(u, { inModal: true }))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Sliding Battle Log Drawer (Rule 30: never moves board) */}
      <aside className={`rf-log-drawer ${logOpen ? 'rf-log-open' : ''}`} data-testid="log-drawer">
        <div className="rf-log-drawer-head">
          <strong>Battle Log</strong>
          <button type="button" className="rf-btn rf-btn-ghost rf-btn-xs" onClick={() => setLogOpen(false)}>
            Close (L)
          </button>
        </div>
        <div className="rf-log-list">
          {[...state.log].reverse().map((ev) => (
            <LogMessage key={ev.id} ev={ev} onInspect={onInspect} />
          ))}
        </div>
      </aside>

      {/* Dragged Card Floating Visual */}
      {dragCard && dragCard.kind === 'card' && (
        <div className="rf-drag-ghost" style={{ left: dragCard.x - 55, top: dragCard.y - 77 }}>
          <CardFace cardId={dragCard.cardId} compact />
        </div>
      )}

      {/* Non-blocking Turn Handoff Banner (Enemy Turn Ended -> Your Turn & vice versa) */}
      {turnBanner && (
        <div
          key={turnBanner.id}
          className={`rf-turn-banner ${turnBanner.seat === 0 ? 'is-you' : 'is-foe'} ${turnBanner.quick ? 'is-quick' : ''}`}
          data-testid="turn-banner"
          role="status"
          aria-live="polite"
        >
          <div className="rf-turn-banner-beam" />
          <div className="rf-turn-banner-inner">
            <span className="rf-turn-banner-tag">{turnBanner.tag}</span>
            <strong className="rf-turn-banner-title">{turnBanner.headline}</strong>
            <span className="rf-turn-banner-sub">{turnBanner.subline}</span>
          </div>
        </div>
      )}

      {/* Toast Message */}
      {toast && <div className="rf-toast">{toast}</div>}

      {/* Legends of Runeterra–Style Midline Spell Chain Orbs & Luminous Target Tendrils */}
      {liveChainItems.length > 0 ? (
        <SpellChainOverlay
          items={liveChainItems}
          mode="live"
          passThrough={Boolean(onBoardChoice && selectableChainUids.size === 0)}
          selectableChainUids={selectableChainUids}
          selectedChainUids={pickedIds}
          onSelectChainOrb={handleOnBoardPick}
          onInspect={onInspect}
        />
      ) : chainBeat ? (
        <SpellChainOverlay
          key={chainBeat.key}
          items={chainBeat.items}
          mode="beat"
          beatDurationMs={chainBeat.durationMs}
          onDismissBeat={dismissChainBeat}
          onInspectHoldChange={handleChainBeatHoldChange}
          onInspect={onInspect}
        />
      ) : null}

      {/* FX Layer: Hero Cut-Ins, Kinetic Arcane FX, Spotlights, Targeting Arrows, Floating Numbers, Recap Pills */}
      <BattleFxLayer
        activeCutIn={activeCutIn}
        activeSpotlight={visibleSpotlight}
        queueLength={spotQueue.length}
        pops={pops}
        kineticFx={kineticFx}
        recapPills={recapPills}
        dragArrow={dragArrow}
        onAdvanceCutIn={advanceCutIn}
        onAdvance={advanceSpotlight}
        onSkipAll={skipAllSpotlights}
        onInspect={onInspect}
      />

      {/* Cinematic Hextech Ascension Match-End Finale */}
      {state.winner !== null && !tutorialLesson && (
        <MatchEndFinale
          state={state}
          inCup={false}
          onRematch={onRematch}
          onExit={onExit}
        />
      )}
    </div>
  );
}
