import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { openMeteo } from '@/providers/weather';
import { osrm, transitous } from '@/providers/transport';
import { paidFlights } from '@/providers/paidFlights';
import { searchLodging } from '@/providers/lodging';
import { openTripMap, wikipedia } from '@/providers/poi';
import { getRates, nager } from '@/providers/misc';
import type { TransportProvider, TransportQuote } from '@/providers/types';
import {
  availableModes,
  bestStay,
  bestTransport,
  buildOption,
  priceStay,
  selectStays,
  stayComfort,
  type NoFlightReason,
  type RawStay,
} from '@/pricing';
import { TIER_STAYS } from '@/pricing/config';
import { centroid, haversineKm } from '@/lib/geo';
import { daysBetween, todayISO } from '@/lib/dates';
import type { DataSource, Locale, Place, TransportMode, TransportOption, TripInput } from '@/types';

/** Providers tried for real schedules/routes. Add paid ones here. */
export const TRANSPORT_PROVIDERS: TransportProvider[] = [transitous, osrm, paidFlights];

const tripId = (t: TripInput) => [t.from.lat, t.from.lon, t.to.lat, t.to.lon, t.depart, t.ret, t.people, t.tier];

export interface TransportPlan {
  options: TransportOption[];
  best?: ReturnType<typeof bestTransport>;
  noFlightReason?: NoFlightReason;
  /** Modes for which a real schedule was searched but not found. */
  transitMissing: boolean;
  failed: string[];
}

export async function planTransport(trip: TripInput, today = todayISO(), signal?: AbortSignal): Promise<TransportPlan> {
  const { modes, noFlightReason } = availableModes(trip);
  const ctx = { from: trip.from, to: trip.to, depart: trip.depart, people: trip.people, today };
  const results = await Promise.allSettled(
    TRANSPORT_PROVIDERS.filter((p) => p.modes.some((m) => modes.includes(m))).map(async (p) => ({ id: p.id, quotes: await p.quotes(trip, signal) })),
  );
  const failed: string[] = [];
  const byMode = new Map<TransportMode, { q: TransportQuote; source: DataSource }>();
  for (const r of results) {
    if (r.status === 'rejected') {
      failed.push(String((r.reason as Error)?.message ?? r.reason));
      continue;
    }
    for (const q of r.value.quotes) {
      if (!modes.includes(q.mode) || byMode.has(q.mode)) continue;
      byMode.set(q.mode, { q, source: r.value.id as DataSource });
    }
  }

  const options = modes.map((mode) => {
    const real = byMode.get(mode);
    const opt = buildOption(mode, ctx, real ? { ...real.q, source: real.source } : {});
    if (real?.q.priceEurPerPerson) {
      opt.pricePerPersonEur = Math.round(real.q.priceEurPerPerson * 2);
      opt.priceEur = opt.pricePerPersonEur * trip.people;
    }
    return opt;
  });

  // Drop surface options that are absurdly slow compared to the best (e.g. a 40-hour bus).
  const fastest = Math.min(...options.map((o) => o.durationMin));
  const sane = options.filter((o) => o.mode === 'car' || o.durationMin <= Math.max(fastest * 4, 24 * 60));

  const transitMissing = !byMode.has('train') && !byMode.has('bus') && (modes.includes('train') || modes.includes('bus'));
  return { options: sane, best: bestTransport(sane, trip.tier), noFlightReason, transitMissing, failed };
}

export function useTransport(trip: TripInput) {
  return useQuery({
    queryKey: ['transport', ...tripId(trip)],
    queryFn: ({ signal }) => planTransport(trip, todayISO(), signal),
    staleTime: 30 * 60_000,
    retry: 0,
  });
}

export function useWeather(trip: TripInput) {
  return useQuery({
    queryKey: ['weather', trip.to.lat, trip.to.lon, trip.depart, trip.ret],
    queryFn: ({ signal }) => openMeteo.daily(trip.to, trip.depart, trip.ret, signal),
    staleTime: 60 * 60_000,
  });
}

