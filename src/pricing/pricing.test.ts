import { describe, expect, it } from 'vitest';
import {
  availableModes,
  buildOption,
  carCost,
  computeBudget,
  farePerPerson,
  leadFactor,
  nightlyPrice,
  priceStay,
  seasonFactor,
  selectStays,
  whatTenEuroBuys,
  type RawStay,
  type TransportContext,
} from './index';
import { booking, googleFlights } from './deeplinks';
import type { City } from '@/types';

const kyiv: City = { name: 'Київ', country: 'Україна', countryCode: 'UA', lat: 50.45, lon: 30.524 };
const krakow: City = { name: 'Kraków', country: 'Polska', countryCode: 'PL', lat: 50.0619, lon: 19.9369 };
const berlin: City = { name: 'Berlin', country: 'Deutschland', countryCode: 'DE', lat: 52.52, lon: 13.405 };
const lisbon: City = { name: 'Lisboa', country: 'Portugal', countryCode: 'PT', lat: 38.7223, lon: -9.1393 };

const ctx = (over: Partial<TransportContext> = {}): TransportContext => ({
  from: berlin,
  to: krakow,
  depart: '2026-10-10',
  people: 2,
  today: '2026-09-01',
  ...over,
});

describe('factors', () => {
  it('summer is more expensive than November, Christmas peak on top', () => {
    expect(seasonFactor('2026-07-15')).toBeGreaterThan(seasonFactor('2026-11-15'));
    expect(seasonFactor('2026-12-24')).toBeGreaterThan(seasonFactor('2026-12-05'));
  });

  it('last-minute flights cost more than early bookings', () => {
    expect(leadFactor('flight', 2)).toBeGreaterThan(leadFactor('flight', 20));
    expect(leadFactor('flight', 20)).toBeGreaterThan(leadFactor('flight', 90));
    // Trains are less sensitive to lead time than flights.
    expect(leadFactor('flight', 2) - leadFactor('flight', 90)).toBeGreaterThan(leadFactor('train', 2) - leadFactor('train', 90));
  });
});

describe('transport pricing', () => {
  it('fare grows with distance', () => {
    expect(farePerPerson('train', 800, ctx())).toBeGreaterThan(farePerPerson('train', 300, ctx()));
  });

  it('bus is cheaper than train for the same distance', () => {
    expect(farePerPerson('bus', 500, ctx())).toBeLessThan(farePerPerson('train', 500, ctx()));
  });

  it('booking closer to departure is more expensive', () => {
    const early = farePerPerson('flight', 1000, ctx({ today: '2026-07-01' }));
    const late = farePerPerson('flight', 1000, ctx({ today: '2026-10-08' }));
    expect(late).toBeGreaterThan(early);
  });

  it('car cost is per vehicle: 1 and 4 people pay the same, 5 people need two cars', () => {
    expect(carCost(500, ctx({ people: 1 }))).toBeCloseTo(carCost(500, ctx({ people: 4 })));
    expect(carCost(500, ctx({ people: 5 }))).toBeCloseTo(carCost(500, ctx({ people: 1 })) * 2);
  });

  it('builds a round-trip option with per-person price and CO2', () => {
    const o = buildOption('train', ctx({ people: 3 }));
    expect(o.priceEur).toBeGreaterThan(0);
    expect(o.pricePerPersonEur).toBe(Math.round(o.priceEur / 3));
    expect(o.co2Kg).toBeGreaterThan(0);
    expect(o.source).toBe('estimate');
  });

  it('respects real-data overrides', () => {
    const o = buildOption('train', ctx(), { durationMin: 789, transfers: 3, source: 'transitous', distanceKm: 900 });
    expect(o.durationMin).toBe(789);
    expect(o.transfers).toBe(3);
    expect(o.distanceKm).toBe(900);
    expect(o.id).toBe('train-transitous');
  });

  it('flight emits more CO2 than train', () => {
    expect(buildOption('flight', ctx()).co2Kg).toBeGreaterThan(buildOption('train', ctx()).co2Kg);
  });

  it('no flights from Ukraine (no civil aviation), no flights for short hops', () => {
    expect(availableModes({ from: kyiv, to: krakow })).toMatchObject({ noFlightReason: 'noAirports' });
    expect(availableModes({ from: kyiv, to: krakow }).modes).toEqual(['train', 'bus', 'car']);
    const short = availableModes({ from: krakow, to: { ...krakow, lat: 50.3, lon: 19.0 } });
    expect(short.noFlightReason).toBe('tooShort');
    expect(availableModes({ from: berlin, to: lisbon }).modes).toContain('flight');
  });
});

