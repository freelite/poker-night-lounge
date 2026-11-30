import type { Card, HandCategory, HandResult, Rank, Suit } from '../types/poker';

/**
 * The one and only hand ranker of the club. Everything that needs to know
 * what a player holds — the live «Ваша комбинация» block, the gold rim on the
 * cloth, the showdown and the split-pot payout — reads this module:
 * it never duplicates a kicker rule or a wheel exception anywhere else.
 */

export const RANKS: readonly Rank[] = [
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  'T',
  'J',
  'Q',
  'K',
  'A',
] as const;

export const SUITS: readonly Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'] as const;

export const RANK_VALUE: Record<Rank, number> = {
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  T: 10,
  J: 11,
  Q: 12,
  K: 13,
  A: 14,
};

export const CATEGORY_RANK: Record<HandCategory, number> = {
  'high-card': 1,
  pair: 2,
  'two-pair': 3,
  'three-of-a-kind': 4,
  straight: 5,
  flush: 6,
  'full-house': 7,
  'four-of-a-kind': 8,
  'straight-flush': 9,
  'royal-flush': 10,
};

/** Stable width-unaware id of a card: one key space for hands, board and combo. */
export function cardId(card: Card): string {
  return `${card.rank}-${card.suit}`;
}

/** A-2-3-4-5 is a five-high straight: the ace plays low, never high. */
function straightHigh(values: number[]): number | null {
  const unique = Array.from(new Set(values)).sort((a, b) => b - a);
  if (unique[0] === 14) unique.push(1);
  for (let index = 0; index + 4 < unique.length; index += 1) {
    if ((unique[index] as number) - (unique[index + 4] as number) === 4) {
      return unique[index] as number;
    }
  }
  return null;
}

/**
 * The glowing cards of the combination: only the cards that physically build
 * it, never a kicker. One card for a bare high card, two for a pair, four for
 * two pairs, three for trips, four for quads, all five for every five-card hand.
 */
function comboFromFive(cards: readonly Card[], category: HandCategory): Card[] {
  const count = new Map<number, number>();
  for (const card of cards) {
    const value = RANK_VALUE[card.rank];
    count.set(value, (count.get(value) ?? 0) + 1);
  }
  if (category === 'high-card') {
    const highest = cards.reduce<Card | null>(
      (best, card) =>
        best === null || RANK_VALUE[card.rank] > RANK_VALUE[best.rank] ? card : best,
      null,
    );
    return highest ? [highest] : [];
  }
  if (
    category === 'pair' ||
    category === 'two-pair' ||
    category === 'three-of-a-kind' ||
    category === 'four-of-a-kind'
  ) {
    return cards.filter((card) => (count.get(RANK_VALUE[card.rank]) ?? 0) >= 2);
  }
  return [...cards];
}

function makeResult(
  category: HandCategory,
  tiebreakers: number[],
  bestFive: Card[],
  comboCards: Card[],
): HandResult {
  return {
    category,
    categoryRank: CATEGORY_RANK[category],
    tiebreakers,
    bestFive,
    comboCards,
  };
}

function evaluateFive(cards: readonly Card[]): HandResult {
  const five = [...cards];
  const values = five.map((card) => RANK_VALUE[card.rank]).sort((a, b) => b - a);
  const counts = new Map<number, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  const groups = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const flush = five.every((card) => card.suit === five[0]?.suit);
  const straight = straightHigh(values);

  if (flush && straight !== null) {
    const category: HandCategory = straight === 14 ? 'royal-flush' : 'straight-flush';
    return makeResult(category, [straight], five, comboFromFive(five, category));
  }
  if (groups[0]?.[1] === 4) {
    const quad = groups[0][0];
    const kicker = groups[1]?.[0] ?? 0;
    return makeResult(
      'four-of-a-kind',
      [quad, kicker],
      five,
      comboFromFive(five, 'four-of-a-kind'),
    );
  }
  if (groups[0]?.[1] === 3 && (groups[1]?.[1] ?? 0) >= 2) {
    return makeResult(
      'full-house',
      [groups[0][0], groups[1]?.[0] ?? 0],
      five,
      comboFromFive(five, 'full-house'),
    );
  }
  if (flush) {
    return makeResult('flush', values, five, comboFromFive(five, 'flush'));
  }
  if (straight !== null) {
    return makeResult('straight', [straight], five, comboFromFive(five, 'straight'));
  }
  if (groups[0]?.[1] === 3) {
    const kickers = groups
      .slice(1)
      .map((group) => group[0])
      .sort((a, b) => b - a);
    return makeResult(
      'three-of-a-kind',
      [groups[0][0], ...kickers],
      five,
      comboFromFive(five, 'three-of-a-kind'),
    );
  }
  if (groups[0]?.[1] === 2 && groups[1]?.[1] === 2) {
    const pairs = [groups[0][0], groups[1][0]].sort((a, b) => b - a);
    const kicker = groups[2]?.[0] ?? 0;
    return makeResult(
      'two-pair',
      [pairs[0] as number, pairs[1] as number, kicker],
      five,
      comboFromFive(five, 'two-pair'),
    );
  }
  if (groups[0]?.[1] === 2) {
    const kickers = groups
      .slice(1)
      .map((group) => group[0])
      .sort((a, b) => b - a);
    return makeResult('pair', [groups[0][0], ...kickers], five, comboFromFive(five, 'pair'));
  }
  return makeResult('high-card', values, five, comboFromFive(five, 'high-card'));
}

