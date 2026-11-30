import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  CardBackStyle,
  CardFaceStyle,
  ChatChannel,
  ChatMessage,
  ClubFriend,
  ClubRoom,
  FeltTheme,
  GameSettings,
  HallTheme,
  Language,
  LeagueTier,
  PanelStyle,
  Screen,
  TableConfig,
  TableState,
  UserProfile,
} from '../types/poker';
import {
  applyAction,
  createTable,
  humanSeat,
  legalActions,
  resumeStreet,
  startHand,
  type ActionInput,
  type EnginePlayerInit,
} from '../engine/pokerEngine';
import { botDelayMs, decideBot, pickBots } from '../ai/pokerBots';
import { chipsForAmount } from '../components/table/ChipStack';
import { sound } from '../utils/sound';
import { safeInt } from '../utils/format';
import type { TranslationKey } from '../i18n/translations';

const PROFILE_KEY = 'pnl.profile.v2';
const SETTINGS_KEY = 'pnl.settings.v2';
const LEGACY_PROFILE_KEY = 'pnl.profile.v1';
const LEGACY_SETTINGS_KEY = 'pnl.settings.v1';
const BONUS_BASE_CHIPS = 1500;
const BONUS_GOLD = 25;
const AUTO_TOP_UP = 1000;
const TOP_UP_CHIPS = 5000;
const COLLECT_ANIMATION_MS = 1480;
/** Same cap the bet spot uses, so the sound counts the chips that are drawn. */
const BET_STACK_CHIPS = 8;
/** Stereo position of every seat, left flank → right flank. */
const SEAT_PAN: readonly number[] = [0, -0.42, -0.24, 0.24, 0.42];
/** The loser picks SHOW or MUCK while this smooth ring runs around the avatar. */
const SHOWDOWN_WINDOW_MS = 2000;

export type ShowdownChoice = 'show' | 'muck';

export interface ShowdownState {
  active: boolean;
  deadline: number;
  choice: ShowdownChoice | null;
}

export const FRIENDS: readonly ClubFriend[] = [
  { id: 'fr-1', name: 'Marina V.', avatarId: 'a6', online: true, roomKey: 'rooms.name.velvet' },
  { id: 'fr-2', name: 'Dmitry K.', avatarId: 'a3', online: true, roomKey: 'rooms.name.standard' },
  { id: 'fr-3', name: 'Olga S.', avatarId: 'a5', online: true, roomKey: 'rooms.name.breeze' },
  { id: 'fr-4', name: 'Rustam A.', avatarId: 'a7', online: false, roomKey: 'rooms.name.high' },
  { id: 'fr-5', name: 'Nikita P.', avatarId: 'a4', online: true, roomKey: 'rooms.name.debut' },
  { id: 'fr-6', name: 'Svetlana R.', avatarId: 'a8', online: false, roomKey: 'rooms.name.absolute' },
] as const;

const SEED_GENERAL: readonly ChatMessage[] = [
  {
    id: 'g-1',
    author: 'Marina V.',
    avatarId: 'a6',
    text: 'Добрый вечер, клуб. Кто на «Бордовом велюре»?',
    at: Date.now() - 1000 * 60 * 14,
    self: false,
  },
  {
    id: 'g-2',
    author: 'Dmitry K.',
    avatarId: 'a3',
    text: 'Забрал банк на ривере — сегодня стол добрый.',
    at: Date.now() - 1000 * 60 * 9,
    self: false,
  },
  {
    id: 'g-3',
    author: 'Olga S.',
    avatarId: 'a5',
    text: 'Через десять минут сажусь в «Изумрудную ночь».',
    at: Date.now() - 1000 * 60 * 4,
    self: false,
  },
] as const;

const SEED_TABLE: readonly ChatMessage[] = [
  {
    id: 't-1',
    author: 'Dealer',
    avatarId: 'a2',
    text: 'Стол открыт. Блайнды 100 / 200, удачи за столом.',
    at: Date.now() - 1000 * 60 * 3,
    self: false,
  },
] as const;

export const QUICK_BLINDS: readonly { small: number; big: number }[] = [
  { small: 10, big: 20 },
  { small: 25, big: 50 },
  { small: 50, big: 100 },
  { small: 250, big: 500 },
  { small: 1000, big: 2000 },
  { small: 2500, big: 5000 },
  { small: 5000, big: 10000 },
  { small: 10000, big: 25000 },
  { small: 25000, big: 50000 },
] as const;

export const QUICK_MAX_BUY_IN = 1_000_000;

