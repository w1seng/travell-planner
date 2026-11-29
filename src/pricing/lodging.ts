import { LODGING, TIER_STAYS } from './config';
import { round, seasonFactor } from './factors';
import { countryInfo } from '@/data/countries';
import { hash01 } from '@/lib/hash';
import type { BudgetTier, DataSource, Stay, StayKind } from '@/types';

export interface RawStay {
  id: string;
  name: string;
  kind: StayKind;
  stars?: number;
  lat: number;
  lon: number;
  distanceKm: number;
  website?: string;
  source: DataSource;
}

export interface StayContext {
  countryCode: string;
  depart: string;
  nights: number;
  people: number;
}

export function roomsNeeded(kind: StayKind, people: number): number {
  return Math.max(1, Math.ceil(people / LODGING.roomCapacity[kind]));
}

/** Price per night for the whole group (all rooms / beds), EUR. */
export function nightlyPrice(s: Pick<RawStay, 'name' | 'kind' | 'stars' | 'distanceKm'>, ctx: StayContext): number {
  const stars = s.stars ?? LODGING.defaultStars[s.kind];
  const starF = LODGING.stars[Math.min(5, Math.max(1, Math.round(stars)))] ?? 1;
  const distF = 1 - Math.min(LODGING.distanceDiscountMax, s.distanceKm * LODGING.distanceDiscountPerKm);
  const spread = 1 + (hash01(s.name) * 2 - 1) * LODGING.nameSpread;
  const perUnit =
    LODGING.baseRoomNight *
    LODGING.kind[s.kind] *
    starF *
    distF *
    spread *
    countryInfo(ctx.countryCode).priceLevel *
    seasonFactor(ctx.depart);
  return perUnit * roomsNeeded(s.kind, ctx.people);
}

export function priceStay(s: RawStay, ctx: StayContext): Stay {
  const night = nightlyPrice(s, ctx);
  return {
    ...s,
    pricePerNightEur: round(night),
    totalEur: round(night * Math.max(1, ctx.nights)),
    rooms: roomsNeeded(s.kind, ctx.people),
  };
}

export function stayComfort(s: Pick<Stay, 'kind' | 'stars'>): number {
  const stars = s.stars ?? LODGING.defaultStars[s.kind];
  return LODGING.comfort[s.kind] * 0.5 + (stars / 5) * 0.5;
}

/**
 * Pick up to `max` candidates matching the budget tier, preferring a variety of kinds and
 * proximity. Falls back to any candidates when the tier filter leaves fewer than 3.
 */
export function selectStays(candidates: RawStay[], tier: BudgetTier, max = 5): RawStay[] {
  const pref = TIER_STAYS[tier];
  const fits = (s: RawStay) => {
    if (!pref.kinds.includes(s.kind)) return false;
    const stars = s.stars ?? LODGING.defaultStars[s.kind];
    return stars >= pref.minStars && stars <= pref.maxStars;
  };
  const byDist = [...candidates].sort((a, b) => a.distanceKm - b.distanceKm);
  let pool = byDist.filter(fits);
  if (pool.length < 3) pool = [...pool, ...byDist.filter((s) => !fits(s))];

  // Round-robin by kind so we don't show five identical hotels.
  const groups = new Map<StayKind, RawStay[]>();
  for (const s of pool) groups.set(s.kind, [...(groups.get(s.kind) ?? []), s]);
  const order = [...pref.kinds.filter((k) => groups.has(k)), ...[...groups.keys()].filter((k) => !pref.kinds.includes(k))];
  const out: RawStay[] = [];
  while (out.length < max && order.some((k) => groups.get(k)?.length)) {
    for (const k of order) {
      const next = groups.get(k)?.shift();
      if (next && out.length < max) out.push(next);
    }
  }
  return out;
}
