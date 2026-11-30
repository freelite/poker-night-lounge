import type { TableState } from '../../types/poker';
import { useI18n } from '../../i18n/I18nProvider';
import type { TranslationKey } from '../../i18n/translations';
import { formatChips } from '../../utils/format';
import { ChairIcon, ClubMark } from '../icons/Icons';

export interface TableInfoProps {
  table: TableState;
  sitOut: boolean;
  onToggleSitOut: () => void;
}

export function TableInfo({ table, sitOut, onToggleSitOut }: TableInfoProps): JSX.Element {
  const { t, language } = useI18n();
  const seated = table.seats.filter((seat) => !seat.folded && seat.holeCards.length > 0).length;

  return (
    <aside className={`tinfo ${sitOut ? 'is-away' : ''}`}>
      <div className="tinfo__head">
        <span className="tinfo__mark">
          <ClubMark className="tinfo__mark-icon" />
        </span>
        <div className="tinfo__titles">
          <span className="tinfo__label">{t('table.infoTitle')}</span>
          <h2 className="tinfo__name">{t(table.config.roomNameKey as TranslationKey)}</h2>
        </div>
      </div>

      <div className="tinfo__blinds">
        <span className="tinfo__blinds-label">{t('table.blinds')}</span>
        <span className="tinfo__blinds-value">
          {formatChips(table.config.smallBlind, language)}
          <i>/</i>
          {formatChips(table.config.bigBlind, language)}
        </span>
      </div>

      <div className="tinfo__meta">
        <span>
          {seated} / {table.config.maxSeats}
        </span>
        <span className="tinfo__meta-dot" aria-hidden="true" />
        <span>{t('table.hand')} #{table.handNumber}</span>
      </div>

      <button
        type="button"
        className={`tinfo__away ${sitOut ? 'is-back' : ''}`}
        onClick={onToggleSitOut}
      >
        <ChairIcon className="tinfo__away-icon" />
        {sitOut ? t('table.sitIn') : t('table.sitOut')}
      </button>

      <p className="tinfo__hint">{t('table.sitOutHint')}</p>
    </aside>
  );
}
