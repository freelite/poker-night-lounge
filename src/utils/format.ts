/** Finite number or the fallback — never NaN/Infinity reaches Intl. */
export function safeNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** Any numeric-ish value (legacy storage kept numbers as strings) clamped into a range. */
export function safeInt(value: unknown, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  const raw = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : Number.NaN;
  if (!Number.isFinite(raw)) return fallback;
  return Math.min(max, Math.max(min, Math.round(raw)));
}

function locale(language: 'ru' | 'en'): string {
  return language === 'ru' ? 'ru-RU' : 'en-US';
}

function numberFormatter(language: 'ru' | 'en'): Intl.NumberFormat | null {
  try {
    return new Intl.NumberFormat(locale(language), { maximumFractionDigits: 0 });
  } catch {
    return null;
  }
}

export function formatChips(value: number, language: 'ru' | 'en' = 'ru'): string {
  const amount = Math.round(safeNumber(value));
  const formatter = numberFormatter(language);
  if (!formatter) return String(amount);
  try {
    return formatter.format(amount);
  } catch {
    return String(amount);
  }
}

export function formatCompact(value: number, language: 'ru' | 'en' = 'ru'): string {
  const amount = safeNumber(value);
  try {
    return new Intl.NumberFormat(locale(language), {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(amount);
  } catch {
    return String(Math.round(amount));
  }
}

/** A bad timestamp must never throw: the lobby still has to render. */
export function formatDate(timestamp: number, language: 'ru' | 'en'): string {
  const at = safeNumber(timestamp, Number.NaN);
  if (!Number.isFinite(at)) return '—';
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat(locale(language), {
      day: 'numeric',
      month: 'long',
    }).format(date);
  } catch {
    return '—';
  }
}

/** Chat stamp: exact local ЧЧ:ММ, locale independent. */
export function formatTime(timestamp: number): string {
  const date = new Date(safeNumber(timestamp, 0));
  const time = date.getTime();
  if (!Number.isFinite(time)) return '--:--';
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function clamp(value: number, min: number, max: number): number {
  const raw = safeNumber(value, min);
  return Math.min(max, Math.max(min, raw));
}
