import type { Card, HandResult } from '../../types/poker';
import { useI18n } from '../../i18n/I18nProvider';
import type { TranslationKey } from '../../i18n/translations';
import { cardId, highlightCardIds } from '../../engine/handRanker';
import { PlayingCard } from '../PlayingCard';

export interface ComboCardProps {
  hand: HandResult | null;
  hole: Card[];
}

/**
 * «Ваша комбинация»: the label sits on the left, the exact combination cards
 * sit on the right as full PokerCard faces — both corners, the closed gold or
 * ruby cant and the big centre pip — and every one of them is rimmed in gold,
 * synchronised with the same cards on the board and in the player's hand.
 */
export function ComboCard({ hand, hole }: ComboCardProps): JSX.Element {
  const { t } = useI18n();
  const holeKeys = new Set(hole.map(cardId));
  const highlight = new Set(highlightCardIds(hand));
  const cards = hand?.comboCards ?? [];

  return (
    <section className={`combocard ${hand ? 'is-live' : ''}`}>
      <div className="combocard__text">
        <span className="combocard__label">{t('combo.current')}</span>
        <b className="combocard__value">
          {hand ? t(`hand.${hand.category}` as TranslationKey) : t('combo.empty')}
        </b>
      </div>

      <div className="combocard__cards">
        {cards.length === 0 && <span className="combocard__ghost" aria-hidden="true" />}
        {cards.map((card, index) => (
          <PlayingCard
            key={cardId(card)}
            card={card}
            index={index}
            delayMs={0}
            highlighted={highlight.has(cardId(card))}
            className={`combocard__card ${holeKeys.has(cardId(card)) ? 'combocard__card--hole' : ''}`}
          />
        ))}
      </div>
    </section>
  );
}
