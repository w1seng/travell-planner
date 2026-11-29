import { z } from 'zod';
import { fetchJson } from '@/lib/http';
import type { TransportMode, TripInput } from '@/types';
import type { TransportProvider, TransportQuote } from './types';

/* ------------------------------------------------------------------------------------------
 * Transitous (MOTIS 2) — community-run public transport router covering most of Europe.
 * Best-effort: coverage and uptime are not guaranteed, so callers must fall back to estimates.
 * ---------------------------------------------------------------------------------------- */

const legSchema = z.object({
  mode: z.string(),
  duration: z.number(),
  startTime: z.string(),
  endTime: z.string(),
  routeShortName: z.string().optional().nullable(),
  displayName: z.string().optional().nullable(),
  agencyName: z.string().optional().nullable(),
  distance: z.number().optional().nullable(),
  from: z.object({ name: z.string(), lat: z.number(), lon: z.number() }),
  to: z.object({ name: z.string(), lat: z.number(), lon: z.number() }),
});

const planSchema = z.object({
  itineraries: z.array(
    z.object({
      duration: z.number(),
      startTime: z.string(),
      endTime: z.string(),
      transfers: z.number(),
      legs: z.array(legSchema),
    }),
  ),
});

const RAIL = new Set(['HIGHSPEED_RAIL', 'LONG_DISTANCE', 'NIGHT_RAIL', 'REGIONAL_FAST_RAIL', 'REGIONAL_RAIL', 'RAIL', 'SUBURBAN']);
const COACH = new Set(['COACH', 'BUS']);
const LOCAL = new Set(['WALK', 'TRAM', 'SUBWAY', 'METRO', 'BIKE', 'CAR', 'FERRY', 'CABLE_CAR', 'FUNICULAR', 'AERIAL_LIFT', 'ODM', 'FLEX']);

type Leg = z.infer<typeof legSchema>;

function legKm(l: Leg): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(l.to.lat - l.from.lat);
  const dLon = toRad(l.to.lon - l.from.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(l.from.lat)) * Math.cos(toRad(l.to.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Classify an itinerary by its main (longest) leg: rail → train, coach → bus. */
export function classifyItinerary(legs: Leg[]): TransportMode | undefined {
  const main = legs.filter((l) => !LOCAL.has(l.mode)).sort((a, b) => legKm(b) - legKm(a))[0];
  if (!main) return undefined;
  if (RAIL.has(main.mode)) return 'train';
  if (COACH.has(main.mode) && legKm(main) > 50) return 'bus';
  return undefined;
}

function routeLabel(legs: Leg[]): string {
  return legs
    .filter((l) => !LOCAL.has(l.mode) && legKm(l) > 30)
    .map((l) => [l.displayName || l.routeShortName, l.agencyName ? `(${l.agencyName})` : ''].filter(Boolean).join(' '))
    .join(' → ');
}

export const transitous: TransportProvider = {
  id: 'transitous',
  modes: ['train', 'bus'],
  async quotes(trip: TripInput, signal?: AbortSignal) {
    // Depart in the morning (07:00 local ≈ 05:00 UTC in Europe) and look for the next ~24 h.
    const params = new URLSearchParams({
      fromPlace: `${trip.from.lat},${trip.from.lon}`,
      toPlace: `${trip.to.lat},${trip.to.lon}`,
      time: `${trip.depart}T05:00:00Z`,
      numItineraries: '8',
      searchWindow: String(24 * 3600),
      maxTransfers: '6',
    });
    const json = await fetchJson(`https://api.transitous.org/api/v5/plan?${params}`, planSchema, { signal, timeoutMs: 15_000, retries: 0 });
    const best = new Map<TransportMode, TransportQuote>();
    for (const it of json.itineraries) {
      const mode = classifyItinerary(it.legs);
      if (!mode) continue;
      const q: TransportQuote = {
        mode,
        durationMin: Math.round(it.duration / 60),
        transfers: it.transfers,
        route: routeLabel(it.legs) || undefined,
        departure: it.startTime,
        arrival: it.endTime,
        distanceKm: Math.round(it.legs.reduce((s, l) => s + legKm(l), 0) * 1.15),
      };
      const prev = best.get(mode);
      // Prefer fewer transfers unless it costs more than 90 extra minutes.
      if (!prev || q.durationMin + q.transfers * 45 < prev.durationMin + prev.transfers * 45) best.set(mode, q);
    }
    return [...best.values()];
  },
};

/* ------------------------------------------------------------------------------------------
 * OSRM public demo — car route distance & duration.
 * ---------------------------------------------------------------------------------------- */

const osrmSchema = z.object({
  code: z.string(),
  routes: z.array(z.object({ distance: z.number(), duration: z.number() })).default([]),
});

export const osrm: TransportProvider = {
  id: 'osrm',
  modes: ['car'],
  async quotes(trip, signal) {
    const url = `https://router.project-osrm.org/route/v1/driving/${trip.from.lon},${trip.from.lat};${trip.to.lon},${trip.to.lat}?overview=false`;
    const json = await fetchJson(url, osrmSchema, { signal, timeoutMs: 10_000 });
    const r = json.routes[0];
    if (json.code !== 'Ok' || !r) return [];
    return [{ mode: 'car', durationMin: Math.round(r.duration / 60), distanceKm: Math.round(r.distance / 1000), transfers: 0 }];
  },
};
