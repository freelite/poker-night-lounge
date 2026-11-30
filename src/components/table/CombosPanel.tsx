import type { Card, HandCategory } from '../../types/poker';
import { useI18n } from '../../i18n/I18nProvider';
import type { TranslationKey } from '../../i18n/translations';
import { CardGlyph } from '../PlayingCard';
import { HAND_ORDER } from '../../utils/hand';

const EXAMPLES: Record<HandCategory, readonly Card[]> = {
  'royal-flush': [
    { rank: 'A', suit: 'spades' },
    { rank: 'K', suit: 'spades' },
    { rank: 'Q', suit: 'spades' },
    { rank: 'J', suit: 'spades' },
    { rank: 'T', suit: 'spades' },
  ],
  'straight-flush': [
    { rank: '9', suit: 'hearts' },
    { rank: '8', suit: 'hearts' },
    { rank: '7', suit: 'hearts' },
    { rank: '6', suit: 'hearts' },
    { rank: '5', suit: 'hearts' },
  ],
  'four-of-a-kind': [
    { rank: 'Q', suit: 'spades' },
    { rank: 'Q', suit: 'hearts' },
    { rank: 'Q', suit: 'diamonds' },
    { rank: 'Q', suit: 'clubs' },
    { rank: '7', suit: 'spades' },
  ],
  'full-house': [
    { rank: 'J', suit: 'spades' },
    { rank: 'J', suit: 'hearts' },
    { rank: 'J', suit: 'diamonds' },
    { rank: '6', suit: 'clubs' },
    { rank: '6', suit: 'hearts' },
  ],
  flush: [
    { rank: 'A', suit: 'diamonds' },
    { rank: 'J', suit: 'diamonds' },
    { rank: '8', suit: 'diamonds' },
    { rank: '5', suit: 'diamonds' },
    { rank: '2', suit: 'diamonds' },
  ],
  straight: [
    { rank: 'T', suit: 'clubs' },
    { rank: '9', suit: 'diamonds' },
    { rank: '8', suit: 'spades' },
    { rank: '7', suit: 'hearts' },
    { rank: '6', suit: 'clubs' },
  ],
  'three-of-a-kind': [
    { rank: '8', suit: 'spades' },
    { rank: '8', suit: 'hearts' },
    { rank: '8', suit: 'diamonds' },
    { rank: 'K', suit: 'clubs' },
    { rank: '4', suit: 'spades' },
  ],
  'two-pair': [
    { rank: 'A', suit: 'clubs' },
    { rank: 'A', suit: 'spades' },
    { rank: '9', suit: 'diamonds' },
    { rank: '9', suit: 'hearts' },
    { rank: '3', suit: 'clubs' },
  ],
  pair: [
    { rank: 'K', suit: 'spades' },
    { rank: 'K', suit: 'hearts' },
    { rank: 'J', suit: 'diamonds' },
    { rank: '8', suit: 'clubs' },
    { rank: '4', suit: 'spades' },
  ],
  'high-card': [
    { rank: 'A', suit: 'spades' },
    { rank: 'Q', suit: 'diamonds' },
    { rank: '9', suit: 'clubs' },
    { rank: '7', suit: 'hearts' },
    { rank: '3', suit: 'spades' },
  ],
};

export interface CombosPanelProps {
  current: HandCategory | null;
}

export function CombosPanel({ current }: CombosPanelProps): JSX.Element {
  const { t } = useI18n();

  return (
    <div className="combos">
      <div className="combos__head">
        <span className="combos__title">{t('combos.title')}</span>
        <span className="combos__hint">{t('combos.hint')}</span>
      </div>
      <ul className="combos__grid">
        {HAND_ORDER.map((category, index) => {
          const active = current === category;
          return (
            <li key={category} className={`combos__row ${active ? 'is-current' : ''}`}>
              <span className="combos__index">{index + 1}</span>
              <span className="combos__name">{t(`hand.${category}` as TranslationKey)}</span>
              <span className="combos__cards">
                {EXAMPLES[category].map((card, cardIndex) => (
                  <CardGlyph
                    key={`${category}-${card.rank}-${card.suit}-${cardIndex}`}
                    card={card}
                    className="combos__glyph"
                  />
                ))}
              </span>
              {active && <span className="combos__badge">{t('combos.now')}</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
