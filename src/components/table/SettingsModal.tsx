import { useEffect, useId } from 'react';
import type {
  CardBackStyle,
  CardFaceStyle,
  FeltTheme,
  HallTheme,
  PanelStyle,
  Suit,
} from '../../types/poker';
import { useGame } from '../../store/gameStore';
import { useI18n } from '../../i18n/I18nProvider';
import type { TranslationKey } from '../../i18n/translations';
import { CardBackArt } from '../PlayingCard';
import { SPADE_PATH } from '../suitGlyphs';
import {
  CloseIcon,
  MusicOnIcon,
  SoundOnIcon,
  SparkIcon,
  SuitIcon,
} from '../icons/Icons';

export interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

const HALLS: readonly HallTheme[] = ['night', 'vip', 'emerald', 'bordeaux'];
const PANELS: readonly PanelStyle[] = ['auto', 'dark', 'marble', 'gold'];
const FELTS: readonly FeltTheme[] = ['emerald', 'sapphire', 'ruby', 'graphite', 'amethyst'];
const FACES: readonly CardFaceStyle[] = ['lounge', 'classic', 'fourcolor', 'vip', 'carbon'];
const BACKS: readonly CardBackStyle[] = ['lounge', 'gold', 'emerald', 'sapphire', 'carbon'];
const FOUR_SUITS: readonly Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];

interface ToggleRowProps {
  label: string;
  description: string;
  value: boolean;
  onChange: (value: boolean) => void;
  icon: JSX.Element;
}

function ToggleRow({ label, description, value, onChange, icon }: ToggleRowProps): JSX.Element {
  const { t } = useI18n();
  return (
    <div className="srow">
      <span className="srow__icon">{icon}</span>
      <span className="srow__body">
        <span className="srow__label">{label}</span>
        <span className="srow__desc">{description}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        aria-label={label}
        className={`switch ${value ? 'is-on' : ''}`}
        onClick={() => onChange(!value)}
      >
        <span className="switch__track">
          <span className="switch__thumb" />
        </span>
        <span className="switch__state">{value ? t('settings.on') : t('settings.off')}</span>
      </button>
    </div>
  );
}

function DeckPreview({ face }: { face: CardFaceStyle }): JSX.Element {
  if (face === 'fourcolor') {
    return (
      <span className="deckprev deckprev--fourcolor" aria-hidden="true">
        {FOUR_SUITS.map((suit) => (
          <SuitIcon key={suit} suit={suit} className={`deckprev__mini deckprev__mini--${suit}`} />
        ))}
      </span>
    );
  }
  return (
    <span
      className={`deckprev deckprev--${face} ${face === 'carbon' ? 'deckprev--ruby' : ''}`}
      aria-hidden="true"
    >
      <b className="deckprev__rank">A</b>
      <SuitIcon suit={face === 'carbon' ? 'hearts' : 'spades'} className="deckprev__pip" />
      <span className="deckprev__edge" />
    </span>
  );
}

function BackPreview({ back }: { back: CardBackStyle }): JSX.Element {
  return (
    <span className={`backprev playing-card__back playing-card__back--${back}`} aria-hidden="true">
      <CardBackArt back={back} />
    </span>
  );
}

/**
 * A swatch of the hall itself: the tint of the room and its quiet club pattern,
 * nothing else. No table outline, no rail line — just the cloth of the wall.
 */
function HallPreview({ hall }: { hall: HallTheme }): JSX.Element {
  const raw = useId();
  const uid = raw.replace(/[^a-zA-Z0-9]/g, '');
  return (
    <span className={`hallprev hallprev--${hall}`} aria-hidden="true">
      <span className="hallprev__room" />
      <svg
        className="hallprev__pattern"
        viewBox="0 0 160 50"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern id={`hall-${uid}`} width="40" height="26" patternUnits="userSpaceOnUse">
            <g
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              <g transform="translate(4 3) scale(0.13)">
                <path d={SPADE_PATH} />
              </g>
              <circle cx="30" cy="17" r="7.4" strokeOpacity="0.6" />
              <circle cx="30" cy="17" r="2.3" fill="currentColor" fillOpacity="0.45" stroke="none" />
            </g>
          </pattern>
        </defs>
        <rect width="160" height="50" fill={`url(#hall-${uid})`} />
      </svg>
    </span>
  );
}

