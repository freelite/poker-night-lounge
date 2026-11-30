import { useEffect, useRef, useState } from 'react';
import type { LegalActions, PlayerSeat, TableState } from '../../types/poker';
import type { ActionInput } from '../../engine/pokerEngine';
import { useGame } from '../../store/gameStore';
import { useI18n } from '../../i18n/I18nProvider';
import { formatChips } from '../../utils/format';
import { sound } from '../../utils/sound';
import { CheckIcon } from '../icons/Icons';

export interface ActionDockProps {
  table: TableState;
  seat: PlayerSeat | null;
  legal: LegalActions | null;
  isTurn: boolean;
  sitOut: boolean;
  observer: boolean;
  raiseTo: number;
  maxRaise: number;
  onAction: (input: ActionInput) => void;
}

type AutoChoice = 'check' | 'callAny' | 'checkFold' | 'fold';

/** Poker action terms stay English in every locale. */
const POKER_TERM = {
  fold: 'FOLD',
  check: 'CHECK',
  call: 'CALL',
  callAny: 'CALL ANY',
  checkFold: 'CHECK / FOLD',
  raise: 'RAISE',
} as const;

interface AutoTile {
  id: AutoChoice;
  label: string;
}

const AUTO_TILES: readonly AutoTile[] = [
  { id: 'check', label: POKER_TERM.check },
  { id: 'callAny', label: POKER_TERM.callAny },
  { id: 'checkFold', label: POKER_TERM.checkFold },
  { id: 'fold', label: POKER_TERM.fold },
] as const;

