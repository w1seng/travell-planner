import { z } from 'zod';
import { fetchJson } from '@/lib/http';
import type { Place } from '@/types';
import type { PoiProvider } from './types';

/* ------------------------------------------------------------------------------------------
 * Wikipedia. Raw geosearch returns streets, stations and historical provinces, so we:
 *   1. query the English wiki around the centre (best descriptions for filtering),
 *   2. drop non-sights by description/title patterns and require a photo,
 *   3. rank by article length (a decent proxy for notability),
 *   4. fetch 2–3 sentence intros from the user's language wiki (via langlinks). Sights with
 *      such an article come first; the rest get Wikidata labels in that language and no
 *      intro, so a card never mixes languages.
 * ---------------------------------------------------------------------------------------- */

const geoSchema = z.object({
  query: z
    .object({
      pages: z.array(
        z.object({
          pageid: z.number(),
          title: z.string(),
          description: z.string().optional(),
          length: z.number().optional(),
          thumbnail: z.object({ source: z.string() }).optional(),
          coordinates: z.array(z.object({ lat: z.number(), lon: z.number() })).optional(),
          langlinks: z.array(z.object({ lang: z.string(), title: z.string() })).optional(),
          pageprops: z.object({ wikibase_item: z.string().optional() }).optional(),
        }),
      ),
    })
    .optional(),
});

const extractSchema = z.object({
  query: z
    .object({
      pages: z.array(
        z.object({
          title: z.string(),
          extract: z.string().optional(),
          description: z.string().optional(),
          missing: z.boolean().optional(),
        }),
      ),
      normalized: z.array(z.object({ from: z.string(), to: z.string() })).optional(),
      redirects: z.array(z.object({ from: z.string(), to: z.string() })).optional(),
    })
    .optional(),
});

const wikidataSchema = z.object({
  entities: z.record(
    z.string(),
    z.object({
      labels: z.record(z.string(), z.object({ value: z.string() })).optional(),
      descriptions: z.record(z.string(), z.object({ value: z.string() })).optional(),
    }),
  ),
});

/** Wikidata labels/descriptions in one language — used when a sight has no article in that language. */
export async function wikidataLabels(ids: string[], lang: string, signal?: AbortSignal): Promise<Map<string, { label?: string; description?: string }>> {
  const out = new Map<string, { label?: string; description?: string }>();
  if (!ids.length) return out;
  try {
    const json = await fetchJson(
      `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=labels|descriptions&languages=${lang}&ids=${ids.slice(0, 50).join('|')}`,
      wikidataSchema,
      { signal, timeoutMs: 8000 },
    );
    for (const [id, e] of Object.entries(json.entities)) out.set(id, { label: e.labels?.[lang]?.value, description: e.descriptions?.[lang]?.value });
  } catch {
    // Not fatal: such cards then show the original title without a description.
  }
  return out;
}

const JUNK_DESC =
  /\b(city|town|village|capital|municipality|province|voivodeship|county|oblast|district|borough|neighbourhood|suburb|region|state|republic|commonwealth|duchy|kingdom|empire|government|battle|siege|war|uprising|massacre|station|railway|airport|street|road|avenue|highway|school|faculty|university|academy|college|institute|hospital|company|bank|office|hotel|restaurant|tram|bus|metro|line|diocese|archdiocese|organization|club|team|party|newspaper|election|event|treaty|shooting|attack|bombing|fire|disaster|accident|crash|murder|incident|protest|riot|explosion|crime|terror|pogrom|flood)\b/i;
const SIGHT_DESC =
  /\b(museum|castle|palace|cathedral|church|basilica|abbey|monastery|synagogue|mosque|temple|square|park|garden|bridge|tower|gate|monument|memorial|statue|fountain|market|hall|theatre|opera|gallery|old town|fortress|citadel|ruins|cemetery|zoo|landmark|building|chapel|hill|lake|beach|island|mound|library)\b/i;

export function isSight(title: string, description: string | undefined, cityName: string): boolean {
  if (title.toLowerCase() === cityName.toLowerCase()) return false;
  if (/\(\d{3,4}(–\d{2,4})?\)/.test(title)) return false; // "(1655)" — events
  if (/^\d{3,4}\s/.test(title)) return false; // "2026 Kraków shooting" — events
  if (!description) return /\b(museum|castle|palace|cathedral|church|square|park|tower|gate)\b/i.test(title);
  if (SIGHT_DESC.test(description)) return !/\b(station|school|university|faculty)\b/i.test(description);
  return !JUNK_DESC.test(description);
}

/** Skip logos, maps and diagrams — we want real photos on the cards. */
export function isPhoto(url: string): boolean {
  return !/\.svg|logo|[_ -]map[_. -]|coat_of_arms|herb_|flag_of|diagram/i.test(decodeURIComponent(url));
}

const WIKI = (lang: string) => `https://${lang}.wikipedia.org/w/api.php`;
const base = 'format=json&formatversion=2&origin=*';