export const ROOMS: readonly ClubRoom[] = [
  {
    id: 'room-debut',
    nameKey: 'rooms.name.debut',
    descriptionKey: 'rooms.desc.debut',
    tier: 'bronze',
    smallBlind: 10,
    bigBlind: 20,
    minBuyIn: 200,
    maxBuyIn: 2000,
    seats: 5,
    playersOnline: 4,
  },
  {
    id: 'room-breeze',
    nameKey: 'rooms.name.breeze',
    descriptionKey: 'rooms.desc.breeze',
    tier: 'silver',
    smallBlind: 50,
    bigBlind: 100,
    minBuyIn: 1000,
    maxBuyIn: 10000,
    seats: 5,
    playersOnline: 4,
  },
  {
    id: 'room-velvet',
    nameKey: 'rooms.name.velvet',
    descriptionKey: 'rooms.desc.velvet',
    tier: 'gold',
    smallBlind: 250,
    bigBlind: 500,
    minBuyIn: 5000,
    maxBuyIn: 50000,
    seats: 5,
    playersOnline: 3,
  },
  {
    id: 'room-standard',
    nameKey: 'rooms.name.standard',
    descriptionKey: 'rooms.desc.standard',
    tier: 'gold',
    smallBlind: 1000,
    bigBlind: 2000,
    minBuyIn: 20000,
    maxBuyIn: 200000,
    seats: 5,
    playersOnline: 4,
  },
  {
    id: 'room-high',
    nameKey: 'rooms.name.high',
    descriptionKey: 'rooms.desc.high',
    tier: 'platinum',
    smallBlind: 2500,
    bigBlind: 5000,
    minBuyIn: 50000,
    maxBuyIn: 500000,
    seats: 5,
    playersOnline: 2,
  },
  {
    id: 'room-platinum',
    nameKey: 'rooms.name.platinum',
    descriptionKey: 'rooms.desc.platinum',
    tier: 'platinum',
    smallBlind: 5000,
    bigBlind: 10000,
    minBuyIn: 100000,
    maxBuyIn: 1000000,
    seats: 5,
    playersOnline: 3,
  },
  {
    id: 'room-resident',
    nameKey: 'rooms.name.resident',
    descriptionKey: 'rooms.desc.resident',
    tier: 'diamond',
    smallBlind: 10000,
    bigBlind: 25000,
    minBuyIn: 250000,
    maxBuyIn: 2500000,
    seats: 5,
    playersOnline: 1,
  },
  {
    id: 'room-absolute',
    nameKey: 'rooms.name.absolute',
    descriptionKey: 'rooms.desc.absolute',
    tier: 'diamond',
    smallBlind: 25000,
    bigBlind: 50000,
    minBuyIn: 500000,
    maxBuyIn: 1000000,
    seats: 5,
    playersOnline: 1,
  },
] as const;

const LEAGUES: readonly { tier: LeagueTier; minWins: number; nextWins: number }[] = [
  { tier: 'bronze', minWins: 0, nextWins: 5 },
  { tier: 'silver', minWins: 5, nextWins: 15 },
  { tier: 'gold', minWins: 15, nextWins: 30 },
  { tier: 'platinum', minWins: 30, nextWins: 60 },
  { tier: 'diamond', minWins: 60, nextWins: 60 },
];

export function leagueContent(wins: number): {
  tier: LeagueTier;
  minWins: number;
  nextWins: number;
  progress: number;
} {
  let current = LEAGUES[0] as (typeof LEAGUES)[number];
  for (const league of LEAGUES) {
    if (wins >= league.minWins) current = league;
  }
  const span = Math.max(1, current.nextWins - current.minWins);
  const progress =
    current.tier === 'diamond' ? 1 : Math.min(1, Math.max(0, (wins - current.minWins) / span));
  return { tier: current.tier, minWins: current.minWins, nextWins: current.nextWins, progress };
}

/**
 * A save from an older build (or a hand-edited / damaged one) must never break
 * the first render: everything that comes out of storage is validated first.
 */
const AVATAR_PATTERN = /^a[1-8]$/;
const LEAGUE_TIERS: readonly LeagueTier[] = ['bronze', 'silver', 'gold', 'platinum', 'diamond'];
const MAX_CHIPS = 1_000_000_000;
const MAX_TABLE_HANDS = 1_000_000;

function storageGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* private mode / quota — the session keeps working in memory only */
  }
}

function storageRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* nothing to clean up */
  }
}

function readRecord(key: string): Record<string, unknown> | null {
  const raw = storageGet(key);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      storageRemove(key);
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch {
    storageRemove(key);
    return null;
  }
}

/** Drops every app key — used by the crash screen before a reload. */
export function resetSavedGameData(): void {
  [PROFILE_KEY, SETTINGS_KEY, LEGACY_PROFILE_KEY, LEGACY_SETTINGS_KEY].forEach(storageRemove);
}

const HALL_ORDER: readonly HallTheme[] = ['night', 'vip', 'emerald', 'bordeaux'];
const PANEL_ORDER: readonly PanelStyle[] = ['auto', 'dark', 'marble', 'gold'];
const CARD_FACE_ORDER: readonly CardFaceStyle[] = ['lounge', 'classic', 'fourcolor', 'vip', 'carbon'];
const CARD_BACK_ORDER: readonly CardBackStyle[] = [
  'lounge',
  'gold',
  'emerald',
  'sapphire',
  'carbon',
];

const DEFAULT_PROFILE: UserProfile = {
  id: 'club-member',
  nickname: 'Alex',
  avatarId: 'a1',
  chips: 10000,
  gold: 250,
  league: 'bronze',
  handsPlayed: 0,
  handsWon: 0,
  lastBonusAt: null,
  streak: 0,
  createdAt: Date.now(),
};

const DEFAULT_SETTINGS: GameSettings = {
  sound: true,
  music: true,
  animations: true,
  fourColor: false,
  language: 'ru',
  felt: 'emerald',
  hall: 'night',
  panels: 'auto',
  cardFace: 'carbon',
  cardBack: 'lounge',
};

