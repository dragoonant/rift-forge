// Rift Forge — Core Engine Types (100% plain JSON for Rule 22 snapshots & Web Workers)

export type Seat = 0 | 1;

export type Domain = 'Fury' | 'Calm' | 'Mind' | 'Body' | 'Chaos' | 'Order';

export type CardType = 'Legend' | 'Unit' | 'Spell' | 'Gear' | 'Battlefield' | 'Rune';

export type Keyword =
  | 'Accelerate'
  | 'Action'
  | 'Assault'
  | 'Deathknell'
  | 'Deflect'
  | 'Ganking'
  | 'Hidden'
  | 'Legion'
  | 'Reaction'
  | 'Shield'
  | 'Tank'
  | 'Temporary'
  | 'Vision'
  | 'Backline'
  | 'Equip'
  | 'Quick-Draw'
  | 'Weaponmaster'
  | 'Repeat'
  | 'Unique'
  | 'Ambush'
  | 'Hunt'
  | 'Predict'
  | 'Empower'
  | 'Flow'
  | 'Burn'
  | 'Deploy'
  | 'Disarm';

export type LocationId = 'base-0' | 'base-1' | 'bf-0' | 'bf-1';

export type Phase =
  | 'MULLIGAN'
  | 'AWAKEN'
  | 'BEGINNING'
  | 'CHANNEL'
  | 'DRAW'
  | 'MAIN'
  | 'ENDING'
  | 'GAME_OVER';

export type AiDifficulty = 'easy' | 'normal' | 'hard';

export interface CardDef {
  id: string;
  name: string;
  subtitle?: string;
  fullName: string;
  setCode: string;
  rarity: string;
  cardType: CardType;
  isChampion: boolean;
  isSignature: boolean;
  isToken?: boolean;
  domains: Domain[];
  tags: string[];
  energy: number;
  power: number;
  might: number;
  keywords: Keyword[];
  assaultValue?: number;
  shieldValue?: number;
  deflectValue?: number;
  /** Original-wording rules summary (KB Rule 3 Mallet posture) */
  rulesText: string;
  /** Structured ability key handled by src/engine/effects.ts */
  effectId: string;
  /** Does this card have an active play/activated/triggered effect? */
  hasActivated?: boolean;
  activatedTiming?: 'main' | 'action' | 'reaction';
  activatedCostEnergy?: number;
  activatedCostPower?: number;
  activatedExhausts?: boolean;
  isEquipment?: boolean;
  equipCostEnergy?: number;
  equipCostPower?: number;
  repeatCostEnergy?: number;
  repeatCostPower?: number;
  huntValue?: number;
  disarmValue?: number;
  isDeploy?: boolean;
  empowerCostEnergy?: number;
  empowerCostPower?: number;
  flowCostEnergy?: number;
  flowCostPower?: number;
}

export interface TournamentInfo {
  /** Official tournament or championship name */
  event: string;
  /** Placement achieved (e.g. "1st Place — Champion", "Best-Of Lux (#1)") */
  placement: string;
  /** Medal tier for badge styling */
  tier: 'gold' | 'silver' | 'bronze' | 'best-of';
  /** City / Country and Date (e.g. "Houston, TX • Dec 2025") */
  location: string;
  /** Winning / Best-Of pilot handle */
  pilot?: string;
}

export interface DeckPreset {
  id: string;
  name: string;
  tagline: string;
  archetype: string;
  setCode?: 'ogn' | 'ogs' | 'sfd' | 'unl' | 'ven' | 'rad' | 'custom';
  tournament?: TournamentInfo;
  legendId: string;
  chosenChampionId: string;
  domains: [Domain, Domain];
  /** Main deck card counts (39 cards + 1 Chosen Champion = 40 total) */
  cards: Record<string, number>;
  /** 12 Basic Runes */
  runes: Record<string, number>;
  /** 3 distinct Battlefields */
  battlefields: [string, string, string];
  /** Featured showcase card IDs */
  showcaseIds: string[];
}

export interface CardInstance {
  uid: string;
  cardId: string;
  owner: Seat;
  controller: Seat;
  isToken?: boolean;
}