export function SettingsModal({ open, onClose }: SettingsModalProps): JSX.Element | null {
  const {
    settings,
    toggleSound,
    toggleMusic,
    setAnimations,
    setLanguage,
    setFelt,
    setHall,
    setPanels,
    setCardFace,
    setCardBack,
  } = useGame();
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal smodal cmodal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" className="modal__close" onClick={onClose} aria-label={t('common.close')}>
          <CloseIcon className="modal__close-icon" />
        </button>

        <span className="smodal__eyebrow">{t('app.short')}</span>
        <h2 className="smodal__title" id="settings-title">
          {t('settings.title')}
        </h2>

        <div className="cset">
          <section className="cset__sec" aria-labelledby="cset-hall">
            <h3 className="cset__head" id="cset-hall">
              <span className="cset__num">01</span>
              {t('settings.hall')}
            </h3>
            <div className="cset__grid cset__grid--wide">
              {HALLS.map((hall) => (
                <button
                  key={hall}
                  type="button"
                  className={`copt ${settings.hall === hall ? 'is-active' : ''}`}
                  onClick={() => setHall(hall)}
                  aria-pressed={settings.hall === hall}
                >
                  <HallPreview hall={hall} />
                  <span className="copt__name">{t(`hall.${hall}` as TranslationKey)}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="cset__sec" aria-labelledby="cset-panels">
            <h3 className="cset__head" id="cset-panels">
              <span className="cset__num">02</span>
              {t('settings.panels')}
            </h3>
            <div className="cset__grid cset__grid--wide">
              {PANELS.map((panel) => (
                <button
                  key={panel}
                  type="button"
                  className={`copt ${settings.panels === panel ? 'is-active' : ''}`}
                  onClick={() => setPanels(panel)}
                  aria-pressed={settings.panels === panel}
                >
                  <span className={`panelprev panelprev--${panel}`} aria-hidden="true">
                    <i />
                    <i />
                  </span>
                  <span className="copt__name">{t(`panel.${panel}` as TranslationKey)}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="cset__sec" aria-labelledby="cset-felt">
            <h3 className="cset__head" id="cset-felt">
              <span className="cset__num">03</span>
              {t('settings.felt')}
            </h3>
            <div className="cset__grid cset__grid--felt">
              {FELTS.map((felt) => (
                <button
                  key={felt}
                  type="button"
                  className={`feltchip feltchip--${felt} ${settings.felt === felt ? 'is-active' : ''}`}
                  onClick={() => setFelt(felt)}
                  aria-pressed={settings.felt === felt}
                  title={t(`felt.${felt}` as TranslationKey)}
                >
                  <span className="feltchip__swatch" />
                  <span className="feltchip__name">{t(`felt.${felt}` as TranslationKey)}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="cset__sec" aria-labelledby="cset-deck">
            <h3 className="cset__head" id="cset-deck">
              <span className="cset__num">04</span>
              {t('settings.cardFace')}
            </h3>
            <div className="cset__grid cset__grid--cards">
              {FACES.map((face) => (
                <button
                  key={face}
                  type="button"
                  className={`copt copt--card ${settings.cardFace === face ? 'is-active' : ''}`}
                  onClick={() => setCardFace(face)}
                  aria-pressed={settings.cardFace === face}
                >
                  <DeckPreview face={face} />
                  <span className="copt__name">{t(`deck.${face}` as TranslationKey)}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="cset__sec" aria-labelledby="cset-back">
            <h3 className="cset__head" id="cset-back">
              <span className="cset__num">05</span>
              {t('settings.cardBack')}
            </h3>
            <div className="cset__grid cset__grid--cards">
              {BACKS.map((back) => (
                <button
                  key={back}
                  type="button"
                  className={`copt copt--card ${settings.cardBack === back ? 'is-active' : ''}`}
                  onClick={() => setCardBack(back)}
                  aria-pressed={settings.cardBack === back}
                >
                  <BackPreview back={back} />
                  <span className="copt__name">{t(`back.${back}` as TranslationKey)}</span>
                </button>
              ))}
            </div>
          </section>
        </div>

        <h3 className="cset__head cset__head--plain">{t('settings.interface')}</h3>
        <div className="smodal__rows">
          <ToggleRow
            label={t('settings.sound')}
            description={t('top.muteOn')}
            value={settings.sound}
            onChange={toggleSound}
            icon={<SoundOnIcon />}
          />
          <ToggleRow
            label={t('settings.music')}
            description={t('top.musicOn')}
            value={settings.music}
            onChange={toggleMusic}
            icon={<MusicOnIcon />}
          />
          <ToggleRow
            label={t('settings.animations')}
            description={t('settings.hint')}
            value={settings.animations}
            onChange={setAnimations}
            icon={<SparkIcon />}
          />
        </div>

        <div className="smodal__lang">
          <span className="smodal__lang-label">{t('settings.language')}</span>
          <div className="smodal__lang-group" role="group" aria-label={t('settings.language')}>
            <button
              type="button"
              className={`smodal__lang-btn ${settings.language === 'ru' ? 'is-active' : ''}`}
              onClick={() => setLanguage('ru')}
            >
              RU
            </button>
            <button
              type="button"
              className={`smodal__lang-btn ${settings.language === 'en' ? 'is-active' : ''}`}
              onClick={() => setLanguage('en')}
            >
              EN
            </button>
          </div>
        </div>

        <button type="button" className="btn btn--gold smodal__done" onClick={onClose}>
          {t('common.close')}
        </button>
      </div>
    </div>
  );
}
