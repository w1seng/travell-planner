import type { BudgetTier, City, TripInput } from '@/types';

/** Trip ⇄ URL search params, so a plan can be shared with a link. */
const SEP = '~';

function encCity(c: City): string {
  return [c.name, c.lat.toFixed(4), c.lon.toFixed(4), c.countryCode, c.country].join(SEP);
}

function decCity(s: string | null): City | undefined {
  if (!s) return undefined;
  const [name, lat, lon, countryCode, country] = s.split(SEP);
  const la = Number(lat);
  const lo = Number(lon);
  if (!name || !countryCode || !Number.isFinite(la) || !Number.isFinite(lo)) return undefined;
  return { name, lat: la, lon: lo, countryCode, country: country || countryCode };
}

const TIERS: BudgetTier[] = ['economy', 'optimum', 'comfort'];
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function tripToParams(t: TripInput): URLSearchParams {
  return new URLSearchParams({ from: encCity(t.from), to: encCity(t.to), d: t.depart, r: t.ret, p: String(t.people), b: t.tier });
}

export function tripFromParams(p: URLSearchParams): TripInput | undefined {
  const from = decCity(p.get('from'));
  const to = decCity(p.get('to'));
  const depart = p.get('d') ?? '';
  const ret = p.get('r') ?? '';
  const people = Number(p.get('p') ?? '1');
  const tier = (p.get('b') ?? 'optimum') as BudgetTier;
  if (!from || !to || !ISO.test(depart) || !ISO.test(ret) || ret < depart) return undefined;
  return {
    from,
    to,
    depart,
    ret,
    people: Number.isInteger(people) && people >= 1 && people <= 20 ? people : 1,
    tier: TIERS.includes(tier) ? tier : 'optimum',
  };
}

export function tripKey(t: TripInput): string {
  return tripToParams(t).toString();
}
