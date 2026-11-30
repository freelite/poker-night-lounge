import { useEffect } from 'react';
import { bonusAmount, isBonusAvailable, useGame } from '../store/gameStore';
import { useI18n } from '../i18n/I18nProvider';
import { ChipIcon, CloseIcon, GoldIcon, SparkIcon } from './icons/Icons';
import { formatChips } from '../utils/format';

export function DailyBonusModal(): JSX.Element | null {
  const { bonusOpen, closeBonus, claimBonus, profile, bonusAvailable } = useGame();
  const { t, language } = useI18n();
  const reward = bonusAmount(profile);
  const available = bonusAvailable && isBonusAvailable(profile);
  const currentDay = Math.min(7, Math.max(1, profile.streak + (available ? 1 : 0)));

  useEffect(() => {
    if (!bonusOpen) return undefined;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') closeBonus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [bonusOpen, closeBonus]);

  if (!bonusOpen) return null;

  return (
    <div className="modal-backdrop" role="presentation" onClick={closeBonus}>
      <div
        className="modal bonus-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bonus-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" className="modal__close" onClick={closeBonus} aria-label={t('common.close')}>
          <CloseIcon className="modal__close-icon" />
        </button>

        <div className="bonus-modal__art">
          <span className="bonus-modal__ring" aria-hidden="true" />
          <span className="bonus-modal__spark">
            <SparkIcon />
          </span>
          <span className="bonus-modal__ticket">{t('bonus.ticket')}</span>
        </div>

        <h2 className="bonus-modal__title" id="bonus-title">
          {t('bonus.title')}
        </h2>
        <p className="bonus-modal__subtitle">{t('bonus.subtitle')}</p>

        <div className="bonus-modal__days">
          {Array.from({ length: 7 }).map((_, index) => {
            const day = index + 1;
            const claimed = day <= profile.streak;
            const active = day === currentDay && available;
            return (
              <div
                key={day}
                className={`bonus-day ${claimed ? 'is-claimed' : ''} ${active ? 'is-active' : ''}`}
              >
                <span className="bonus-day__label">{t('bonus.day')}</span>
                <span className="bonus-day__number">{day}</span>
                <span className="bonus-day__gift">
                  <ChipIcon className="bonus-day__gift-icon" />
                </span>
                <span className="bonus-day__reward">
                  +{formatChips(1500 + day * 200, language)}
                </span>
              </div>
            );
          })}
        </div>

        <div className="bonus-modal__streak">
          {t('bonus.streak')}: <b>{profile.streak}</b> {t('bonus.streakDays')}
        </div>

        <div className="bonus-modal__reward">
          <span className="bonus-modal__reward-item">
            <ChipIcon className="bonus-modal__reward-icon" />
            +{formatChips(reward.chips, language)}
            <em>{t('bonus.rewardChips')}</em>
          </span>
          <span className="bonus-modal__reward-item bonus-modal__reward-item--gold">
            <GoldIcon className="bonus-modal__reward-icon" />
            +{formatChips(reward.gold, language)}
            <em>{t('bonus.rewardGold')}</em>
          </span>
        </div>

        <button
          type="button"
          className={`btn btn--gold bonus-modal__button ${!available ? 'is-disabled' : ''}`}
          onClick={claimBonus}
          disabled={!available}
        >
          {available ? t('bonus.claim') : t('bonus.claimed')}
        </button>
        <p className="bonus-modal__hint">
          {available ? t('bonus.tip') : t('bonus.tomorrow')}
        </p>
      </div>
    </div>
  );
}
