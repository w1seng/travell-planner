import type { Dict } from '@/i18n/uk';
import type { WeatherDay } from '@/types';

export type PackingId = keyof Dict['packing'];

export interface PackingItem {
  id: PackingId;
  vars?: Record<string, string>;
  /** Why the item is suggested — shown as a small hint. */
  reason?: 'rain' | 'cold' | 'freezing' | 'sun' | 'hot' | 'long' | 'plugs' | 'base';
}

/** Rule-based packing list from the weather + trip facts. Pure, unit-tested. */
export function buildPackingList(input: {
  days: WeatherDay[];
  tripDays: number;
  plugs: string;
  /** Plugs at home (Ukraine/EU: C, F). Adapter only if the destination uses something else. */
  homePlugs?: string;
  localCurrency: string;
}): PackingItem[] {
  const { days } = input;
  const items: PackingItem[] = [
    { id: 'docs', reason: 'base' },
    { id: 'insurance', reason: 'base' },
    { id: 'charger', reason: 'base' },
    { id: 'shoes', reason: 'base' },
    { id: 'meds', reason: 'base' },
    { id: 'cash', vars: { cur: input.localCurrency }, reason: 'base' },
  ];
  const home = new Set((input.homePlugs ?? 'C, F').split(/,\s*/));
  const dest = input.plugs.split(/,\s*/);
  if (!dest.some((p) => home.has(p))) items.push({ id: 'adapter', vars: { plugs: input.plugs }, reason: 'plugs' });

  if (days.length) {
    const minT = Math.min(...days.map((d) => d.tMin));
    const maxT = Math.max(...days.map((d) => d.tMax));
    const rainy = days.some((d) => d.precipMm >= 1 || (d.precipProb ?? 0) >= 50 || (d.code >= 51 && d.code <= 82));
    const snowy = days.some((d) => (d.code >= 71 && d.code <= 77) || d.code === 85 || d.code === 86);

    if (rainy) items.push({ id: 'umbrella', reason: 'rain' }, { id: 'raincoat', reason: 'rain' });
    if (minT < 5) items.push({ id: 'thermal', reason: 'cold' });
    if (minT < 2) items.push({ id: 'hat', reason: 'freezing' }, { id: 'warmJacket', reason: 'freezing' });
    else if (minT < 12) items.push({ id: 'sweater', reason: 'cold' });
    if (snowy || (rainy && minT < 5)) items.push({ id: 'snowBoots', reason: snowy ? 'freezing' : 'rain' });
    if (maxT >= 24) items.push({ id: 'sunscreen', reason: 'sun' }, { id: 'sunglasses', reason: 'sun' }, { id: 'cap', reason: 'sun' });
    if (maxT >= 28) items.push({ id: 'water', reason: 'hot' });
  }
  if (input.tripDays > 7) items.push({ id: 'laundry', reason: 'long' });
  return items;
}
