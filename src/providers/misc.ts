import { z } from 'zod';
import { fetchJson, withFallback } from '@/lib/http';
import type { HolidaysProvider, RatesProvider } from './types';

/* Currency rates relative to EUR. Frankfurter (ECB) has no UAH, so we fall back to / merge
 * with open.er-api.com which covers ~160 currencies without a key. */

const frankfurterSchema = z.object({ base: z.string(), rates: z.record(z.string(), z.number()) });
const erSchema = z.object({ result: z.literal('success'), rates: z.record(z.string(), z.number()) });

export const frankfurter: RatesProvider = {
  id: 'frankfurter',
  async latest(signal) {
    const j = await fetchJson('https://api.frankfurter.dev/v1/latest?base=EUR', frankfurterSchema, { signal, timeoutMs: 8000 });
    return { EUR: 1, ...j.rates };
  },
};

export const erApi: RatesProvider = {
  id: 'open.er-api',
  async latest(signal) {
    const j = await fetchJson('https://open.er-api.com/v6/latest/EUR', erSchema, { signal, timeoutMs: 8000 });
    return { ...j.rates, EUR: 1 };
  },
};

/** ECB rates where available, other currencies from open.er-api. */
export async function getRates(signal?: AbortSignal): Promise<{ rates: Record<string, number>; source: string }> {
  const [ecb, er] = await Promise.allSettled([frankfurter.latest(signal), erApi.latest(signal)]);
  const a = ecb.status === 'fulfilled' ? ecb.value : undefined;
  const b = er.status === 'fulfilled' ? er.value : undefined;
  if (!a && !b) throw new Error('No currency rates available');
  return { rates: { ...b, ...a }, source: [a && 'ECB (Frankfurter)', b && 'open.er-api.com'].filter(Boolean).join(' + ') };
}

const nagerSchema = z.array(z.object({ date: z.string(), localName: z.string(), name: z.string(), global: z.boolean().optional() }));

export const nager: HolidaysProvider = {
  id: 'nager.date',
  async holidays(cc, years, signal) {
    const all = await Promise.all(
      years.map((y) =>
        withFallback([
          { name: 'nager', run: () => fetchJson(`https://date.nager.at/api/v3/PublicHolidays/${y}/${cc}`, nagerSchema, { signal, timeoutMs: 8000 }) },
          { name: 'none', run: async () => [] as z.infer<typeof nagerSchema> },
        ]).then((r) => r.data),
      ),
    );
    return all.flat().map(({ date, localName, name }) => ({ date, localName, name }));
  },
};