export function ActionDock({
  table,
  seat,
  legal,
  isTurn,
  sitOut,
  observer,
  raiseTo,
  maxRaise,
  onAction,
}: ActionDockProps): JSX.Element {
  const { t, language } = useI18n();
  const { showdown, decideShowdown } = useGame();
  const activeSeat = table.seats.find((item) => item.id === table.activeSeatId) ?? null;
  const [autoChoice, setAutoChoice] = useState<AutoChoice | null>(null);
  const [checkDeclined, setCheckDeclined] = useState(false);
  const firedTurn = useRef<string>('');

  const fire = (input: ActionInput): void => {
    setAutoChoice(null);
    onAction(input);
  };

  useEffect(() => {
    setAutoChoice(null);
    setCheckDeclined(false);
  }, [table.handNumber, table.round]);

  useEffect(() => {
    if (!isTurn || !autoChoice || !legal) return;
    if (sitOut || observer) return;
    const turnKey = `${table.handNumber}:${table.turnStartedAt}`;
    if (firedTurn.current === turnKey) return;
    firedTurn.current = turnKey;
    setAutoChoice(null);
    if (autoChoice === 'fold') {
      onAction({ type: 'fold' });
      return;
    }
    if (autoChoice === 'check') {
      /**
       * CHECK is a strict predetermination: it may only fire when nothing is
       * owed. As soon as somebody raises, the box resets and the turn is handed
       * back to the player — it never turns into a silent CALL ANY.
       */
      if (legal.canCheck) {
        onAction({ type: 'check' });
        return;
      }
      setCheckDeclined(true);
      return;
    }
    if (autoChoice === 'callAny') {
      if (legal.canCall) onAction({ type: 'call' });
      else onAction({ type: 'check' });
      return;
    }
    if (legal.canCheck) onAction({ type: 'check' });
    else onAction({ type: 'fold' });
  }, [isTurn, autoChoice, legal, sitOut, observer, table.handNumber, table.turnStartedAt, onAction]);

  useEffect(() => {
    if (!checkDeclined) return undefined;
    const timer = window.setTimeout(() => setCheckDeclined(false), 5200);
    return () => window.clearTimeout(timer);
  }, [checkDeclined]);

  const title = observer
    ? t('table.observing')
    : showdown.active
      ? 'SHOW / MUCK'
      : isTurn
        ? t('table.yourTurn')
        : t('auto.title');

  const hint = showdown.active
    ? t('table.handAuto')
    : checkDeclined
      ? t('auto.checkDeclined')
      : table.status === 'hand-complete'
        ? t('table.handAuto')
        : table.status === 'playing' && activeSeat
          ? `${t('table.waitingFor')}: ${activeSeat.isHuman ? t('common.you') : activeSeat.name}`
          : t('auto.hint');

  const checkDisabled = table.status !== 'playing' || isTurn || observer || sitOut;

  if (showdown.active) {
    return (
      <section className="dock dock--showdown">
        <div className="dock__head">
          <span className="dock__head-title">{title}</span>
          <span className="dock__head-hint">{hint}</span>
        </div>
        <div className="dock__auto-grid dock__auto-grid--showdown">
          <button
            type="button"
            className="autotile autotile--show"
            onClick={() => decideShowdown('show')}
          >
            <span className="autotile__text">
              <b>SHOW</b>
            </span>
          </button>
          <button
            type="button"
            className="autotile autotile--muck"
            onClick={() => decideShowdown('muck')}
          >
            <span className="autotile__text">
              <b>MUCK</b>
            </span>
          </button>
          <span className="autotile autotile--idle" aria-hidden="true" />
          <span className="autotile autotile--idle" aria-hidden="true" />
        </div>
      </section>
    );
  }

  return (
    <section className={`dock ${isTurn ? 'is-turn' : ''} ${observer ? 'is-observer' : ''}`}>
      <div className="dock__head">
        <span className="dock__head-title">{title}</span>
        <span className="dock__head-hint">{hint}</span>
      </div>

      {isTurn && legal ? (
        <div className="dock__auto-grid dock__auto-grid--turn">
          <button
            type="button"
            className={`autotile autotile--act ${legal.canCheck ? 'autotile--act-check' : 'autotile--act-call'}`}
            onClick={() => fire(legal.canCheck ? { type: 'check' } : { type: 'call' })}
          >
            <span className="autotile__text">
              <b>{legal.canCheck ? POKER_TERM.check : POKER_TERM.call}</b>
              {!legal.canCheck && (
                <em className="autotile__amount">{formatChips(legal.callAmount, language)}</em>
              )}
            </span>
          </button>
          <button
            type="button"
            className="autotile autotile--act autotile--act-raise"
            disabled={!legal.canRaise}
            onClick={() => {
              /** The thumb parked at 100% is a full all-in, never a min-raise. */
              if (raiseTo >= maxRaise || raiseTo >= legal.maxRaiseTo) {
                fire({ type: 'allin', amount: maxRaise });
              } else {
                fire({ type: 'raise', amount: raiseTo });
              }
            }}
          >
            <span className="autotile__text">
              <b>{POKER_TERM.raise}</b>
              <em className="autotile__amount">{formatChips(raiseTo, language)}</em>
            </span>
          </button>
          <span className="autotile autotile--idle" aria-hidden="true">
            <span className="autotile__text">
              <b>{POKER_TERM.checkFold}</b>
            </span>
          </span>
          <button
            type="button"
            className="autotile autotile--act autotile--act-fold"
            onClick={() => fire({ type: 'fold' })}
          >
            <span className="autotile__text">
              <b>{POKER_TERM.fold}</b>
            </span>
          </button>
        </div>
      ) : (
        <div className="dock__auto-grid">
          {AUTO_TILES.map((tile) => {
            const selected = autoChoice === tile.id;
            return (
              <button
                type="button"
                key={tile.id}
                className={`autotile ${selected ? 'is-selected' : ''}`}
                onClick={() => {
                  sound.toggle();
                  setCheckDeclined(false);
                  setAutoChoice(selected ? null : tile.id);
                }}
                aria-pressed={selected}
                disabled={checkDisabled || !seat}
              >
                <span className="autotile__box" aria-hidden="true">
                  {selected && <CheckIcon className="autotile__check" />}
                </span>
                <span className="autotile__text">
                  <b>{tile.label}</b>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
