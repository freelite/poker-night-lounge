import type {
  BettingRound,
  Card,
  HandCategory,
  HandResult,
  LegalActions,
  PlayerSeat,
  Rank,
  SidePot,
  Suit,
  TableConfig,
  TableState,
} from '../types/poker';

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

export const SUIT_LABEL: Record<Suit, string> = {
  spades: 'S',
  hearts: 'H',
  diamonds: 'D',
  clubs: 'C',
};

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ rank, suit });
    }
  }
  return deck;
}

export function cardKey(card: Card): string {
  return `${card.rank}${card.suit}`;
}

export function mulberry32(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleDeck(deck: Card[], seed: number): Card[] {
  const rng = mulberry32(seed);
  const out = deck.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const a = out[i] as Card;
    const b = out[j] as Card;
    out[i] = b;
    out[j] = a;
  }
  return out;
}

function straightHigh(values: number[]): number | null {
  const unique = Array.from(new Set(values)).sort((a, b) => b - a);
  if (unique[0] === 14) unique.push(1);
  for (let i = 0; i + 4 < unique.length; i += 1) {
    if (unique[i] - unique[i + 4] === 4) return unique[i] as number;
  }
  return null;
}

function makeResult(
  category: HandCategory,
  tiebreakers: number[],
  bestFive: Card[],
  comboCards: Card[],
): HandResult {
  return { category, categoryRank: CATEGORY_RANK[category], tiebreakers, bestFive, comboCards };
}

/**
 * Only the cards that physically build the combination are highlighted:
 * 2 for a pair, 4 for two pairs, 3 for trips, 4 for quads, all 5 for every
 * five-card hand, and none at all for a bare high card (kickers never glow).
 */
function comboOf(
  category: HandCategory,
  cards: Card[],
  groups: readonly (readonly [number, number])[],
): Card[] {
  if (category === 'high-card') return [];
  if (
    category === 'pair' ||
    category === 'two-pair' ||
    category === 'three-of-a-kind' ||
    category === 'four-of-a-kind'
  ) {
    const matched = new Set(groups.filter((group) => group[1] >= 2).map((group) => group[0]));
    return cards.filter((card) => matched.has(RANK_VALUE[card.rank]));
  }
  return cards.slice();
}

function evaluateFive(cards: Card[]): HandResult {
  const values = cards.map((card) => RANK_VALUE[card.rank]).sort((a, b) => b - a);
  const counts = new Map<number, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  const groups = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const flush = cards.every((card) => card.suit === cards[0]?.suit);
  const straight = straightHigh(values);

  if (flush && straight !== null) {
    const category: HandCategory = straight === 14 ? 'royal-flush' : 'straight-flush';
    return makeResult(category, [straight], cards.slice(), comboOf(category, cards, groups));
  }
  if (groups[0]?.[1] === 4) {
    const quad = groups[0][0];
    const kicker = groups[1]?.[0] ?? 0;
    return makeResult(
      'four-of-a-kind',
      [quad, kicker],
      cards.slice(),
      comboOf('four-of-a-kind', cards, groups),
    );
  }
  if (groups[0]?.[1] === 3 && (groups[1]?.[1] ?? 0) >= 2) {
    return makeResult(
      'full-house',
      [groups[0][0], groups[1]?.[0] ?? 0],
      cards.slice(),
      comboOf('full-house', cards, groups),
    );
  }
  if (flush) {
    return makeResult('flush', values, cards.slice(), comboOf('flush', cards, groups));
  }
  if (straight !== null) {
    return makeResult('straight', [straight], cards.slice(), comboOf('straight', cards, groups));
  }
  if (groups[0]?.[1] === 3) {
    const kickers = groups
      .slice(1)
      .map((group) => group[0])
      .sort((a, b) => b - a);
    return makeResult(
      'three-of-a-kind',
      [groups[0][0], ...kickers],
      cards.slice(),
      comboOf('three-of-a-kind', cards, groups),
    );
  }
  if (groups[0]?.[1] === 2 && groups[1]?.[1] === 2) {
    const pairs = [groups[0][0], groups[1][0]].sort((a, b) => b - a);
    const kicker = groups[2]?.[0] ?? 0;
    return makeResult(
      'two-pair',
      [pairs[0] as number, pairs[1] as number, kicker],
      cards.slice(),
      comboOf('two-pair', cards, groups),
    );
  }
  if (groups[0]?.[1] === 2) {
    const kickers = groups
      .slice(1)
      .map((group) => group[0])
      .sort((a, b) => b - a);
    return makeResult(
      'pair',
      [groups[0][0], ...kickers],
      cards.slice(),
      comboOf('pair', cards, groups),
    );
  }
  return makeResult('high-card', values, cards.slice(), comboOf('high-card', cards, groups));
}

