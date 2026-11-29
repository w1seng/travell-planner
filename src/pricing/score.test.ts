import { describe, expect, it } from 'vitest';
import { bestStay, bestTransport, scoreItems } from './score';
import { stayComfort } from './lodging';
import type { Stay, TransportOption } from '@/types';

const opt = (over: Partial<TransportOption>): TransportOption => ({
  id: over.mode ?? 'x',
  mode: 'train',
  durationMin: 600,
  distanceKm: 800,
  transfers: 1,
  priceEur: 100,
  pricePerPersonEur: 50,
  co2Kg: 50,
  comfort: 0.8,
  source: 'estimate',
  ...over,
});

describe('scoreItems', () => {
  it('normalises each criterion to 0..1 (0 = best)', () => {
    const r = scoreItems([{ v: 10 }, { v: 20 }, { v: 30 }], [{ key: 'v', weight: 1, value: (x) => x.v }]);
    expect(r.map((x) => x.parts.v)).toEqual([0, 0.5, 1]);
  });

  it('identical values do not divide by zero', () => {
    const r = scoreItems([{ v: 5 }, { v: 5 }], [{ key: 'v', weight: 1, value: (x) => x.v }]);
    expect(r.every((x) => x.score === 0)).toBe(true);
  });

  it('weights are applied', () => {
    const r = scoreItems(
      [
        { a: 0, b: 1 },
        { a: 1, b: 0 },
      ],
      [
        { key: 'a', weight: 0.8, value: (x) => x.a },
        { key: 'b', weight: 0.2, value: (x) => x.b },
      ],
    );
    expect(r[0]!.score).toBeCloseTo(0.2);
    expect(r[1]!.score).toBeCloseTo(0.8);
  });
});

describe('bestTransport', () => {
  const bus = opt({ mode: 'bus', id: 'bus', pricePerPersonEur: 30, durationMin: 720, comfort: 0.5 });
  const train = opt({ mode: 'train', id: 'train', pricePerPersonEur: 60, durationMin: 660, comfort: 0.9 });
  const flight = opt({ mode: 'flight', id: 'flight', pricePerPersonEur: 150, durationMin: 300, transfers: 0, comfort: 0.75 });

  it('economy tier picks the cheap option', () => {
    expect(bestTransport([bus, train, flight], 'economy')!.best.id).toBe('bus');
  });

  it('comfort tier values time and comfort', () => {
    expect(bestTransport([bus, train, flight], 'comfort')!.best.id).not.toBe('bus');
  });

  it('explains the badge relative to the runner-up', () => {
    const pick = bestTransport([bus, train, flight], 'economy')!;
    expect(pick.vs!.other.id).toBe('train');
    expect(pick.vs!.pricePct).toBe(50); // 30 vs 60 → 50% cheaper
    expect(pick.vs!.timeMin).toBe(60); // only 1 h longer
  });

  it('a single option has no comparison', () => {
    const pick = bestTransport([bus], 'optimum')!;
    expect(pick.best).toBe(bus);
    expect(pick.vs).toBeUndefined();
  });

  it('empty list → undefined', () => {
    expect(bestTransport([], 'optimum')).toBeUndefined();
  });
});

describe('bestStay', () => {
  const s = (over: Partial<Stay>): Stay => ({
    id: 'x',
    name: 'x',
    kind: 'hotel',
    stars: 3,
    lat: 0,
    lon: 0,
    distanceKm: 1,
    pricePerNightEur: 80,
    totalEur: 240,
    rooms: 1,
    source: 'overpass',
    ...over,
  });

  it('prefers cheaper & closer under economy', () => {
    const a = s({ id: 'a', totalEur: 180, distanceKm: 0.8, kind: 'guest_house', stars: undefined });
    const b = s({ id: 'b', totalEur: 420, distanceKm: 0.5, stars: 4 });
    const pick = bestStay([a, b], 'economy', stayComfort)!;
    expect(pick.best.id).toBe('a');
    expect(pick.vs!.pricePct).toBe(57);
    expect(pick.vs!.distanceKm).toBeCloseTo(0.3);
  });

  it('comfort tier can choose the nicer hotel', () => {
    const a = s({ id: 'a', totalEur: 200, distanceKm: 2.5, kind: 'hostel', stars: 1 });
    const b = s({ id: 'b', totalEur: 260, distanceKm: 0.3, stars: 5 });
    expect(bestStay([a, b], 'comfort', stayComfort)!.best.id).toBe('b');
  });
});
