import { describe, expect, it } from 'vitest';
import { buildPackingList } from './packing';
import type { WeatherDay } from '@/types';

const day = (over: Partial<WeatherDay>): WeatherDay => ({ date: '2026-12-12', code: 1, tMax: 15, tMin: 8, precipMm: 0, climate: false, ...over });
const ids = (days: WeatherDay[], extra: Partial<Parameters<typeof buildPackingList>[0]> = {}) =>
  buildPackingList({ days, tripDays: 3, plugs: 'C, E', localCurrency: 'PLN', ...extra }).map((i) => i.id);

describe('packing list', () => {
  it('rain → umbrella', () => {
    expect(ids([day({ precipMm: 4, code: 61 })])).toContain('umbrella');
    expect(ids([day({})])).not.toContain('umbrella');
  });

  it('below 5 °C → thermal underwear', () => {
    expect(ids([day({ tMin: 2 })])).toContain('thermal');
    expect(ids([day({ tMin: 9 })])).not.toContain('thermal');
  });

  it('hot weather → sunscreen', () => {
    expect(ids([day({ tMax: 30, tMin: 20 })])).toEqual(expect.arrayContaining(['sunscreen', 'water']));
  });

  it('adapter only when plugs differ from home', () => {
    expect(ids([day({})], { plugs: 'G' })).toContain('adapter');
    expect(ids([day({})], { plugs: 'C, E' })).not.toContain('adapter');
  });

  it('long trip → laundry', () => {
    expect(ids([day({})], { tripDays: 10 })).toContain('laundry');
  });
});
