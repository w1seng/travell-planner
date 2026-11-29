import type { Locale } from '@/types';

const intlLocale = (l: Locale) => (l === 'uk' ? 'uk-UA' : 'en-GB');

export function money(amount: number, currency: string, locale: Locale): string {
  const big = Math.abs(amount) >= 100;
  try {
    return new Intl.NumberFormat(intlLocale(locale), {
      style: 'currency',
      currency,
      maximumFractionDigits: big ? 0 : 2,
      minimumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${Math.round(amount)} ${currency}`;
  }
}

export function duration(min: number, locale: Locale): string {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  const H = locale === 'uk' ? 'год' : 'h';
  const M = locale === 'uk' ? 'хв' : 'min';
  if (!h) return `${m} ${M}`;
  return m ? `${h} ${H} ${m} ${M}` : `${h} ${H}`;
}

export function dateLabel(iso: string, locale: Locale, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }): string {
  return new Intl.DateTimeFormat(intlLocale(locale), { timeZone: 'UTC', ...opts }).format(new Date(`${iso}T00:00:00Z`));
}

export function weekday(iso: string, locale: Locale): string {
  return dateLabel(iso, locale, { weekday: 'short' });
}

/** "2026-12-12T07:29" (local wall time from Open-Meteo) → "07:29" */
export const hhmm = (t?: string) => (t ? t.slice(11, 16) : '—');

export function num(n: number, locale: Locale, digits = 0): string {
  return new Intl.NumberFormat(intlLocale(locale), { maximumFractionDigits: digits }).format(n);
}
