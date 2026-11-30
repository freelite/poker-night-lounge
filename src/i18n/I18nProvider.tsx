import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';
import type { Language } from '../types/poker';
import { TRANSLATIONS, type TranslationKey } from './translations';

type TranslateParams = Record<string, string | number>;

interface I18nContextValue {
  language: Language;
  t: (key: TranslationKey, params?: TranslateParams) => string;
  formatNumber: (value: number) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function interpolate(template: string, params?: TranslateParams): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = params[key];
    return value === undefined ? match : String(value);
  });
}

export function I18nProvider({
  language,
  children,
}: {
  language: Language;
  children: ReactNode;
}): JSX.Element {
  const t = useCallback(
    (key: TranslationKey, params?: TranslateParams): string => {
      const dictionary = TRANSLATIONS[language];
      const template = dictionary[key] ?? TRANSLATIONS.ru[key] ?? key;
      return interpolate(template, params);
    },
    [language],
  );

  const formatNumber = useCallback(
    (value: number): string =>
      new Intl.NumberFormat(language === 'ru' ? 'ru-RU' : 'en-US', {
        maximumFractionDigits: 0,
      }).format(value),
    [language],
  );

  const value = useMemo<I18nContextValue>(
    () => ({ language, t, formatNumber }),
    [language, t, formatNumber],
  );

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n must be used inside I18nProvider');
  return value;
}
