import { useId } from 'react';
import type { Card, CardBackStyle } from '../types/poker';
import { RANKS } from '../engine/pokerEngine';
import { useGame } from '../store/gameStore';
import { SuitIcon } from './icons/Icons';
import { SPADE_PATH } from './suitGlyphs';

export interface PlayingCardProps {
  card?: Card;
  faceDown?: boolean;
  small?: boolean;
  highlighted?: boolean;
  dimmed?: boolean;
  index?: number;
  placeholder?: boolean;
  className?: string;
  delayMs?: number;
  flip?: boolean;
}

function rankLabel(card: Card): string {
  if (card.rank === 'T') return '10';
  return card.rank;
}

function isRed(card: Card): boolean {
  return card.suit === 'hearts' || card.suit === 'diamonds';
}

/** Five card backs, all drawn as vectors so the deck scales without bitmaps. */
export function CardBackArt({ back }: { back: CardBackStyle }): JSX.Element {
  const raw = useId();
  const uid = raw.replace(/[^a-zA-Z0-9]/g, '');

  if (back === 'gold') {
    return (
      <svg viewBox="0 0 60 84" className="playing-card__back-art" aria-hidden="true">
        <defs>
          <linearGradient id={`gold-field-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3a2309" />
            <stop offset="46%" stopColor="#1d1206" />
            <stop offset="100%" stopColor="#3d260c" />
          </linearGradient>
          <pattern id={`gold-guilloche-${uid}`} width="12" height="12" patternUnits="userSpaceOnUse">
            <circle cx="6" cy="6" r="5.4" fill="none" stroke="#e8bd6a" strokeWidth="0.5" opacity="0.45" />
            <circle cx="6" cy="6" r="2" fill="none" stroke="#f6d795" strokeWidth="0.4" opacity="0.3" />
            <path d="M0 6h12M6 0v12" stroke="#c9993f" strokeWidth="0.35" opacity="0.25" />
          </pattern>
        </defs>
        <rect width="60" height="84" fill={`url(#gold-field-${uid})`} />
        <rect x="4" y="4" width="52" height="76" rx="7" fill={`url(#gold-guilloche-${uid})`} stroke="#e8bd6a" strokeWidth="1.5" />
        <rect x="8" y="8" width="44" height="68" rx="5" fill="none" stroke="#f6d795" strokeOpacity="0.55" strokeWidth="0.8" />
        <circle cx="30" cy="42" r="14" fill="none" stroke="#f2cf86" strokeWidth="1" opacity="0.8" />
        <circle cx="30" cy="42" r="10.5" fill="none" stroke="#e8bd6a" strokeWidth="0.6" strokeDasharray="2.6 2" opacity="0.75" />
        <path d="M22 49h16l-2-11-4 4-2-6-2 6-4-4z" fill="#f2cf86" opacity="0.92" />
        <circle cx="30" cy="51" r="1.6" fill="#f7e0a8" />
        <path d="M12 12h6M42 12h6M12 72h6M42 72h6" stroke="#f2cf86" strokeWidth="0.8" opacity="0.8" />
      </svg>
    );
  }

  if (back === 'emerald') {
    return (
      <svg viewBox="0 0 60 84" className="playing-card__back-art" aria-hidden="true">
        <defs>
          <linearGradient id={`em-field-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0d3a2c" />
            <stop offset="52%" stopColor="#06231b" />
            <stop offset="100%" stopColor="#0c372a" />
          </linearGradient>
          <pattern id={`em-wave-${uid}`} width="14" height="14" patternUnits="userSpaceOnUse">
            <path d="M0 7c3.5-5 10.5-5 14 0M0 14c3.5-5 10.5-5 14 0M7 0c3.5-5 10.5-5 14 0" fill="none" stroke="#7fd8b4" strokeWidth="0.55" opacity="0.34" />
            <circle cx="7" cy="7" r="1.1" fill="#a9efd2" opacity="0.4" />
          </pattern>
        </defs>
        <rect width="60" height="84" fill={`url(#em-field-${uid})`} />
        <rect x="4" y="4" width="52" height="76" rx="7" fill={`url(#em-wave-${uid})`} stroke="#9fe4c6" strokeWidth="1.4" />
        <rect x="8" y="8" width="44" height="68" rx="5" fill="none" stroke="#c8f5e1" strokeOpacity="0.42" strokeWidth="0.8" />
        <path d="M30 30l11 12-11 12-11-12z" fill="none" stroke="#c8f5e1" strokeWidth="1.2" opacity="0.9" />
        <path d="M30 34l7 8-7 8-7-8z" fill="#8fe3c0" opacity="0.2" />
        <circle cx="30" cy="42" r="3" fill="#d6fbec" />
        <path d="M30 20v6M30 58v6M18 42h-6M42 42h6" stroke="#c8f5e1" strokeWidth="0.8" opacity="0.6" />
      </svg>
    );
  }

  if (back === 'sapphire') {
    return (
      <svg viewBox="0 0 60 84" className="playing-card__back-art" aria-hidden="true">
        <defs>
          <linearGradient id={`sap-field-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#122c53" />
            <stop offset="52%" stopColor="#0a1b36" />
            <stop offset="100%" stopColor="#15335f" />
          </linearGradient>
          <pattern id={`sap-geo-${uid}`} width="12" height="12" patternUnits="userSpaceOnUse">
            <path d="M6 0l6 6-6 6-6-6z" fill="none" stroke="#9ec6f2" strokeWidth="0.5" opacity="0.42" />
            <path d="M0 0l12 12M12 0L0 12" stroke="#7fb2e8" strokeWidth="0.3" opacity="0.2" />
          </pattern>
        </defs>
        <rect width="60" height="84" fill={`url(#sap-field-${uid})`} />
        <rect x="4" y="4" width="52" height="76" rx="7" fill={`url(#sap-geo-${uid})`} stroke="#b9d8f8" strokeWidth="1.3" />
        <rect x="8" y="8" width="44" height="68" rx="5" fill="none" stroke="#d7eaff" strokeOpacity="0.42" strokeWidth="0.8" />
        <path d="M30 26c-3.2 4.2-8 6.6-8 10.5a4.3 4.3 0 0 0 6.8 3.6c-.4 2.2-1.3 4-2.7 5.3h7.8c-1.4-1.3-2.3-3.1-2.7-5.3a4.3 4.3 0 0 0 6.8-3.6c0-3.9-4.8-6.3-8-10.5z" fill="#d7eaff" opacity="0.9" />
        <path d="M18 56l12-6 12 6-12 6z" fill="none" stroke="#b9d8f8" strokeWidth="0.8" opacity="0.7" />
      </svg>
    );
  }

  if (back === 'carbon') {
    return (
      <svg viewBox="0 0 60 84" className="playing-card__back-art" aria-hidden="true">
        <defs>
          <linearGradient id={`carb-field-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1b1e24" />
            <stop offset="50%" stopColor="#0a0c10" />
            <stop offset="100%" stopColor="#1a1d23" />
          </linearGradient>
          <pattern id={`carb-weave-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" fill="none" />
            <path d="M0 0h4v4H0z" fill="#2a2f37" opacity="0.55" />
            <path d="M4 4h4v4H4z" fill="#333941" opacity="0.4" />
            <path d="M0 4h8" stroke="#000" strokeWidth="0.6" opacity="0.35" />
          </pattern>
        </defs>
        <rect width="60" height="84" fill={`url(#carb-field-${uid})`} />
        <rect x="4" y="4" width="52" height="76" rx="7" fill={`url(#carb-weave-${uid})`} stroke="#c9a24d" strokeWidth="1.1" />
        <rect x="8.5" y="8.5" width="43" height="67" rx="4.5" fill="none" stroke="#e3bd6a" strokeOpacity="0.42" strokeWidth="0.7" />
        <path d="M30 25l3.5 6.2 7 .9-5.1 4.8 1.3 6.9-6.7-3.7-6.7 3.7 1.3-6.9-5.1-4.8 7-.9z" fill="none" stroke="#e3bd6a" strokeWidth="1.1" />
        <path d="M30 32v10M26 37h8" stroke="#f0cf84" strokeWidth="0.7" opacity="0.8" />
        <path d="M18 58h24M20 61h20" stroke="#c9a24d" strokeWidth="0.5" opacity="0.55" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 60 84" className="playing-card__back-art" aria-hidden="true">
      <rect width="60" height="84" fill="#090a0f" />
      {/* one thin gold cant, nothing else: no ring, no dots, no guilloche */}
      <rect
        x="3.4"
        y="3.4"
        width="53.2"
        height="77.2"
        rx="6"
        fill="none"
        stroke="#d9b46a"
        strokeWidth="1"
      />
      <rect
        x="6.2"
        y="6.2"
        width="47.6"
        height="71.6"
        rx="4"
        fill="none"
        stroke="#f0d69c"
        strokeOpacity="0.26"
        strokeWidth="0.55"
      />
      <g
        transform="translate(30 42) scale(0.3) translate(-50 -50)"
        fill="#e2bd75"
        stroke="#f6dfb2"
        strokeOpacity="0.45"
        strokeWidth="1.4"
        strokeLinejoin="round"
      >
        <path d={SPADE_PATH} />
      </g>
    </svg>
  );
}

export function PlayingCard({
  card,
  faceDown = false,
  small = false,
  highlighted = false,
  dimmed = false,
  index = 0,
  placeholder = false,
  className,
  delayMs,
  flip = false,
}: PlayingCardProps): JSX.Element {
  const { settings } = useGame();
  const classes = [
    'playing-card',
    small ? 'playing-card--sm' : '',
    highlighted ? 'playing-card--win' : '',
    dimmed ? 'playing-card--dim' : '',
    placeholder ? 'playing-card--ghost' : '',
    flip ? 'playing-card--flip' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  const delay = delayMs ?? Math.min(index, 7) * 55;
  const timing = { animationDelay: `${delay}ms` };

  if (placeholder) {
    return <div className={`${classes} playing-card--slot`} aria-hidden="true" />;
  }

  if (faceDown || !card) {
    return (
      <div className={classes} aria-hidden="true" style={timing}>
        <div className={`playing-card__back playing-card__back--${settings.cardBack}`}>
          <CardBackArt back={settings.cardBack} />
        </div>
      </div>
    );
  }

  const red = isRed(card);
  const label = rankLabel(card);
  const rankClass = `playing-card__rank ${label.length > 1 ? 'playing-card__rank--wide' : ''}`;
  return (
    <div
      className={classes}
      style={timing}
      role="img"
      aria-label={`${label} ${card.suit}`}
    >
      <div
        className={`playing-card__face ${red ? 'is-red' : 'is-black'} suit-${card.suit}`}
        data-suit={card.suit}
      >
        <div className="playing-card__corner playing-card__corner--tl">
          <span className={rankClass}>{label}</span>
          <SuitIcon suit={card.suit} className="playing-card__suit" />
        </div>
        <div className="playing-card__center">
          <SuitIcon suit={card.suit} className="playing-card__pip" />
        </div>
        <div className="playing-card__corner playing-card__corner--br">
          <span className={rankClass}>{label}</span>
          <SuitIcon suit={card.suit} className="playing-card__suit" />
        </div>
        <svg className="playing-card__frame" aria-hidden="true" focusable="false">
          <rect x="0" y="0" width="100%" height="100%" rx="5" ry="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </div>
    </div>
  );
}

export function CardGlyph({ card, className }: { card: Card; className?: string }): JSX.Element {
  return (
    <span
      className={`card-glyph ${isRed(card) ? 'is-red' : 'is-black'} suit-${card.suit} ${className ?? ''}`}
    >
      <span>{rankLabel(card)}</span>
      <SuitIcon suit={card.suit} />
    </span>
  );
}

export function rankIndex(rank: string): number {
  return RANKS.indexOf(rank as (typeof RANKS)[number]);
}
