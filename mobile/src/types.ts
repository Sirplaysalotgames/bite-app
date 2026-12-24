export type Role = 'human' | 'hunter' | 'vampire' | 'revenant' | 'necromancer' | 'krampus' | 'werewolf';

export type BiteCardId =
  | 'bait'
  | 'bible'
  | 'bite'
  | 'cross'
  | 'crossbow'
  | 'cure'
  | 'curse'
  | 'daylight'
  | 'dodge'
  | 'feed'
  | 'garlic'
  | 'hallowed_ground'
  | 'heal'
  | 'holy_water'
  | 'mind_control'
  | 'mist_form'
  | 'mob'
  | 'padding'
  | 'peace'
  | 'revolver'
  | 'stake'
  | 'suspicion'
  | 'terror'
  | 'torch'
  | 'turned'
  | 'vervain'
  | 'wound'
  // Revenant Expansion cards
  | 'blood_lust'
  | 'claws'
  | 'eclipse'
  | 'hallucination'
  | 'haunted'
  | 'horror'
  | 'poison'
  | 'possession'
  | 'rage'
  | 'reburial'
  | 'revelation'
  | 'vengeance'
  | 'remains'
  // Ghost Expansion cards
  | 'blood_ritual'
  | 'fright'
  | 'knocked_out'
  | 'madness'
  | 'seeing_things'
  | 'truth'
  // Necromancer Expansion cards
  | 'sigil'
  | 'disintegration'
  | 'hunger'
  | 'infect'
  | 'protect'
  | 'regenerate'
  // Krampus Expansion cards
  | 'christmas_spirit'
  | 'coal'
  | 'hot_coal'
  | 'coco'
  | 'cracker'
  | 'fruit_cake'
  | 'gift'
  | 'mistletoe'
  | 'nog'
  | 'nut_cracker'
  | 'possessed_gift'
  | 'pud'
  | 'ruten'
  | 'silver_bells'
  | 'snowball'
  | 'spoiled_nog'
  // Werewolf Expansion cards
  | 'full_moon'
  | 'silver_bullet'
  | 'wolf_bite'
  | 'wolfsbane'
  | 'eye_for_an_eye'
  | 'heightened_senses'
  | 'loyalty'
  | 'maul'
  | 'tough_skin'
  | 'vampiric_scent'
  | 'wolf_venom';

export type GamePhase =
  | 'lobby'
  | 'daylight_window'
  | 'select_pick1'
  | 'select_pick2'
  | 'pre_resolve'
  | 'mob_discard'
  | 'play_phase'
  | 'resolving_choices'
  | 'round_end'
  | 'game_over';

export interface CardInstance {
  uid: string;
  cardId: BiteCardId;
  revealed?: boolean;
}

export interface PlayAssignment {
  cardUid: string;
  targetId: string;
}

export interface LastSentSummary {
  round: number;
  summaryText: string;
}

export interface RoleDistribution {
  vampires: number;
  hunters: number;
  humans: number;
  revenants?: number;
  necromancers?: number;
  krampus?: number;
  werewolves?: number;
}

export interface PlayerView {
  id: string;
  name: string;
  crest: string;
  isBot: boolean;
  isHost: boolean;
  isSelf: boolean;
  isAlly: boolean;
  isKnownNecromancer?: boolean;
  isWolfAlly?: boolean;
  isWolf?: boolean;
  wolfTransformed?: boolean;
  isHybrid?: boolean;
  connected: boolean;
  alive: boolean;
  isZombie?: boolean;
  isGhost?: boolean;
  knockedOut?: boolean;
  nonStatus?: 'naughty' | 'nice' | null;
  nonRevealed?: boolean;
  nonKnownToKrampus?: boolean;
  wounds: number;
  biteTokens: number;
  keepDownCount: number;
  revealedKeepDown?: BiteCardId[];
  revealedKeepDownItems?: CardInstance[];
  keepUp: BiteCardId[];
  keepUpItems?: CardInstance[];
  roundInstantsReceived: BiteCardId[];
  roundInstantItems?: CardInstance[];
  roleRevealed: boolean;
  turnedRevealed: boolean;
  curedOriginal: boolean;
  hasSealed: boolean;
  revealedRole: Role | null;
  isKnownVampire: boolean;
  readyForNextRound: boolean;
}

export interface PromptOption {
  uid: string;
  cardId: BiteCardId;
  name?: string;
}

