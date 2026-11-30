import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { FeltTheme, PlayerSeat, TableState } from '../../types/poker';
import { cardId, evaluateHand, humanSeat } from '../../engine/pokerEngine';
import { highlightCardIds } from '../../engine/handRanker';
import { useGame } from '../../store/gameStore';
import { useI18n } from '../../i18n/I18nProvider';
import type { TranslationKey } from '../../i18n/translations';
import { formatChips } from '../../utils/format';
import { currentHand } from '../../utils/hand';
import { ArenaSeat } from './ArenaSeat';
import { ClubChair } from './ClubChair';
import { ChipStack, ChipTower, type ChipTone } from './ChipStack';
import { PlayingCard, CardGlyph } from '../PlayingCard';
import { ClubMark, CrownIcon, PlusIcon } from '../icons/Icons';

export interface TableArenaProps {
  table: TableState;
  felt: FeltTheme;
  sitOut: boolean;
  observer: boolean;
  onSitBack: () => void;
}

interface SeatSlot {
  orientation: 'top' | 'bottom';
}

const SEAT_SLOTS: readonly SeatSlot[] = [
  { orientation: 'bottom' },
  { orientation: 'bottom' },
  { orientation: 'top' },
  { orientation: 'top' },
  { orientation: 'bottom' },
] as const;

const DEAL_STEP_MS = 100;
const DEAL_LAND_MS = 180;

/**
 * One fixed coordinate canvas for the whole playfield: the oval table, the
 * five chairs, the avatars, the pockets, the board, the bank, the bets and
 * the dealer all live inside 1920 x 840 and never move relative to each other.
 * The canvas is fitted into the available game area with a single factor and
 * scaled by 0.86, so the group shrinks by 14 % and the bottom chair always
 * clears the chat panel.
 *
 * Stage 32: the whole scene grows by exactly 1.5x of that base factor. The
 * target never wins over the real content box (the table, the five chairs and
 * the dealer occupy about 1544 x 840 of the canvas), so the enlarged table
 * stays centred between the top bar and the chat panel without a single
 * cropped chair or a single overlapping panel.
 *
 * Stage 33: the felt keeps its area but turns 13 % narrower and 15 % deeper,
 * so the oval fills the room between the two panels and every place, fan,
 * bet and tower rides the new contour.
 *
 * Stage 34: the whole group is centred on its real content box, not on the bare
 * 1920 x 840 canvas, so the gaps above the dealer and under the hero chair are
 * equal and the chat panel is never hit.
 *
 * Stage 35: the scene holds six even places — the dealer at twelve and the five
 * chairs every 60 degrees on the projected oval, each chair 38 px past the rail
 * so its cushion slides under the cloth to the arm rests. The dealer's caption
 * and portrait leave the canvas at the top (y = -26) and the hero's pod reaches
 * 976 px, so the content box grows to 1002 px and the group finally uses the
 * whole height of the playfield without a single cropped chair.
 */
const SCENE = { w: 1920, h: 840 };
/**
 * Stage 37: the dealer block rises so the lower edge of his portrait frame
 * touches the inner edge of the top rail (y = -73), and the five chairs tuck
 * their cushions under the rail until only an 8 px gap stays in front of both
 * arm rests, so the content box is re-cut from the caption down to the hero pod.
 */
const SCENE_CONTENT = { w: 1614, h: 1049 };
const SCENE_FIT = 0.86;
const SCENE_GROWTH = 1.5;
/**
 * Stage 36: the whole playfield steps back by another 5 % (0.995 x 0.95), so
 * the table, the five chairs, the cards and the chips shrink as one group and
 * leave a wider, even air gap to the top bar and the chat panel. The five pods
 * and the dealer are counter-scaled by 1 / 0.95 in `arena-final.css`, so their
 * portraits, names and stacks keep exactly the size they had in Stage 35.
 */
const SCENE_SHRINK = 0.94525;
const SCENE_SAFETY = 0.998;
/**
 * Stage 35: the content box of the playfield counts the dealer's caption above
 * the canvas and the hero's pod under the front rail, so the sixth place at
 * twelve o'clock and the sixth place at six o'clock are both fully on screen.
 */
const SCENE_CONTENT_TOP = -73;
const SCENE_CONTENT_BOTTOM = 976;
/** How far the group must rise so the content box is centred, in canvas px. */
const SCENE_LIFT = (SCENE_CONTENT_TOP + SCENE_CONTENT_BOTTOM) / 2 - SCENE.h / 2;