function combinationsOfFive(cards: Card[]): Card[][] {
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

export function compareHands(a: HandResult, b: HandResult): number {
  if (a.categoryRank !== b.categoryRank) return a.categoryRank - b.categoryRank;
  const length = Math.max(a.tiebreakers.length, b.tiebreakers.length);
  for (let i = 0; i < length; i += 1) {
    const left = a.tiebreakers[i] ?? 0;
    const right = b.tiebreakers[i] ?? 0;
    if (left !== right) return left - right;
  }
  return 0;
}

export function evaluateHand(cards: Card[]): HandResult {
  if (cards.length >= 5) {
    let best: HandResult | null = null;
    for (const combo of combinationsOfFive(cards)) {
      const result = evaluateFive(combo);
      if (best === null || compareHands(result, best) > 0) best = result;
    }
    return best as HandResult;
  }
  const sorted = cards.slice().sort((a, b) => RANK_VALUE[b.rank] - RANK_VALUE[a.rank]);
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
    return makeResult(
      'pair',
      [groups[0][0], ...kickers],
      sorted,
      comboOf('pair', sorted, groups),
    );
  }
  return makeResult(
    'high-card',
    sorted.map((card) => RANK_VALUE[card.rank]),
    sorted,
    [],
  );
}

export interface EnginePlayerInit {
  id: string;
  name: string;
  avatarId: string;
  isHuman: boolean;
  chips: number;
  archetype: PlayerSeat['archetype'];
}

export function createTable(
  config: TableConfig,
  players: EnginePlayerInit[],
  seed: number = Date.now(),
): TableState {
  const seats: PlayerSeat[] = players.slice(0, config.maxSeats).map((player, index) => ({
    id: player.id,
    seat: index,
    name: player.name,
    avatarId: player.avatarId,
    isHuman: player.isHuman,
    chips: player.chips,
    bet: 0,
    committed: 0,
    holeCards: [],
    folded: false,
    allIn: false,
    sittingOut: false,
    vacant: false,
    isDealer: false,
    isSmallBlind: false,
    isBigBlind: false,
    hasActed: false,
    lastAction: null,
    archetype: player.archetype,
    connected: true,
  }));

  return {
    id: `table-${seed}`,
    config,
    seats,
    community: [],
    deck: [],
    pot: 0,
    sidePots: [],
    currentBet: 0,
    minRaise: config.bigBlind,
    round: 'preflop',
    activeSeatId: null,
    dealerSeatId: null,
    handNumber: 0,
    status: 'waiting',
    winners: [],
    showdown: {},
    log: [],
    turnStartedAt: 0,
    turnDurationMs: 15000,
    seed,
    collectedBets: [],
    collectingAt: 0,
    pendingStreet: null,
  };
}

function nextIndex(
  seats: PlayerSeat[],
  from: number,
  predicate: (seat: PlayerSeat) => boolean,
): number {
  for (let step = 1; step <= seats.length; step += 1) {
    const index = (from + step) % seats.length;
    const seat = seats[index];
    if (seat && predicate(seat)) return index;
  }
  return -1;
}

