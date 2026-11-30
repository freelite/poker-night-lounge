import type {
  BotArchetype,
  BotDecision,
  BotProfile,
  Card,
  HandResult,
  PlayerSeat,
  TableState,
} from '../types/poker';
import {
  compareHands,
  createDeck,
  evaluateHand,
  legalActions,
  mulberry32,
  totalPot,
} from '../engine/pokerEngine';

export const BOT_ROSTER: readonly BotProfile[] = [
  {
    id: 'bot-alex',
    name: 'Алекс',
    avatarId: 'b1',
    archetype: 'calculating',
    taglineKey: 'bot.tag.calculating',
  },
  {
    id: 'bot-marina',
    name: 'Марина',
    avatarId: 'b2',
    archetype: 'tight',
    taglineKey: 'bot.tag.tight',
  },
  {
    id: 'bot-dmitry',
    name: 'Дмитрий',
    avatarId: 'b3',
    archetype: 'aggressive',
    taglineKey: 'bot.tag.aggressive',
  },
  {
    id: 'bot-elena',
    name: 'Елена',
    avatarId: 'b4',
    archetype: 'calculating',
    taglineKey: 'bot.tag.calculating',
  },
  {
    id: 'bot-max',
    name: 'Макс',
    avatarId: 'b5',
    archetype: 'aggressive',
    taglineKey: 'bot.tag.aggressive',
  },
  {
    id: 'bot-sofia',
    name: 'София',
    avatarId: 'b6',
    archetype: 'tight',
    taglineKey: 'bot.tag.tight',
  },
  {
    id: 'bot-igor',
    name: 'Игорь',
    avatarId: 'b7',
    archetype: 'calculating',
    taglineKey: 'bot.tag.calculating',
  },
  {
    id: 'bot-nika',
    name: 'Ника',
    avatarId: 'b8',
    archetype: 'aggressive',
    taglineKey: 'bot.tag.aggressive',
  },
] as const;
interface Personality {
  aggression: number;
  callMargin: number;
  bluff: number;
  raiseScale: number;
  slowPlay: number;
}

const PERSONALITY: Record<BotArchetype, Personality> = {
  tight: {
    aggression: 0.3,
    callMargin: 0.11,
    bluff: 0.02,
    raiseScale: 0.55,
    slowPlay: 0.25,
  },
  aggressive: {
    aggression: 0.74,
    callMargin: -0.05,
    bluff: 0.17,
    raiseScale: 0.95,
    slowPlay: 0.04,
  },
  calculating: {
    aggression: 0.52,
    callMargin: 0.03,
    bluff: 0.08,
    raiseScale: 0.72,
    slowPlay: 0.12,
  },
};

function liveOpponents(state: TableState, seatId: string): number {
  return state.seats.filter((seat) => seat.id !== seatId && !seat.folded).length;
}

export function estimateEquity(
  hole: Card[],
  community: Card[],
  opponents: number,
  seed: number,
): number {
  if (hole.length < 2) return 0.5;
  const known = new Set([...hole, ...community].map((card) => `${card.rank}${card.suit}`));
  const deck = createDeck().filter((card) => !known.has(`${card.rank}${card.suit}`));
  const rng = mulberry32(seed >>> 0);
  const iterations = 96;
  const enemyCount = Math.max(1, Math.min(opponents, 5));
  const needCards = enemyCount * 2 + (5 - community.length);
  let score = 0;

  for (let iteration = 0; iteration < iterations; iteration += 1) {
    const pool = deck.slice();
    for (let k = 0; k < needCards; k += 1) {
      const j = k + Math.floor(rng() * (pool.length - k));
      const a = pool[k] as Card;
      const b = pool[j] as Card;
      pool[k] = b;
      pool[j] = a;
    }
    const board: Card[] = [...community];
    let pointer = enemyCount * 2;
    while (board.length < 5) {
      const card = pool[pointer] as Card | undefined;
      if (!card) break;
      board.push(card);
      pointer += 1;
    }
    const hero = evaluateHand([...hole, ...board]);
    let beaten = false;
    let tied = false;
    for (let enemy = 0; enemy < enemyCount; enemy += 1) {
      const first = pool[enemy * 2] as Card | undefined;
      const second = pool[enemy * 2 + 1] as Card | undefined;
      if (!first || !second) continue;
      const opponent = evaluateHand([first, second, ...board]);
      const delta = compareHands(opponent, hero);
      if (delta > 0) {
        beaten = true;
        break;
      }
      if (delta === 0) tied = true;
    }
    if (!beaten) score += tied ? 1 / (enemyCount + 1) : 1;
  }

  return score / iterations;
}

export function estimateHandStrength(state: TableState, seat: PlayerSeat): number {
  if (seat.holeCards.length < 2) return 0;
  const opponents = Math.max(1, liveOpponents(state, seat.id));
  const seed = state.seed + state.handNumber * 104729 + seat.seat * 7919 + state.community.length * 31;
  return estimateEquity(seat.holeCards, state.community, opponents, seed);
}

