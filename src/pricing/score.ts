import { SCORE_WEIGHTS } from './config';
import type { BudgetTier, Stay, TransportOption } from '@/types';

export interface Criterion<T> {
  key: string;
  weight: number;
  /** Lower is better. */
  value: (item: T) => number;
}

export interface Scored<T> {
  item: T;
  score: number;
  parts: Record<string, number>;
}

/** Min-max normalise every criterion across items (0 = best, 1 = worst) and sum with weights. */
export function scoreItems<T>(items: T[], criteria: Criterion<T>[]): Scored<T>[] {
  const ranges = criteria.map((c) => {
    const vals = items.map(c.value);
    return { min: Math.min(...vals), max: Math.max(...vals) };
  });
  return items.map((item) => {
    const parts: Record<string, number> = {};
    let score = 0;
    criteria.forEach((c, i) => {
      const { min, max } = ranges[i]!;
      const n = max === min ? 0 : (c.value(item) - min) / (max - min);
      parts[c.key] = n;
      score += n * c.weight;
    });
    return { item, score, parts };
  });
}

export interface BestPick<T> {
  best: T;
  ranked: Scored<T>[];
  /**
   * Why `best` won, relative to the runner-up.
   * pricePct > 0 → best is that many % cheaper; timeMin > 0 → best is that many minutes longer.
   */
  vs?: { other: T; pricePct: number; timeMin?: number; distanceKm?: number };
}

function pick<T>(
  ranked: Scored<T>[],
  price: (t: T) => number,
  extra: (best: T, other: T) => { timeMin?: number; distanceKm?: number },
): BestPick<T> | undefined {
  if (!ranked.length) return undefined;
  const sorted = [...ranked].sort((a, b) => a.score - b.score);
  const best = sorted[0]!.item;
  const other = sorted[1]?.item;
  if (other === undefined) return { best, ranked: sorted };
  const pb = price(best);
  const po = price(other);
  const pricePct = po > 0 ? Math.round(((po - pb) / po) * 100) : 0;
  return { best, ranked: sorted, vs: { other, pricePct, ...extra(best, other) } };
}

export function bestTransport(options: TransportOption[], tier: BudgetTier): BestPick<TransportOption> | undefined {
  const w = SCORE_WEIGHTS[tier].transport;
  const ranked = scoreItems(options, [
    { key: 'price', weight: w.price, value: (o) => o.pricePerPersonEur },
    { key: 'time', weight: w.time, value: (o) => o.durationMin },
    { key: 'transfers', weight: w.transfers, value: (o) => o.transfers },
    { key: 'comfort', weight: w.comfort, value: (o) => 1 - o.comfort },
  ]);
  return pick(ranked, (o) => o.pricePerPersonEur, (b, o) => ({ timeMin: b.durationMin - o.durationMin }));
}

export function bestStay(stays: Stay[], tier: BudgetTier, comfortOf: (s: Stay) => number): BestPick<Stay> | undefined {
  const w = SCORE_WEIGHTS[tier].stay;
  const ranked = scoreItems(stays, [
    { key: 'price', weight: w.price, value: (s) => s.totalEur },
    { key: 'distance', weight: w.distance, value: (s) => s.distanceKm },
    { key: 'comfort', weight: w.comfort, value: (s) => 1 - comfortOf(s) },
  ]);
  return pick(ranked, (s) => s.totalEur, (b, o) => ({ distanceKm: Math.round((b.distanceKm - o.distanceKm) * 10) / 10 }));
}