function needsToAct(state: TableState, seat: PlayerSeat): boolean {
  return (
    !seat.vacant &&
    !seat.folded &&
    seat.chips > 0 &&
    (!seat.hasActed || seat.bet < state.currentBet)
  );
}

export function totalPot(state: TableState): number {
  return state.pot + state.seats.reduce((sum, seat) => sum + seat.bet, 0);
}

export function totalCommitted(state: TableState): number {
  return state.seats.reduce((sum, seat) => sum + seat.committed, 0);
}

export function computeSidePots(seats: PlayerSeat[]): SidePot[] {
  const levels = Array.from(
    new Set(seats.map((seat) => seat.committed).filter((value) => value > 0)),
  ).sort((a, b) => a - b);

  const pots: SidePot[] = [];
  let previous = 0;
  for (const level of levels) {
    const contributors = seats.filter((seat) => seat.committed >= level);
    const amount = (level - previous) * contributors.length;
    const eligible = contributors.filter((seat) => !seat.folded).map((seat) => seat.id);
    previous = level;
    if (amount <= 0 || eligible.length === 0) continue;
    const last = pots[pots.length - 1];
    const same = last !== undefined && last.eligibleSeatIds.join('|') === eligible.join('|');
    if (last && same) {
      last.amount += amount;
    } else {
      pots.push({ id: `pot-${pots.length + 1}`, amount, eligibleSeatIds: eligible });
    }
  }
  return pots;
}

function cloneState(state: TableState): TableState {
  return structuredClone(state);
}

function pushLog(
  state: TableState,
  at: number,
  textKey: string,
  params?: Record<string, string | number>,
  seatId?: string,
): void {
  state.log = [
    ...state.log.slice(-47),
    {
      id: `${state.handNumber}-${state.log.length}-${at}`,
      at,
      seatId,
      textKey,
      ...(params ? { params } : {}),
    },
  ];
}

function seatName(state: TableState, seatId: string): string {
  return state.seats.find((seat) => seat.id === seatId)?.name ?? '';
}

function commitChips(seat: PlayerSeat, amount: number): number {
  const paid = Math.max(0, Math.min(seat.chips, amount));
  seat.chips -= paid;
  seat.bet += paid;
  seat.committed += paid;
  if (seat.chips === 0) seat.allIn = true;
  return paid;
}

function refundUncalled(state: TableState): void {
  const contributors = state.seats
    .filter((seat) => seat.committed > 0)
    .sort((a, b) => b.committed - a.committed);
  if (contributors.length < 2) return;
  const top = contributors[0] as PlayerSeat;
  const second = contributors[1] as PlayerSeat;
  if (top.committed <= second.committed) return;
  const excess = top.committed - second.committed;
  top.chips += excess;
  top.committed -= excess;
  state.pot = Math.max(0, state.pot - excess);
}

function awardUncontested(state: TableState, winner: PlayerSeat, now: number): void {
  state.pot += state.seats.reduce((sum, seat) => sum + seat.bet, 0);
  for (const seat of state.seats) {
    seat.bet = 0;
    seat.hasActed = false;
  }
  refundUncalled(state);
  const amount = state.pot;
  winner.chips += amount;
  state.winners = [{ seatId: winner.id, amount, hand: null }];
  state.showdown = {};
  state.pot = 0;
  state.sidePots = [];
  state.collectedBets = [];
  state.collectingAt = 0;
  state.pendingStreet = null;
  state.status = 'hand-complete';
  state.round = 'showdown';
  state.activeSeatId = null;
  state.turnStartedAt = now;
  pushLog(state, now, 'log.winUncontested', { name: winner.name, amount }, winner.id);
}

