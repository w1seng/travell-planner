import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Droplets, Info, Sun, Sunrise, Sunset, Camera } from 'lucide-react';
import { useI18n } from '@/i18n';
import { dateLabel, hhmm, weekday } from '@/lib/format';
import { ErrorCard, Section, Skeleton, Tooltip, cx } from '@/components/ui';
import type { useWeather } from '@/features/plan/queries';
import type { WeatherDay } from '@/types';

type Kind = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm';

/** WMO weather interpretation codes → simplified kind. */
export function wmoKind(code: number): Kind {
  if (code === 0) return 'clear';
  if (code <= 2) return 'partly';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  return 'cloudy';
}

const ICON: Record<Kind, typeof Sun> = {
  clear: Sun,
  partly: CloudSun,
  cloudy: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  snow: CloudSnow,
  storm: CloudLightning,
};
const TINT: Record<Kind, string> = {
  clear: 'text-amber-500',
  partly: 'text-amber-500',
  cloudy: 'text-muted',
  fog: 'text-muted',
  drizzle: 'text-sky-500',
  rain: 'text-sky-500',
  snow: 'text-sky-300',
  storm: 'text-violet-500',
};

function DayCard({ w }: { w: WeatherDay }) {
  const { d, locale } = useI18n();
  const kind = wmoKind(w.code);
  const Icon = ICON[kind];
  return (
    <li
      className={cx(
        'flex w-[116px] shrink-0 snap-start flex-col items-center gap-2 rounded-3xl border bg-surface px-3 py-4 text-center',
        w.climate ? 'border-dashed border-line' : 'border-line/70 shadow-soft',
      )}
    >
      <span className="text-xs font-medium uppercase tracking-wide text-muted">{weekday(w.date, locale)}</span>
      {w.climate && (
        <span className="-my-1 rounded-full bg-amber-50 px-1.5 text-[10px] font-medium text-amber-800 dark:bg-amber-400/15 dark:text-amber-200" title={d.weather.climateHint}>
          {d.weather.norm}
        </span>
      )}
      <span className="text-sm font-medium">{dateLabel(w.date, locale)}</span>
      <Icon size={30} strokeWidth={1.6} className={TINT[kind]} aria-label={d.weather.codes[kind]} />
      <span className="text-xs text-muted">{d.weather.codes[kind]}</span>
      <span className="text-lg font-semibold tabular-nums">
        {Math.round(w.tMax)}°<span className="ml-1 text-sm font-normal text-muted">{Math.round(w.tMin)}°</span>
      </span>
      <span className="flex flex-col items-center text-xs leading-tight">
        <span className="flex items-center gap-1 whitespace-nowrap text-sky-600 dark:text-sky-400">
          <Droplets size={12} aria-hidden />
          {w.precipMm.toFixed(w.precipMm < 10 ? 1 : 0)} {locale === 'uk' ? 'мм' : 'mm'}
        </span>
        {w.precipProb !== undefined && <span className="mt-0.5 text-muted">{w.precipProb}%</span>}
      </span>
    </li>
  );
}

function subtractHour(t: string): string {
  const [h, m] = t.split(':').map(Number);
  const total = (h ?? 0) * 60 + (m ?? 0) - 60;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export function Daylight({ day }: { day?: WeatherDay }) {
  const { d, fmt } = useI18n();
  if (!day?.sunrise || !day.sunset) return null;
  const sec = day.daylightSec ?? 0;
  const golden = subtractHour(hhmm(day.sunset));
  return (
    <div className="card grid grid-cols-2 gap-4 p-5 sm:grid-cols-4">
      <div>
        <p className="label">{d.extras.sunrise}</p>
        <p className="flex items-center gap-2 text-lg font-semibold tabular-nums">
          <Sunrise size={18} className="text-amber-500" /> {hhmm(day.sunrise)}
        </p>
      </div>
      <div>
        <p className="label">{d.extras.sunset}</p>
        <p className="flex items-center gap-2 text-lg font-semibold tabular-nums">
          <Sunset size={18} className="text-orange-500" /> {hhmm(day.sunset)}
        </p>
      </div>
      <div className="col-span-2">
        <p className="label">{d.extras.daylight}</p>
        <p className="text-sm font-medium">{fmt(d.extras.dayLength, { h: Math.floor(sec / 3600), m: Math.round((sec % 3600) / 60) })}</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
          <Camera size={14} className="text-brand-500" /> {fmt(d.extras.golden, { time: golden })}
        </p>
      </div>
    </div>
  );
}

export function WeatherSection({ q }: { q: ReturnType<typeof useWeather> }) {
  const { d } = useI18n();
  const days = q.data?.days ?? [];
  const anyClimate = days.some((x) => x.climate);
  const allClimate = days.length > 0 && days.every((x) => x.climate);

  return (
    <Section
      id="weather"
      icon={<CloudSun size={20} />}
      title={d.plan.sections.weather}
      aside={
        days.length > 0 && (
          <Tooltip content={anyClimate ? d.weather.climateHint : d.weather.forecast}>
            <span className={cx('chip', anyClimate ? 'bg-amber-50 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200' : 'bg-ink/5 text-muted')}>
              <Info size={12} /> {anyClimate ? (allClimate ? d.weather.climate : `${d.weather.forecast} + ${d.weather.climate.toLowerCase()}`) : d.weather.forecast}
            </span>
          </Tooltip>
        )
      }
    >
      {q.isPending ? (
        <div className="flex gap-3 overflow-hidden" aria-busy="true">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-[200px] w-[116px] shrink-0 rounded-3xl" />
          ))}
        </div>
      ) : q.isError || !days.length ? (
        <ErrorCard title={d.weather.empty} onRetry={() => q.refetch()} retryLabel={d.errors.retry} />
      ) : (
        <div className="space-y-3">
          <ul className="scrollbar-none -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0" aria-label={d.plan.sections.weather}>
            {days.map((w) => (
              <DayCard key={w.date} w={w} />
            ))}
          </ul>
          <Daylight day={days[0]} />
        </div>
      )}
    </Section>
  );
}
