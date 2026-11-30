export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

export type Rank =
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | 'T'
  | 'J'
  | 'Q'
  | 'K'
  | 'A';

export interface Card {
  readonly rank: Rank;
  readonly suit: Suit;
}

export type HandCategory =
  | 'high-card'
  | 'pair'
  | 'two-pair'
  | 'three-of-a-kind'
  | 'straight'
  | 'flush'
  | 'full-house'
  | 'four-of-a-kind'
  | 'straight-flush'
  | 'royal-flush';

export interface HandResult {
  category: HandCategory;
  categoryRank: number;
  tiebreakers: number[];
  bestFive: Card[];
  /** Only the cards that really build the combination: no kickers, empty for a high card. */
  comboCards: Card[];
}

export type BettingRound = 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';

export type PlayerActionType =
  | 'fold'
  | 'check'
  | 'call'
  | 'raise'
  | 'allin'
  | 'small-blind'
  | 'big-blind';

export interface PlayerAction {
  type: PlayerActionType;
  amount: number;
  seatId: string;
  at: number;
}

export type BotArchetype = 'tight' | 'aggressive' | 'calculating';

export interface PlayerSeat {
  id: string;
  seat: number;
  name: string;
  avatarId: string;
  isHuman: boolean;
  chips: number;
  bet: number;
  committed: number;
  holeCards: Card[];
  folded: boolean;
  allIn: boolean;
  sittingOut: boolean;
  vacant: boolean;
  isDealer: boolean;
  isSmallBlind: boolean;
  isBigBlind: boolean;
  hasActed: boolean;
  lastAction: PlayerAction | null;
  archetype: BotArchetype | null;
  connected: boolean;
}

export interface SidePot {
  id: string;
  amount: number;
  eligibleSeatIds: string[];
}

export interface WinnerInfo {
  seatId: string;
  amount: number;
  hand: HandResult | null;
}

export type FeltTheme = 'emerald' | 'sapphire' | 'ruby' | 'graphite' | 'amethyst';

export type HallTheme = 'night' | 'vip' | 'emerald' | 'bordeaux';

export type PanelStyle = 'auto' | 'dark' | 'marble' | 'gold';

export type CardFaceStyle = 'lounge' | 'classic' | 'fourcolor' | 'vip' | 'carbon';

export type CardBackStyle = 'lounge' | 'gold' | 'emerald' | 'sapphire' | 'carbon';

export type TableStatus = 'waiting' | 'playing' | 'collecting' | 'hand-complete';

export interface CollectedChips {
  seatId: string;
  amount: number;
}

export interface TableConfig {
  roomId: string;
  roomNameKey: string;
  smallBlind: number;
  bigBlind: number;
  maxSeats: number;
  buyIn: number;
  felt: FeltTheme;
}

export interface TableLogEntry {
  id: string;
  at: number;
  seatId?: string;
  textKey: string;
  params?: Record<string, string | number>;
}

export interface TableState {
  id: string;
  config: TableConfig;
  seats: PlayerSeat[];
  community: Card[];
  deck: Card[];
  pot: number;
  sidePots: SidePot[];
  currentBet: number;
  minRaise: number;
  round: BettingRound;
  activeSeatId: string | null;
  dealerSeatId: string | null;
  handNumber: number;
  status: TableStatus;
  winners: WinnerInfo[];
  showdown: Record<string, HandResult>;
  log: TableLogEntry[];
  turnStartedAt: number;
  turnDurationMs: number;
  seed: number;
  collectedBets: CollectedChips[];
  collectingAt: number;
  pendingStreet: BettingRound | null;
}

export type RoomTier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';

export interface ClubRoom {
  id: string;
  nameKey: string;
  descriptionKey: string;
  tier: RoomTier;
  smallBlind: number;
  bigBlind: number;
  minBuyIn: number;
  maxBuyIn: number;
  seats: number;
  playersOnline: number;
}

export type LeagueTier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';

export type Language = 'ru' | 'en';

export interface UserProfile {
  id: string;
  nickname: string;
  avatarId: string;
  chips: number;
  gold: number;
  league: LeagueTier;
  handsPlayed: number;
  handsWon: number;
  lastBonusAt: number | null;
  streak: number;
  createdAt: number;
}

export interface GameSettings {
  sound: boolean;
  music: boolean;
  animations: boolean;
  fourColor: boolean;
  language: Language;
  felt: FeltTheme;
  hall: HallTheme;
  panels: PanelStyle;
  cardFace: CardFaceStyle;
  cardBack: CardBackStyle;
}

export type ChatChannel = 'general' | 'table';

export interface ChatMessage {
  id: string;
  author: string;
  avatarId: string;
  text: string;
  at: number;
  self: boolean;
}

export interface ClubFriend {
  id: string;
  name: string;
  avatarId: string;
  online: boolean;
  roomKey: string;
}

export type Screen = 'lobby' | 'table';

export interface LegalActions {
  canCheck: boolean;
  canCall: boolean;
  callAmount: number;
  canRaise: boolean;
  minRaiseTo: number;
  maxRaiseTo: number;
  canAllIn: boolean;
  allInAmount: number;
}

export interface BotProfile {
  id: string;
  name: string;
  avatarId: string;
  archetype: BotArchetype;
  taglineKey: string;
}

export interface BotDecision {
  type: 'fold' | 'check' | 'call' | 'raise' | 'allin';
  amount?: number;
}