function distributePot(
  state: TableState,
  pot: SidePot,
  evaluations: Map<string, HandResult>,
  now: number,
): void {
  const contenders = pot.eligibleSeatIds
    .map((id) => evaluations.get(id))
    .filter((value): value is HandResult => value !== undefined);
  if (contenders.length === 0) return;
  let best: HandResult | null = null;
  for (const hand of contenders) {
    if (best === null || compareHands(hand, best) > 0) best = hand;
  }
  if (best === null) return;
  const winnerIds = pot.eligibleSeatIds.filter((id) => {
    const hand = evaluations.get(id);
    return hand !== undefined && compareHands(hand, best) === 0;
  });
  if (winnerIds.length === 0) return;

  const share = Math.floor(pot.amount / winnerIds.length);
  let remainder = pot.amount - share * winnerIds.length;
  const ordered = state.seats
    .filter((seat) => winnerIds.includes(seat.id))
    .sort((a, b) => a.seat - b.seat);

  for (const winner of ordered) {
    const extra = remainder > 0 ? 1 : 0;
    remainder -= extra;
    const amount = share + extra;
    winner.chips += amount;
    const existing = state.winners.find((item) => item.seatId === winner.id);
    if (existing) {
      existing.amount += amount;
    } else {
      const hand = evaluations.get(winner.id) ?? null;
      state.winners.push({ seatId: winner.id, amount, hand });
    }
    pushLog(
      state,
      now,
      'log.win',
      { name: winner.name, amount, hand: `hand.${best.category}` },
      winner.id,
    );
  }
}

function resolveShowdown(state: TableState, now: number): void {
  state.pot += state.seats.reduce((sum, seat) => sum + seat.bet, 0);
  for (const seat of state.seats) {
    seat.bet = 0;
    seat.hasActed = false;
  }
  if (state.community.length < 5) {
    while (state.community.length < 5) {
      const card = state.deck.pop();
      if (!card) break;
      state.community.push(card);
    }
  }
  refundUncalled(state);

  const evaluations = new Map<string, HandResult>();
  for (const seat of state.seats) {
    if (seat.folded) continue;
    evaluations.set(seat.id, evaluateHand([...seat.holeCards, ...state.community]));
  }

  const pots = computeSidePots(state.seats);
  state.winners = [];
  for (const pot of pots) distributePot(state, pot, evaluations, now);

  state.showdown = Object.fromEntries(evaluations);
  state.pot = 0;
  state.sidePots = pots;
  state.collectedBets = [];
  state.collectingAt = 0;
  state.pendingStreet = null;
  state.status = 'hand-complete';
  state.round = 'showdown';
  state.activeSeatId = null;
  state.turnStartedAt = now;
  pushLog(state, now, 'log.showdown');
}

function dealStreet(state: TableState): void {
  const order: BettingRound[] = ['preflop', 'flop', 'turn', 'river'];
  const current = order.indexOf(state.round);
  const next = order[Math.min(current + 1, order.length - 1)] ?? 'river';
  state.round = next;
  const count = next === 'flop' ? 3 : 1;
  for (let i = 0; i < count; i += 1) {
    const card = state.deck.pop();
    if (card) state.community.push(card);
  }
  if (next === 'flop') pushLog(state, Date.now(), 'log.flop');
  if (next === 'turn') pushLog(state, Date.now(), 'log.turn');
  if (next === 'river') pushLog(state, Date.now(), 'log.river');
}

function runOutBoard(state: TableState): void {
  while (state.community.length < 5) {
    const card = state.deck.pop();
    if (!card) break;
    state.community.push(card);
  }
}