export function usePlaces(trip: TripInput, locale: Locale) {
  return useQuery({
    queryKey: ['places', trip.to.lat, trip.to.lon, locale],
    queryFn: async ({ signal }): Promise<Place[]> => {
      const [wp, otm] = await Promise.allSettled([
        wikipedia.nearbyFor(trip.to, locale, trip.to.name, signal),
        openTripMap.nearby(trip.to, locale, signal),
      ]);
      const list = wp.status === 'fulfilled' ? wp.value : [];
      const extra = otm.status === 'fulfilled' ? otm.value : [];
      if (wp.status === 'rejected' && !extra.length) throw wp.reason;
      // OpenTripMap fills the gaps only when Wikipedia found fewer than 6 sights.
      const merged = [...list, ...extra.filter((o) => !list.some((w) => haversineKm(w, o) < 0.15))];
      return merged.slice(0, Math.max(6, Math.min(10, list.length)));
    },
    staleTime: 24 * 60 * 60_000,
  });
}

/** Shown when every lodging provider is down: typical stay types for the tier, priced by the model. */
export function genericStays(trip: TripInput): RawStay[] {
  const hotelStars = trip.tier === 'comfort' ? 4 : 3;
  const all: RawStay[] = [
    { id: 'generic-hostel', name: 'generic-hostel', kind: 'hostel', lat: trip.to.lat, lon: trip.to.lon, distanceKm: 0.8, source: 'estimate' },
    { id: 'generic-guest_house', name: 'generic-guest_house', kind: 'guest_house', lat: trip.to.lat, lon: trip.to.lon, distanceKm: 1.5, source: 'estimate' },
    { id: 'generic-hotel', name: 'generic-hotel', kind: 'hotel', stars: hotelStars, lat: trip.to.lat, lon: trip.to.lon, distanceKm: 0.6, source: 'estimate' },
    { id: 'generic-apartment', name: 'generic-apartment', kind: 'apartment', lat: trip.to.lat, lon: trip.to.lon, distanceKm: 1, source: 'estimate' },
  ];
  return all.filter((s) => TIER_STAYS[trip.tier].kinds.includes(s.kind));
}

/**
 * Lodging is fetched per city right away (not after the sights), so it never waits behind
 * Wikipedia. Distances/prices are recomputed in `select` once the sights' centroid is known.
 */
export function useStays(trip: TripInput, places: Place[] | undefined, placesSettled: boolean) {
  const anchor = (places?.length ? centroid(places) : undefined) ?? trip.to;
  const nights = Math.max(1, daysBetween(trip.depart, trip.ret));
  const select = useCallback(
    ({ data, source }: { data: Omit<RawStay, 'distanceKm'>[]; source: string }) => {
      const generic = source === 'estimate';
      // Photon can return far-away matches — keep places within 6 km of the city centre.
      const near = data.filter((s) => haversineKm(s, trip.to) <= 6);
      const raw = generic
        ? (data as RawStay[])
        : (near.length >= 3 ? near : data).map((s) => ({ ...s, distanceKm: Math.round(haversineKm(s, anchor) * 10) / 10 }));
      const chosen = selectStays(raw, trip.tier, 5).map((s) =>
        priceStay(s, { countryCode: trip.to.countryCode, depart: trip.depart, nights, people: trip.people }),
      );
      return { stays: chosen, best: bestStay(chosen, trip.tier, stayComfort), source };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [trip, nights, anchor.lat, anchor.lon],
  );
  const q = useQuery({
    queryKey: ['stays', trip.to.lat, trip.to.lon],
    queryFn: async ({ signal }): Promise<{ data: Omit<RawStay, 'distanceKm'>[]; source: string }> => {
      try {
        return await searchLodging(trip.to, signal);
      } catch (e) {
        if (signal.aborted) throw e;
        console.warn('Lodging providers failed, showing estimates', e);
        return { data: genericStays(trip), source: 'estimate' };
      }
    },
    select,
    staleTime: 30 * 60_000,
    retry: 0,
  });
  return Object.assign(q, { waiting: !placesSettled });
}

export function useRates() {
  return useQuery({ queryKey: ['rates'], queryFn: ({ signal }) => getRates(signal), staleTime: 6 * 60 * 60_000 });
}

export function useHolidays(trip: TripInput) {
  const years = [...new Set([trip.depart.slice(0, 4), trip.ret.slice(0, 4)])].map(Number);
  return useQuery({
    queryKey: ['holidays', trip.to.countryCode, ...years],
    queryFn: ({ signal }) => nager.holidays(trip.to.countryCode, years, signal),
    staleTime: 24 * 60 * 60_000,
    select: (all) => all.filter((h) => h.date >= trip.depart && h.date <= trip.ret),
  });
}
