import { HOLIDAY_PEAK, SEASON, TRANSPORT } from './config';
import { monthOf } from '@/lib/dates';
import type { TransportMode } from '@/types';

/** Seasonal multiplier for a given travel date (YYYY-MM-DD). */
export function seasonFactor(iso: string): number {
  const m = monthOf(iso);
  const d = Number(iso.slice(8, 10));
  const base = SEASON[m] ?? 1;
  const peak = (m === 12 && d >= 20) || (m === 1 && d <= 6);
  return peak ? base * HOLIDAY_PEAK : base;
}

/** Booking lead-time multiplier: the later you book, the more you pay. */
export function leadFactor(mode: Exclude<TransportMode, 'car'>, daysAhead: number): number {
  const row = TRANSPORT.lead.find((r) => daysAhead <= r.maxDays) ?? TRANSPORT.lead[TRANSPORT.lead.length - 1]!;
  return row[mode];
}

/** Blend the local price level into a mode-specific multiplier. */
export function regionFactor(mode: TransportMode, priceLevel: number): number {
  return 1 + TRANSPORT.regionSensitivity[mode] * (priceLevel - 1);
}

export const round = (n: number, step = 1) => Math.round(n / step) * step;