export interface BoardUnit {
  uid: string;
  cardId: string;
  owner: Seat;
  controller: Seat;
  location: LocationId;
  exhausted: boolean;
  damage: number;
  buffs: number;
  stunned: boolean;
  movedThisTurn: number;
  isToken?: boolean;
  tempMightTurn: number;
  tempMightCombat: number;
  tempKeywordsTurn: Keyword[];
  tempAssaultTurn: number;
  tempDeflectTurn?: number;
  tempShieldTurn: number;
  tempShieldCombat: number;
  combatRole: 'none' | 'attacker' | 'defender';
  killOnDamageThisTurn?: boolean;
  saveFromDeathThisTurn?: boolean;
  preventNextDamageThisTurn?: boolean;
  recallOnConquerThisTurn?: boolean;
  returnToOwnerEndTurn?: Seat | null;
  recallSaveCost?: Domain | 'Any' | null;
  playedFromHidden?: boolean;
  usedModesThisTurn?: string[];
  firstMoveTriggerUsed?: boolean;
  empowered?: boolean;
  empowerCount?: number;
  killAtEndOfTurn?: boolean;
  customTags?: string[];
  cannotDealCombatDamage?: boolean;
  grantAssaultEqualShieldTurn?: boolean;
}

export interface BoardGear {
  uid: string;
  cardId: string;
  owner: Seat;
  controller: Seat;
  exhausted: boolean;
  attachedToUnitUid?: string | null;
  location?: LocationId;
  isUnitGear?: boolean;
  unitGearMight?: number;
  isToken?: boolean;
  playedFromHidden?: boolean;
  playedThisTurn?: boolean;
}

export interface BoardRune {
  uid: string;
  cardId: string;
  domain: Domain;
  exhausted: boolean;
}

export interface HiddenCard {
  uid: string;
  cardId: string;
  owner: Seat;
  controller: Seat;
  hiddenOnTurn: number;
  battlefieldIndex: 0 | 1;
}

export interface BattlefieldState {
  index: 0 | 1;
  cardId: string;
  originalCardId?: string;
  controller: Seat | null;
  contestedBy: Seat | null;
  scoredByThisTurn: [boolean, boolean];
  showdownStaged: boolean;
  combatStaged: boolean;
  hiddenCards: HiddenCard[];
}

export interface RunePool {
  energy: number;
  power: Record<Domain, number>;
  anyPower: number;
  spellOnlyEnergy: number;
  spellOnlyPower: number;
  gearOnlyPower: number;
}

export interface PlayerState {
  seat: Seat;
  deckId: string;
  deckName: string;
  legendCardId: string;
  legendExhausted: boolean;
  chosenChampionCardId: string;
  championZone: CardInstance | null;
  mainDeck: CardInstance[];
  runeDeck: BoardRune[];
  hand: CardInstance[];
  trash: CardInstance[];
  banishment: CardInstance[];
  runes: BoardRune[];
  gear: BoardGear[];
  runePool: RunePool;
  points: number;
  cardsPlayedThisTurn: number;
  discardedThisTurn: boolean;
  enemyUnitDiedThisTurn: boolean;
  friendlyUnitDiedDrawUsed: boolean;
  unitsEnterReadyThisTurn: boolean;
  nextUnitEntersReady: boolean;
  nextSpellBonusDamage: number;
  nextSpellCostReduction: number;
  buffBonusMightThisTurn: number;
  preventSpellDamageThisTurn: boolean;
  opponentsLockedThisTurn: boolean;
  freeHideThisTurn: boolean;
  firstBeginningDone: boolean;
  dreamingTreeDrawUsed: boolean;
  delayedEndReadyRunes: number;
  extraTurnsQueued: number;
  mulliganDone: boolean;
  playedEquipmentThisTurn?: boolean;
  playedNonTokenGearThisTurn?: boolean;
  enemyTargetsChosenThisTurn?: number;
  powerSpentThisTurn?: number;
  dravenAudaciousScoredTurn?: boolean;
  lucianConquerReadiedTurn?: boolean;
  azirSwappedThisTurn?: boolean;
  // Sets 3, 4 & 5 (Unleashed, Vendetta, Radiance)
  xp?: number;
  legendEmpowered?: boolean;
  jhinBanishedSpells?: CardInstance[];
  spellsLockedThisTurn?: boolean;
  spent4OnSpellThisTurn?: boolean;
  nextUnitDiscountEnergy?: number;
  nextUnitDiscountPower?: number;
  nextUnitDiesEot?: boolean;
  nextUnitAnyBfAndBuff?: boolean;
  nextUnitHasAccelerate?: boolean;
  nextSpellFreeRepeat?: boolean;
  evelynnHiddenDrawUsed?: boolean;
  oriannaDiscountUsed?: boolean;
  piltovanForgeUsed?: boolean;
  huntersCircleUsed?: boolean;
  rakelstakeUsed?: boolean;
  blackRoseUsed?: boolean;
  delayedBombsEndTurn?: number;
  delayedBombsBf?: 0 | 1;
}