export function currentHandResult(state: TableState, seat: PlayerSeat): HandResult | null {
  if (seat.holeCards.length < 2 || state.community.length + seat.holeCards.length < 5) return null;
  return evaluateHand([...seat.holeCards, ...state.community]);
}

function raiseDecision(
  state: TableState,
  seat: PlayerSeat,
  scale: number,
  seed: number,
): BotDecision {
  const legal = legalActions(state, seat.id);
  if (!legal.canRaise) {
    return legal.canCall ? { type: 'call' } : { type: 'check' };
  }
  const rng = mulberry32(seed);
  const toCall = Math.max(0, state.currentBet - seat.bet);
  const potAfterCall = totalPot(state) + toCall;
  const variance = 0.65 + rng() * 0.7;
  let target = seat.bet + toCall + Math.round(potAfterCall * scale * variance);
  target = Math.max(legal.minRaiseTo, Math.min(legal.maxRaiseTo, target));
  if (target >= legal.maxRaiseTo) {
    return { type: 'allin' };
  }
  return { type: 'raise', amount: target };
}

export function decideBot(state: TableState, seat: PlayerSeat): BotDecision {
  const archetype = seat.archetype ?? 'calculating';
  const personality = PERSONALITY[archetype];
  const legal = legalActions(state, seat.id);
  const seed =
    (state.seed + state.handNumber * 3571 + seat.seat * 131 + Math.round(state.turnStartedAt % 9973)) >>>
    0;
  const rng = mulberry32(seed);

  if (!legal.canCheck && !legal.canCall) return { type: 'check' };

  const equity = estimateHandStrength(state, seat);
  const toCall = Math.max(0, state.currentBet - seat.bet);
  const pot = totalPot(state);
  const potOdds = toCall > 0 ? toCall / (pot + toCall) : 0;
  const stackRatio = seat.chips / Math.max(1, seat.chips + seat.committed);
  const committedPressure = seat.committed > 0 ? 0.02 : 0;
  const threshold = 0.56 + (1 - personality.aggression) * 0.14 - committedPressure;

  if (legal.canCheck) {
    const valueBet = equity > threshold;
    const semiBluff = equity < 0.32 && rng() < personality.bluff;
    if (valueBet && rng() < personality.aggression + 0.24) {
      return raiseDecision(state, seat, personality.raiseScale, seed + 17);
    }
    if (semiBluff) {
      return raiseDecision(state, seat, personality.raiseScale * 0.55, seed + 29);
    }
    return { type: 'check' };
  }

  const required = potOdds + personality.callMargin;
  if (equity < required) {
    const cheapCall = toCall <= Math.max(state.config.smallBlind * 2, seat.chips * 0.04);
    if (cheapCall && equity > potOdds * 0.8 && rng() < 0.4) return { type: 'call' };
    return { type: 'fold' };
  }

  const allInPressure = toCall >= seat.chips;
  if (allInPressure) {
    if (equity > required + 0.12 && rng() < 0.7) return { type: 'call' };
    return { type: 'fold' };
  }

  const strong = equity > 0.58 + (1 - personality.aggression) * 0.12;
  const slowPlay = strong && rng() < personality.slowPlay;
  if (strong && !slowPlay && rng() < personality.aggression) {
    return raiseDecision(state, seat, personality.raiseScale, seed + 41);
  }
  if (stackRatio < 0.22 && strong && rng() < personality.aggression + 0.1) {
    return { type: 'allin' };
  }
  if (equity > 0.42 && rng() < personality.bluff * 0.6) {
    return raiseDecision(state, seat, personality.raiseScale * 0.5, seed + 53);
  }
  return { type: 'call' };
}

export function botDelayMs(state: TableState, seat: PlayerSeat): number {
  const seed =
    (state.seed + state.handNumber * 613 + seat.seat * 197 + Math.round(state.turnStartedAt % 4093)) >>>
    0;
  const rng = mulberry32(seed);
  const archetype = seat.archetype ?? 'calculating';
  const base = archetype === 'calculating' ? 1650 : archetype === 'aggressive' ? 1050 : 1300;
  return Math.round(base + rng() * 1900);
}

export function pickBots(
  seed: number,
  count: number,
  excludeNames: readonly string[] = [],
): BotProfile[] {
  const rng = mulberry32(seed);
  const taken = new Set(excludeNames.map((name) => name.trim().toLowerCase()));
  const pool = BOT_ROSTER.filter((bot) => !taken.has(bot.name.trim().toLowerCase()));
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const a = pool[i] as BotProfile;
    const b = pool[j] as BotProfile;
    pool[i] = b;
    pool[j] = a;
  }
  return pool.slice(0, Math.min(count, pool.length));
}