export const wikipedia: PoiProvider & { nearbyFor: (c: { lat: number; lon: number }, lang: string, cityName: string, signal?: AbortSignal) => Promise<Place[]> } = {
  id: 'wikipedia',
  nearby(c, lang, signal) {
    return this.nearbyFor(c, lang, '', signal);
  },
  async nearbyFor(c, lang, cityName, signal) {
    const geo = await fetchJson(
      `${WIKI('en')}?action=query&${base}&generator=geosearch&ggscoord=${c.lat}|${c.lon}&ggsradius=7000&ggslimit=50` +
        `&prop=pageimages|description|coordinates|info|langlinks|pageprops&ppprop=wikibase_item&piprop=thumbnail&pithumbsize=800&pilimit=50&colimit=50&lllang=${lang}&lllimit=500`,
      geoSchema,
      { signal },
    );
    const candidates = (geo.query?.pages ?? [])
      .filter((p) => p.thumbnail && isPhoto(p.thumbnail.source) && p.coordinates?.[0] && isSight(p.title, p.description, cityName))
      .sort((a, b) => (b.length ?? 0) - (a.length ?? 0))
      .slice(0, 16);
    if (!candidates.length) return [];

    // Intros in the user's language where available.
    const localTitle = (p: (typeof candidates)[number]) => (lang === 'en' ? p.title : p.langlinks?.find((l) => l.lang === lang)?.title);
    const localEx = await extracts(lang, candidates.map(localTitle).filter((t): t is string => !!t), signal);
    const hasLocal = (p: (typeof candidates)[number]) => {
      const lt = localTitle(p);
      return !!lt && !!localEx.get(lt)?.extract;
    };

    // One language per page: sights with an article in the user's language come first; others
    // only fill the list up to 6 and never show English text in a non-English UI.
    const withLocal = candidates.filter(hasLocal);
    const pages = [...withLocal, ...candidates.filter((p) => !hasLocal(p)).slice(0, Math.max(0, 6 - withLocal.length))].slice(0, 10);
    const foreign = pages.filter((p) => !hasLocal(p));
    const labels = await wikidataLabels(
      foreign.map((p) => p.pageprops?.wikibase_item).filter((id): id is string => !!id),
      lang,
      signal,
    );

    return pages.map((p) => {
      const base = { id: `wp-${p.pageid}`, image: p.thumbnail?.source, lat: p.coordinates![0]!.lat, lon: p.coordinates![0]!.lon, source: 'wikipedia' as const };
      if (hasLocal(p)) {
        const title = localTitle(p)!;
        const ex = localEx.get(title)!;
        return {
          ...base,
          title,
          description: ex.description,
          extract: trimSentences(ex.extract ?? '', 3),
          url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`,
        };
      }
      const wd = labels.get(p.pageprops?.wikibase_item ?? '');
      return {
        ...base,
        title: wd?.label ?? p.title,
        description: wd?.description,
        extract: '',
        url: `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`,
      };
    });
  },
};

type Ex = { extract?: string; description?: string };

async function extracts(lang: string, titles: string[], signal?: AbortSignal): Promise<Map<string, Ex>> {
  const out = new Map<string, Ex>();
  if (!titles.length) return out;
  try {
    const json = await fetchJson(
      `${WIKI(lang)}?action=query&${base}&prop=extracts|description&exintro=1&explaintext=1&exsentences=3&exlimit=20&redirects=1&titles=${encodeURIComponent(titles.join('|'))}`,
      extractSchema,
      { signal },
    );
    const byTitle = new Map<string, Ex>();
    for (const p of json.query?.pages ?? []) if (!p.missing) byTitle.set(p.title, { extract: p.extract, description: p.description });
    // Map results back to the titles we asked for (the API normalizes and follows redirects).
    const step = (t: string, list?: { from: string; to: string }[]) => list?.find((x) => x.from === t)?.to ?? t;
    for (const t of titles) {
      const hit = byTitle.get(step(step(t, json.query?.normalized), json.query?.redirects));
      if (hit) out.set(t, hit);
    }
  } catch {
    // Missing intros are not fatal — cards still show title, photo and link.
  }
  return out;
}

/** Keep at most n sentences and strip parenthetical pronunciations. */
export function trimSentences(text: string, n: number): string {
  const clean = text
    // Broken-template noise leaking into intros: "Шаблон:Визначна пам'ятка: невідомі параметри: …".
    .replace(/(^|\n)\s*(Шаблон|Template|Модуль|Module):[^\n]*/g, '')
    .replace(/\s*\([^()]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const parts = clean.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [clean];
  return parts.slice(0, n).join('').trim();
}

/* ------------------------------------------------------------------------------------------
 * OpenTripMap — optional, used only when VITE_OPENTRIPMAP_KEY is set.
 * ---------------------------------------------------------------------------------------- */

const otmSchema = z.array(
  z.object({
    xid: z.string(),
    name: z.string(),
    rate: z.number().optional(),
    wikidata: z.string().optional(),
    point: z.object({ lat: z.number(), lon: z.number() }),
  }),
);

export const openTripMap: PoiProvider = {
  id: 'opentripmap',
  async nearby(c, lang, signal) {
    const key = import.meta.env.VITE_OPENTRIPMAP_KEY as string | undefined;
    if (!key) return [];
    const l = lang === 'uk' ? 'en' : lang;
    const json = await fetchJson(
      `https://api.opentripmap.com/0.1/${l}/places/radius?radius=5000&lon=${c.lon}&lat=${c.lat}&rate=3h&format=json&limit=15&apikey=${key}`,
      otmSchema,
      { signal },
    );
    // OpenTripMap has no Ukrainian; take names from Wikidata and drop places without one.
    const labels = l !== lang ? await wikidataLabels(json.map((p) => p.wikidata).filter((id): id is string => !!id), lang, signal) : undefined;
    return json
      .map((p) => ({ ...p, name: labels ? labels.get(p.wikidata ?? '')?.label ?? '' : p.name }))
      .filter((p) => p.name)
      .map((p) => ({
        id: `otm-${p.xid}`,
        title: p.name,
        extract: '',
        lat: p.point.lat,
        lon: p.point.lon,
        url: `https://opentripmap.com/${l}/card/${p.xid}`,
        source: 'opentripmap' as const,
      }));
  },
};
