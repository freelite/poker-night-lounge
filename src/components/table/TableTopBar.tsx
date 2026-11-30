import { useGame } from '../../store/gameStore';
import { humanSeat } from '../../engine/pokerEngine';
import { useI18n } from '../../i18n/I18nProvider';
import type { TranslationKey } from '../../i18n/translations';
import { formatChips } from '../../utils/format';
import {
  ChairIcon,
  ChipIcon,
  CollapseIcon,
  ExpandIcon,
  ExitIcon,
  GearIcon,
  MusicOffIcon,
  MusicOnIcon,
  PlusIcon,
  SoundOffIcon,
  SoundOnIcon,
} from '../icons/Icons';

export interface TableTopBarProps {
  onOpenSettings: () => void;
  onLeave: () => void;
}

export function TableTopBar({ onOpenSettings, onLeave }: TableTopBarProps): JSX.Element {
  const {
    profile,
    settings,
    table,
    league,
    observer,
    fullscreen,
    topUp,
    cycleFelt,
    toggleMusic,
    toggleSound,
    toggleFullscreen,
    toggleObserver,
  } = useGame();
  const { t, language } = useI18n();

  const human = table ? humanSeat(table) : null;
  /** Wallet + the stack on the cloth, so a paid pot lands in the header at once. */
  const liveBalance = profile.chips + (human && !human.vacant ? human.chips : 0);

  const level = Math.max(1, Math.floor(profile.handsWon / 5) + 1);
  const xp = profile.handsWon % 5;
  const xpMax = 5;
  const xpPercent = Math.round((xp / xpMax) * 100);

  return (
    <header className="tbar">
      <div className="tbar__side tbar__side--left">
        <span className="tbar__balance">
          <span className="tbar__balance-icon">
            <ChipIcon />
          </span>
          <span className="tbar__balance-body">
            <span className="tbar__balance-label">{t('top.balance')}</span>
            <span className="tbar__balance-value">
              {formatChips(liveBalance, language)}
              <em>{t('common.chips')}</em>
            </span>
          </span>
        </span>
        <button type="button" className="tbar__topup" onClick={topUp}>
          <PlusIcon className="tbar__topup-icon" />
          {t('top.topUp')}
        </button>
      </div>

      <div className="tbar__mid">
        <div className="tbar__level-row">
          <span className="tbar__level">
            {t('top.level')} <b>{level}</b>
          </span>
          <span className="tbar__league">{t(`league.${league.tier}` as TranslationKey)}</span>
          <span className="tbar__xp-value">
            {t('top.xp', { a: formatChips(xp, language), b: formatChips(xpMax, language) })}
          </span>
        </div>
        <div className="tbar__xp" role="progressbar" aria-valuenow={xpPercent} aria-valuemin={0} aria-valuemax={100}>
          <span className="tbar__xp-fill" style={{ width: `${xpPercent}%` }} />
        </div>
      </div>

      <div className="tbar__side tbar__side--right">
        <div className="tbar__icons">
          <button
            type="button"
            className={`ticon ${settings.music && settings.sound ? 'is-active' : ''}`}
            onClick={toggleMusic}
            title={settings.music ? t('top.musicOn') : t('top.musicOff')}
            aria-label={settings.music ? t('top.musicOn') : t('top.musicOff')}
            aria-pressed={settings.music}
          >
            {settings.music ? (
              <MusicOnIcon className="ticon__icon" />
            ) : (
              <MusicOffIcon className="ticon__icon" />
            )}
          </button>

          <button
            type="button"
            className={`ticon ${settings.sound ? 'is-active' : 'is-muted'}`}
            onClick={toggleSound}
            title={settings.sound ? t('top.muteOn') : t('top.muteOff')}
            aria-label={settings.sound ? t('top.muteOn') : t('top.muteOff')}
            aria-pressed={settings.sound}
          >
            {settings.sound ? (
              <SoundOnIcon className="ticon__icon" />
            ) : (
              <SoundOffIcon className="ticon__icon" />
            )}
          </button>

          <button
            type="button"
            className="ticon"
            onClick={cycleFelt}
            title={t('top.felt')}
            aria-label={t('top.felt')}
          >
            <span className={`ticon__felt ticon__felt--${settings.felt}`} />
          </button>

          <button
            type="button"
            className="ticon"
            onClick={onOpenSettings}
            title={t('top.settings')}
            aria-label={t('top.settings')}
          >
            <GearIcon className="ticon__icon" />
          </button>

          <button
            type="button"
            className={`ticon ${fullscreen ? 'is-active' : ''}`}
            onClick={toggleFullscreen}
            title={fullscreen ? t('top.exitFullscreen') : t('top.fullscreen')}
            aria-label={fullscreen ? t('top.exitFullscreen') : t('top.fullscreen')}
          >
            {fullscreen ? (
              <CollapseIcon className="ticon__icon" />
            ) : (
              <ExpandIcon className="ticon__icon" />
            )}
          </button>
        </div>

        <button
          type="button"
          className={`tbar__stand ${observer ? 'is-back' : ''}`}
          onClick={toggleObserver}
        >
          <ChairIcon className="tbar__stand-icon" />
          {observer ? t('top.sitBack') : t('top.standUp')}
        </button>

        <button type="button" className="tbar__exit" onClick={onLeave}>
          <ExitIcon className="tbar__exit-icon" />
          {t('top.exit')}
        </button>
      </div>
    </header>
  );
}