function sanitizeProfile(raw: Record<string, unknown> | null): UserProfile {
  const now = Date.now();
  const fresh: UserProfile = { ...DEFAULT_PROFILE, createdAt: now };
  if (!raw) return fresh;

  const nicknameRaw = typeof raw.nickname === 'string' ? raw.nickname.trim().slice(0, 16) : '';
  const nickname = nicknameRaw.length >= 2 ? nicknameRaw : DEFAULT_PROFILE.nickname;

  const createdAt = safeInt(raw.createdAt, now, 1, now);
  const chips = safeInt(raw.chips, DEFAULT_PROFILE.chips, 0, MAX_CHIPS);
  const gold = safeInt(raw.gold, DEFAULT_PROFILE.gold, 0, MAX_CHIPS);
  const handsPlayed = safeInt(raw.handsPlayed, 0, 0, MAX_TABLE_HANDS);
  const handsWon = Math.min(handsPlayed, safeInt(raw.handsWon, 0, 0, MAX_TABLE_HANDS));
  const streak = safeInt(raw.streak, 0, 0, 7);

  const bonusRaw = raw.lastBonusAt;
  const lastBonusAt =
    typeof bonusRaw === 'number' && Number.isFinite(bonusRaw) && bonusRaw > 0 && bonusRaw <= now + 3_600_000
      ? bonusRaw
      : null;

  const avatarId =
    typeof raw.avatarId === 'string' && AVATAR_PATTERN.test(raw.avatarId)
      ? raw.avatarId
      : DEFAULT_PROFILE.avatarId;

  const league = LEAGUE_TIERS.includes(raw.league as LeagueTier)
    ? (raw.league as LeagueTier)
    : leagueContent(handsWon).tier;

  return {
    id: typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : fresh.id,
    nickname,
    avatarId,
    chips,
    gold,
    league,
    handsPlayed,
    handsWon,
    lastBonusAt,
    streak,
    createdAt: createdAt > 0 ? createdAt : now,
  };
}

function sanitizeSettings(raw: Record<string, unknown> | null): GameSettings {
  if (!raw) return { ...DEFAULT_SETTINGS };
  const flag = (value: unknown, fallback: boolean): boolean =>
    typeof value === 'boolean' ? value : fallback;
  return {
    sound: flag(raw.sound, DEFAULT_SETTINGS.sound),
    music: flag(raw.music, DEFAULT_SETTINGS.music),
    animations: flag(raw.animations, DEFAULT_SETTINGS.animations),
    fourColor: flag(raw.fourColor, DEFAULT_SETTINGS.fourColor),
    language: raw.language === 'en' ? 'en' : 'ru',
    felt: FELT_ORDER.includes(raw.felt as FeltTheme)
      ? (raw.felt as FeltTheme)
      : DEFAULT_SETTINGS.felt,
    hall: HALL_ORDER.includes(raw.hall as HallTheme)
      ? (raw.hall as HallTheme)
      : DEFAULT_SETTINGS.hall,
    panels: PANEL_ORDER.includes(raw.panels as PanelStyle)
      ? (raw.panels as PanelStyle)
      : DEFAULT_SETTINGS.panels,
    cardFace: CARD_FACE_ORDER.includes(raw.cardFace as CardFaceStyle)
      ? (raw.cardFace as CardFaceStyle)
      : DEFAULT_SETTINGS.cardFace,
    cardBack: CARD_BACK_ORDER.includes(raw.cardBack as CardBackStyle)
      ? (raw.cardBack as CardBackStyle)
      : DEFAULT_SETTINGS.cardBack,
  };
}

function loadProfile(): UserProfile {
  const current = readRecord(PROFILE_KEY);
  if (current) return sanitizeProfile(current);
  const legacy = readRecord(LEGACY_PROFILE_KEY);
  if (legacy) {
    const migrated = sanitizeProfile(legacy);
    storageSet(PROFILE_KEY, JSON.stringify(migrated));
    storageRemove(LEGACY_PROFILE_KEY);
    return migrated;
  }
  return sanitizeProfile(null);
}

function loadSettings(): GameSettings {
  const current = readRecord(SETTINGS_KEY);
  if (current) return sanitizeSettings(current);
  const legacy = readRecord(LEGACY_SETTINGS_KEY);
  if (legacy) {
    const migrated = sanitizeSettings(legacy);
    storageSet(SETTINGS_KEY, JSON.stringify(migrated));
    storageRemove(LEGACY_SETTINGS_KEY);
    return migrated;
  }
  return sanitizeSettings(null);
}