function combinationsOfFive(cards: readonly Card[]): Card[][] {
  const result: Card[][] = [];
  const n = cards.length;
  for (let a = 0; a < n - 4; a += 1) {
    for (let b = a + 1; b < n - 3; b += 1) {
      for (let c = b + 1; c < n - 2; c += 1) {
        for (let d = c + 1; d < n - 1; d += 1) {
          for (let e = d + 1; e < n; e += 1) {
            result.push([
              cards[a] as Card,
              cards[b] as Card,
              cards[c] as Card,
              cards[d] as Card,
              cards[e] as Card,
            ]);
          }
        }
      }
    }
  }
  return result;
}

/** Positive when `a` beats `b`, zero on a true split, negative otherwise. */
export function compareHands(a: HandResult, b: HandResult): number {
  if (a.categoryRank !== b.categoryRank) return a.categoryRank - b.categoryRank;
  const length = Math.max(a.tiebreakers.length, b.tiebreakers.length);
  for (let index = 0; index < length; index += 1) {
    const left = a.tiebreakers[index] ?? 0;
    const right = b.tiebreakers[index] ?? 0;
    if (left !== right) return left - right;
  }
  return 0;
}

/** The best five-card hand out of two to seven cards (the full card pool). */
export function evaluateHand(cards: readonly Card[]): HandResult {
  if (cards.length >= 5) {
    let best: HandResult | null = null;
    for (const combo of combinationsOfFive(cards)) {
      const result = evaluateFive(combo);
      if (best === null || compareHands(result, best) > 0) best = result;
    }
    return best as HandResult;
  }
  const sorted = [...cards].sort((a, b) => RANK_VALUE[b.rank] - RANK_VALUE[a.rank]);
  const counts = new Map<number, number>();
  for (const card of sorted) {
    const value = RANK_VALUE[card.rank];
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  const groups = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  if (groups[0]?.[1] === 2) {
    const kickers = groups
      .slice(1)
      .map((group) => group[0])
      .sort((a, b) => b - a);
    return makeResult('pair', [groups[0][0], ...kickers], sorted, comboFromFive(sorted, 'pair'));
  }
  return makeResult(
    'high-card',
    sorted.map((card) => RANK_VALUE[card.rank]),
    sorted,
    comboFromFive(sorted, 'high-card'),
  );
}

/**
 * The exact ids of the cards to rim in gold, in one call for all three places.
 * A bare high card is not a combination: from Stage 46 the rim appears strictly
 * from a pair upwards, so the lone highest card never glows on the preflop, the
 * flop, the turn, the river or in «Ваша комбинация».
 */
export function highlightCardIds(hand: HandResult | null | undefined): string[] {
  if (!hand || hand.categoryRank < CATEGORY_RANK.pair) return [];
  return hand.comboCards.map(cardId);
}

export interface RankedHand<T> {
  entry: T;
  hand: HandResult;
}

export interface HandRace<T> {
  best: HandResult | null;
  winners: T[];
  tied: boolean;
}

/**
 * One winner rule for the whole table: the best hand wins, identical hands
 * split the pot. Works for the main pot, every side pot and the showdown.
 */
export function rankHands<T>(entries: readonly RankedHand<T>[]): HandRace<T> {
  let best: HandResult | null = null;
  for (const entry of entries) {
    if (best === null || compareHands(entry.hand, best) > 0) best = entry.hand;
  }
  if (best === null) return { best: null, winners: [], tied: false };
  const winners = entries
    .filter((entry) => compareHands(entry.hand, best as HandResult) === 0)
    .map((entry) => entry.entry);
  return { best, winners, tied: winners.length > 1 };
}
