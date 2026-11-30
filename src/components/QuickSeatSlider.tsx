import { useMemo, useState, type CSSProperties } from 'react';
import { QUICK_BLINDS, QUICK_MAX_BUY_IN } from '../store/gameStore';
import { useI18n } from '../i18n/I18nProvider';
import { clamp, formatChips } from '../utils/format';
import { ChipIcon } from './icons/Icons';

export interface QuickSeatSliderProps {
  chips: number;
  onSit: (blindsIndex: number, buyIn: number) => void;
}

export function QuickSeatSlider({ chips, onSit }: QuickSeatSliderProps): JSX.Element {
  const { t, language } = useI18n();
  const [blindsIndex, setBlindsIndex] = useState(0);
  const [bbCount, setBbCount] = useState(50);

  const blinds = QUICK_BLINDS[blindsIndex] ?? QUICK_BLINDS[0];
  const bigBlind = blinds?.big ?? 20;
  const smallBlind = blinds?.small ?? 10;
  const minBuyIn = Math.min(QUICK_MAX_BUY_IN, bigBlind * 20);
  const maxBuyIn = Math.min(QUICK_MAX_BUY_IN, bigBlind * 100);
  const buyIn = Math.min(QUICK_MAX_BUY_IN, bigBlind * bbCount);
  const affordable = buyIn <= chips && chips >= minBuyIn;
  const topBlinds = QUICK_BLINDS[QUICK_BLINDS.length - 1] ?? { small: 25000, big: 50000 };

  const blindsPercent = useMemo(
    () => (blindsIndex / (QUICK_BLINDS.length - 1)) * 100,
    [blindsIndex],
  );
  const stackPercent = ((bbCount - 20) / 80) * 100;

  const handleBlinds = (value: number): void => {
    const nextIndex = clamp(value, 0, QUICK_BLINDS.length - 1);
    setBlindsIndex(nextIndex);
    const nextBig = QUICK_BLINDS[nextIndex]?.big ?? 20;
    setBbCount((current) => clamp(current, 20, Math.max(20, Math.floor(chips / nextBig))));
  };

  return (
    <section className="panel quick-seat">
      <div className="panel__head">
        <div>
          <h2 className="panel__title">{t('quick.title')}</h2>
          <p className="panel__subtitle">{t('lobby.quickDesc')}</p>
        </div>
        <span className="panel__badge">{smallBlind} / {bigBlind}</span>
      </div>

      <div className="quick-seat__body">
        <div className="slider-block">
          <div className="slider-block__head">
            <label htmlFor="blinds-range" className="slider-block__label">
              {t('quick.blindsLabel')}
            </label>
            <span className="slider-block__value">
              {formatChips(smallBlind, language)} / {formatChips(bigBlind, language)}
            </span>
          </div>
          <input
            id="blinds-range"
            type="range"
            className="gold-range"
            min={0}
            max={QUICK_BLINDS.length - 1}
            step={1}
            value={blindsIndex}
            onChange={(event) => handleBlinds(Number(event.target.value))}
            style={{ '--fill': `${blindsPercent}%` } as CSSProperties}
          />
          <div className="slider-block__scale">
            <span>{formatChips(10, language)} / {formatChips(20, language)}</span>
            <span>{formatChips(2500, language)} / {formatChips(5000, language)}</span>
            <span>{formatChips(topBlinds.small, language)} / {formatChips(topBlinds.big, language)}</span>
          </div>
        </div>

        <div className="slider-block">
          <div className="slider-block__head">
            <label htmlFor="stack-range" className="slider-block__label">
              {t('quick.buyInLabel')}
            </label>
            <span className="slider-block__value">
              {formatChips(buyIn, language)} <em>{t('common.chips')}</em>
            </span>
          </div>
          <input
            id="stack-range"
            type="range"
            className="gold-range"
            min={20}
            max={100}
            step={5}
            value={bbCount}
            onChange={(event) => setBbCount(Number(event.target.value))}
            style={{ '--fill': `${stackPercent}%` } as CSSProperties}
          />
          <div className="slider-block__scale">
            <span>
              {formatChips(minBuyIn, language)} · 20 {t('quick.bb')}
            </span>
            <span>{t('quick.stack')}: {bbCount} {t('quick.bb')}</span>
            <span>
              {formatChips(maxBuyIn, language)} · 100 {t('quick.bb')}
            </span>
          </div>
        </div>

        <div className="quick-seat__summary">
          <div className="quick-seat__chips">
            <ChipIcon className="quick-seat__chips-icon" />
            <div>
              <span className="quick-seat__chips-label">{t('lobby.balance')}</span>
              <span className="quick-seat__chips-value">{formatChips(chips, language)}</span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn--gold quick-seat__button"
            disabled={!affordable}
            onClick={() => onSit(blindsIndex, buyIn)}
          >
            {t('lobby.sit')}
          </button>
        </div>
        {!affordable && <p className="quick-seat__hint">{t('quick.insufficient')}</p>}
      </div>
    </section>
  );
}
