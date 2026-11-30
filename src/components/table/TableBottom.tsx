import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import type { Card, HandCategory, HandResult, TableState } from '../../types/poker';
import type { ActionInput } from '../../engine/pokerEngine';
import { humanSeat, legalActions, totalPot } from '../../engine/pokerEngine';
import { useI18n } from '../../i18n/I18nProvider';
import { clamp, formatChips } from '../../utils/format';
import { sound } from '../../utils/sound';
import { ChairIcon } from '../icons/Icons';
import { ActionDock } from './ActionDock';
import { ChatDock, ChatTabs, type ChatTab, type MainTab } from './ChatDock';
import { ComboCard } from './ComboCard';

export interface TableBottomProps {
  table: TableState;
  sitOut: boolean;
  observer: boolean;
  currentCategory: HandCategory | null;
  currentHand: HandResult | null;
  holeCards: Card[];
  onAction: (input: ActionInput) => void;
  onToggleSitOut: () => void;
}

export function TableBottom({
  table,
  sitOut,
  observer,
  currentCategory,
  currentHand,
  holeCards,
  onAction,
  onToggleSitOut,
}: TableBottomProps): JSX.Element {
  const { t, language } = useI18n();
  const seat = humanSeat(table);
  const legal = seat ? legalActions(table, seat.id) : null;
  const isTurn = Boolean(
    seat && table.activeSeatId === seat.id && table.status === 'playing' && !observer && !sitOut,
  );
  const pot = totalPot(table);
  const seated = table.seats.filter((item) => item.chips > 0).length;

  const minRaise = legal?.minRaiseTo ?? 0;
  const maxRaise = legal?.maxRaiseTo ?? 0;
  const [raiseTo, setRaiseTo] = useState(minRaise);
  const [tab, setTab] = useState<MainTab>('chat');
  const [chatTab, setChatTab] = useState<ChatTab>('general');

  useEffect(() => {
    setRaiseTo(minRaise);
  }, [table.handNumber, table.activeSeatId, table.round, minRaise]);

  /** Continuous 1-chip travel: the thumb glides and always reaches the last chip (all-in). */
  const snapRaise = (value: number): number => {
    if (!Number.isFinite(value)) return minRaise;
    return clamp(Math.round(value), minRaise, maxRaise);
  };
  const raisePercent =
    maxRaise > minRaise
      ? Math.min(100, Math.max(0, ((raiseTo - minRaise) / (maxRaise - minRaise)) * 100))
      : 100;

  const presets = useMemo(() => {
    if (!seat || !legal) return [] as { key: string; label: string; value: number }[];
    const call = legal.callAmount;
    const base = seat.bet + call;
    return [
      {
        key: 'half',
        label: t('action.halfPot'),
        value: clamp(Math.round(base + (pot + call) * 0.5), minRaise, maxRaise),
      },
      {
        key: 'pot',
        label: t('action.pot'),
        value: clamp(base + pot + call, minRaise, maxRaise),
      },
      { key: 'allin', label: t('action.allIn'), value: maxRaise },
    ];
  }, [seat, legal, pot, minRaise, maxRaise, t]);

  const showRaise = Boolean(isTurn && legal);

  return (
    <div className="tbottom">
      <div className="tstrip">
        {!observer && (
          <button
            type="button"
            className={`tstrip__away ${sitOut ? 'is-back' : ''}`}
            onClick={() => {
              sound.click();
              onToggleSitOut();
            }}
            aria-pressed={sitOut}
          >
            <ChairIcon className="tstrip__away-icon" />
            <span>{sitOut ? t('table.sitIn') : t('table.sitOut')}</span>
          </button>
        )}

        <ChatTabs tab={tab} chatTab={chatTab} onTab={setTab} onChatTab={setChatTab} />

        <div className="tstrip__main">
          {showRaise && legal ? (
            <div className="tstrip__raise">
              <span className="tstrip__amount">
                {t('action.raiseTo')}
                <b>{formatChips(raiseTo, language)}</b>
              </span>
              <input
                className="tstrip__slider"
                type="range"
                min={minRaise}
                max={maxRaise}
                step={1}
                value={raiseTo}
                disabled={!legal.canRaise}
                onChange={(event) => setRaiseTo(snapRaise(Number(event.target.value)))}
                style={{ '--fill': `${raisePercent}%` } as CSSProperties}
                aria-label={t('action.raiseTo')}
              />
              <div className="tstrip__presets">
                {presets.map((preset) => (
                  <button
                    type="button"
                    key={preset.key}
                    className={`tstrip__preset ${raiseTo === preset.value ? 'is-selected' : ''}`}
                    onClick={() => {
                      sound.toggle();
                      setRaiseTo(preset.value);
                    }}
                    disabled={!legal.canRaise}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="tstrip__info">
              <span className="tstrip__stats">
                <span className="tstrip__item tstrip__item--blinds">
                  <em>{t('table.blinds')}</em>
                  <b>
                    {formatChips(table.config.smallBlind, language)} /{' '}
                    {formatChips(table.config.bigBlind, language)}
                  </b>
                </span>
                <span className="tstrip__divider" aria-hidden="true" />
                <span className="tstrip__item tstrip__item--seats">
                  <em>{t('common.seats')}</em>
                  <b>
                    {seated}/{table.config.maxSeats}
                  </b>
                </span>
                <span className="tstrip__divider" aria-hidden="true" />
                <span className="tstrip__item tstrip__item--hand">
                  <em>{t('table.hand')}</em>
                  <b>#{table.handNumber}</b>
                </span>
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="tbottom__row">
        <ChatDock table={table} currentCategory={currentCategory} tab={tab} chatTab={chatTab} />
        <div className="tbottom__side">
          <ComboCard hand={currentHand} hole={holeCards} />
          <ActionDock
            table={table}
            seat={seat}
            legal={legal}
            isTurn={isTurn}
            sitOut={sitOut}
            observer={observer}
            raiseTo={raiseTo}
            maxRaise={maxRaise}
            onAction={onAction}
          />
        </div>
      </div>
    </div>
  );
}
