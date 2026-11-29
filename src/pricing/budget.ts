import { DAILY, EVERYDAY, LODGING } from './config';
import { round } from './factors';
import { countryInfo } from '@/data/countries';
import type { BudgetTier, Stay, TransportOption } from '@/types';

export interface BudgetInput {
  transport?: TransportOption;
  stay?: Stay;
  /** Number of calendar days of the trip (depart..return inclusive). */
  days: number;
  people: number;
  tier: BudgetTier;
  countryCode: string;
}

export interface Budget {
  transport: number;
  lodging: number;
  food: number;
  local: number;
  fun: number;
  total: number;
  perPerson: number;
}

/** Whole-trip budget in EUR. Missing transport → 0, missing stay → tier-average estimate. */
export function computeBudget(i: BudgetInput): Budget {
  const pl = countryInfo(i.countryCode).priceLevel;
  const d = DAILY[i.tier];
  const days = Math.max(1, i.days);
  const nights = Math.max(1, days - 1);
  const pd = i.people * days * pl;
  const lodgingFallback = LODGING.baseRoomNight * pl * Math.ceil(i.people / 2) * nights;
  const b = {
    transport: round(i.transport?.priceEur ?? 0),
    lodging: round(i.stay?.totalEur ?? lodgingFallback),
    food: round(d.food * pd),
    local: round(d.local * pd),
    fun: round(d.fun * pd),
  };
  const total = b.transport + b.lodging + b.food + b.local + b.fun;
  return { ...b, total, perPerson: round(total / Math.max(1, i.people)) };
}

/** "What can you buy for 10 €" — how many of each everyday item, given the destination's price level. */
export function whatTenEuroBuys(countryCode: string): { key: keyof typeof EVERYDAY; priceEur: number; count: number }[] {
  const pl = countryInfo(countryCode).priceLevel;
  return (Object.keys(EVERYDAY) as (keyof typeof EVERYDAY)[]).map((key) => {
    const priceEur = EVERYDAY[key] * pl;
    return { key, priceEur, count: Math.floor((10 / priceEur) * 10) / 10 };
  });
}