export interface ActionPrompt {
  id: string;
  type:
    | 'choose_revolver_target'
    | 'choose_crossbow_target'
    | 'discard_keep_down'
    | 'choose_mob_discard'
    | 'suspicion_flip'
    | 'choose_defense'
    | 'choose_heal_type'
    | 'choose_feed_save'
    | 'choose_eclipse'
    | 'choose_hallucination_targets'
    | 'choose_horror_target'
    | 'choose_blood_lust_target'
    | 'choose_rage_targets'
    | 'choose_seeing_things_target'
    | 'choose_fright_discard'
    | 'choose_protect_target'
    | 'choose_christmas_spirit'
    | 'choose_gift_action'
    | 'choose_pud_action'
    | 'choose_mistletoe_target'
    | 'choose_ruten_target'
    | 'choose_snowball_target'
    | 'choose_cracker_target'
    | 'choose_eye_for_an_eye_target'
    | 'choose_wolfsbane_block'
    | 'choose_loyalty_target';
  playerId: string;
  actingPlayerId?: string;
  possessedTargetName?: string | null;
  possessionCardUid?: string | null;
  sourceCardUid?: string | null;
  drawnCard?: CardInstance;
  title: string;
  subtitle: string;
  allowSelf?: boolean;
  canFlipRole?: boolean;
  options?: PromptOption[];
  healMeta?: { availWounds: number; availBites: number };
  incoming?: {
    wounds: number;
    bites: number;
    stakesAsWound: number;
    lethalStakes: number;
  };
}

export interface RoundReportEntry {
  playerId: string;
  playerName: string;
  crest: string;
  beforeWounds: number;
  afterWounds: number;
  beforeBites: number;
  afterBites: number;
  woundsTaken: number;
  stakesTaken: number;
  bitesTaken: number;
  blockedTotal: number;
  healsUsed: number;
  eliminated: boolean;
  revealedRole: Role | null;
}

export interface EliminatedNotice {
  playerId: string;
  playerName: string;
  crest: string;
  role: Role;
  isZombie?: boolean;
  wasTurned?: boolean;
  isTurnedHunter?: boolean;
  stakedVamp?: boolean;
}

export interface HolyWaterRevealNotice {
  playerId: string;
  playerName: string;
  crest: string;
  role: Role | null;
  wasTurned: boolean;
}

export interface CuredNotice {
  playerId: string;
  playerName: string;
  crest: string;
  wasOriginal: boolean;
  nullifiedTurned: boolean;
  cardUid?: string;
}

export interface RoundReport {
  round: number;
  events: string[];
  entries: RoundReportEntry[];
  newlyEliminated: EliminatedNotice[];
  holyWaterReveals?: HolyWaterRevealNotice[];
  curedNotices?: CuredNotice[];
  vampireCheckMessage: string | null;
  zombieCheckMessage?: string | null;
  wolfCheckMessage?: string | null;
}

export interface FinalPlayerSummary {
  id: string;
  name: string;
  crest: string;
  role: Role;
  isZombie?: boolean;
  wolfTransformed?: boolean;
  isHybrid?: boolean;
  nonStatus?: 'naughty' | 'nice' | null;
  nonRevealed?: boolean;
  turnedCount: number;
  isTurnedHunter: boolean;
  curedOriginal: boolean;
  wounds: number;
  biteTokens: number;
  alive: boolean;
  isBot: boolean;
}

export interface FinalResults {
  winner: 'vampires' | 'town' | 'turned_hunter' | 'revenant' | 'necromancer' | 'krampus' | 'werewolves' | 'hybrid' | 'draw';
  title: string;
  subtitle: string;
  roundsPlayed: number;
  players: FinalPlayerSummary[];
}

export interface RevenantRisenNotice {
  playerId: string;
  playerName: string;
  crest: string;
}

export interface RemainsFoundNotice {
  playerId: string;
  playerName: string;
  crest: string;
}

export interface RevenantDamagedNotice {
  playerId: string;
  playerName: string;
  crest: string;
  attackerName: string;
  wounds: number;
  maxWounds: number;
  finalDeath: boolean;
}

export interface TruthRevealNotice {
  playerId: string;
  playerName: string;
  crest: string;
  role: Role;
}

export interface GhostRevivedNotice {
  playerId: string;
  playerName: string;
  crest: string;
  reviverName: string;
}

export interface ZombieNotice {
  playerId: string;
  playerName: string;
  crest: string;
  role?: Role;
  reason: string;
  causeCardId?: 'sigil' | 'infect';
  causeCardUid?: string | null;
}