function advanceStreet(state: TableState, now: number): void {
  const collected = state.seats
    .filter((seat) => seat.bet > 0)
    .map((seat) => ({ seatId: seat.id, amount: seat.bet }));
  state.pot += state.seats.reduce((sum, seat) => sum + seat.bet, 0);
  for (const seat of state.seats) {
    seat.bet = 0;
    seat.hasActed = false;
  }
  state.currentBet = 0;
  state.minRaise = state.config.bigBlind;

  const actable = state.seats.filter((seat) => !seat.folded && seat.chips > 0);
  if (actable.length <= 1 || state.round === 'river') {
    if (actable.length <= 1) runOutBoard(state);
    resolveShowdown(state, now);
    return;
  }

  const order: BettingRound[] = ['preflop', 'flop', 'turn', 'river'];
  const current = order.indexOf(state.round);
  const next = order[Math.min(current + 1, order.length - 1)] ?? 'river';

  /**
   * A check-around round collects nothing: no chips move, so there is nothing
   * to sweep. The next street is dealt right away, the central pot keeps its
   * exact place on the cloth, and no collection cue ever fires.
   */
  if (collected.length === 0) {
    state.status = 'playing';
    state.activeSeatId = null;
    state.collectedBets = [];
    state.collectingAt = 0;
    state.pendingStreet = null;
    dealStreet(state);
    const dealerIndex = state.seats.findIndex((seat) => seat.id === state.dealerSeatId);
    continuePlay(state, now, dealerIndex);
    return;
  }

  state.status = 'collecting';
  state.activeSeatId = null;
  state.collectedBets = collected;
  state.collectingAt = now;
  state.pendingStreet = next;
  state.turnStartedAt = now;
}

export function resumeStreet(state: TableState, now: number = Date.now()): TableState {
  if (state.status !== 'collecting') return state;
  const next = cloneState(state);
  next.status = 'playing';
  next.collectedBets = [];
  next.collectingAt = 0;
  next.pendingStreet = null;
  dealStreet(next);
  const dealerIndex = next.seats.findIndex((seat) => seat.id === next.dealerSeatId);
  continuePlay(next, now, dealerIndex);
  return next;
}

export function continuePlay(state: TableState, now: number, fromIndex: number): void {
  const live = state.seats.filter((seat) => !seat.folded);
  if (live.length === 0) {
    state.status = 'hand-complete';
    state.round = 'showdown';
    state.activeSeatId = null;
    return;
  }
  if (live.length === 1) {
    awardUncontested(state, live[0] as PlayerSeat, now);
    return;
  }

  const pending = state.seats.some((seat) => needsToAct(state, seat));
  if (!pending) {
    if (state.round === 'river') {
      resolveShowdown(state, now);
    } else {
      advanceStreet(state, now);
    }
    return;
  }

  const from = fromIndex >= 0 ? fromIndex : -1;
  const next = nextIndex(state.seats, from, (seat) => needsToAct(state, seat));
  if (next < 0) {
    if (state.round === 'river') resolveShowdown(state, now);
    else advanceStreet(state, now);
    return;
  }
  state.activeSeatId = state.seats[next]?.id ?? null;
  state.turnStartedAt = now;
  state.status = 'playing';
  state.round = state.round === 'showdown' ? 'river' : state.round;
}