function fitScene(width: number, height: number): number {
  if (width <= 0 || height <= 0) return 1;
  // the untouched Stage 30 base: the scene fills the 1280 px panel column
  const column = Math.min(width, 1280);
  const base = Math.min(column / SCENE.w, height / SCENE.h) * SCENE_FIT;
  const target = base * SCENE_GROWTH;
  // the biggest scale that still keeps the whole playfield inside the zone
  const limit = Math.min(width / SCENE_CONTENT.w, height / SCENE_CONTENT.h) * SCENE_SAFETY;
  // Stage 34: exactly 5 % smaller than the Stage 33 group, never overflowing
  return Math.max(0.05, Math.min(target, limit) * SCENE_SHRINK);
}

/** Where every player's hole cards land on the cloth (percent of the arena). */
const CARD_SPOTS: readonly { x: number; y: number }[] = [
  { x: 50, y: 86.0 },
  { x: 29.0, y: 80.4 },
  { x: 29.0, y: 23.8 },
  { x: 71.0, y: 23.8 },
  { x: 71.0, y: 80.4 },
];

/** Player pod anchors — used for chip payouts. */
const SEAT_POINTS: readonly { x: number; y: number }[] = [
  { x: 50, y: 107.75 },
  { x: 23.64, y: 88.99 },
  { x: 23.64, y: 19.4 },
  { x: 76.36, y: 19.4 },
  { x: 76.36, y: 88.99 },
];

/**
 * Bet spots on the cloth, strictly on the screen axes: both upper towers stand
 * centred under their fan, both lower towers centred above their fan — always
 * on the centre side of the table, clear of the rail — and the hero's tower
 * sits on the very same horizontal line to the right of his cards.
 *
 * Stage 48: the four side towers take off from the very spot where the stage 48
 * layout keeps them, 52 px off the fan centre, so the collecting flight starts
 * on the ceramic itself instead of jumping out of open cloth.
 */
const BET_SPOTS: readonly { x: number; y: number; dx: number; dy: number }[] = [
  { x: 50, y: 86.0, dx: 130, dy: 0 },
  { x: 29.0, y: 80.4, dx: 0, dy: -52 },
  { x: 29.0, y: 23.8, dx: 0, dy: 52 },
  { x: 71.0, y: 23.8, dx: 0, dy: 52 },
  { x: 71.0, y: 80.4, dx: 0, dy: -52 },
];

const DEALER_ORIGIN = { x: 50, y: 7 };
const BOARD_Y = 43.2;
/**
 * Stage 41: the card board reserves its own height even on the preflop, so the
 * bank lives in one frozen spot right under the board and the dealing of the
 * flop never pushes it down. Every collected bet flies straight to this point.
 */
const BANK_POINT = { x: 50, y: 55.7 };

interface DealerStack {
  count: number;
  tones: readonly ChipTone[];
  tall: boolean;
  /** Fixed left offset inside the monolithic rack block, in canvas px. */
  left: number;
  /** Fixed bottom offset inside the monolithic rack block, in canvas px. */
  bottom: number;
  z: number;
}

/**
 * Stage 37: the six racks of the dealer are one inseparable block. The block
 * has a frozen size and every tower sits at its own absolute pixel offset, so
 * the towers can never drift apart again, whatever the window does.
 */
/** Stage 44: the whole rack block sits 2 px lower on the rail. */
const DEALER_CHIPS = { width: 0, height: 0, top: 100 };

/**
 * Six live towers in their pre-Stage 37 order: the tall gold and the tall
 * platinum flank the shoulders, the purple, the green, the ruby and the black
 * stand in one compact row right under the dealer's chest. Every tower keeps
 * its own pixel offset from the single zero-sized rack anchor, so the ruby
 * stays left of the black and the platinum and remains fully visible.
 */
const DEALER_STACKS: readonly DealerStack[] = [
  { count: 12, tones: ['gold'], tall: true, left: -43, bottom: -23, z: 3 },
  { count: 5, tones: ['purple'], tall: false, left: -17, bottom: -22, z: 7 },
  { count: 4, tones: ['green'], tall: false, left: -2, bottom: -17, z: 9 },
  { count: 8, tones: ['ruby'], tall: false, left: 13, bottom: -22, z: 8 },
  { count: 9, tones: ['black'], tall: true, left: 28, bottom: -15, z: 11 },
  { count: 12, tones: ['platinum'], tall: true, left: 46, bottom: -23, z: 3 },
];

