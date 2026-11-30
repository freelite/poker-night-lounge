import type { PlayerSeat, TableConfig, TableState } from '../types/poker';

const FALLBACK_CONFIG: TableConfig = {
  roomId: 'room-recovered',
  roomNameKey: 'rooms.name.debut',
  smallBlind: 10,
  bigBlind: 20,
  maxSeats: 5,
  buyIn: 2000,
  felt: 'emerald',
};

function safeSeat(raw: unknown, index: number): PlayerSeat | null {
  if (!raw || typeof raw !== 'object') return null;
  const seat = raw as Partial<PlayerSeat>;
  const chips = typeof seat.chips === 'number' && Number.isFinite(seat.chips) ? seat.chips : 0;
  const bet = typeof seat.bet === 'number' && Number.isFinite(seat.bet) ? seat.bet : 0;
  return {
    id: typeof seat.id === 'string' ? seat.id : `seat-${index}`,
    seat: typeof seat.seat === 'number' && Number.isFinite(seat.seat) ? seat.seat : index,
    name: typeof seat.name === 'string' ? seat.name : '',
    avatarId: typeof seat.avatarId === 'string' ? seat.avatarId : 'a1',
    isHuman: Boolean(seat.isHuman),
    chips,
    bet,
    committed:
      typeof seat.committed === 'number' && Number.isFinite(seat.committed) ? seat.committed : 0,
    holeCards: Array.isArray(seat.holeCards) ? seat.holeCards.filter(Boolean) : [],
    folded: Boolean(seat.folded),
    allIn: Boolean(seat.allIn),
    sittingOut: Boolean(seat.sittingOut),
    vacant: Boolean(seat.vacant),
    isDealer: Boolean(seat.isDealer),
    isSmallBlind: Boolean(seat.isSmallBlind),
    isBigBlind: Boolean(seat.isBigBlind),
    hasActed: Boolean(seat.hasActed),
    lastAction: seat.lastAction ?? null,
    archetype: seat.archetype ?? null,
    connected: seat.connected !== false,
  };
}

/**
 * The arena reads a lot of nested table data on every frame. A single missing
 * array (a stale state, a half-applied action) used to blank the whole screen,
 * so every field the UI touches is normalised once, here.
 */
export function normalizeTable(table: TableState | null | undefined): TableState | null {
  if (!table || typeof table !== 'object') return null;

  const seats = Array.isArray(table.seats)
    ? table.seats
        .map((seat, index) => safeSeat(seat, index))
        .filter((seat): seat is PlayerSeat => seat !== null)
    : [];

  const config = {
    ...FALLBACK_CONFIG,
    ...(table.config && typeof table.config === 'object' ? table.config : {}),
  };

  return {
    ...table,
    config,
    seats,
    community: Array.isArray(table.community) ? table.community.filter(Boolean) : [],
    deck: Array.isArray(table.deck) ? table.deck.filter(Boolean) : [],
    pot: typeof table.pot === 'number' && Number.isFinite(table.pot) ? table.pot : 0,
    sidePots: Array.isArray(table.sidePots) ? table.sidePots.filter(Boolean) : [],
    currentBet:
      typeof table.currentBet === 'number' && Number.isFinite(table.currentBet)
        ? table.currentBet
        : 0,
    minRaise: typeof table.minRaise === 'number' && Number.isFinite(table.minRaise) ? table.minRaise : 0,
    activeSeatId: table.activeSeatId ?? null,
    dealerSeatId: table.dealerSeatId ?? null,
    handNumber: typeof table.handNumber === 'number' && Number.isFinite(table.handNumber) ? table.handNumber : 0,
    winners: Array.isArray(table.winners) ? table.winners.filter(Boolean) : [],
    showdown: table.showdown && typeof table.showdown === 'object' ? table.showdown : {},
    log: Array.isArray(table.log) ? table.log.filter(Boolean) : [],
    turnStartedAt:
      typeof table.turnStartedAt === 'number' && Number.isFinite(table.turnStartedAt)
        ? table.turnStartedAt
        : Date.now(),
    turnDurationMs:
      typeof table.turnDurationMs === 'number' && table.turnDurationMs > 0 ? table.turnDurationMs : 15000,
    collectedBets: Array.isArray(table.collectedBets) ? table.collectedBets.filter(Boolean) : [],
    collectingAt: typeof table.collectingAt === 'number' ? table.collectingAt : 0,
    pendingStreet: table.pendingStreet ?? null,
  };
}