export function startHand(
  state: TableState,
  now: number = Date.now(),
  excludedSeatIds: readonly string[] = [],
): TableState {
  const next = cloneState(state);
  const excluded = new Set(excludedSeatIds);
  next.handNumber += 1;
  next.winners = [];
  next.showdown = {};
  next.community = [];
  next.pot = 0;
  next.sidePots = [];
  next.currentBet = 0;
  next.minRaise = next.config.bigBlind;
  next.activeSeatId = null;
  next.round = 'preflop';
  next.status = 'waiting';
  next.collectedBets = [];
  next.collectingAt = 0;
  next.pendingStreet = null;
  next.log = next.log.slice(-12);

  for (const seat of next.seats) {
    const sitsOut = excluded.has(seat.id) || seat.vacant || seat.chips <= 0;
    seat.bet = 0;
    seat.committed = 0;
    seat.holeCards = [];
    seat.folded = sitsOut;
    seat.allIn = false;
    seat.hasActed = false;
    seat.lastAction = null;
    seat.isDealer = false;
    seat.isSmallBlind = false;
    seat.isBigBlind = false;
    seat.sittingOut = sitsOut;
  }

  const canPlay = (seat: PlayerSeat): boolean =>
    !seat.vacant && seat.chips > 0 && !excluded.has(seat.id);
  const alive = next.seats.filter(canPlay);
  if (alive.length < 2) {
    next.status = 'waiting';
    return next;
  }

  const previousDealerIndex = next.dealerSeatId
    ? next.seats.findIndex((seat) => seat.id === next.dealerSeatId)
    : -1;
  const dealerIndex = nextIndex(next.seats, previousDealerIndex, canPlay);
  if (dealerIndex < 0) return next;
  const dealer = next.seats[dealerIndex] as PlayerSeat;
  dealer.isDealer = true;
  next.dealerSeatId = dealer.id;

  const headsup = alive.length === 2;
  const smallBlindIndex = headsup
    ? dealerIndex
    : nextIndex(next.seats, dealerIndex, canPlay);
  const bigBlindIndex = nextIndex(next.seats, smallBlindIndex, canPlay);
  if (smallBlindIndex < 0 || bigBlindIndex < 0) return next;
  const smallBlindSeat = next.seats[smallBlindIndex] as PlayerSeat;
  const bigBlindSeat = next.seats[bigBlindIndex] as PlayerSeat;
  smallBlindSeat.isSmallBlind = true;
  bigBlindSeat.isBigBlind = true;

  next.deck = shuffleDeck(createDeck(), (next.seed + next.handNumber * 7919) >>> 0);

  const order: number[] = [];
  for (let step = 1; step <= next.seats.length; step += 1) {
    const index = (dealerIndex + step) % next.seats.length;
    const seat = next.seats[index];
    if (seat && canPlay(seat)) order.push(index);
  }
  for (let round = 0; round < 2; round += 1) {
    for (const index of order) {
      const card = next.deck.pop();
      const seat = next.seats[index];
      if (card && seat) seat.holeCards.push(card);
    }
  }

  const smallPaid = commitChips(smallBlindSeat, next.config.smallBlind);
  smallBlindSeat.lastAction = {
    type: 'small-blind',
    amount: smallPaid,
    seatId: smallBlindSeat.id,
    at: now,
  };
  const bigPaid = commitChips(bigBlindSeat, next.config.bigBlind);
  bigBlindSeat.lastAction = {
    type: 'big-blind',
    amount: bigPaid,
    seatId: bigBlindSeat.id,
    at: now,
  };

  next.currentBet = Math.max(...next.seats.map((seat) => seat.bet));
  next.minRaise = next.config.bigBlind;
  next.status = 'playing';
  next.turnDurationMs = 15000;
  next.turnStartedAt = now;
  next.sidePots = computeSidePots(next.seats);
  pushLog(next, now, 'log.handStart', { n: next.handNumber });
  pushLog(next, now, 'log.blinds', {
    sb: smallBlindSeat.name,
    bb: bigBlindSeat.name,
    amount: next.config.smallBlind,
  });

  continuePlay(next, now, bigBlindIndex);
  return next;
}

export interface ActionInput {
  type: 'fold' | 'check' | 'call' | 'raise' | 'allin';
  amount?: number;
}