interface Flight {
  key: string;
  dx: number;
  dy: number;
  delay: number;
  spin: number;
}

function DealFlights({
  flights,
  width,
  height,
}: {
  flights: readonly Flight[];
  width: number;
  height: number;
}): JSX.Element {
  return (
    <div className="arena__dealing" aria-hidden="true">
      {flights.map((flight) => (
        <span
          key={flight.key}
          className="deal-card"
          style={{
            left: `${(DEALER_ORIGIN.x / 100) * width}px`,
            top: `${(DEALER_ORIGIN.y / 100) * height}px`,
            '--dx': `${flight.dx}px`,
            '--dy': `${flight.dy}px`,
            '--spin': `${flight.spin}deg`,
            animationDelay: `${flight.delay}ms`,
          } as CSSProperties}
        >
          <span className="deal-card__arc" style={{ animationDelay: `${flight.delay}ms` }}>
            <span className="deal-card__back" />
          </span>
        </span>
      ))}
    </div>
  );
}

interface FeltCardsProps {
  seat: PlayerSeat;
  faceUp: boolean;
  folded: boolean;
  winner: boolean;
  showdown: boolean;
  delays: number[];
  comboKeys: ReadonlySet<string>;
}

function FeltCards({
  seat,
  faceUp,
  folded,
  winner,
  showdown,
  delays,
  comboKeys,
}: FeltCardsProps): JSX.Element | null {
  if (seat.holeCards.length === 0 || seat.vacant) return null;

  const classes = [
    'fcards',
    seat.isHuman ? 'fcards--hero' : 'fcards--rival',
    faceUp ? 'is-open' : '',
    folded ? 'is-mucked' : '',
    winner ? 'is-winner' : '',
    showdown && !winner ? 'is-faded' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} data-seat={seat.seat} aria-hidden="true">
      {seat.holeCards.map((card, index) => {
        const open = index === 0;
        /**
         * Stage 48: the five fans are one mirrored group. The hero and the two
         * left rivals cant counter-clockwise, the two right rivals cant the
         * other way, so the left and the right pocket group are exact mirror
         * images of each other and no fan leans "across" the table.
         */
        const mirror = !seat.isHuman && (seat.seat === 3 || seat.seat === 4) ? -1 : 1;
        const tilt = seat.isHuman ? 8 : 10;
        const spread = seat.isHuman ? 24 : 14;
        const rot = `${open ? -tilt * mirror : tilt * mirror}deg`;
        const tx = `${open ? -spread * mirror : spread * mirror}px`;
        const combo = faceUp && comboKeys.has(cardId(card));
        return (
          <span
            key={`${seat.id}-${card.rank}-${card.suit}-${faceUp ? 'up' : 'down'}`}
            className={`fcard ${combo ? 'fcard--combo' : ''}`}
            style={{ '--rot': rot, '--tx': tx, zIndex: index + 1 } as CSSProperties}
          >
            {faceUp ? (
              <PlayingCard
                card={card}
                index={index}
                delayMs={delays[index] ?? 0}
                flip
                highlighted={combo}
                className="fcard__card"
              />
            ) : (
              <PlayingCard
                faceDown
                index={index}
                delayMs={delays[index] ?? 0}
                className="fcard__card"
              />
            )}
          </span>
        );
      })}
    </div>
  );
}

