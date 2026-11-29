import { z } from 'zod';
import { fetchJson } from '@/lib/http';
import { cached } from '@/lib/cache';
import type { StayKind } from '@/types';
import type { RawStay } from '@/pricing';
import type { LodgingProvider } from './types';

const KINDS: StayKind[] = ['hotel', 'hostel', 'guest_house', 'apartment'];
const isKind = (v: string | undefined): v is StayKind => !!v && (KINDS as string[]).includes(v);

/* Overpass API (OSM). Real names, star ratings and websites — but the public instances are
 * frequently overloaded, so we use a short timeout, try a mirror, then fall back to Photon. */

const overpassSchema = z.object({
  elements: z.array(
    z.object({
      type: z.string(),
      id: z.number(),
      lat: z.number().optional(),
      lon: z.number().optional(),
      center: z.object({ lat: z.number(), lon: z.number() }).optional(),
      tags: z.record(z.string(), z.string()).default({}),
    }),
  ),
});

const OVERPASS_MIRRORS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];

function overpassAt(endpoint: string): LodgingProvider {
  return {
    id: 'overpass',
    async search(c, signal) {
      const q = `[out:json][timeout:8];nwr["tourism"~"^(hotel|hostel|guest_house|apartment)$"]["name"](around:2500,${c.lat},${c.lon});out center 80;`;
      const json = await fetchJson(endpoint, overpassSchema, {
        method: 'POST',
        body: new URLSearchParams({ data: q }),
        signal,
        timeoutMs: 7000,
        retries: 0,
      });
      return json.elements.flatMap((e) => {
        const lat = e.lat ?? e.center?.lat;
        const lon = e.lon ?? e.center?.lon;
        const kind = e.tags.tourism;
        if (lat === undefined || lon === undefined || !isKind(kind) || !e.tags.name) return [];
        const stars = Number.parseFloat(e.tags.stars ?? '');
        return [
          {
            id: `osm-${e.type}-${e.id}`,
            name: e.tags.name,
            kind,
            stars: Number.isFinite(stars) && stars >= 1 && stars <= 5 ? stars : undefined,
            lat,
            lon,
            website: e.tags.website ?? e.tags['contact:website'],
            source: 'overpass' as const,
          },
        ];
      });
    },
  };
}

const photonSchema = z.object({
  features: z.array(
    z.object({
      geometry: z.object({ coordinates: z.tuple([z.number(), z.number()]) }),
      properties: z.object({ osm_id: z.number(), osm_type: z.string(), osm_value: z.string(), name: z.string().optional() }),
    }),
  ),
});

/** Photon fallback: searches OSM lodging by tag around the centre (no star ratings available). */
export const photonLodging: LodgingProvider = {
  id: 'photon',
  async search(c, signal) {
    const words: Record<StayKind, string> = { hotel: 'hotel', hostel: 'hostel', guest_house: 'guest house', apartment: 'apartment' };
    const lists = await Promise.allSettled(
      KINDS.map((k) =>
        fetchJson(
          `https://photon.komoot.io/api/?q=${encodeURIComponent(words[k])}&lat=${c.lat}&lon=${c.lon}&limit=15&osm_tag=tourism:${k}`,
          photonSchema,
          { signal, timeoutMs: 6000, retries: 0 },
        ),
      ),
    );
    const failed = lists.find((r) => r.status === 'rejected');
    if (failed && lists.every((r) => r.status === 'rejected')) throw failed.reason;
    return lists.flatMap((r) =>
      r.status !== 'fulfilled'
        ? []
        : r.value.features.flatMap((f) => {
            const p = f.properties;
            if (!p.name || !isKind(p.osm_value)) return [];
            return [
              {
                id: `osm-${p.osm_type}-${p.osm_id}`,
                name: p.name,
                kind: p.osm_value,
                lat: f.geometry.coordinates[1],
                lon: f.geometry.coordinates[0],
                source: 'photon' as const,
              },
            ];
          }),
    );
  },
};

const nominatimSchema = z.array(
  z.object({
    osm_type: z.string(),
    osm_id: z.number(),
    lat: z.string(),
    lon: z.string(),
    category: z.string().optional(),
    type: z.string(),
    name: z.string().optional(),
    extratags: z.record(z.string(), z.string()).nullish(),
  }),
);

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });

