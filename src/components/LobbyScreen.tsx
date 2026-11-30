import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AVATAR_IDS, Avatar } from './Avatar';
import { bonusAmount, isBonusAvailable, useGame } from '../store/gameStore';
import { useI18n } from '../i18n/I18nProvider';
import type { TranslationKey } from '../i18n/translations';
import { formatChips, formatDate } from '../utils/format';
import { QuickSeatSlider } from './QuickSeatSlider';
import { RoomsList } from './RoomsList';
import {
  ChipIcon,
  ClockIcon,
  CrownIcon,
  GoldIcon,
  HandshakeIcon,
  RebuyIcon,
  ShieldIcon,
  SparkIcon,
  TrophyIcon,
} from './icons/Icons';

function nextTournamentStart(): number {
  const now = new Date();
  const target = new Date(now);
  target.setHours(22, 0, 0, 0);
  if (target.getTime() <= now.getTime()) target.setDate(target.getDate() + 1);
  return target.getTime();
}

function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':');
}

function ProfileCard(): JSX.Element {
  const { profile, setNickname, setAvatar } = useGame();
  const { t, formatNumber, language } = useI18n();
  const [draft, setDraft] = useState(profile.nickname);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    setDraft(profile.nickname);
  }, [profile.nickname]);

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    const ok = setNickname(draft);
    if (ok) setPickerOpen(false);
  };

  return (
    <section className="panel lb-profile">
      <div className="lb-profile__head">
        <button
          type="button"
          className="lb-profile__avatar-button"
          onClick={() => setPickerOpen((prev) => !prev)}
          aria-label={t('profile.chooseAvatar')}
        >
          <Avatar id={profile.avatarId} className="lb-profile__avatar" />
        </button>
        <div className="lb-profile__summary">
          <span className="lb-profile__nickname">{profile.nickname}</span>
          <span className="lb-profile__league">
            <CrownIcon className="lb-profile__league-icon" />
            {t(`league.${profile.league}` as TranslationKey)}
          </span>
          <span className="lb-profile__since">
            {t('profile.memberSince')} {formatDate(profile.createdAt, language)}
          </span>
        </div>
        <button
          type="button"
          className="lb-profile__edit"
          onClick={() => setPickerOpen((prev) => !prev)}
        >
          {t('profile.avatar')}
        </button>
      </div>

      <div className="lb-profile__stats">
        <span>
          {t('stats.hands')} <b>{formatNumber(profile.handsPlayed)}</b>
        </span>
        <span>
          {t('stats.wins')} <b>{formatNumber(profile.handsWon)}</b>
        </span>
        <span>
          {t('stats.winRate')}{' '}
          <b>
            {profile.handsPlayed > 0
              ? `${Math.round((profile.handsWon / profile.handsPlayed) * 100)}%`
              : '—'}
          </b>
        </span>
      </div>

      {pickerOpen && (
        <div className="avatar-picker lb-profile__picker">
          <div className="avatar-picker__grid">
            {AVATAR_IDS.map((id) => (
              <button
                key={id}
                type="button"
                className={`avatar-picker__item ${profile.avatarId === id ? 'is-active' : ''}`}
                onClick={() => setAvatar(id)}
                aria-label={id}
              >
                <Avatar id={id} className="avatar-picker__img" />
              </button>
            ))}
          </div>
        </div>
      )}

      <form className="lb-profile__form" onSubmit={submit}>
        <input
          className="text-input lb-profile__input"
          value={draft}
          maxLength={16}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t('profile.nicknamePlaceholder')}
          aria-label={t('profile.nickname')}
        />
        <button type="submit" className="btn btn--gold btn--small">
          {t('profile.save')}
        </button>
      </form>
    </section>
  );
}

function TournamentCard(): JSX.Element {
  const { tournamentRegistered, registerTournament } = useGame();
  const { t } = useI18n();
  const [deadline] = useState(() => nextTournamentStart());
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(interval);
  }, []);

  const countdown = formatCountdown(deadline - now);

  return (
    <section className="panel lb-tour">
      <div className="lb-tour__glow" aria-hidden="true" />
      <header className="lb-tour__head">
        <span className="lb-tour__badge">{t('lobby.tournamentBadge')}</span>
        <span className="lb-tour__time">{t('lobby.tournamentTime')}</span>
      </header>
      <div className="lb-tour__body">
        <TrophyIcon className="lb-tour__icon" />
        <div className="lb-tour__text">
          <h2 className="lb-tour__title">{t('lobby.tournamentTitle')}</h2>
          <p className="lb-tour__desc">{t('lobby.tournamentDesc')}</p>
        </div>
      </div>
      <div className="lb-tour__countdown">
        {t('lobby.tournamentStarts')} <b>{countdown}</b>
      </div>
      <div className="lb-tour__facts">
        <span>{t('lobby.tournamentPrize')}</span>
        <span>{t('lobby.tournamentBuyIn')}</span>
        <span>
          5 {t('common.seats')}
        </span>
      </div>
      <button
        type="button"
        className={`btn ${tournamentRegistered ? 'btn--ghost' : 'btn--gold'} lb-tour__button`}
        onClick={registerTournament}
        disabled={tournamentRegistered}
      >
        {tournamentRegistered ? t('lobby.tournamentRegistered') : t('lobby.tournamentRegister')}
      </button>
    </section>
  );
}