function DealerCard(): JSX.Element {
  const { t } = useI18n();
  return (
    <div className="dealer">
      <span className="dealer__title">{t('dealer.name')}</span>
      <div className="dealer__portrait">
        <svg viewBox="0 0 100 100" className="dealer__portrait-art" aria-hidden="true">
          <defs>
            <linearGradient id="dealer-vest" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2a1d16" />
              <stop offset="100%" stopColor="#0a0705" />
            </linearGradient>
            <linearGradient id="dealer-shirt" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f8f4ea" />
              <stop offset="100%" stopColor="#cbc0ab" />
            </linearGradient>
            <linearGradient id="dealer-skin" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f4d5b3" />
              <stop offset="100%" stopColor="#d6a67c" />
            </linearGradient>
            <linearGradient id="dealer-hair" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3a2a1f" />
              <stop offset="100%" stopColor="#140d09" />
            </linearGradient>
            <radialGradient id="dealer-bg" cx="32%" cy="18%" r="92%">
              <stop offset="0%" stopColor="#1d3a2e" />
              <stop offset="100%" stopColor="#060d0b" />
            </radialGradient>
          </defs>

          <rect width="100" height="100" fill="url(#dealer-bg)" />
          <circle cx="22" cy="18" r="30" fill="#ffffff" opacity="0.05" />

          <path d="M6 101c4-22 20-30 44-30s40 8 44 30z" fill="url(#dealer-vest)" />
          <path d="M35 72h30l-4 29H39z" fill="url(#dealer-shirt)" />
          <path d="M50 70l-8 14 8 16 8-16z" fill="#8f1d2c" />
          <path d="M42 74l8 6 8-6-8-4z" fill="#e5e7eb" />
          <path d="M40 90l10-8 10 8-10 12z" fill="#0d0a07" opacity="0.5" />

          <rect x="44" y="60" width="12" height="12" rx="4" fill="#e2b891" />
          <ellipse cx="50" cy="44" rx="18" ry="20.5" fill="url(#dealer-skin)" />
          <path
            d="M31 41c1-13 9-21 19-21s18 8 19 21c-4-6-10-9-19-9s-15 3-19 9z"
            fill="url(#dealer-hair)"
          />
          <path d="M32 44c-2 6-1 11 2 15-4-3-5-9-4-15z" fill="url(#dealer-hair)" />
          <path d="M68 44c2 6 1 11-2 15 4-3 5-9 4-15z" fill="url(#dealer-hair)" />

          <path
            d="M42 38c1.6-1.2 3.4-1.2 5 0M53 38c1.6-1.2 3.4-1.2 5 0"
            fill="none"
            stroke="#3f2a1d"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx="44.8" cy="43.2" r="1.7" fill="#1f2937" />
          <circle cx="55.2" cy="43.2" r="1.7" fill="#1f2937" />
          <circle cx="45.3" cy="42.7" r="0.5" fill="#ffffff" opacity="0.85" />
          <circle cx="55.7" cy="42.7" r="0.5" fill="#ffffff" opacity="0.85" />
          <path d="M50.2 44c-.3 3-.4 5 .7 5.8" fill="none" stroke="#b07a55" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M45.4 53.2c2.9 2.3 6.3 2.3 9.2 0" fill="none" stroke="#8a4b3a" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M39 63h22l-2 20H41z" fill="#8f1d2c" opacity="0.85" />
          <path d="M44 70l6 4 6-4-6-3z" fill="#0b0a08" />
        </svg>
      </div>
    </div>
  );
}

function DealerChips(): JSX.Element {
  return (
    <div
      className="dealer-chips"
      aria-hidden="true"
      style={
        {
          '--rack-w': `${DEALER_CHIPS.width}px`,
          '--rack-h': `${DEALER_CHIPS.height}px`,
          '--rack-top': `${DEALER_CHIPS.top}px`,
        } as CSSProperties
      }
    >
      {DEALER_STACKS.map((stack, index) => (
        <span
          key={`dealer-stack-${index}`}
          className={`dealer-chips__slot ${stack.tall ? 'dealer-chips__slot--tall' : ''}`}
          style={
            {
              '--dx': `${stack.left}px`,
              '--dy': `${stack.bottom}px`,
              '--cz': stack.z,
            } as CSSProperties
          }
        >
          <span className={`dealer-chips__stack ${stack.tall ? 'dealer-chips__stack--tall' : ''}`}>
            <ChipTower count={stack.count} tones={stack.tones} className="dealer-chips__svg" />
          </span>
        </span>
      ))}
    </div>
  );
}

