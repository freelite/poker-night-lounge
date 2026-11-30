import { useGame } from '../store/gameStore';
import { useI18n } from '../i18n/I18nProvider';
import type { TranslationKey } from '../i18n/translations';
import { Avatar } from './Avatar';
import { ChipIcon, ClubMark, GlobeIcon, GoldIcon, SoundOffIcon, SoundOnIcon, SparkIcon } from './icons/Icons';

export function Header(): JSX.Element {
  const {
    profile,
    settings,
    screen,
    league,
    bonusAvailable,
    toggleSound,
    setLanguage,
    openBonus,
  } = useGame();
  const { t, formatNumber, language } = useI18n();

  return (
    <header className={`app-header ${screen === 'table' ? 'app-header--table' : ''}`}>
      <div className="app-header__brand">
        <span className="app-header__mark">
          <ClubMark className="app-header__mark-icon" />
        </span>
        <div className="app-header__titles">
          <span className="app-header__name">{t('app.name')}</span>
          <span className="app-header__tagline">{t('app.tagline')}</span>
        </div>
      </div>

      <div className="app-header__actions">
        <span className="league-pill" title={t('stats.league')}>
          <svg viewBox="0 0 24 24" className="league-pill__icon" aria-hidden="true">
            <path
              d="M3 8.2l4.4 3L12 4.5l4.6 6.7 4.4-3-1.7 10.1H4.7z"
              fill="currentColor"
            />
          </svg>
          <span>{t(`league.${league.tier}` as TranslationKey)}</span>
        </span>

        <span className="wallet">
          <span className="wallet__item">
            <ChipIcon className="wallet__icon wallet__icon--chip" />
            <span className="wallet__value">{formatNumber(profile.chips)}</span>
          </span>
          <span className="wallet__item">
            <GoldIcon className="wallet__icon wallet__icon--gold" />
            <span className="wallet__value">{formatNumber(profile.gold)}</span>
          </span>
        </span>

        <button
          type="button"
          className="icon-button app-header__bonus"
          onClick={openBonus}
          title={t('header.dailyBonus')}
          aria-label={t('header.dailyBonus')}
        >
          <SparkIcon className="icon-button__icon icon-button__icon--gold" />
          {bonusAvailable && <span className="icon-button__dot" />}
        </button>

        <button
          type="button"
          className="icon-button app-header__lang"
          onClick={() => setLanguage(language === 'ru' ? 'en' : 'ru')}
          title={t('header.language')}
          aria-label={t('header.language')}
        >
          <GlobeIcon className="icon-button__icon" />
          <span className="app-header__lang-code">{language === 'ru' ? 'RU' : 'EN'}</span>
        </button>

        <button
          type="button"
          className="icon-button"
          onClick={toggleSound}
          title={settings.sound ? t('header.soundOn') : t('header.soundOff')}
          aria-label={settings.sound ? t('header.soundOn') : t('header.soundOff')}
        >
          {settings.sound ? (
            <SoundOnIcon className="icon-button__icon" />
          ) : (
            <SoundOffIcon className="icon-button__icon" />
          )}
        </button>

        <span className="player-chip">
          <Avatar id={profile.avatarId} className="player-chip__avatar" />
          <span className="player-chip__text">
            <span className="player-chip__name">{profile.nickname}</span>
            <span className="player-chip__league">{t(`league.${league.tier}` as TranslationKey)}</span>
          </span>
        </span>
      </div>
    </header>
  );
}
