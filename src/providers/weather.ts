import { z } from 'zod';
import { fetchJson } from '@/lib/http';
import { addDays, eachDay, todayISO } from '@/lib/dates';
import type { WeatherDay, WeatherResult } from '@/types';
import type { WeatherProvider } from './types';

const num = z.number().nullable();
const dailySchema = z.object({
  timezone: z.string(),
  utc_offset_seconds: z.number(),
  daily: z.object({
    time: z.array(z.string()),
    weather_code: z.array(num),
    temperature_2m_max: z.array(num),
    temperature_2m_min: z.array(num),
    precipitation_sum: z.array(num),
    precipitation_probability_max: z.array(num).optional(),
    sunrise: z.array(z.string().nullable()).optional(),
    sunset: z.array(z.string().nullable()).optional(),
    daylight_duration: z.array(num).optional(),
  }),
});

/**
 * Open-Meteo serves 16 forecast days counted from *its* (UTC) today. Right after local midnight
 * east of UTC (e.g. 00:00–02:00 in Kyiv) our today is one day ahead, so asking for 16 local days
 * overshoots and the whole request fails with 400. Use 15 to stay inside the window.
 */
const FORECAST_DAYS = 15;
const CLIMATE_YEARS = 3;
const VARS = 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,sunrise,sunset,daylight_duration';

type Daily = z.infer<typeof dailySchema>;

function rows(d: Daily, climate: boolean): WeatherDay[] {
  const x = d.daily;
  return x.time.map((date, i) => ({
    date,
    code: x.weather_code[i] ?? 0,
    tMax: x.temperature_2m_max[i] ?? 0,
    tMin: x.temperature_2m_min[i] ?? 0,
    precipMm: x.precipitation_sum[i] ?? 0,
    precipProb: x.precipitation_probability_max?.[i] ?? undefined,
    sunrise: x.sunrise?.[i] ?? undefined,
    sunset: x.sunset?.[i] ?? undefined,
    daylightSec: x.daylight_duration?.[i] ?? undefined,
    climate,
  }));
}

function mode(values: number[]): number {
  const counts = new Map<number, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0] ?? 0;
}

const shiftYear = (iso: string, years: number) => `${Number(iso.slice(0, 4)) - years}${iso.slice(4)}`;

/**
 * Open-Meteo. Days within the 16-day horizon come from the forecast API; days beyond it
 * are climate normals: the average of the same calendar days over the last 3 years from
 * the Archive API, flagged `climate: true` per day.
 */
export const openMeteo: WeatherProvider = {
  id: 'open-meteo',
  async daily(p, from, to, signal) {
    const today = todayISO();
    const horizon = addDays(today, FORECAST_DAYS - 1);
    const days = eachDay(from, to);
    const forecastDays = days.filter((d) => d >= today && d <= horizon);
    const ll = `latitude=${p.lat.toFixed(4)}&longitude=${p.lon.toFixed(4)}`;

    const out = new Map<string, WeatherDay>();
    let timezone = 'UTC';
    let utcOffsetSec = 0;

    if (forecastDays.length) {
      const url = `https://api.open-meteo.com/v1/forecast?${ll}&daily=${VARS},precipitation_probability_max&timezone=auto&start_date=${forecastDays[0]}&end_date=${forecastDays[forecastDays.length - 1]}`;
      try {
        const d = await fetchJson(url, dailySchema, { signal });
        timezone = d.timezone;
        utcOffsetSec = d.utc_offset_seconds;
        for (const r of rows(d, false)) out.set(r.date, r);
      } catch (e) {
        if (signal?.aborted) throw e;
        // Forecast down or date out of range: show climate normals for those days instead of an error.
        console.warn('Open-Meteo forecast failed, using climate normals', e);
      }
    }
    const climateDays = days.filter((d) => !out.has(d));

    if (climateDays.length) {
      const first = climateDays[0]!;
      const last = climateDays[climateDays.length - 1]!;
      // Same dates 1..3 years ago are always in the archive (it lags only a few days).
      const yearsBack = Array.from({ length: CLIMATE_YEARS }, (_, i) => i + 1);
      const results = await Promise.allSettled(
        yearsBack.map((y) =>
          fetchJson(
            `https://archive-api.open-meteo.com/v1/archive?${ll}&daily=${VARS}&timezone=auto&start_date=${shiftYear(first, y)}&end_date=${shiftYear(last, y)}`,
            dailySchema,
            { signal },
          ),
        ),
      );
      const ok = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
      if (!ok.length && !out.size) throw new Error('Open-Meteo archive unavailable');
      if (ok[0]) {
        timezone = ok[0].timezone;
        utcOffsetSec = ok[0].utc_offset_seconds;
      }
      const years = ok.map((d) => rows(d, true));
      climateDays.forEach((date, i) => {
        const samples = years.map((y) => y[i]).filter((x): x is WeatherDay => !!x);
        if (!samples.length) return;
        const avg = (f: (w: WeatherDay) => number) => Math.round((samples.reduce((s, w) => s + f(w), 0) / samples.length) * 10) / 10;
        const latest = samples[0]!;
        const fixYear = (t?: string) => (t ? date + t.slice(10) : undefined);
        out.set(date, {
          date,
          code: mode(samples.map((s) => s.code)),
          tMax: avg((s) => s.tMax),
          tMin: avg((s) => s.tMin),
          precipMm: avg((s) => s.precipMm),
          precipProb: Math.round((samples.filter((s) => s.precipMm >= 1).length / samples.length) * 100),
          sunrise: fixYear(latest.sunrise),
          sunset: fixYear(latest.sunset),
          daylightSec: latest.daylightSec,
          climate: true,
        });
      });
    }

    return { days: days.map((d) => out.get(d)).filter((x): x is WeatherDay => !!x), timezone, utcOffsetSec } satisfies WeatherResult;
  },
};