export function TableArena({
  table,
  felt,
  sitOut,
  observer,
  onSitBack,
}: TableArenaProps): JSX.Element {
  const { t, language } = useI18n();
  const { showdown: showdownDecision } = useGame();
  const human = humanSeat(table);
  const pot = table.pot;
  const activeSeatId = table.activeSeatId;

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const node = viewportRef.current;
    if (!node) return undefined;
    const read = (): void => {
      const rect = node.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const next = fitScene(rect.width, rect.height);
      setScale((prev) => (Math.abs(prev - next) < 0.0005 ? prev : next));
    };
    read();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', read);
      return () => window.removeEventListener('resize', read);
    }
    const ro = new ResizeObserver(read);
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  const dealtSeats = useMemo(
    () => table.seats.filter((seat) => !seat.vacant && seat.holeCards.length > 0),
    [table.seats],
  );
  const seatCount = Math.max(1, dealtSeats.length);

  const [dealHand, setDealHand] = useState(table.handNumber);
  if (dealHand !== table.handNumber) {
    setDealHand(table.handNumber);
  }

  const holeTotalMs = seatCount * 2 * DEAL_STEP_MS + DEAL_LAND_MS;

  const [flippedHand, setFlippedHand] = useState(0);
  useEffect(() => {
    if (table.status === 'waiting') return undefined;
    const timer = window.setTimeout(() => setFlippedHand(dealHand), holeTotalMs);
    return () => window.clearTimeout(timer);
  }, [dealHand, holeTotalMs]);

  const humanFlipped = flippedHand === dealHand;

  const [boardMeta, setBoardMeta] = useState(() => ({
    hand: table.handNumber,
    from: table.community.length,
  }));
  if (boardMeta.hand !== table.handNumber || boardMeta.from !== table.community.length) {
    setBoardMeta({ hand: table.handNumber, from: table.community.length });
  }
  const boardFrom = boardMeta.hand === table.handNumber ? boardMeta.from : table.community.length;

  /** Deal order — clockwise from the dealer button. */
  const dealOrder = useMemo(() => {
    const map = new Map<string, number>();
    const seats = [...table.seats].sort((a, b) => a.seat - b.seat);
    if (seats.length === 0) return map;
    const dealerIndex = seats.findIndex((seat) => seat.id === table.dealerSeatId);
    const start = dealerIndex >= 0 ? dealerIndex + 1 : 0;
    seats.forEach((seat, index) => {
      map.set(seat.id, (index - start + seats.length * 2) % seats.length);
    });
    return map;
  }, [table.seats, table.dealerSeatId]);

  const w = SCENE.w;
  const h = SCENE.h;

  const holeFlights = useMemo(() => {
    const list: Flight[] = [];
    const originX = (DEALER_ORIGIN.x / 100) * w;
    const originY = (DEALER_ORIGIN.y / 100) * h;
    for (let round = 0; round < 2; round += 1) {
      for (const seat of dealtSeats) {
        const order = dealOrder.get(seat.id) ?? 0;
        const spot = CARD_SPOTS[seat.seat] ?? CARD_SPOTS[0];
        list.push({
          key: `hole-${round}-${seat.id}`,
          dx: (spot.x / 100) * w - originX,
          dy: (spot.y / 100) * h - originY,
          delay: (round * seatCount + order) * DEAL_STEP_MS,
          spin: (seat.seat % 2 === 0 ? 1 : -1) * (9 + (seat.seat % 3) * 4),
        });
      }
    }
    return list;
  }, [dealtSeats, dealOrder, seatCount, w, h]);

  const boardFlights = useMemo(() => {
    const list: Flight[] = [];
    const originX = (DEALER_ORIGIN.x / 100) * w;
    const originY = (DEALER_ORIGIN.y / 100) * h;
    for (let index = boardFrom; index < table.community.length; index += 1) {
      list.push({
        key: `board-${boardMeta.hand}-${index}`,
        dx: ((50 + (index - 2) * 7.2) / 100) * w - originX,
        dy: (BOARD_Y / 100) * h - originY,
        delay: (index - boardFrom) * DEAL_STEP_MS,
        spin: index % 2 === 0 ? 6 : -6,
      });
    }
    return list;
  }, [table.community.length, boardFrom, boardMeta.hand, w, h]);

  const boardDelayFor = (index: number): number =>
    index < boardFrom ? 0 : (index - boardFrom) * DEAL_STEP_MS + 150;

  const winnerMap = useMemo(
    () => new Map(table.winners.map((winner) => [winner.seatId, winner])),
    [table.winners],
  );

  /**
   * The exact five (or fewer) cards that build the paid combination. Hole cards
   * and community cards share one key space, so the gold rim and the lift land
   * on both at the very same frame.
   */
  const winningCards = useMemo(() => {
    const set = new Set<string>();
    if (table.status !== 'hand-complete' || table.winners.length === 0) return set;
    for (const winner of table.winners) {
      const seat = table.seats.find((item) => item.id === winner.seatId);
      const hand =
        winner.hand ??
        (seat && seat.holeCards.length === 2 && table.community.length >= 3
          ? evaluateHand([...seat.holeCards, ...table.community])
          : null);
      for (const id of highlightCardIds(hand)) set.add(id);
    }
    return set;
  }, [table.status, table.winners, table.seats, table.community]);

  /** The hero's own pocket cards that already build the current best five. */
  const heroComboCards = useMemo(() => {
    const set = new Set<string>();
    if (!human || human.vacant || human.folded) return set;
    if (human.holeCards.length < 2) return set;
    for (const id of highlightCardIds(currentHand(human.holeCards, table.community))) set.add(id);
    return set;
  }, [human, table.community]);

  /** A mucked showdown hand slides into the muck instead of being shown. */
  const humanMucked = Boolean(human && showdownDecision.choice === 'muck' && !human.folded);

  const mainWinner = table.winners[0] ?? null;
  const winningHandLabel = mainWinner?.hand ? t(`hand.${mainWinner.hand.category}` as TranslationKey) : null;
  const isHumanTurn = Boolean(human && activeSeatId === human.id && table.status === 'playing');
  const collecting = table.status === 'collecting';
  const showdown = table.status === 'hand-complete' && table.winners.length > 0;
  /**
   * One key space for the cloth: during the hand the hero's own best five marks
   * the matched community cards, at showdown the paid combination does.
   */
  const boardCombo = showdown ? winningCards : heroComboCards;
  const sidePots = table.sidePots;
  const hasAllIn = table.seats.some((seat) => seat.allIn && !seat.vacant);
  const splitPots = hasAllIn && sidePots.length > 1;
  const bankMain = pot;
  const bankSides = splitPots ? sidePots.slice(1) : [];
  const showBank =
    !collecting &&
    table.status !== 'hand-complete' &&
    (bankMain > 0 || bankSides.some((sidePot) => sidePot.amount > 0));

  const betFlights = useMemo(() => {
    if (!collecting) return [];
    return table.collectedBets
      .map((bet, index) => {
        const seat = table.seats.find((item) => item.id === bet.seatId);
        if (!seat) return null;
        const betSpot = BET_SPOTS[seat.seat] ?? BET_SPOTS[0];
        const x = (betSpot.x / 100) * w + betSpot.dx;
        const y = (betSpot.y / 100) * h + betSpot.dy;
        return {
          key: `collect-${bet.seatId}`,
          seat: seat.seat,
          x,
          y,
          dx: (BANK_POINT.x / 100) * w - x,
          dy: (BANK_POINT.y / 100) * h - y,
          delay: index * 55,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [collecting, table.collectedBets, table.seats, w, h]);

  const payoutFlights = useMemo(() => {
    if (!showdown) return [];
    const list: { key: string; dx: number; dy: number; delay: number }[] = [];
    table.winners.forEach((winner, winnerIndex) => {
      const seat = table.seats.find((item) => item.id === winner.seatId);
      if (!seat) return;
      const spot = SEAT_POINTS[seat.seat] ?? SEAT_POINTS[0];
      const pile = Math.max(3, Math.min(9, Math.round(winner.amount / Math.max(1, table.config.bigBlind)) * 2 + 3));
      for (let index = 0; index < pile; index += 1) {
        list.push({
          key: `payout-${winner.seatId}-${index}`,
          dx: ((spot.x - BANK_POINT.x) / 100) * w,
          dy: ((spot.y - BANK_POINT.y) / 100) * h,
          delay: winnerIndex * 120 + index * 42,
        });
      }
    });
    return list;
  }, [showdown, table.winners, table.seats, table.config.bigBlind, w, h]);

  const turnDeadline = table.turnStartedAt + table.turnDurationMs;

  return (
    <div className={`arena arena--${felt} ${isHumanTurn ? 'arena--your-turn' : ''} ${collecting ? 'arena--collecting' : ''} ${table.status === 'hand-complete' ? 'arena--showdown' : ''}`}>
      <div className="arena__glow" aria-hidden="true" />

      <div className="arena__viewport" ref={viewportRef}>
        <div
          className="arena__inner"
          style={{
            transform: `translateY(-6px) scale(${scale}) translateY(${-SCENE_LIFT}px)`,
            transformOrigin: 'center center',
            '--stage43-comp': `${(6 / scale).toFixed(4)}px`,
            '--stage46-dealer-shift': `${(3 / scale).toFixed(4)}px`,
            '--stage48-gap': `${(3.5 / scale).toFixed(3)}px`,
          } as CSSProperties}
        >
          <div className="arena__shadow" aria-hidden="true" />

        <div className="arena__chairs">
          {table.seats
            .filter((seat) => seat.seat !== 0)
            .map((seat) => {
            if (seat.vacant) {
              return (
                <button
                  key={`chair-${seat.id}`}
                  type="button"
                  className="chairspot chairspot--vacant"
                  data-seat={seat.seat}
                  onClick={onSitBack}
                  aria-label={t('quick.sit')}
                  title={t('quick.sit')}
                >
                  <ClubChair className="chairspot__art" />
                  <span className="chairspot__hint" aria-hidden="true">
                    <PlusIcon className="chairspot__plus" />
                  </span>
                </button>
              );
            }
            return (
              <span
                key={`chair-${seat.id}`}
                className={`chairspot ${seat.folded ? 'chairspot--folded' : ''}`}
                data-seat={seat.seat}
                aria-hidden="true"
              >
                <ClubChair className="chairspot__art" />
              </span>
            );
          })}
        </div>

        <DealerCard />
        <DealerChips />

        <div className={`arena__table arena__table--${felt}`}>
          <div className="arena__apron" aria-hidden="true" />
          <div className="arena__rail" aria-hidden="true" />
          <div className="arena__rail-stitch" aria-hidden="true" />
          <div className="arena__felt" aria-hidden="true" />
          <div className="arena__watermark" aria-hidden="true">
            <ClubMark className="arena__watermark-mark" />
            <span>POKER NIGHT LOUNGE</span>
          </div>
          <div className="arena__sheen" aria-hidden="true" />
        </div>

        {/* the hero's chair stands in front of the near rail, so it is never
            swallowed by the taller cloth of Stage 33 */}
        <div className="arena__chairs arena__chairs--front">
          {table.seats
            .filter((seat) => seat.seat === 0)
            .map((seat) =>
              seat.vacant ? (
                <button
                  key={`front-chair-${seat.id}`}
                  type="button"
                  className="chairspot chairspot--vacant chairspot--front"
                  data-seat={seat.seat}
                  onClick={onSitBack}
                  aria-label={t('quick.sit')}
                  title={t('quick.sit')}
                >
                  <ClubChair className="chairspot__art" />
                  <span className="chairspot__hint" aria-hidden="true">
                    <PlusIcon className="chairspot__plus" />
                  </span>
                </button>
              ) : (
                <span
                  key={`front-chair-${seat.id}`}
                  className={`chairspot chairspot--front ${seat.folded ? 'chairspot--folded' : ''}`}
                  data-seat={seat.seat}
                  aria-hidden="true"
                >
                  <ClubChair className="chairspot__art" />
                </span>
              ),
            )}
        </div>

        <div className="arena__center">
          <div className={`arena__board ${showdown ? 'arena__board--showdown' : ''}`}>
            {Array.from({ length: 5 }).map((_, index) => {
              const card = table.community[index];
              if (!card) return <span key={`slot-${index}`} className="arena__board-gap" aria-hidden="true" />;
              const combo = boardCombo.has(cardId(card));
              return (
                <span
                  key={cardId(card)}
                  className={`board-card ${
                    combo ? 'board-card--win' : showdown ? 'board-card--dim' : ''
                  }`}
                  style={{ '--i': index } as CSSProperties}
                >
                  <PlayingCard
                    card={card}
                    index={index}
                    delayMs={boardDelayFor(index)}
                    highlighted={combo}
                  />
                </span>
              );
            })}
          </div>

          {/* The pot zone keeps a constant height: the bank can appear, update or
              leave without ever moving the five board cards above it. */}
          <div className="arena__potzone">
            {(showBank || collecting) && (
              <div className={`arena__bank ${collecting ? 'is-collecting' : ''}`}>
                {bankMain > 0 && (
                  <span className="arena__pot">
                    <span className="arena__bank-stack">
                      <ChipStack amount={bankMain} maxChips={7} minChips={7} className="arena__bank-svg" />
                    </span>
                    <span className="arena__pot-value">{formatChips(bankMain, language)}</span>
                  </span>
                )}
                {bankSides.map((sidePot) => (
                  <span key={sidePot.id} className="arena__pot arena__pot--side">
                    <span className="arena__bank-stack">
                      <ChipStack amount={sidePot.amount} maxChips={7} minChips={7} className="arena__bank-svg" />
                    </span>
                    <span className="arena__pot-value">{formatChips(sidePot.amount, language)}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {!collecting &&
          table.seats.map((seat) => {
            if (seat.vacant || seat.bet <= 0) return null;
            return (
              <div
                key={`bet-${seat.id}-${seat.bet}`}
                className="betspot"
                data-seat={seat.seat}
              >
                <ChipStack amount={seat.bet} maxChips={8} className="betspot__stack" />
                <span className="betspot__amount">{formatChips(seat.bet, language)}</span>
              </div>
            );
          })}

        <div className="arena__felt-cards">
          {table.seats.map((seat) => {
            if (seat.vacant) return null;
            const order = dealOrder.get(seat.id) ?? 0;
            const delays = [0, 1].map(
              (round) => (round * seatCount + order) * DEAL_STEP_MS + DEAL_LAND_MS,
            );
            const reveal = table.status === 'hand-complete' && table.showdown[seat.id] !== undefined;
            const mucking = seat.isHuman && humanMucked;
            const faceUp = seat.isHuman ? !observer && humanFlipped && !mucking : reveal;
            /** At showdown the paid combination glows everywhere, pockets included. */
            const highlighted = showdown
              ? winningCards
              : seat.isHuman && faceUp
                ? heroComboCards
                : winningCards;
            return (
              <FeltCards
                key={`felt-${seat.id}`}
                seat={seat}
                faceUp={faceUp}
                folded={seat.folded || mucking}
                winner={winnerMap.has(seat.id)}
                showdown={showdown}
                delays={delays}
                comboKeys={highlighted}
              />
            );
          })}
        </div>

        {table.seats.map((seat) => {
          if (seat.vacant) return null;
          const slot = SEAT_SLOTS[seat.seat] ?? SEAT_SLOTS[0];
          if (!slot) return null;
          return (
            <ArenaSeat
              key={seat.id}
              seat={seat}
              active={activeSeatId === seat.id && table.status === 'playing'}
              winner={winnerMap.get(seat.id) ?? null}
              deadline={turnDeadline}
              duration={table.turnDurationMs}
              orientation={slot.orientation}
              sitOut={sitOut}
              showdownDeadline={seat.isHuman && showdownDecision.active ? showdownDecision.deadline : 0}
            />
          );
        })}

        <DealFlights key={`deal-${table.handNumber}`} flights={holeFlights} width={w} height={h} />
        {boardFrom < table.community.length && (
          <DealFlights
            key={`board-deal-${table.handNumber}-${boardFrom}`}
            flights={boardFlights}
            width={w}
            height={h}
          />
        )}

        {collecting && (
          <div className="arena__collect" aria-hidden="true">
            {betFlights.map((flight) => (
              <span
                key={flight.key}
                className="arena__collect-chip"
                data-seat={flight.seat}
                style={{
                  left: `${flight.x}px`,
                  top: `${flight.y}px`,
                  '--cdx': `${flight.dx}px`,
                  '--cdy': `${flight.dy}px`,
                  animationDelay: `${flight.delay}ms`,
                } as CSSProperties}
              >
                <ChipStack count={3} colors={['black', 'purple', 'gold']} className="arena__collect-svg" />
              </span>
            ))}
          </div>
        )}

        {showdown && payoutFlights.length > 0 && (
          <div className="arena__payout" aria-hidden="true">
            {payoutFlights.map((flight) => (
              <span
                key={flight.key}
                className="arena__payout-chip"
                style={{
                  left: `${(BANK_POINT.x / 100) * w}px`,
                  top: `${(BANK_POINT.y / 100) * h}px`,
                  '--pdx': `${flight.dx}px`,
                  '--pdy': `${flight.dy}px`,
                  animationDelay: `${flight.delay}ms`,
                } as CSSProperties}
              >
                <ChipStack count={2} colors={['purple', 'gold']} className="arena__payout-svg" />
              </span>
            ))}
          </div>
        )}

        {table.status === 'hand-complete' && mainWinner && (
          <div className="arena__result">
            <div className="arena__result-head">
              <CrownIcon className="arena__result-crown" />
              <span className="arena__result-title">
                {human && mainWinner.seatId === human.id
                  ? t('table.youWin')
                  : `${table.seats.find((seat) => seat.id === mainWinner.seatId)?.name ?? ''} ${t('table.wins')}`}
              </span>
              <span className="arena__result-amount">{formatChips(mainWinner.amount, language)}</span>
            </div>
            {winningHandLabel && (
              <span className="arena__result-hand">
                {t('table.winningHand')}: <b>{winningHandLabel}</b>
              </span>
            )}
            {mainWinner.hand && (
              <div className="arena__result-glyphs">
                {mainWinner.hand.bestFive.map((card) => (
                  <CardGlyph key={`best-${cardId(card)}`} card={card} className="arena__result-glyph" />
                ))}
              </div>
            )}
          </div>
        )}

        {observer && !table.seats.some((seat) => seat.vacant) && (
          <div className="arena__observer">
            <span>{t('table.observing')}</span>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}