export function applyAction(
  state: TableState,
  seatId: string,
  input: ActionInput,
  now: number = Date.now(),
): TableState {
  if (state.status !== 'playing' || state.activeSeatId !== seatId) return state;
  const index = state.seats.findIndex((seat) => seat.id === seatId);
  const current = state.seats[index];
  if (!current || current.vacant || current.folded || current.allIn || current.chips <= 0) return state;

  const next = cloneState(state);
  const seat = next.seats[index] as PlayerSeat;

  if (input.type === 'check') {
    if (seat.bet !== next.currentBet) return state;
    seat.hasActed = true;
    seat.lastAction = { type: 'check', amount: 0, seatId, at: now };
    pushLog(next, now, 'log.check', { name: seat.name }, seatId);
  } else if (input.type === 'fold') {
    seat.folded = true;
    seat.hasActed = true;
    seat.lastAction = { type: 'fold', amount: 0, seatId, at: now };
    pushLog(next, now, 'log.fold', { name: seat.name }, seatId);
  } else if (input.type === 'call') {
    const callAmount = Math.min(next.currentBet - seat.bet, seat.chips);
    if (callAmount <= 0) {
      seat.hasActed = true;
      seat.lastAction = { type: 'check', amount: 0, seatId, at: now };
      pushLog(next, now, 'log.check', { name: seat.name }, seatId);
    } else {
      commitChips(seat, callAmount);
      seat.hasActed = true;
      seat.lastAction = { type: 'call', amount: callAmount, seatId, at: now };
      pushLog(next, now, 'log.call', { name: seat.name, amount: callAmount }, seatId);
    }
  } else {
    const maxTarget = seat.bet + seat.chips;
    let target: number;
    if (input.type === 'allin') {
      /** All-in always shoves the whole remaining stack, never the minimum raise. */
      target = maxTarget;
    } else {
      target = Math.round(input.amount ?? next.currentBet + next.minRaise);
      target = Math.min(target, maxTarget);
      target = Math.max(target, seat.bet);
      const minTarget = Math.min(next.currentBet + next.minRaise, maxTarget);
      if (target < minTarget) target = minTarget;
    }
    const paid = commitChips(seat, target - seat.bet);
    const isAllIn = seat.chips === 0;
    if (target > next.currentBet) {
      const raiseSize = target - next.currentBet;
      next.minRaise = Math.max(next.minRaise, raiseSize);
      next.currentBet = target;
      for (const other of next.seats) {
        if (other.id !== seat.id && !other.folded && !other.allIn && other.chips > 0) {
          other.hasActed = false;
        }
      }
      seat.hasActed = true;
      seat.lastAction = {
        type: isAllIn ? 'allin' : 'raise',
        amount: target,
        seatId,
        at: now,
      };
      pushLog(
        next,
        now,
        isAllIn ? 'log.allin' : 'log.raise',
        { name: seat.name, amount: target },
        seatId,
      );
    } else {
      seat.hasActed = true;
      seat.lastAction = { type: 'call', amount: paid, seatId, at: now };
      pushLog(next, now, 'log.call', { name: seat.name, amount: paid }, seatId);
    }
  }

  next.sidePots = computeSidePots(next.seats);
  continuePlay(next, now, index);
  return next;
}

export function legalActions(state: TableState, seatId: string): LegalActions {
  const seat = state.seats.find((item) => item.id === seatId);
  const empty: LegalActions = {
    canCheck: false,
    canCall: false,
    callAmount: 0,
    canRaise: false,
    minRaiseTo: 0,
    maxRaiseTo: 0,
    canAllIn: false,
    allInAmount: 0,
  };
  if (!seat || seat.vacant || seat.folded || seat.allIn || state.activeSeatId !== seatId) return empty;

  const callAmount = Math.max(0, Math.min(state.currentBet - seat.bet, seat.chips));
  const maxRaiseTo = seat.bet + seat.chips;
  const minRaiseTo = Math.min(state.currentBet + state.minRaise, maxRaiseTo);
  const canRaise = maxRaiseTo > state.currentBet && seat.chips > callAmount;

  return {
    canCheck: callAmount === 0,
    canCall: callAmount > 0,
    callAmount,
    canRaise,
    minRaiseTo,
    maxRaiseTo,
    canAllIn: seat.chips > 0,
    allInAmount: seat.chips,
  };
}

export function activeSeat(state: TableState): PlayerSeat | null {
  return state.seats.find((seat) => seat.id === state.activeSeatId) ?? null;
}

export function humanSeat(state: TableState): PlayerSeat | null {
  return state.seats.find((seat) => seat.isHuman) ?? null;
}

export function seatLabel(state: TableState, seatId: string): string {
  return seatName(state, seatId);
}

export function streetLabelKey(round: BettingRound): string {
  return `round.${round}`;
}
