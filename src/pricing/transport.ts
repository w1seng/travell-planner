import { TRANSPORT } from './config';
import { leadFactor, regionFactor, round, seasonFactor } from './factors';
import { countryInfo } from '@/data/countries';
import { daysBetween } from '@/lib/dates';
import { haversineKm } from '@/lib/geo';
import type { City, DataSource, TransportMode, TransportOption } from '@/types';

export interface TransportContext {
  from: City;
  to: City;
  depart: string;
  people: number;
  /** YYYY-MM-DD; injected for deterministic tests. */
  today: string;
}

export interface OptionOverrides {
  distanceKm?: number;
  durationMin?: number;
  transfers?: number;
  source?: DataSource;
  route?: string;
  departure?: string;
  arrival?: string;
}

export function avgPriceLevel(ctx: Pick<TransportContext, 'from' | 'to'>): number {
  return (countryInfo(ctx.from.countryCode).priceLevel + countryInfo(ctx.to.countryCode).priceLevel) / 2;
}

export type NoFlightReason = 'tooShort' | 'noAirports';

/** Which modes make sense for this pair of cities, and why a flight may be missing. */
export function availableModes(ctx: Pick<TransportContext, 'from' | 'to'>): {
  modes: TransportMode[];
  noFlightReason?: NoFlightReason;
} {
  const km = haversineKm(ctx.from, ctx.to);
  const modes: TransportMode[] = [];
  let noFlightReason: NoFlightReason | undefined;
  if (km < TRANSPORT.flightMinKm) noFlightReason = 'tooShort';
  else if (!countryInfo(ctx.from.countryCode).airports || !countryInfo(ctx.to.countryCode).airports) noFlightReason = 'noAirports';
  else modes.push('flight');
  if (km <= TRANSPORT.surfaceMaxKm) modes.push('train', 'bus');
  if (km <= TRANSPORT.carMaxKm) modes.push('car');
  return { modes, noFlightReason };
}

/** One-way ticket price per person, EUR. */
export function farePerPerson(mode: Exclude<TransportMode, 'car'>, distanceKm: number, ctx: TransportContext): number {
  const f = TRANSPORT.fare[mode];
  const raw = f.base + f.perKm * distanceKm;
  const ahead = Math.max(0, daysBetween(ctx.today, ctx.depart));
  return raw * regionFactor(mode, avgPriceLevel(ctx)) * seasonFactor(ctx.depart) * leadFactor(mode, ahead);
}

/** One-way cost of driving, whole group, EUR. */
export function carCost(distanceKm: number, ctx: TransportContext): number {
  const c = TRANSPORT.car;
  const cars = Math.ceil(ctx.people / c.seatsPerCar);
  const perCar = distanceKm * ((c.litresPer100Km / 100) * c.fuelPricePerLitre + c.tollsPerKm);
  return perCar * cars * regionFactor('car', avgPriceLevel(ctx));
}

export function estimateDurationMin(mode: TransportMode, distanceKm: number): number {
  const drive = (distanceKm / TRANSPORT.speedKmh[mode]) * 60;
  return Math.round(TRANSPORT.overheadMin[mode] + drive + carBreaks(mode, drive));
}

function carBreaks(mode: TransportMode, driveMin: number): number {
  return mode === 'car' ? Math.floor(driveMin / 120) * TRANSPORT.car.breakMinPer2h : 0;
}

/**
 * Build a full option for a mode. Real data (OSRM distance, Transitous duration…) can be
 * passed via `overrides`; anything missing is estimated from great-circle distance.
 */
export function buildOption(mode: TransportMode, ctx: TransportContext, o: OptionOverrides = {}): TransportOption {
  const gc = haversineKm(ctx.from, ctx.to);
  const distanceKm = Math.round(o.distanceKm ?? gc * TRANSPORT.detour[mode]);
  let durationMin = o.durationMin ?? estimateDurationMin(mode, distanceKm);
  // OSRM gives pure driving time — add rest stops.
  if (mode === 'car' && o.durationMin !== undefined) durationMin += carBreaks('car', o.durationMin);
  const transfers = o.transfers ?? (mode === 'flight' ? (gc > 2500 ? 1 : 0) : mode === 'car' ? 0 : gc > 700 ? 1 : 0);

  let oneWayGroup: number;
  let co2OneWay: number;
  if (mode === 'car') {
    oneWayGroup = carCost(distanceKm, ctx);
    co2OneWay = distanceKm * TRANSPORT.co2PerKm.car * Math.ceil(ctx.people / TRANSPORT.car.seatsPerCar);
  } else {
    oneWayGroup = farePerPerson(mode, distanceKm, ctx) * ctx.people;
    co2OneWay = distanceKm * TRANSPORT.co2PerKm[mode] * ctx.people;
  }
  const priceEur = round(oneWayGroup * 2);
  return {
    id: `${mode}-${o.source ?? 'estimate'}`,
    mode,
    distanceKm,
    durationMin: Math.round(durationMin),
    transfers,
    priceEur,
    pricePerPersonEur: round(priceEur / ctx.people),
    co2Kg: round(co2OneWay * 2),
    comfort: TRANSPORT.comfort[mode],
    source: o.source ?? 'estimate',
    route: o.route,
    departure: o.departure,
    arrival: o.arrival,
  };
}