export interface DisintegrationNotice {
  senderId: string | null;
  senderName: string;
  targetId: string;
  targetName: string;
  cardUid: string;
}

export interface KrampusNotice {
  playerId: string;
  playerName: string;
  crest: string;
  slain: boolean;
}

export interface NonRevealNotice {
  playerId: string;
  playerName: string;
  crest: string;
  nonStatus: 'naughty' | 'nice';
  toKrampusOnly: boolean;
}

export interface WolfTransformNotice {
  playerId: string;
  playerName: string;
  crest: string;
  wasAlpha?: boolean;
}

export interface HybridNotice {
  playerId: string;
  playerName: string;
  crest: string;
}

export interface PossessedTargetView {
  id: string;
  name: string;
  crest: string;
  hand?: CardInstance[];
  chosenCards: CardInstance[];
  pendingDraftUid?: string | null;
  mustPlayAttack?: boolean;
  possessionCardUid?: string | null;
}

export interface GameStateView {
  code: string;
  phase: GamePhase;
  round: number;
  deckRemaining: number;
  revenantEnabled?: boolean;
  revenantDeckRemaining?: number;
  ghostEnabled?: boolean;
  ghostDeckRemaining?: number;
  necromancerEnabled?: boolean;
  zombieDeckRemaining?: number;
  krampusEnabled?: boolean;
  krampusDeckRemaining?: number;
  werewolfEnabled?: boolean;
  werewolfDeckRemaining?: number;
  daylightActive: boolean;
  roundPeaceCount: number;
  roundHolyWaterReveals: HolyWaterRevealNotice[];
  roundCuredNotices: CuredNotice[];
  roundRevenantRisenNotices?: RevenantRisenNotice[];
  roundRevenantDamagedNotices?: RevenantDamagedNotice[];
  roundRemainsFoundNotices?: RemainsFoundNotice[];
  roundTruthReveals?: TruthRevealNotice[];
  roundGhostRevivedNotices?: GhostRevivedNotice[];
  roundZombieNotices?: ZombieNotice[];
  roundDisintegrationNotices?: DisintegrationNotice[];
  roundKrampusNotices?: KrampusNotice[];
  roundNonRevealNotices?: NonRevealNotice[];
  roundWolfTransformNotices?: WolfTransformNotice[];
  roundHybridNotices?: HybridNotice[];
  passLeftTargetName: string | null;
  passFromName?: string | null;
  minPlayers: number;
  maxPlayers: number;
  roleDistribution: RoleDistribution | null;
  turnTimerSeconds: number;
  turnDeadline: number | null;
  hostId: string;
  viewerId: string;
  isHost: boolean;
  myRole: Role | null;
  myIsRisenRevenant?: boolean;
  myIsZombie?: boolean;
  myIsKrampus?: boolean;
  myIsWolf?: boolean;
  myIsTransformedWolf?: boolean;
  myIsHybrid?: boolean;
  myHybridDeckChoice?: 'main' | 'wolf' | 'both' | null;
  myKnownWolfAllyIds?: string[];
  myNonStatus?: 'naughty' | 'nice' | null;
  myNonRevealed?: boolean;
  myKnownNecromancerId?: string | null;
  myIsGhost?: boolean;
  myKnockedOut?: boolean;
  myPossessedBy?: string | null;
  possessedTargets?: PossessedTargetView[];
  myIsTurned: boolean;
  myIsTurnedHunter: boolean;
  myCuredOriginal: boolean;
  myKnowsTeammates: boolean;
  myAlive: boolean;
  myWounds: number;
  myBiteTokens: number;
  myUnderTerror: boolean;
  myMustPlayAttack: boolean;
  myHand: CardInstance[];
  myChosenCards: CardInstance[];
  myPendingDraftUid: string | null;
  myPendingPlayAssignments: PlayAssignment[] | null;
  myKeepDown: CardInstance[];
  myKeepUp: CardInstance[];
  myRoundCardsReceived?: BiteCardId[];
  myRoundCardItemsReceived?: CardInstance[];
  roundCardsResolved?: boolean;
  myLastSentSummary: LastSentSummary | null;
  myPrompts: ActionPrompt[];
  pendingPromptCount: number;
  pendingPromptNames?: string[];
  myCanPlayDaylight: boolean;
  myCanPreResolve: boolean;
  knownAllyIds: string[];
  players: PlayerView[];
  lastRoundReport: RoundReport | null;
  finalResults: FinalResults | null;
}
