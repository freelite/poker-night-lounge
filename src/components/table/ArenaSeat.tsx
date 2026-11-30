import { useEffect, useRef } from 'react';
import type { PlayerSeat, WinnerInfo } from '../../types/poker';
import { useI18n } from '../../i18n/I18nProvider';
import type { TranslationKey } from '../../i18n/translations';
import { Avatar } from '../Avatar';
import { CrownIcon, PokerChipIcon } from '../icons/Icons';

export interface ArenaSeatProps {
  seat: PlayerSeat;
  active: boolean;
  winner: WinnerInfo | null;
  deadline: number;
  duration: number;
  orientation: 'top' | 'bottom';
  sitOut: boolean;
  /** Smooth two-second SHOW / MUCK countdown around the avatar. */
  showdownDeadline?: number;
}

function actionLabelKey(seat: PlayerSeat): TranslationKey | null {
  if (!seat.lastAction) return null;
  switch (seat.lastAction.type) {
    case 'fold':
      return 'action.fold';
    case 'check':
      return 'action.check';
    case 'call':
      return 'action.call';
    case 'raise':
      return 'action.raise';
    case 'allin':
      return 'action.allIn';
    default:
      return null;
  }
}

/** Continuous 60 fps turn ring: the offset is written straight to the DOM. */
function SeatTimer({ deadline, duration }: { deadline: number; duration: number }): JSX.Element {
  const progress = useRef<SVGRectElement | null>(null);

  useEffect(() => {
    let raf = 0;
    const span = Math.max(1, duration);
    const tick = (): void => {
      const left = Math.max(0, deadline - Date.now());
      const ratio = Math.min(1, left / span);
      if (progress.current) {
        progress.current.style.strokeDashoffset = String(100 - ratio * 100);
      }
      if (left > 0) raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [deadline, duration]);

  return (
    <svg className="aseat__timer" viewBox="0 0 60 68" aria-hidden="true">
      <rect
        className="aseat__timer-track"
        x="1.6"
        y="1.6"
        width="56.8"
        height="64.8"
        rx="15"
        pathLength={100}
      />
      <rect
        ref={progress}
        className="aseat__timer-progress"
        x="1.6"
        y="1.6"
        width="56.8"
        height="64.8"
        rx="15"
        pathLength={100}
        strokeDasharray="100 100"
        strokeDashoffset={100}
        style={{ strokeDashoffset: 0 }}
      />
    </svg>
  );
}

export function ArenaSeat({
  seat,
  active,
  winner,
  deadline,
  duration,
  orientation,
  sitOut,
  showdownDeadline = 0,
}: ArenaSeatProps): JSX.Element {
  const { t, formatNumber } = useI18n();
  const isWinner = winner !== null;
  const away = seat.isHuman && sitOut;
  const labelKey = actionLabelKey(seat);
  const deciding = showdownDeadline > 0;

  const classes = [
    'aseat',
    `aseat--${orientation}`,
    seat.isHuman ? 'aseat--human' : '',
    active ? 'aseat--active' : '',
    seat.folded ? 'aseat--folded' : '',
    isWinner ? 'aseat--winner' : '',
    seat.allIn ? 'aseat--allin' : '',
    seat.isHuman && sitOut ? 'aseat--sitout' : '',
    deciding ? 'aseat--showdown' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} data-seat={seat.seat}>
      <div className="aseat__pod">
        <div className="aseat__avatar-wrap">
          {deciding ? (
            <SeatTimer deadline={showdownDeadline} duration={2000} />
          ) : (
            active && <SeatTimer deadline={deadline} duration={duration} />
          )}
          <div className="aseat__avatar">
            <span className="aseat__portrait">
              <Avatar id={seat.avatarId} className="aseat__avatar-img" shape="square" />
            </span>
            {seat.folded && !away && <span className="aseat__veil">{t('table.folded')}</span>}
            {seat.allIn && !seat.folded && <span className="aseat__veil aseat__veil--allin">{t('table.allIn')}</span>}
            {away && (
              <span className="aseat__veil aseat__veil--away">{t('table.sitOutStatus')}</span>
            )}
          </div>
          {isWinner && (
            <span className="aseat__crown">
              <CrownIcon className="aseat__crown-icon" />
            </span>
          )}
          {seat.isDealer && (
            <span className="aseat__dealer" title={t('table.dealer')} aria-label={t('table.dealer')}>
              D
            </span>
          )}
        </div>

        <div className="aseat__meta">
          <span className="aseat__name" title={seat.name}>
            {seat.name}
          </span>
          <span className="aseat__stack" key={`stack-${seat.chips}`}>
            <PokerChipIcon className="aseat__stack-icon" />
            {formatNumber(seat.chips)}
          </span>
        </div>
      </div>

      {labelKey && !seat.folded && seat.lastAction && (
        <span className="aseat__action">{t(labelKey)}</span>
      )}
    </div>
  );
}
