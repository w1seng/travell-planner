import { z } from 'zod';
import { fetchJson } from '@/lib/http';
import { cached } from '@/lib/cache';
import type { City } from '@/types';
import type { GeocodingProvider } from './types';

const photonSchema = z.object({
  features: z.array(
    z.object({
      geometry: z.object({ coordinates: z.tuple([z.number(), z.number()]) }),
      properties: z.object({
        name: z.string().optional(),
        country: z.string().optional(),
        countrycode: z.string().optional(),
        state: z.string().optional(),
        osm_value: z.string().optional(),
        type: z.string().optional(),
      }),
    }),
  ),
});

/** Photon (komoot) — OSM-based geocoder with good autocomplete. Supports lang=en/de/fr; other languages get native names. */
export const photonGeocoder: GeocodingProvider = {
  id: 'photon',
  async search(query, lang, signal) {
    const q = query.trim();
    if (q.length < 2) return [];
    const key = `photon:${lang}:${q.toLowerCase()}`;
    return cached(key, 7 * 86_400_000, async () => {
      const params = new URLSearchParams({ q, limit: '8' });
      ['city', 'town'].forEach((v) => params.append('osm_tag', `place:${v}`));
      if (lang === 'en' || lang === 'de' || lang === 'fr') params.set('lang', lang);
      const json = await fetchJson(`https://photon.komoot.io/api/?${params}`, photonSchema, { signal, timeoutMs: 4000, retries: 0 });
      const seen = new Set<string>();
      const out: City[] = [];
      for (const f of json.features) {
        const p = f.properties;
        if (!p.name || !p.countrycode) continue;
        const k = `${p.name}|${p.countrycode}`;
        if (seen.has(k)) continue;
        seen.add(k);
        out.push({
          name: p.name,
          country: p.country ?? p.countrycode,
          countryCode: p.countrycode.toUpperCase(),
          region: p.state,
          lon: f.geometry.coordinates[0],
          lat: f.geometry.coordinates[1],
        });
      }
      return out;
    });
  },
};

const nominatimSchema = z.array(
  z.object({
    lat: z.string(),
    lon: z.string(),
    name: z.string().optional(),
    display_name: z.string(),
    address: z.object({ country: z.string().optional(), country_code: z.string().optional(), state: z.string().optional() }).optional(),
  }),
);

/**
 * Nominatim fallback. Usage policy: max 1 req/s, cache results, identify the app.
 * Browsers set the Referer automatically; we debounce 400 ms in the UI and cache for 7 days.
 */
export const nominatimGeocoder: GeocodingProvider = {
  id: 'nominatim',
  async search(query, lang, signal) {
    const q = query.trim();
    if (q.length < 2) return [];
    return cached(`nominatim2:${lang}:${q.toLowerCase()}`, 7 * 86_400_000, async () => {
      const params = new URLSearchParams({ q, format: 'jsonv2', addressdetails: '1', limit: '6', featureType: 'city', 'accept-language': lang });
      const json = await fetchJson(`https://nominatim.openstreetmap.org/search?${params}`, nominatimSchema, { signal, timeoutMs: 8000 });
      return json
        .filter((r) => r.address?.country_code)
        .map((r) => ({
          name: r.name || r.display_name.split(',')[0]!,
          country: r.address?.country ?? '',
          countryCode: r.address!.country_code!.toUpperCase(),
          region: r.address?.state,
          lat: Number(r.lat),
          lon: Number(r.lon),
        }));
    });
  },
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’'`ʼ-]/g, '');

/** Photon fuzzy-matches unknown scripts ("Краків" → "Канів"); treat results as relevant only if a name starts like the query. */
export function relevant(results: City[], query: string): City[] {
  const q = norm(query.trim()).slice(0, 4);
  return results.filter((c) => norm(c.name).startsWith(q) || norm(c.name).includes(norm(query.trim())));
}

const openMeteoSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number(),
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        feature_code: z.string().optional(),
        country_code: z.string().optional(),
        country: z.string().optional(),
        admin1: z.string().optional(),
        population: z.number().optional(),
      }),
    )
    .optional(),
});

/** Populated places only — drops countries ("Пар" → Парагвай), regions and city districts (PPLX). */
const isSettlement = (code?: string) => !!code && code.startsWith('PPL') && code !== 'PPLX' && code !== 'PPLH' && code !== 'PPLQ' && code !== 'PPLW';

/**
 * Open-Meteo geocoding (GeoNames). Real prefix search in any language incl. Ukrainian
 * ("Льв" → Львів, "Крак" → Краків), ~50 ms, free, no key, CORS `*`.
 * 2 characters match exact names only; fuzzy/prefix matching starts at 3.
 */