export interface ChainItem {
  uid: string;
  kind: 'spell' | 'unit_play' | 'gear_play' | 'ability' | 'trigger';
  controller: Seat;
  sourceUid: string;
  sourceCardId: string;
  label: string;
  effectId: string;
  targetUids: string[];
  targetChainUid?: string;
  targetLocations?: LocationId[];
  targetLocation?: LocationId;
  targetBattlefield?: 0 | 1;
  fromHiddenBattlefield?: 0 | 1;
  targetsDeclared?: boolean;
  awaitingTargets?: boolean;
  declaredResume?: Record<string, unknown>;
  banishOnLeaveChain?: boolean;
  deflectPaid?: boolean;
  needsTargetDecl?: boolean;
  extraPaid?: boolean;
  extraValue?: number;
  mode?: string;
  countered?: boolean;
  paidAccelerate?: boolean;
  wasLegionActive?: boolean;
  /** Snapshot for Deathknell / source-left-board lookups */
  snapshotLocation?: LocationId;
  snapshotMight?: number;
  snapshotCard?: CardInstance;
}

export interface ShowdownState {
  battlefieldIndex: 0 | 1;
  isCombat: boolean;
  attacker: Seat;
  defender: Seat;
  focus: Seat;
  priority: Seat;
  consecutivePasses: number;
  damagePhase: 'none' | 'assign_attacker' | 'assign_defender' | 'post_cleanup' | 'resolved';
  excessAtkDmg?: number;
  attackerAssignments: Record<string, number>;
  defenderAssignments: Record<string, number>;
  attackerOrder?: string[];
  defenderOrder?: string[];
}

export interface ChoiceOption {
  id: string;
  label: string;
  cardId?: string;
  uid?: string;
  location?: LocationId;
  zone?: 'board' | 'hand' | 'trash' | 'deck' | 'gear' | 'rune' | 'battlefield' | 'chain' | 'mode';
  seat?: Seat;
  detail?: string;
}

export interface PendingChoice {
  id: string;
  kind: 'mulligan' | 'select_target' | 'choose_mode' | 'choose_optional' | 'assign_damage_order';
  seat: Seat;
  sourceCardId: string;
  sourceUid?: string;
  prompt: string;
  detail?: string;
  min: number;
  max: number;
  options: ChoiceOption[];
  /** Internal continuation payload (plain JSON) */
  resume: Record<string, unknown>;
}

export interface QueuedTrigger {
  controller: Seat;
  sourceUid: string;
  sourceCardId: string;
  effectId: string;
  label: string;
  snapshotLocation?: LocationId;
  snapshotMight?: number;
  extraValue?: number;
  targetBattlefield?: 0 | 1;
}

export type LogEventType =
  | 'GAME_START'
  | 'MULLIGAN'
  | 'PHASE_CHANGE'
  | 'TURN_START'
  | 'RUNE_CHANNEL'
  | 'RUNE_EXHAUST'
  | 'RUNE_RECYCLE'
  | 'DRAW'
  | 'BURN_OUT'
  | 'CARD_PLAY'
  | 'CARD_HIDE'
  | 'HIDDEN_REVEAL'
  | 'SPELL_RESOLVE'
  | 'SPELL_COUNTER'
  | 'ABILITY_ACTIVATE'
  | 'TRIGGER_FIRE'
  | 'UNIT_MOVE'
  | 'UNIT_RECALL'
  | 'SHOWDOWN_OPEN'
  | 'COMBAT_OPEN'
  | 'COMBAT_DAMAGE'
  | 'DAMAGE_UNIT'
  | 'UNIT_KILL'
  | 'GEAR_KILL'
  | 'UNIT_BUFF'
  | 'UNIT_STUN'
  | 'UNIT_READY'
  | 'UNIT_BOUNCE'
  | 'STAT_MOD'
  | 'HEAL_ALL'
  | 'CONQUER'
  | 'HOLD'
  | 'SCORE_POINT'
  | 'FINAL_POINT_DRAW'
  | 'DISCARD'
  | 'RECYCLE'
  | 'BANISH'
  | 'TOKEN_PLAY'
  | 'GAME_OVER';

