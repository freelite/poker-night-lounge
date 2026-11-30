import type { Card, HandResult } from '../../types/poker';
import { useI18n } from '../../i18n/I18nProvider';
import type { TranslationKey } from '../../i18n/translations';
import { SuitIcon } from '../icons/Icons';

export interface ComboCardProps {
  hand: HandResult | null;
  hole: Card[];
}

function label(rank: Card['rank']): string {
  return rank === 'T' ? '10' : rank;
}

function key(card: Card): string {
  return `${card.rank}-${card.suit}`;
}

export function ComboCard({ hand, hole }: ComboCardProps): JSX.Element {
  const { t } = useI18n();
  const holeKeys = new Set(hole.map(key));
  const comboKeys = new Set((hand?.comboCards ?? []).map(key));
  const cards = hand?.bestFive ?? [];

  return (
    <section className={`combocard ${hand ? 'is-live' : ''}`}>
      <div className="combocard__head">
        <span className="combocard__label">{t('combo.current')}</span>
        <b className="combocard__value">
          {hand ? t(`hand.${hand.category}` as TranslationKey) : t('combo.empty')}
        </b>
      </div>

      <div className="combocard__cards">
        {cards.length === 0 && <span className="combocard__ghost" aria-hidden="true" />}
        {cards.map((card) => {
          const red = card.suit === 'hearts' || card.suit === 'diamonds';
          const inCombo = comboKeys.has(key(card));
          return (
            <span
              key={key(card)}
              className={[
                'minicard',
                red ? 'is-red' : 'is-black',
                `suit-${card.suit}`,
                inCombo ? 'is-combo' : '',
                holeKeys.has(key(card)) ? 'is-hole' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              title={`${label(card.rank)} ${card.suit}`}
            >
              <b
                className={`minicard__rank ${
                  label(card.rank).length > 1 ? 'minicard__rank--wide' : ''
                }`}
              >
                {label(card.rank)}
              </b>
              <SuitIcon suit={card.suit} className="minicard__suit" />
            </span>
          );
        })}
      </div>
    </section>
  );
}