function isSameLocalDay(a: number, b: number): boolean {
  const left = new Date(a);
  const right = new Date(b);
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

export function isBonusAvailable(profile: UserProfile): boolean {
  if (profile.lastBonusAt === null) return true;
  return !isSameLocalDay(profile.lastBonusAt, Date.now());
}

export function bonusAmount(profile: UserProfile): { chips: number; gold: number } {
  const streak = profile.streak > 0 ? profile.streak : 1;
  return {
    chips: BONUS_BASE_CHIPS + Math.min(7, streak) * 200,
    gold: BONUS_GOLD,
  };
}

export interface ToastMessage {
  id: number;
  key: TranslationKey;
  params?: Record<string, string | number>;
}

interface StartTableOptions {
  roomId: string;
  roomNameKey: string;
  smallBlind: number;
  bigBlind: number;
  buyIn: number;
}

interface GameContextValue {
  profile: UserProfile;
  settings: GameSettings;
  screen: Screen;
  table: TableState | null;
  bonusOpen: boolean;
  toast: ToastMessage | null;
  tournamentRegistered: boolean;
  league: ReturnType<typeof leagueContent>;
  bonusAvailable: boolean;
  chatGeneral: ChatMessage[];
  chatTable: ChatMessage[];
  friends: readonly ClubFriend[];
  sitOut: boolean;
  observer: boolean;
  fullscreen: boolean;
  showdown: ShowdownState;
  decideShowdown: (choice: ShowdownChoice) => void;
  setNickname: (name: string) => boolean;
  setAvatar: (avatarId: string) => void;
  toggleSound: () => void;
  toggleMusic: () => void;
  setAnimations: (value: boolean) => void;
  setFourColor: (value: boolean) => void;
  setLanguage: (language: Language) => void;
  setFelt: (felt: FeltTheme) => void;
  cycleFelt: () => void;
  setHall: (hall: HallTheme) => void;
  setPanels: (panels: PanelStyle) => void;
  setCardFace: (cardFace: CardFaceStyle) => void;
  setCardBack: (cardBack: CardBackStyle) => void;
  toggleSitOut: () => void;
  toggleObserver: () => void;
  toggleFullscreen: () => void;
  topUp: () => void;
  sendChat: (channel: ChatChannel, text: string) => void;
  inviteFriend: (friendId: string) => void;
  openBonus: () => void;
  closeBonus: () => void;
  claimBonus: () => void;
  startQuickGame: (blindsIndex: number, buyIn: number) => void;
  joinRoom: (roomId: string) => void;
  leaveTable: () => void;
  act: (input: ActionInput) => void;
  registerTournament: () => void;
  showToast: (key: TranslationKey, params?: Record<string, string | number>) => void;
}

const FELT_ORDER: readonly FeltTheme[] = [
  'emerald',
  'sapphire',
  'ruby',
  'graphite',
  'amethyst',
];

const GameContext = createContext<GameContextValue | null>(null);

/** Every seat — human or bot — speaks with the same table voice. */
function playActionSound(input: ActionInput): void {
  if (input.type === 'fold') sound.fold();
  else if (input.type === 'check') sound.check();
}

/** Exactly the number of chips the bet spot draws for this amount. */
function betChipCount(amount: number): number {
  if (amount <= 0) return 0;
  return Math.max(1, Math.min(16, chipsForAmount(amount, BET_STACK_CHIPS).length));
}

export function GameProvider({ children }: { children: ReactNode }): JSX.Element {
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [screen, setScreen] = useState<Screen>('lobby');
  const [table, setTable] = useState<TableState | null>(null);
  const [bonusOpen, setBonusOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [tournamentRegistered, setTournamentRegistered] = useState(false);
  const [chatGeneral, setChatGeneral] = useState<ChatMessage[]>(() => [...SEED_GENERAL]);
  const [chatTable, setChatTable] = useState<ChatMessage[]>(() => [...SEED_TABLE]);
  const [sitOut, setSitOut] = useState(false);
  const [observer, setObserver] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [showdownPick, setShowdownPick] = useState<{
    hand: number;
    deadline: number;
    choice: ShowdownChoice | null;
  } | null>(null);

  const toastTimer = useRef<number | null>(null);
  const countedHand = useRef<string | null>(null);
  const announcedHand = useRef<number>(0);
  const boardDealt = useRef(0);
  const betMemory = useRef<{ hand: number; bets: Record<string, number> }>({
    hand: -1,
    bets: {},
  });
  const bonusPrompted = useRef(false);
  const standingSeat = useRef<{ seat: number; stack: number } | null>(null);

  const showToast = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) => {
      setToast({ id: Date.now() + Math.random(), key, params });
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => setToast(null), 3600);
    },
    [],
  );

  useEffect(() => {
    storageSet(PROFILE_KEY, JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    storageSet(SETTINGS_KEY, JSON.stringify(settings));
    sound.setEnabled(settings.sound);
    sound.setMusicEnabled(settings.music && settings.sound);
    document.documentElement.dataset.animations = settings.animations ? 'on' : 'off';
    document.documentElement.dataset.fourColor = settings.fourColor ? 'on' : 'off';
    document.documentElement.dataset.hall = settings.hall;
    document.documentElement.dataset.panels = settings.panels;
    document.documentElement.dataset.cardFace = settings.cardFace;
    document.documentElement.dataset.cardBack = settings.cardBack;
    document.documentElement.dataset.panelTone =
      settings.panels === 'marble' || (settings.panels === 'auto' && settings.hall === 'vip')
        ? 'light'
        : 'dark';
  }, [settings]);

  useEffect(() => {
    const onChange = (): void => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    if (bonusPrompted.current) return;
    if (!isBonusAvailable(profile)) return;
    bonusPrompted.current = true;
    setBonusOpen(true);
  }, [profile]);

  useEffect(() => {
    if (profile.chips > 0 || screen !== 'lobby') return;
    setProfile((prev) => ({ ...prev, chips: AUTO_TOP_UP + Math.max(0, prev.chips) }));
    showToast('toast.bust');
  }, [profile.chips, screen, showToast]);

  useEffect(() => {
    const nextLeague = leagueContent(profile.handsWon).tier;
    if (nextLeague !== profile.league) {
      setProfile((prev) => ({ ...prev, league: nextLeague }));
    }
  }, [profile.handsWon, profile.league]);

  const setNickname = useCallback(
    (name: string): boolean => {
      const trimmed = name.trim().slice(0, 16);
      if (trimmed.length < 2) {
        showToast('profile.nameTooShort');
        return false;
      }
      setProfile((prev) => ({ ...prev, nickname: trimmed }));
      if (table) {
        setTable((prev) =>
          prev
            ? {
                ...prev,
                seats: prev.seats.map((seat) =>
                  seat.isHuman ? { ...seat, name: trimmed } : seat,
                ),
              }
            : prev,
        );
      }
      showToast('profile.saved');
      return true;
    },
    [table, showToast],
  );

  const setAvatar = useCallback((avatarId: string) => {
    setProfile((prev) => ({ ...prev, avatarId }));
  }, []);

  const toggleSound = useCallback(() => {
    setSettings((prev) => {
      const soundOn = !prev.sound;
      sound.setEnabled(soundOn);
      if (soundOn) {
        sound.click();
        if (prev.music) sound.startMusic();
      }
      return { ...prev, sound: soundOn };
    });
    showToast(settings.sound ? 'toast.soundOff' : 'toast.soundOn');
  }, [settings.sound, showToast]);

  const toggleMusic = useCallback(() => {
    setSettings((prev) => {
      const next = !prev.music;
      sound.unlock();
      sound.setMusicEnabled(next && prev.sound);
      return { ...prev, music: next };
    });
    showToast(settings.music ? 'toast.musicOff' : 'toast.music');
  }, [settings.music, showToast]);

  const setAnimations = useCallback(
    (value: boolean) => {
      setSettings((prev) => ({ ...prev, animations: value }));
      showToast('toast.animations');
    },
    [showToast],
  );

  const setFourColor = useCallback(
    (value: boolean) => {
      setSettings((prev) => ({ ...prev, fourColor: value }));
      showToast('toast.fourColor');
    },
    [showToast],
  );

  const setLanguage = useCallback((language: Language) => {
    setSettings((prev) => ({ ...prev, language }));
    sound.click();
  }, []);

  const setFelt = useCallback((felt: FeltTheme) => {
    setSettings((prev) => ({ ...prev, felt }));
    sound.click();
  }, []);

  const setHall = useCallback((hall: HallTheme) => {
    setSettings((prev) => ({ ...prev, hall }));
    sound.click();
  }, []);

  const setPanels = useCallback((panels: PanelStyle) => {
    setSettings((prev) => ({ ...prev, panels }));
    sound.click();
  }, []);

  const setCardFace = useCallback((cardFace: CardFaceStyle) => {
    setSettings((prev) => ({ ...prev, cardFace }));
    sound.click();
  }, []);

  const setCardBack = useCallback((cardBack: CardBackStyle) => {
    setSettings((prev) => ({ ...prev, cardBack }));
    sound.toggle();
  }, []);

  const cycleFelt = useCallback(() => {
    setSettings((prev) => {
      const index = FELT_ORDER.indexOf(prev.felt);
      const next = FELT_ORDER[(index + 1) % FELT_ORDER.length] ?? 'emerald';
      return { ...prev, felt: next };
    });
    showToast('toast.felt');
  }, [showToast]);

  const toggleSitOut = useCallback(() => {
    setSitOut((prev) => {
      const next = !prev;
      showToast(next ? 'toast.sitOut' : 'toast.sitIn');
      return next;
    });
  }, [showToast]);

  const toggleObserver = useCallback(() => {
    if (!table) return;
    if (!observer) {
      const human = humanSeat(table);
      if (!human || human.vacant) return;
      standingSeat.current = { seat: human.seat, stack: human.chips };
      setTable((prev) => {
        if (!prev) return prev;
        const player = humanSeat(prev);
        if (!player || player.vacant) return prev;
        const base =
          prev.status === 'playing' && prev.activeSeatId === player.id
            ? applyAction(prev, player.id, { type: 'fold' })
            : prev;
        return {
          ...base,
          seats: base.seats.map((seat) =>
            seat.id === player.id
              ? {
                  ...seat,
                  name: '',
                  chips: 0,
                  holeCards: [],
                  folded: true,
                  allIn: false,
                  sittingOut: true,
                  vacant: true,
                  hasActed: false,
                  lastAction: null,
                  isDealer: false,
                  isSmallBlind: false,
                  isBigBlind: false,
                }
              : seat,
          ),
        };
      });
      setObserver(true);
      showToast('toast.observer');
      return;
    }

    const info = standingSeat.current;
    if (!info) {
      setObserver(false);
      return;
    }
    const stack = info.stack > 0 ? info.stack : table.config.buyIn;
    setTable((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        seats: prev.seats.map((seat) =>
          seat.seat === info.seat
            ? {
                ...seat,
                name: profile.nickname,
                avatarId: profile.avatarId,
                isHuman: true,
                chips: stack,
                holeCards: [],
                folded: prev.status === 'playing' || prev.status === 'collecting',
                allIn: false,
                sittingOut: false,
                vacant: false,
                hasActed: true,
                lastAction: null,
                isDealer: false,
                isSmallBlind: false,
                isBigBlind: false,
              }
            : seat,
        ),
      };
    });
    standingSeat.current = null;
    setObserver(false);
    showToast('toast.observerBack');
  }, [table, observer, profile.nickname, profile.avatarId, showToast]);

  const toggleFullscreen = useCallback(() => {
    const doc = document;
    const active = Boolean(doc.fullscreenElement);
    if (active) {
      const exit = doc.exitFullscreen();
      void exit.then(() => showToast('toast.fullscreenOff')).catch(() => undefined);
    } else {
      const enter = doc.documentElement.requestFullscreen();
      void enter.then(() => showToast('toast.fullscreenOn')).catch(() => undefined);
    }
  }, [showToast]);

  const topUp = useCallback(() => {
    setProfile((prev) => ({ ...prev, chips: prev.chips + TOP_UP_CHIPS }));
    sound.chips(3, 0.12, 0.06);
    showToast('toast.toppedUp');
  }, [showToast]);

  const sendChat = useCallback(
    (channel: ChatChannel, text: string) => {
      const trimmed = text.trim().slice(0, 240);
      if (!trimmed) return;
      const message: ChatMessage = {
        id: `${channel}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        author: profile.nickname,
        avatarId: profile.avatarId,
        text: trimmed,
        at: Date.now(),
        self: true,
      };
      if (channel === 'general') setChatGeneral((prev) => [...prev.slice(-80), message]);
      else setChatTable((prev) => [...prev.slice(-80), message]);
      sound.click();
    },
    [profile.nickname, profile.avatarId],
  );

  const inviteFriend = useCallback(
    (friendId: string) => {
      const friend = FRIENDS.find((item) => item.id === friendId);
      if (!friend) return;
      setChatGeneral((prev) => [
        ...prev.slice(-80),
        {
          id: `inv-${Date.now()}`,
          author: 'Club',
          avatarId: 'a2',
          text: `Приглашение для ${friend.name} отправлено за стол.`,
          at: Date.now(),
          self: false,
        },
      ]);
      sound.chat();
      showToast('toast.friendInvited');
    },
    [profile.nickname, showToast],
  );

  const openBonus = useCallback(() => {
    setBonusOpen(true);
    sound.click();
  }, []);

  const closeBonus = useCallback(() => setBonusOpen(false), []);

  const claimBonus = useCallback(() => {
    if (!isBonusAvailable(profile)) return;
    const reward = bonusAmount(profile);
    const streakReset =
      profile.lastBonusAt !== null && Date.now() - profile.lastBonusAt > 1000 * 60 * 60 * 40;
    setProfile((prev) => ({
      ...prev,
      chips: prev.chips + reward.chips,
      gold: prev.gold + reward.gold,
      lastBonusAt: Date.now(),
      streak: streakReset ? 1 : Math.min(7, prev.streak + 1),
    }));
    sound.bonus();
    showToast('toast.bonus');
    setBonusOpen(false);
  }, [profile, showToast]);

  const buildTable = useCallback(
    (options: StartTableOptions, seed: number): TableState => {
      const bots = pickBots(seed, 4, [profile.nickname]);
      const players: EnginePlayerInit[] = [
        {
          id: 'human',
          name: profile.nickname,
          avatarId: profile.avatarId,
          isHuman: true,
          chips: options.buyIn,
          archetype: null,
        },
        ...bots.map((bot, index) => ({
          id: bot.id,
          name: bot.name,
          avatarId: bot.avatarId,
          isHuman: false,
          chips: Math.round(
            options.bigBlind * (40 + ((seed >> (index + 3)) % 70)) + options.bigBlind,
          ),
          archetype: bot.archetype,
        })),
      ];
      const config: TableConfig = {
        roomId: options.roomId,
        roomNameKey: options.roomNameKey,
        smallBlind: options.smallBlind,
        bigBlind: options.bigBlind,
        maxSeats: 5,
        buyIn: options.buyIn,
        felt: settings.felt,
      };
      return startHand(createTable(config, players, seed));
    },
    [profile.nickname, profile.avatarId, settings.felt],
  );

  const seatPlayer = useCallback(
    (options: StartTableOptions) => {
      if (profile.chips < options.buyIn) {
        showToast('toast.insufficient');
        return;
      }
      const seed = Date.now();
      const created = buildTable(options, seed);
      setProfile((prev) => ({ ...prev, chips: prev.chips - options.buyIn }));
      standingSeat.current = null;
      setObserver(false);
      setSitOut(false);
      setTable(created);
      setScreen('table');
      countedHand.current = null;
      /** Sitting down is silent: the first hand is already dealt, so its cue never fires. */
      announcedHand.current = created.handNumber;
      sound.unlock();
      showToast('toast.joined');
    },
    [profile.chips, buildTable, showToast],
  );

  const startQuickGame = useCallback(
    (blindsIndex: number, buyIn: number) => {
      const blinds = QUICK_BLINDS[Math.min(QUICK_BLINDS.length - 1, Math.max(0, blindsIndex))];
      if (!blinds) return;
      seatPlayer({
        roomId: 'quick-seat',
        roomNameKey: 'lobby.quick',
        smallBlind: blinds.small,
        bigBlind: blinds.big,
        buyIn: Math.min(
          QUICK_MAX_BUY_IN,
          Math.max(blinds.big * 20, Math.min(buyIn, blinds.big * 100)),
        ),
      });
    },
    [seatPlayer],
  );

  const joinRoom = useCallback(
    (roomId: string) => {
      const room = ROOMS.find((item) => item.id === roomId);
      if (!room) return;
      const buyIn = Math.min(room.maxBuyIn, Math.max(room.minBuyIn, room.bigBlind * 50));
      seatPlayer({
        roomId: room.id,
        roomNameKey: room.nameKey,
        smallBlind: room.smallBlind,
        bigBlind: room.bigBlind,
        buyIn,
      });
    },
    [seatPlayer],
  );

  const leaveTable = useCallback(() => {
    if (table) {
      const human = humanSeat(table);
      const refund = (human && !human.vacant ? human.chips : 0) + (standingSeat.current?.stack ?? 0);
      if (refund > 0) {
        setProfile((prev) => ({ ...prev, chips: prev.chips + refund }));
      }
    }
    standingSeat.current = null;
    setTable(null);
    setScreen('lobby');
    countedHand.current = null;
    setSitOut(false);
    setObserver(false);
    /** Back in the lobby the lounge ambience stops at once — no bleed-over. */
    sound.stopMusic(true);
    showToast('toast.left');
  }, [table, showToast]);

  const act = useCallback((input: ActionInput) => {
    setTable((prev) => {
      if (!prev || prev.status !== 'playing' || !prev.activeSeatId) return prev;
      const seat = prev.seats.find((item) => item.id === prev.activeSeatId);
      if (!seat || !seat.isHuman) return prev;
      return applyAction(prev, seat.id, input);
    });
    playActionSound(input);
  }, []);

  const startNextHand = useCallback(
    (prev: TableState, passive: boolean, excludeHuman: boolean): TableState => {
      const seats = prev.seats.map((seat) => {
        if (seat.vacant) return seat;
        if (seat.chips > 0) return seat;
        if (seat.isHuman && !passive) return seat;
        return { ...seat, chips: prev.config.buyIn, folded: false, allIn: false, sittingOut: false };
      });
      return startHand({ ...prev, seats }, Date.now(), excludeHuman ? ['human'] : []);
    },
    [],
  );

  useEffect(() => {
    if (!table || table.status !== 'playing' || !table.activeSeatId) return undefined;
    const seat = table.seats.find((item) => item.id === table.activeSeatId);
    if (!seat) return undefined;

    if (seat.isHuman) {
      const elapsed = Date.now() - table.turnStartedAt;
      const passive = sitOut || observer;
      const remaining = passive ? 420 : Math.max(600, table.turnDurationMs - elapsed);
      const legal = legalActions(table, seat.id);
      const timeoutAction: ActionInput = legal.canCheck ? { type: 'check' } : { type: 'fold' };
      const timer = window.setTimeout(() => {
        setTable((prev) => {
          if (!prev || prev.activeSeatId !== seat.id) return prev;
          return applyAction(prev, seat.id, timeoutAction);
        });
      }, remaining);
      return () => window.clearTimeout(timer);
    }

    const decision = decideBot(table, seat);
    const delay = botDelayMs(table, seat);
    const timer = window.setTimeout(() => {
      playActionSound(decision);
      setTable((prev) => {
        if (!prev || prev.activeSeatId !== seat.id) return prev;
        return applyAction(prev, seat.id, decision);
      });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [table, observer, sitOut]);

  useEffect(() => {
    if (!table) {
      boardDealt.current = 0;
      return;
    }
    if (table.handNumber !== announcedHand.current) {
      announcedHand.current = table.handNumber;
      boardDealt.current = 0;
      /** One paper rustle per dealt card: 5 seats × 2 = 10, not a fixed count. */
      const dealt = table.seats.filter((seat) => !seat.vacant && seat.holeCards.length > 0).length * 2;
      sound.deal(Math.max(1, dealt));
    }
    const board = table.community.length;
    if (board > boardDealt.current) {
      /** Flop = 3 rustles, turn = 1, river = 1. */
      sound.deal(board - boardDealt.current);
      boardDealt.current = board;
    }
  }, [table]);

  /**
   * Chip sound follows the actual stack: whenever a seat's bet grows, the exact
   * number of chips that appear on the cloth is counted out one by one.
   */
  useEffect(() => {
    if (!table) {
      betMemory.current = { hand: -1, bets: {} };
      return;
    }
    const previous = betMemory.current;
    const freshHand = previous.hand !== table.handNumber;
    const next: Record<string, number> = {};
    let order = 0;
    for (const seat of table.seats) {
      next[seat.id] = seat.bet;
      if (seat.bet <= 0) continue;
      const before = freshHand ? 0 : previous.bets[seat.id] ?? 0;
      if (seat.bet <= before) continue;
      const count = betChipCount(seat.bet);
      if (count === 0) continue;
      sound.chips(count, SEAT_PAN[seat.seat] ?? 0, order * 0.085);
      order += 1;
    }
    betMemory.current = { hand: table.handNumber, bets: next };
  }, [table]);

  useEffect(() => {
    if (!table || table.status !== 'collecting') return undefined;
    const moved = table.collectedBets.reduce(
      (sum, bet) => sum + betChipCount(bet.amount),
      0,
    );
    sound.potCollect(Math.max(4, Math.min(18, moved)), 0);
    const timer = window.setTimeout(() => {
      setTable((prev) => (prev && prev.status === 'collecting' ? resumeStreet(prev) : prev));
    }, COLLECT_ANIMATION_MS);
    return () => window.clearTimeout(timer);
  }, [table]);

  /**
   * Showdown etiquette: a losing hand is never flipped over for free. The player
   * gets two seconds with a SHOW / MUCK choice; MUCK happens automatically.
   */
  const showdownLoses = useMemo<string | null>(() => {
    if (!table || table.status !== 'hand-complete') return null;
    const player = humanSeat(table);
    if (!player || player.vacant || player.folded) return null;
    if (table.winners.length === 0) return null;
    if (table.winners.some((winner) => winner.seatId === player.id)) return null;
    if (table.showdown[player.id] === undefined) return null;
    return player.id;
  }, [table]);

  useEffect(() => {
    if (!table || showdownLoses === null) {
      setShowdownPick((prev) => (prev === null ? prev : null));
      return;
    }
    setShowdownPick((prev) =>
      prev && prev.hand === table.handNumber
        ? prev
        : { hand: table.handNumber, deadline: Date.now() + SHOWDOWN_WINDOW_MS, choice: null },
    );
  }, [table, showdownLoses]);

  useEffect(() => {
    if (!showdownPick || showdownPick.choice !== null) return undefined;
    const left = Math.max(0, showdownPick.deadline - Date.now());
    const timer = window.setTimeout(() => {
      setShowdownPick((prev) => (prev && prev.choice === null ? { ...prev, choice: 'muck' } : prev));
      sound.fold();
    }, left);
    return () => window.clearTimeout(timer);
  }, [showdownPick]);

  const decideShowdown = useCallback((choice: ShowdownChoice) => {
    setShowdownPick((prev) => (prev ? { ...prev, choice } : prev));
    if (choice === 'show') sound.toggle();
    else sound.fold();
  }, []);

  const showdown = useMemo<ShowdownState>(
    () => ({
      active: showdownLoses !== null && showdownPick !== null && showdownPick.choice === null,
      deadline: showdownPick?.deadline ?? 0,
      choice: showdownPick?.choice ?? null,
    }),
    [showdownLoses, showdownPick],
  );

  useEffect(() => {
    if (!table || table.status !== 'hand-complete') return undefined;
    const handKey = `${table.id}:${table.handNumber}`;
    const human = humanSeat(table);
    if (countedHand.current !== handKey) {
      countedHand.current = handKey;
      const humanWon = table.winners.some((winner) => winner.seatId === human?.id);
      setProfile((prev) => ({
        ...prev,
        handsPlayed: prev.handsPlayed + 1,
        handsWon: prev.handsWon + (humanWon ? 1 : 0),
      }));
      /** One gentle fanfare for the winner of the hand, player or bot. */
      sound.fanfare();
      const paidOut = table.winners.reduce(
        (sum, winner) => sum + Math.max(2, chipsForAmount(winner.amount, BET_STACK_CHIPS).length),
        0,
      );
      sound.chipsCascade(Math.max(3, Math.min(16, paidOut)), 1.2);
    }

    if (!human) return undefined;

    const passive = observer || sitOut;
    if (human.chips <= 0 && !passive) {
      const leaveTimer = window.setTimeout(() => leaveTable(), 2800);
      return () => window.clearTimeout(leaveTimer);
    }

    const timer = window.setTimeout(
      () => {
        setTable((prev) => {
          if (!prev || prev.status !== 'hand-complete') return prev;
          return startNextHand(prev, passive, sitOut);
        });
      },
      showdownLoses !== null ? 2500 + SHOWDOWN_WINDOW_MS : 2500,
    );
    return () => window.clearTimeout(timer);
  }, [table, leaveTable, observer, sitOut, startNextHand, showdownLoses]);

  const registerTournament = useCallback(() => {
    setTournamentRegistered(true);
    sound.bonus();
  }, []);

  const league = useMemo(() => leagueContent(profile.handsWon), [profile.handsWon]);
  const bonusAvailable = isBonusAvailable(profile);

  const value = useMemo<GameContextValue>(
    () => ({
      profile,
      settings,
      screen,
      table,
      bonusOpen,
      toast,
      tournamentRegistered,
      league,
      bonusAvailable,
      chatGeneral,
      chatTable,
      friends: FRIENDS,
      sitOut,
      observer,
      fullscreen,
      showdown,
      decideShowdown,
      setNickname,
      setAvatar,
      toggleSound,
      toggleMusic,
      setAnimations,
      setFourColor,
      setLanguage,
      setFelt,
      cycleFelt,
      setHall,
      setPanels,
      setCardFace,
      setCardBack,
      toggleSitOut,
      toggleObserver,
      toggleFullscreen,
      topUp,
      sendChat,
      inviteFriend,
      openBonus,
      closeBonus,
      claimBonus,
      startQuickGame,
      joinRoom,
      leaveTable,
      act,
      registerTournament,
      showToast,
    }),
    [
      profile,
      settings,
      screen,
      table,
      bonusOpen,
      toast,
      tournamentRegistered,
      league,
      bonusAvailable,
      chatGeneral,
      chatTable,
      sitOut,
      observer,
      fullscreen,
      showdown,
      decideShowdown,
      setNickname,
      setAvatar,
      toggleSound,
      toggleMusic,
      setAnimations,
      setFourColor,
      setLanguage,
      setFelt,
      cycleFelt,
      setHall,
      setPanels,
      setCardFace,
      setCardBack,
      toggleSitOut,
      toggleObserver,
      toggleFullscreen,
      topUp,
      sendChat,
      inviteFriend,
      openBonus,
      closeBonus,
      claimBonus,
      startQuickGame,
      joinRoom,
      leaveTable,
      act,
      registerTournament,
      showToast,
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const value = useContext(GameContext);
  if (!value) throw new Error('useGame must be used inside GameProvider');
  return value;
}
