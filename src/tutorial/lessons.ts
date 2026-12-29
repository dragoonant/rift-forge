// Rule 38 Multi-Scenario Tutorial Dojo — Curated Deterministic Scenarios on the Real Engine
import {
  createGame,
  deployUnitFromCard,
  type Action,
  type Domain,
  type GameState,
} from '../engine/index.ts';

function setRunesPreserve12(s: GameState, count: number, cardId: string, domain: Domain): void {
  const all = [...s.players[0].runes, ...s.players[0].runeDeck];
  s.players[0].runes = Array.from({ length: count }, (_, i) => ({
    uid: `tut-r-${i + 1}`,
    cardId,
    domain,
    exhausted: false,
  }));
  s.players[0].runeDeck = all.slice(0, 12 - count);
}

export interface TutorialStep {
  id: string;
  title: string;
  coach: string;
  beacon?: string;
  allow: (action: Action, state: GameState) => boolean;
  nudge: string;
  done: (state: GameState) => boolean;
}

export interface TutorialLesson {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  kind: 'primer' | 'scenario';
  buildState?: () => GameState;
  steps?: TutorialStep[];
}

export const TUTORIAL_LESSONS: TutorialLesson[] = [
  {
    id: 'lesson-1-anatomy',
    number: 1,
    title: 'Card Anatomy & Board Tour',
    subtitle: 'Learn all 6 Riftbound card types, numbers, and every zone on the Runestone Arena',
    kind: 'primer',
  },
  {
    id: 'lesson-2-runes',
    number: 2,
    title: 'Runes: Energy vs Power',
    subtitle: 'Exhaust a Rune for Energy, then Recycle even an exhausted Rune for Domain Power',
    kind: 'scenario',
    buildState: () => {
      const s = createGame({
        seed: 7002,
        p0DeckId: 'kaisa-void-arcana',
        p1DeckId: 'darius-noxian-legion',
        firstPlayer: 0,
        skipMulligan: true,
        fixedBattlefields: ['ogn-296-298', 'ogn-289-298'],
      });
      // Give P0 exactly 1 Fury Rune + Hextech Ray (1 Energy + 1 Fury Power) and an enemy unit at bf-0!
      setRunesPreserve12(s, 1, 'ogn-007-298', 'Fury');
      s.players[0].hand = [{ uid: 'tut-hr', cardId: 'ogn-009-298', owner: 0, controller: 0 }];
      deployUnitFromCard(s, 1, { uid: 'tut-e1', cardId: 'ogn-010-298', owner: 1, controller: 1 }, 'bf-0', false);
      s.battlefields[0].controller = 1;
      return s;
    },
    steps: [
      {
        id: 'cast-hr',
        title: 'Spend 1 Rune for BOTH Energy & Power',
        coach:
          'Drag Hextech Ray (1 Energy + 1 Fury Power) onto the arena! Even with just ONE Fury Rune, Riftbound lets you exhaust it for 1 Energy AND recycle that same Rune for 1 Fury Power.',
        beacon: '[data-card-id="ogn-009-298"]',
        allow: (a) => a.type === 'PLAY_CARD' || a.type === 'CHOOSE' || a.type === 'TAP_RUNE' || a.type === 'RECYCLE_RUNE',
        nudge: 'Drag Hextech Ray from your hand onto the center arena, then target Legion Rearguard.',
        done: (s) => !s.units.some((u) => u.uid === 'tut-e1'),
      },
    ],
  },
  {
    id: 'lesson-3-champion',
    number: 3,
    title: 'Chosen Champion & Accelerate',
    subtitle: 'Deploy your Chosen Champion straight from the Champion Zone entering Ready',
    kind: 'scenario',
    buildState: () => {
      const s = createGame({
        seed: 7003,
        p0DeckId: 'jinx-zaun-rush',
        p1DeckId: 'viktor-arcane-swarm',
        firstPlayer: 0,
        skipMulligan: true,
        fixedBattlefields: ['ogn-298-298', 'ogn-277-298'],
      });
      setRunesPreserve12(s, 4, 'ogn-007-298', 'Fury');
      return s;
    },
    steps: [
      {
        id: 'play-champ',
        title: 'Deploy Jinx from Champion Zone',
        coach:
          'Your Chosen Champion (Jinx, Demolitionist) starts in the Champion Zone — ready to play anytime! Click or drag her to your Base to deploy her.',
        beacon: '[data-testid="champion-zone-0"]',
        allow: (a) => (a.type === 'PLAY_CARD' && a.sourceZone === 'champion') || a.type === 'CHOOSE',
        nudge: 'Play Jinx, Demolitionist from your Champion Zone (left of your Base), then resolve her discard.',
        done: (s) => s.players[0].championZone === null && s.pendingChoice === null,
      },
    ],
  },
  {
    id: 'lesson-4-conquer',
    number: 4,
    title: 'Moving & Conquering Battlefields',
    subtitle: 'Exhaust a ready unit to move into an open Battlefield and score +1 Victory Point',
    kind: 'scenario',
    buildState: () => {
      const s = createGame({
        seed: 7004,
        p0DeckId: 'darius-noxian-legion',
        p1DeckId: 'ahri-spirit-control',
        firstPlayer: 0,
        skipMulligan: true,
        fixedBattlefields: ['ogn-294-298', 'ogn-280-298'],
      });
      s.players[0].hand = [];
      s.players[1].hand = [];
      deployUnitFromCard(s, 0, { uid: 'tut-d1', cardId: 'ogn-027-298', owner: 0, controller: 0 }, 'base-0', true);
      return s;
    },
    steps: [
      {
        id: 'move-bf',
        title: 'Move Darius onto Battlefield I',
        coach:
          'Drag your ready Darius, Trifarian from your Base onto Battlefield I (or click Darius, then click Battlefield I). Moving opens a Non-Combat Showdown!',
        beacon: '[data-fx-anchor="bf:0"]',
        allow: (a) => (a.type === 'MOVE_UNITS' && a.destination === 'bf-0') || a.type === 'PASS_PRIORITY',
        nudge: 'Move Darius to Battlefield I, then Pass Priority to close the Showdown and Conquer!',
        done: (s) => s.battlefields[0].controller === 0 && s.players[0].points >= 1,
      },
    ],
  },
  {
    id: 'lesson-5-combat',
    number: 5,
    title: 'Combat Showdown & Assault Tricks',
    subtitle: 'Use an Action spell during a Combat Showdown to break through a Shielded Tank',
    kind: 'scenario',
    buildState: () => {
      const s = createGame({
        seed: 7005,
        p0DeckId: 'darius-noxian-legion',
        p1DeckId: 'leona-solari-dawn',
        firstPlayer: 0,
        skipMulligan: true,
        fixedBattlefields: ['ogn-275-298', 'ogn-280-298'],
      });
      setRunesPreserve12(s, 1, 'ogn-007-298', 'Fury');
      s.players[0].hand = [{ uid: 'tut-cleave', cardId: 'ogn-004-298', owner: 0, controller: 0 }]; // Cleave: Action, Assault 3
      s.players[1].hand = [];
      deployUnitFromCard(s, 0, { uid: 'tut-atk', cardId: 'ogn-010-298', owner: 0, controller: 0 }, 'base-0', true); // 2M
      deployUnitFromCard(s, 1, { uid: 'tut-def', cardId: 'ogn-054-298', owner: 1, controller: 1 }, 'bf-0', false); // 3M + Shield 1 = 4M defending
      s.battlefields[0].controller = 1;
      return s;
    },
    steps: [
      {
        id: 'attack-and-cleave',
        title: 'Clash & Play Cleave in the Showdown',
        coach:
          'Sunlit Guardian has Shield (4 Might defending). Move Legion Rearguard into Battlefield I to open a Combat Showdown — then drag Cleave (+3 Assault Might!) onto the arena during the Showdown!',
        beacon: '[data-fx-anchor="bf:0"]',
        allow: (a) => a.type === 'MOVE_UNITS' || a.type === 'PLAY_CARD' || a.type === 'CHOOSE' || a.type === 'PASS_PRIORITY',
        nudge: 'Attack Battlefield I, play Cleave on Legion Rearguard for 5 Assault Might, then Pass to resolve Combat!',
        done: (s) => !s.units.some((u) => u.uid === 'tut-def') && s.battlefields[0].controller === 0,
      },
    ],
  },
  {
    id: 'lesson-6-final-point',
    number: 6,
    title: 'Holding & The 8th-Point Rule',
    subtitle: 'Conquering at 7 points draws 1 card unless you score BOTH Battlefields in the same turn!',
    kind: 'scenario',
    buildState: () => {
      const s = createGame({
        seed: 7006,
        p0DeckId: 'darius-noxian-legion',
        p1DeckId: 'ahri-spirit-control',
        firstPlayer: 0,
        skipMulligan: true,
        fixedBattlefields: ['ogn-275-298', 'ogn-280-298'],
      });
      s.players[0].points = 7;
      s.players[0].hand = [];
      s.players[1].hand = [];
      deployUnitFromCard(s, 0, { uid: 'fp-u1', cardId: 'ogn-027-298', owner: 0, controller: 0 }, 'base-0', true);
      deployUnitFromCard(s, 0, { uid: 'fp-u2', cardId: 'ogn-015-298', owner: 0, controller: 0 }, 'base-0', true);
      return s;
    },
    steps: [
      {
        id: 'double-conquer',
        title: 'Conquer BOTH Battlefields to Win!',
        coach:
          'You are at 7/8 Victory Points! Conquer Battlefield I first — notice the Final Point Rule draws 1 card instead of winning. Then Conquer Battlefield II in the SAME turn to claim your 8th winning point!',
        beacon: '[data-fx-anchor="bf:0"]',
        allow: (a) => a.type === 'MOVE_UNITS' || a.type === 'PASS_PRIORITY',
        nudge: 'Send one unit to Battlefield I (Pass Showdown), then send the second unit to Battlefield II (Pass Showdown) to win!',
        done: (s) => s.winner === 0,
      },
    ],
  },
  {
    id: 'lesson-7-hidden',
    number: 7,
    title: 'Hidden Traps & Ambush Reactions',
    subtitle: 'Pay 1 Power to hide a card face-down at a Battlefield you control',
    kind: 'scenario',
    buildState: () => {
      const s = createGame({
        seed: 7007,
        p0DeckId: 'teemo-bandle-ambush',
        p1DeckId: 'darius-noxian-legion',
        firstPlayer: 0,
        skipMulligan: true,
        fixedBattlefields: ['ogn-278-298', 'ogn-291-298'],
      });
      setRunesPreserve12(s, 2, 'ogn-089a-298', 'Mind');
      s.players[0].hand = [{ uid: 'tut-bfae', cardId: 'ogn-097-298', owner: 0, controller: 0 }]; // Blastcone Fae (Hidden)
      deployUnitFromCard(s, 0, { uid: 'tut-g', cardId: 'ogn-171-298', owner: 0, controller: 0 }, 'bf-0', false);
      s.battlefields[0].controller = 0;
      return s;
    },
    steps: [
      {
        id: 'hide-card',
        title: 'Plant a Hidden Card at Battlefield I',
        coach:
          'You control Battlefield I (Bandle Tree). Click "Hide at BF I" on Blastcone Fae (or drag it onto the Hidden Trap slot) to pay 1 Energy (via Teemo Legend!) and plant it face-down!',
        beacon: '[data-testid="hidden-slot-0"]',
        allow: (a) => a.type === 'HIDE_CARD',
        nudge: 'Use the Hide action on Blastcone Fae to plant it face-down at Battlefield I.',
        done: (s) => s.battlefields[0].hiddenCards.length >= 1,
      },
    ],
  },
  {
    id: 'lesson-8-legend',
    number: 8,
    title: 'Legend Abilities & Token Swarm',
    subtitle: 'Exhaust Viktor — Herald of the Arcane to summon a Recruit token',
    kind: 'scenario',
    buildState: () => {
      const s = createGame({
        seed: 7008,
        p0DeckId: 'viktor-arcane-swarm',
        p1DeckId: 'jinx-zaun-rush',
        firstPlayer: 0,
        skipMulligan: true,
        fixedBattlefields: ['ogn-275-298', 'ogn-293-298'],
      });
      setRunesPreserve12(s, 1, 'ogn-214-298', 'Order');
      return s;
    },
    steps: [
      {
        id: 'activate-viktor',
        title: 'Activate Your Champion Legend',
        coach:
          'Your Champion Legend sits permanently in the Legend Zone. Click Herald of the Arcane (Viktor) to spend 1 Energy and summon a 1 Might Recruit token to your Base!',
        beacon: '[data-testid="legend-zone-0"]',
        allow: (a) => a.type === 'ACTIVATE_LEGEND',
        nudge: 'Click your Legend card (Herald of the Arcane) in the Legend Zone to activate its ability.',
        done: (s) => s.units.some((u) => u.cardId === 'tok-recruit' && u.controller === 0),
      },
    ],
  },
];