/**
 * Nominatim: free-text "hotel"/"hostel"/… inside a bounded box around the centre. Returns real
 * OSM lodging with websites (stars via extratags when mapped). Usage policy is max 1 req/s, so the
 * four queries run one after another ~1.1 s apart and the whole result is cached.
 */
export const nominatimLodging: LodgingProvider = {
  id: 'nominatim',
  async search(c, signal) {
    const dLat = 0.03; // ≈ 3.3 km
    const dLon = 0.03 / Math.max(0.2, Math.cos((c.lat * Math.PI) / 180));
    const viewbox = [c.lon - dLon, c.lat + dLat, c.lon + dLon, c.lat - dLat].map((n) => n.toFixed(5)).join(',');
    const words = ['hotel', 'hostel', 'guest house', 'apartment'];
    const out = new Map<string, Omit<RawStay, 'distanceKm'>>();
    let lastError: unknown;
    for (const [i, w] of words.entries()) {
      if (i) await sleep(1100, signal);
      try {
        const params = new URLSearchParams({ q: w, format: 'jsonv2', limit: '40', viewbox, bounded: '1', extratags: '1' });
        const list = await fetchJson(`https://nominatim.openstreetmap.org/search?${params}`, nominatimSchema, { signal, timeoutMs: 6000, retries: 0 });
        for (const r of list) {
          if ((r.category && r.category !== 'tourism') || !isKind(r.type) || !r.name) continue;
          const id = `osm-${r.osm_type}-${r.osm_id}`;
          const stars = Number.parseFloat(r.extratags?.stars ?? '');
          out.set(id, {
            id,
            name: r.name,
            kind: r.type,
            stars: Number.isFinite(stars) && stars >= 1 && stars <= 5 ? stars : undefined,
            lat: Number(r.lat),
            lon: Number(r.lon),
            website: r.extratags?.website ?? r.extratags?.['contact:website'],
            source: 'nominatim',
          });
        }
      } catch (e) {
        if (signal?.aborted) throw e;
        lastError = e;
        if ((e as { kind?: string }).kind === 'rate-limit') break;
      }
    }
    if (!out.size && lastError) throw lastError;
    return [...out.values()];
  },
};

type Found = Omit<RawStay, 'distanceKm'>[];

const firstAccepted = (runs: Promise<Found>[], min: number) =>
  Promise.any(runs.map((p) => p.then((r) => (r.length >= min ? r : Promise.reject(new Error(`only ${r.length} results`))))));

const withTimeout = <T,>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(new Error(`timeout ${ms} ms`)), ms))]);

const describe = (e: unknown) => (e instanceof AggregateError ? e.errors.map((x) => (x as Error).message).join(', ') : (e as Error).message);

/**
 * All lodging sources start in parallel:
 *  1. Overpass (two mirrors) — best data (stars, websites), but public servers are often overloaded
 *     (406/429/502/timeouts). We wait for it at most ~6 s.
 *  2. Nominatim — reliable, real names + websites.
 *  3. Photon — tag search, no stars.
 * Results are cached in localStorage for 3 days per city.
 */
export async function searchLodging(center: { lat: number; lon: number }, signal?: AbortSignal): Promise<{ data: Found; source: string }> {
  const key = `lodging:${center.lat.toFixed(3)},${center.lon.toFixed(3)}`;
  return cached(key, 3 * 86_400_000, async () => {
    const errors: string[] = [];
    const quiet = <T,>(p: Promise<T>) => (p.catch(() => undefined), p);
    const overpass = quiet(firstAccepted(OVERPASS_MIRRORS.map((m) => overpassAt(m).search(center, signal)), 3));
    const nominatim = quiet(nominatimLodging.search(center, signal));
    const photon = quiet(photonLodging.search(center, signal));

    try {
      return { data: await withTimeout(overpass, 6500), source: 'overpass' };
    } catch (e) {
      if (signal?.aborted) throw e;
      errors.push(`overpass: ${describe(e)}`);
    }
    for (const [name, p] of [['nominatim', nominatim], ['photon', photon]] as const) {
      try {
        const data = await p;
        if (data.length) return { data, source: name };
        errors.push(`${name}: empty`);
      } catch (e) {
        if (signal?.aborted) throw e;
        errors.push(`${name}: ${describe(e)}`);
      }
    }
    // Last chance: Overpass may have answered after our 6.5 s window.
    try {
      return { data: await withTimeout(overpass, 3000), source: 'overpass' };
    } catch {
      /* fall through */
    }
    throw new Error(`All providers failed — ${errors.join('; ')}`);
  });
}