export const openMeteoGeocoder: GeocodingProvider & { searchRanked(q: string, lang: string, signal?: AbortSignal): Promise<Ranked[]> } = {
  id: 'open-meteo',
  async search(query, lang, signal) {
    return this.searchRanked(query, lang, signal);
  },
  async searchRanked(query, lang, signal) {
    const q = query.trim();
    if (q.length < 2) return [];
    const fetchLang = (l: string) =>
      cached(`om-geo:${l}:${q.toLowerCase()}`, 7 * 86_400_000, async () => {
        const params = new URLSearchParams({ name: q, count: '30', language: l, format: 'json' });
        const json = await fetchJson(`https://geocoding-api.open-meteo.com/v1/search?${params}`, openMeteoSchema, { signal, timeoutMs: 6000 });
        return (json.results ?? [])
          .filter((r) => isSettlement(r.feature_code) && r.country_code)
          .map((r) => ({
            id: r.id,
            name: r.name,
            country: r.country ?? r.country_code!,
            countryCode: r.country_code!.toUpperCase(),
            region: r.admin1,
            lat: r.latitude,
            lon: r.longitude,
            population: r.population,
          }));
      });
    // Latin query in a non-English UI ("Barcelona" while the UI is Ukrainian): names come back as
    // "Барселона", so also search in English and match on either name; display stays localized.
    const latin = lang !== 'en' && /[a-z]/i.test(q);
    const [local, en] = await Promise.all([fetchLang(lang), latin ? fetchLang('en').catch(() => []) : Promise.resolve([])]);
    const byId = new Map<number, Ranked>(local.map((c) => [c.id, { ...c, alt: [] }]));
    for (const c of en) {
      const hit = byId.get(c.id);
      if (hit) hit.alt!.push(c.name);
      else byId.set(c.id, { ...c, alt: [] });
    }
    return [...byId.values()];
  },
};

type Ranked = City & { population?: number; bonus?: number; alt?: string[] };

/**
 * Score = name match + city size, so "Бер" shows Берлін before the village Бер, while a typed full
 * name still wins. Duplicates (same place from two providers) are merged.
 */
export function rankCities(list: Ranked[], query: string, limit = 8): City[] {
  const q = norm(query.trim());
  const score = (c: Ranked) => {
    // For 2–3 letter queries an exact hit is usually a hamlet, not what the user is typing towards.
    const match = Math.max(
      ...[c.name, ...(c.alt ?? [])].map((name) => {
        const n = norm(name);
        return n === q ? (q.length >= 4 ? 4 : 2) : n.startsWith(q) ? 2 : 0;
      }),
    );
    return match + Math.log10((c.population ?? 0) + 10) + (c.bonus ?? 0);
  };
  const sorted = [...list].sort((a, b) => score(b) - score(a) || (b.population ?? 0) - (a.population ?? 0));
  const out: City[] = [];
  for (const c of sorted) {
    if (out.some((o) => o.countryCode === c.countryCode && Math.abs(o.lat - c.lat) < 0.15 && Math.abs(o.lon - c.lon) < 0.15)) continue;
    out.push({ name: c.name, country: c.country, countryCode: c.countryCode, region: c.region, lat: c.lat, lon: c.lon });
    if (out.length >= limit) break;
  }
  return out;
}

/**
 * City autocomplete. Open-Meteo is the primary source (fast real prefix search). Nominatim is
 * asked only when Open-Meteo has no sizeable city matching a longer query (endonyms like
 * "Wien", alternative spellings) or fails. Photon is no longer on the hot path: when it is
 * overloaded every keystroke waited for its 8 s timeout.
 */
export async function searchCities(query: string, lang: string, signal?: AbortSignal): Promise<City[]> {
  const q = query.trim();
  let om: Ranked[] = [];
  let omError: unknown;
  try {
    om = await openMeteoGeocoder.searchRanked(q, lang, signal);
  } catch (e) {
    if (signal?.aborted) throw e;
    omError = e;
  }
  // A sizeable city whose name starts with the query means Open-Meteo understood it. Otherwise
  // ("Wien" → only US hamlets named Wien) ask Nominatim, which knows endonyms and alt spellings.
  const nq = norm(q);
  const understood = om.some((c) => (c.population ?? 0) >= 50_000 && [c.name, ...(c.alt ?? [])].some((n) => norm(n).startsWith(nq)));
  if (om.length && (understood || q.length < 4)) return rankCities(om, q);

  let extra: Ranked[] = [];
  try {
    // A Nominatim hit whose name differs from the query is a translated endonym ("Wien" → Відень):
    // Open-Meteo cannot find those, so they go first. Same-name hits compete on equal terms.
    extra = (await nominatimGeocoder.search(q, lang, signal)).map((c) => ({ ...c, bonus: norm(c.name).startsWith(norm(q)) ? 0 : 7 }));
  } catch (e) {
    if (signal?.aborted) throw e;
    if (!om.length) {
      try {
        const ph = await photonGeocoder.search(q, lang, signal);
        extra = relevant(ph, q);
      } catch {
        if (omError) throw omError;
        throw e;
      }
    }
  }
  return rankCities([...extra, ...om], q);
}