export interface LogEvent {
  id: number;
  turn: number;
  phase: Phase;
  seat: Seat;
  type: LogEventType;
  text: string;
  sourceCardId?: string;
  sourceUid?: string;
  targetCardId?: string;
  targetUid?: string;
  targetUids?: string[];
  targetChainUid?: string;
  targetLocations?: LocationId[];
  targetSeat?: Seat;
  targetLocation?: LocationId;
  battlefieldIndex?: 0 | 1;
  amount?: number;
  detail?: string;
}

export interface MatchConfig {
  seed: number;
  p0DeckId: string;
  p1DeckId: string;
  p0Custom?: DeckPreset;
  p1Custom?: DeckPreset;
  firstPlayer?: Seat;
  fixedBattlefields?: [string, string];
  skipMulligan?: boolean;
}

export type Action =
  | { type: 'MULLIGAN_SUBMIT'; cardUids: string[] }
  | { type: 'TAP_RUNE'; runeUid: string }
  | { type: 'RECYCLE_RUNE'; runeUid: string }
  | {
      type: 'PLAY_CARD';
      sourceZone: 'hand' | 'champion' | 'hidden' | 'trash';
      cardUid: string;
      location?: LocationId;
      accelerate?: boolean;
      extraCost?: boolean;
      repeat?: boolean;
      battlefieldIndex?: 0 | 1;
    }
  | { type: 'EQUIP_GEAR'; gearUid: string; unitUid: string }
  | { type: 'EMPOWER_UNIT'; unitUid: string }
  | { type: 'EMPOWER_LEGEND' }
  | { type: 'HIDE_CARD'; sourceZone: 'hand' | 'champion'; cardUid: string; battlefieldIndex: 0 | 1 }
  | { type: 'MOVE_UNITS'; unitUids: string[]; destination: LocationId }
  | { type: 'ACTIVATE_LEGEND' }
  | { type: 'ACTIVATE_GEAR'; gearUid: string }
  | { type: 'ACTIVATE_UNIT'; unitUid: string }
  | { type: 'PASS_PRIORITY' }
  | { type: 'END_TURN' }
  | { type: 'CHOOSE'; choiceId: string; selectedIds: string[] }
  | { type: 'CONCEDE'; seat: Seat };

export interface GameState {
  version: number;
  seed: number;
  rngState: number;
  turn: number;
  turnPlayer: Seat;
  firstPlayer: Seat;
  phase: Phase;
  victoryScore: number;
  imperialDecreeActive: boolean;
  players: [PlayerState, PlayerState];
  units: BoardUnit[];
  battlefields: [BattlefieldState, BattlefieldState];
  chain: ChainItem[];
  chainPriority: Seat | null;
  chainPasses: number;
  showdown: ShowdownState | null;
  pendingChoice: PendingChoice | null;
  pendingQueue: QueuedTrigger[];
  phaseResume?: 'after_awaken' | 'after_beginning' | 'after_ending' | null;
  winner: Seat | null;
  winReason: string | null;
  nextUid: number;
  log: LogEvent[];
  actionHistory: Action[];
  meta: MatchConfig;
}

export interface CupMatch {
  round: number;
  opponentDeckId: string;
  difficulty: AiDifficulty;
  winner: Seat | null;
  seed: number;
}

export interface CupState {
  version: number;
  playerDeckId: string;
  playerCustom?: DeckPreset;
  currentRound: number;
  rounds: CupMatch[];
  champion: boolean;
  eliminated: boolean;
}

export interface CombatForecast {
  battlefieldIndex: 0 | 1;
  attackerSeat: Seat;
  defenderSeat: Seat;
  attackerTotalMight: number;
  defenderTotalMight: number;
  attackers: Array<{
    uid: string;
    cardId: string;
    baseMight: number;
    combatMight: number;
    stunned: boolean;
    willDie: boolean;
    keywords: Keyword[];
  }>;
  defenders: Array<{
    uid: string;
    cardId: string;
    baseMight: number;
    combatMight: number;
    stunned: boolean;
    willDie: boolean;
    keywords: Keyword[];
  }>;
  outcome: 'attacker_wins' | 'defender_wins' | 'mutual_wipe' | 'stalemate_recall';
  willConquer: boolean;
  isFinalPointRestricted: boolean;
  notes: string[];
}
