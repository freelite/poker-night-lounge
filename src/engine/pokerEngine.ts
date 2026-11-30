import type {
  BettingRound,
  Card,
  HandResult,
  LegalActions,
  PlayerSeat,
  SidePot,
  Suit,
  TableConfig,
  TableState,
} from '../types/poker';
import {
  RANKS,
  SUITS,
  evaluateHand,
  rankHands,
  type RankedHand,
} from './handRanker';

/**
 * The ranker lives in one pure module (`handRanker.ts`); the engine only
 * re-exports it so every screen, the bots and the showdown share the very
 * same combination, kicker and split-pot rules.
 */
export {
  CATEGORY_RANK,
  RANKS,
  RANK_VALUE,
  SUITS,
  compareHands,
  evaluateHand,
  highlightCardIds,
  cardId,
} from './handRanker';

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

/** Still in the hand: seated, dealt in, has not folded. */
function isLive(seat: PlayerSeat): boolean {
  return !seat.vacant && !seat.folded;
}

/** Can still put chips in the middle (a live seat that is not all-in). */
function canBet(seat: PlayerSeat): boolean {
  return isLive(seat) && seat.chips > 0;
}

/**
 * Strict round rule: a seat still owes an action while it has not acted on the
 * current street or has not matched the highest bet. Folded and all-in players
 * never hold the round open.
 */
function needsToAct(state: TableState, seat: PlayerSeat): boolean {
  return canBet(seat) && (!seat.hasActed || seat.bet < state.currentBet);
}

function seatIndexById(state: TableState, seatId: string | null): number {
  if (!seatId) return -1;
  return state.seats.findIndex((seat) => seat.id === seatId);
}

/**
 * The first seat to act on a street, clockwise from the button:
 * - preflop the action starts left of the big blind (heads-up: the button/SB),
 * - on the flop, turn and river the first live seat left of the button opens
 *   and the button closes the street.
 */
function firstActorIndex(state: TableState, round: BettingRound): number {
  const dealerIndex = seatIndexById(state, state.dealerSeatId);
  const anchor =
    round === 'preflop'
      ? (() => {
          const bigBlindIndex = state.seats.findIndex((seat) => seat.isBigBlind && isLive(seat));
          return bigBlindIndex >= 0 ? bigBlindIndex : dealerIndex;
        })()
      : dealerIndex;
  return nextIndex(state.seats, anchor, (seat) => needsToAct(state, seat));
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
  const entries: RankedHand<string>[] = [];
  for (const id of pot.eligibleSeatIds) {
    const hand = evaluations.get(id);
    if (hand) entries.push({ entry: id, hand });
  }
  if (entries.length === 0) return;

  /** One winner rule for every pot: ties split exactly, the extra chip goes left of the button. */
  const race = rankHands(entries);
  const best = race.best;
  if (best === null || race.winners.length === 0) return;

  const share = Math.floor(pot.amount / race.winners.length);
  let remainder = pot.amount - share * race.winners.length;
  const ordered = state.seats
    .filter((seat) => race.winners.includes(seat.id))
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

  const actable = state.seats.filter(canBet);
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
    continuePlay(state, now, -1);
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
  continuePlay(next, now, -1);
  return next;
}

export function continuePlay(state: TableState, now: number, fromIndex: number): void {
  const live = state.seats.filter(isLive);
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

  /**
   * A street is closed only when every live seat that still holds chips has
   * acted and has matched the highest bet; folded and all-in seats never hold
   * the betting open.
   */
  const pending = state.seats.some((seat) => needsToAct(state, seat));
  if (!pending) {
    if (state.round === 'river') {
      resolveShowdown(state, now);
    } else {
      advanceStreet(state, now);
    }
    return;
  }

  const next =
    fromIndex >= 0
      ? nextIndex(state.seats, fromIndex, (seat) => needsToAct(state, seat))
      : firstActorIndex(state, state.round);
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

  /**
   * The button moves exactly one active seat clockwise every hand. The previous
   * dealer is the anchor; a seat that left the table, went broke or sat out is
   * skipped, so the D chip never stays on an empty place.
   */
  const previousDealerIndex = next.dealerSeatId
    ? next.seats.findIndex((seat) => seat.id === next.dealerSeatId)
    : -1;
  const dealerIndex = nextIndex(next.seats, previousDealerIndex, canPlay);
  if (dealerIndex < 0) return next;
  const dealer = next.seats[dealerIndex] as PlayerSeat;
  dealer.isDealer = true;
  next.dealerSeatId = dealer.id;

  /**
   * Blinds by the strict Hold'em rule: with three or more players the small
   * blind is the next active seat after the button and the big blind follows
   * it; heads-up the button posts the small blind and the other seat posts the
   * big blind. The button always acts last after the flop.
   */
  const headsup = alive.length === 2;
  const smallBlindIndex = headsup ? dealerIndex : nextIndex(next.seats, dealerIndex, canPlay);
  const bigBlindIndex =
    smallBlindIndex >= 0 ? nextIndex(next.seats, smallBlindIndex, canPlay) : -1;
  if (smallBlindIndex < 0 || bigBlindIndex < 0) return next;
  const smallBlindSeat = next.seats[smallBlindIndex] as PlayerSeat;
  const bigBlindSeat = next.seats[bigBlindIndex] as PlayerSeat;
  if (smallBlindSeat.id === bigBlindSeat.id) return next;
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

  /**
   * The bring-in is never smaller than the big blind, even when the big blind
   * himself is all-in for less: everybody behind still calls the full blind.
   */
  next.currentBet = Math.max(
    next.config.bigBlind,
    ...next.seats.map((seat) => seat.bet),
  );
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

  /** Preflop action starts left of the big blind (heads-up: on the button/SB). */
  continuePlay(next, now, -1);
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
      /** A short all-in raise does not reopen the betting for players already acted. */
      const fullRaise = raiseSize >= next.minRaise;
      if (fullRaise) next.minRaise = raiseSize;
      next.currentBet = target;
      if (fullRaise) {
        for (const other of next.seats) {
          if (other.id !== seat.id && !other.folded && !other.allIn && other.chips > 0) {
            other.hasActed = false;
          }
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