const HOUSE_RULES: readonly {
  key: string;
  icon: (props: { className?: string }) => JSX.Element;
}[] = [
  { key: 'fair', icon: ShieldIcon },
  { key: 'time', icon: ClockIcon },
  { key: 'rebuy', icon: RebuyIcon },
  { key: 'respect', icon: HandshakeIcon },
] as const;

function HouseRules(): JSX.Element {
  const { t } = useI18n();
  return (
    <section className="lb-rules">
      <span className="lb-rules__label">{t('lobby.houseRules')}</span>
      <div className="lb-rules__grid">
        {HOUSE_RULES.map(({ key, icon: Icon }) => (
          <article key={key} className="lb-rule">
            <span className="lb-rule__icon">
              <Icon className="lb-rule__icon-svg" />
            </span>
            <div className="lb-rule__body">
              <h3 className="lb-rule__title">{t(`rules.${key}.title` as TranslationKey)}</h3>
              <p className="lb-rule__desc">{t(`rules.${key}.desc` as TranslationKey)}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function LobbyScreen(): JSX.Element {
  const { profile, league, openBonus, startQuickGame, joinRoom } = useGame();
  const { t, formatNumber, language } = useI18n();
  const reward = useMemo(() => bonusAmount(profile), [profile]);
  const bonusReady = isBonusAvailable(profile);

  return (
    <div className="lobby2">
      <div className="lobby2__inner">
        <section className="lobby2__hero">
          <div className="lobby2__hero-left">
            <span className="eyebrow">
              <span className="eyebrow__dot" />
              {t('app.subtitle')}
            </span>
            <h1 className="lobby2__title">{t('app.name')}</h1>
            <p className="lobby2__subtitle">{t('app.tagline')}</p>

            <div className="lobby2__league">
              <div className="lobby2__league-head">
                <span className="lobby2__league-name">
                  <CrownIcon className="lobby2__league-icon" />
                  {t(`league.${league.tier}` as TranslationKey)}
                </span>
                <span className="lobby2__league-text">
                  {league.tier === 'diamond'
                    ? t('league.max')
                    : `${profile.handsWon} / ${league.nextWins} · ${t('league.next')}`}
                </span>
              </div>
              <div className="progress">
                <span
                  className="progress__fill"
                  style={{ width: `${Math.round(league.progress * 100)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="lobby2__hero-right">
            <div className="lb-balance lb-balance--chips">
              <span className="lb-balance__icon lb-balance__icon--chip">
                <ChipIcon />
              </span>
              <span className="lb-balance__body">
                <span className="lb-balance__label">{t('lobby.balance')}</span>
                <span className="lb-balance__value">{formatNumber(profile.chips)}</span>
              </span>
              <span className="lb-balance__unit">{t('common.chips')}</span>
            </div>

            <div className="lb-balance lb-balance--gold">
              <span className="lb-balance__icon lb-balance__icon--gold">
                <GoldIcon />
              </span>
              <span className="lb-balance__body">
                <span className="lb-balance__label">{t('common.gold')}</span>
                <span className="lb-balance__value">{formatNumber(profile.gold)}</span>
              </span>
              <span className="lb-balance__unit">{t('common.gold')}</span>
            </div>

            <button type="button" className="lb-bonus" onClick={openBonus}>
              <span className="lb-bonus__icon">
                <SparkIcon />
              </span>
              <span className="lb-bonus__body">
                <span className="lb-bonus__title">{t('bonus.title')}</span>
                <span className="lb-bonus__desc">
                  +{formatNumber(reward.chips)} {t('common.chips')} · +{formatNumber(reward.gold)}{' '}
                  {t('common.gold')}
                </span>
              </span>
              <span className={`lb-bonus__state ${bonusReady ? 'is-ready' : ''}`}>
                {bonusReady ? t('common.claim') : t('bonus.claimed')}
              </span>
            </button>
          </div>
        </section>

        <div className="lobby2__body">
          <div className="lobby2__col lobby2__col--seat">
            <QuickSeatSlider chips={profile.chips} onSit={startQuickGame} />
          </div>
          <div className="lobby2__col lobby2__col--rooms">
            <RoomsList chips={profile.chips} onJoin={joinRoom} />
          </div>
          <div className="lobby2__col lobby2__col--side">
            <ProfileCard />
            <TournamentCard />
          </div>
        </div>

        <HouseRules />

        <footer className="lobby2__footer">
          <span>{t('footer.note')}</span>
          <span>{t('footer.version')}</span>
          <span>
            {t('stats.league')}: {t(`league.${league.tier}` as TranslationKey)}
          </span>
          <span>
            {formatChips(profile.chips, language)} {t('common.chips')}
          </span>
        </footer>
      </div>
    </div>
  );
}