describe('lodging pricing', () => {
  const sctx = { countryCode: 'PL', depart: '2026-10-10', nights: 3, people: 2 };
  const base: RawStay = { id: '1', name: 'Hotel A', kind: 'hotel', stars: 3, lat: 0, lon: 0, distanceKm: 0.5, source: 'overpass' };

  it('more stars → more expensive', () => {
    expect(nightlyPrice({ ...base, stars: 5 }, sctx)).toBeGreaterThan(nightlyPrice({ ...base, stars: 3 }, sctx));
  });

  it('hostel bed is cheaper than a hotel room', () => {
    expect(nightlyPrice({ ...base, kind: 'hostel', stars: undefined }, sctx)).toBeLessThan(nightlyPrice(base, sctx));
  });

  it('far from the sights is cheaper', () => {
    expect(nightlyPrice({ ...base, distanceKm: 5 }, sctx)).toBeLessThan(nightlyPrice({ ...base, distanceKm: 0.2 }, sctx));
  });

  it('expensive country costs more', () => {
    expect(nightlyPrice(base, { ...sctx, countryCode: 'CH' })).toBeGreaterThan(nightlyPrice(base, sctx));
  });

  it('total = nightly × nights; rooms scale with people', () => {
    const s = priceStay(base, { ...sctx, people: 3 });
    expect(s.rooms).toBe(2);
    expect(Math.abs(s.totalEur - s.pricePerNightEur * 3)).toBeLessThanOrEqual(2);
  });

  it('selectStays honours the budget tier and mixes kinds', () => {
    const c: RawStay[] = [
      { ...base, id: 'h5', name: 'Lux', stars: 5 },
      { ...base, id: 'h4', name: 'Nice', stars: 4 },
      { ...base, id: 'hs', name: 'Hostel', kind: 'hostel', stars: undefined },
      { ...base, id: 'gh', name: 'Guest', kind: 'guest_house', stars: undefined },
      { ...base, id: 'ap', name: 'Flat', kind: 'apartment', stars: undefined },
    ];
    const eco = selectStays(c, 'economy').map((s) => s.id);
    expect(eco.slice(0, 3)).toEqual(['hs', 'gh', 'ap']);
    expect(eco).not.toContain('h5');
    const lux = selectStays(c, 'comfort').map((s) => s.id);
    expect(lux[0]).toBe('h5');
  });
});

describe('budget', () => {
  it('sums all parts and divides per person', () => {
    const b = computeBudget({ days: 4, people: 2, tier: 'optimum', countryCode: 'PL' });
    expect(b.total).toBe(b.transport + b.lodging + b.food + b.local + b.fun);
    expect(b.perPerson).toBe(Math.round(b.total / 2));
    expect(b.transport).toBe(0);
  });

  it('comfort tier costs more than economy', () => {
    const eco = computeBudget({ days: 4, people: 2, tier: 'economy', countryCode: 'PL' });
    const lux = computeBudget({ days: 4, people: 2, tier: 'comfort', countryCode: 'PL' });
    expect(lux.food).toBeGreaterThan(eco.food);
  });

  it('10 € buys more coffee in Poland than in Switzerland', () => {
    const pl = whatTenEuroBuys('PL').find((x) => x.key === 'coffee')!;
    const ch = whatTenEuroBuys('CH').find((x) => x.key === 'coffee')!;
    expect(pl.count).toBeGreaterThan(ch.count);
  });
});

describe('deep links', () => {
  const trip = { from: kyiv, to: krakow, depart: '2026-12-12', ret: '2026-12-15', people: 2, tier: 'optimum' as const };
  it('booking.com link carries city, dates and party size', () => {
    const url = new URL(booking(trip));
    expect(url.searchParams.get('ss')).toBe('Kraków');
    expect(url.searchParams.get('checkin')).toBe('2026-12-12');
    expect(url.searchParams.get('checkout')).toBe('2026-12-15');
    expect(url.searchParams.get('group_adults')).toBe('2');
  });
  it('google flights link is a natural-language query', () => {
    expect(decodeURIComponent(googleFlights(trip))).toContain('from Київ to Kraków on 2026-12-12');
  });
});
