import { useEffect, useMemo, useState } from 'react';
import { ROOMS } from '../store/gameStore';
import type { ClubRoom } from '../types/poker';
import { useI18n } from '../i18n/I18nProvider';
import type { TranslationKey } from '../i18n/translations';
import { formatChips } from '../utils/format';

export interface RoomsListProps {
  chips: number;
  onJoin: (roomId: string) => void;
}

type LimitFilter = 'all' | 'micro' | 'low' | 'mid' | 'high';

const LIMIT_FILTERS: readonly { id: LimitFilter; labelKey: TranslationKey }[] = [
  { id: 'all', labelKey: 'rooms.filterAll' },
  { id: 'micro', labelKey: 'rooms.filterMicro' },
  { id: 'low', labelKey: 'rooms.filterLow' },
  { id: 'mid', labelKey: 'rooms.filterMid' },
  { id: 'high', labelKey: 'rooms.filterHigh' },
];

function inFilter(room: ClubRoom, filter: LimitFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'micro') return room.bigBlind <= 100;
  if (filter === 'low') return room.bigBlind > 100 && room.bigBlind <= 2000;
  if (filter === 'mid') return room.bigBlind > 2000 && room.bigBlind <= 10000;
  return room.bigBlind > 10000;
}

export function RoomsList({ chips, onJoin }: RoomsListProps): JSX.Element {
  const { t, language } = useI18n();
  const [limit, setLimit] = useState<LimitFilter>('all');
  const [hideFull, setHideFull] = useState(false);
  const [online, setOnline] = useState<Record<string, number>>(() =>
    Object.fromEntries(ROOMS.map((room) => [room.id, room.playersOnline])),
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setOnline((previous) => {
        const next: Record<string, number> = { ...previous };
        for (const room of ROOMS) {
          if (Math.random() > 0.55) continue;
          const current = next[room.id] ?? room.playersOnline;
          const delta = Math.random() < 0.5 ? -1 : 1;
          next[room.id] = Math.max(1, Math.min(room.seats, current + delta));
        }
        return next;
      });
    }, 5200);
    return () => window.clearInterval(timer);
  }, []);

  const rows = useMemo(
    () =>
      ROOMS.filter((room) => inFilter(room, limit)).filter((room) => {
        if (!hideFull) return true;
        const occupied = Math.min(room.seats, online[room.id] ?? room.playersOnline);
        return occupied < room.seats;
      }),
    [limit, hideFull, online],
  );

  return (
    <section className="panel rooms">
      <div className="panel__head">
        <div>
          <h2 className="panel__title">{t('rooms.title')}</h2>
          <p className="panel__subtitle">{t('lobby.roomsDesc')}</p>
        </div>
        <div className="rooms__filters">
          <label className="rooms__check">
            <input
              type="checkbox"
              checked={hideFull}
              onChange={(event) => setHideFull(event.target.checked)}
            />
            <span>{t('rooms.hideFull')}</span>
          </label>
          <label className="rooms__select-wrap">
            <span className="rooms__select-label">{t('rooms.filter')}</span>
            <select
              className="rooms__select"
              value={limit}
              onChange={(event) => setLimit(event.target.value as LimitFilter)}
            >
              {LIMIT_FILTERS.map((item) => (
                <option key={item.id} value={item.id}>
                  {t(item.labelKey)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="rooms__table">
        <div className="rooms__headrow" aria-hidden="true">
          <span className="rooms__cell rooms__cell--name">{t('rooms.title')}</span>
          <span className="rooms__cell rooms__cell--limits">{t('rooms.blinds')}</span>
          <span className="rooms__cell rooms__cell--buyin">{t('rooms.buyIn')}</span>
          <span className="rooms__cell rooms__cell--seats">{t('rooms.table')}</span>
          <span className="rooms__cell rooms__cell--action" />
        </div>

        <div className="rooms__scroll">
          {rows.length === 0 && <p className="rooms__empty">{t('rooms.full')}</p>}
          {rows.map((room) => {
            const occupied = Math.min(room.seats, online[room.id] ?? room.playersOnline);
            const full = occupied >= room.seats;
            const affordable = chips >= room.minBuyIn;
            const maxLabel = room.id === 'room-absolute' ? `+` : '';
            return (
              <div
                key={room.id}
                className={`rooms__row rooms__row--${room.tier} ${full ? 'is-full' : ''}`}
              >
                <span className="rooms__cell rooms__cell--name">
                  <span className="rooms__name">{t(room.nameKey as TranslationKey)}</span>
                  <span className="rooms__tier">{t(`rooms.tier.${room.tier}` as TranslationKey)}</span>
                </span>
                <span className="rooms__cell rooms__cell--limits">
                  {formatChips(room.smallBlind, language)} / {formatChips(room.bigBlind, language)}
                </span>
                <span className="rooms__cell rooms__cell--buyin">
                  {formatChips(room.minBuyIn, language)} – {formatChips(room.maxBuyIn, language)}
                  {maxLabel}
                </span>
                <span className="rooms__cell rooms__cell--seats">
                  <span className={`rooms__live-dot ${full ? 'is-full' : ''}`} />
                  {occupied}/{room.seats}
                </span>
                <span className="rooms__cell rooms__cell--action">
                  <button
                    type="button"
                    className={`btn btn--small ${affordable ? 'btn--gold' : 'btn--ghost'} rooms__join`}
                    onClick={() => onJoin(room.id)}
                  >
                    {t('rooms.join')}
                  </button>
                </span>
              </div>
            );
          })}
        </div>

        <div className="rooms__foot">
          <span>{t('rooms.note')}</span>
          <span className="rooms__count">
            {rows.length} / {ROOMS.length}
          </span>
        </div>
      </div>
    </section>
  );
}
