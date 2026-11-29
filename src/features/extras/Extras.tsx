import { useMemo, useState } from 'react';
import { ArrowDownUp, Check, Clock, Coins, Languages, Luggage, Phone, Plug, Siren, Sparkles, HandCoins, Coffee, TrainFront, UtensilsCrossed, Beer, GlassWater } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useApp, tripKey } from '@/store/app';
import { countryInfo } from '@/data/countries';
import { PHRASES, PHRASE_KEYS } from '@/data/phrases';
import { whatTenEuroBuys } from '@/pricing';
import { money, num } from '@/lib/format';
import { daysBetween } from '@/lib/dates';
import { Section, Skeleton, cx } from '@/components/ui';
import { useMoney } from '@/features/plan/money';
import { CURRENCIES } from '@/app/Header';
import type { TripInput, WeatherResult } from '@/types';
import { buildPackingList } from './packing';

function Card({ icon, title, children, className, hint }: { icon: React.ReactNode; title: string; children: React.ReactNode; className?: string; hint?: string }) {
  return (
    <div className={cx('card p-5', className)}>
      <h3 className="flex items-center gap-2 text-base font-semibold tracking-tight">
        <span className="text-brand-600 dark:text-brand-300">{icon}</span> {title}
      </h3>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      <div className="mt-4">{children}</div>
    </div>
  );
}

function Packing({ trip, weather }: { trip: TripInput; weather?: WeatherResult }) {
  const { d, fmt } = useI18n();
  const { packed, togglePacked } = useApp();
  const info = countryInfo(trip.to.countryCode);
  const home = countryInfo(trip.from.countryCode).plugs;
  const items = useMemo(
    () => buildPackingList({ days: weather?.days ?? [], tripDays: daysBetween(trip.depart, trip.ret) + 1, plugs: info.plugs, homePlugs: home, localCurrency: info.currency }),
    [weather, trip, info, home],
  );
  const key = tripKey(trip);
  const done = items.filter((i) => packed[`${key}:${i.id}`]).length;
  return (
    <Card icon={<Luggage size={18} />} title={d.extras.packing} hint={d.extras.packingHint} className="md:row-span-2">
      <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-ink/5" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={done}>
        <div className="h-full rounded-full bg-mint-500 transition-all" style={{ width: `${(done / Math.max(1, items.length)) * 100}%` }} />
      </div>
      <ul className="space-y-1">
        {items.map((it) => {
          const k = `${key}:${it.id}`;
          const on = !!packed[k];
          return (
            <li key={it.id}>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl px-2 py-1.5 text-sm transition hover:bg-ink/[0.04]">
                <input type="checkbox" checked={on} onChange={() => togglePacked(k)} className="peer sr-only" />
                <span
                  className={cx(
                    'grid h-5 w-5 shrink-0 place-items-center rounded-md border transition peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500',
                    on ? 'border-mint-500 bg-mint-500 text-white' : 'border-line bg-surface',
                  )}
                  aria-hidden
                >
                  {on && <Check size={13} strokeWidth={3} />}
                </span>
                <span className={cx('flex-1', on && 'text-muted line-through')}>{fmt(d.packing[it.id], it.vars)}</span>
                {it.reason && it.reason !== 'base' && <Sparkles size={12} className="text-brand-400" aria-hidden />}
              </label>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

const ITEM_ICON = { coffee: Coffee, metro: TrainFront, lunch: UtensilsCrossed, beer: Beer, water: GlassWater };

function Converter({ trip }: { trip: TripInput }) {
  const { d, locale } = useI18n();
  const { rates, currency } = useMoney();
  const local = countryInfo(trip.to.countryCode).currency;
  const [amount, setAmount] = useState('100');
  const [dir, setDir] = useState<'toLocal' | 'toHome'>('toLocal');
  const from = dir === 'toLocal' ? currency : local;
  const to = dir === 'toLocal' ? local : currency;
  const n = Number(amount.replace(',', '.')) || 0;
  const rFrom = rates?.[from];
  const rTo = rates?.[to];
  const result = rFrom && rTo ? (n / rFrom) * rTo : undefined;
  const ten = whatTenEuroBuys(trip.to.countryCode);

  return (
    <Card icon={<Coins size={18} />} title={d.extras.converter}>
      {!rates ? (
        <Skeleton className="h-24" />
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor="conv-amount">
              {from}
            </label>
            <input
              id="conv-amount"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))}
              className="field h-12 flex-1 text-lg font-semibold tabular-nums"
            />
            <span className="w-12 text-sm font-semibold text-muted">{from}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setDir((x) => (x === 'toLocal' ? 'toHome' : 'toLocal'))}
              className="grid h-9 w-9 place-items-center rounded-xl border border-line text-muted transition hover:rotate-180 hover:text-ink"
              aria-label="Swap"
            >
              <ArrowDownUp size={15} />
            </button>
            <output className="flex-1 text-2xl font-semibold tabular-nums tracking-tight" aria-live="polite">
              {result !== undefined ? money(result, to, locale) : '—'}
            </output>
          </div>
          {!CURRENCIES.includes(local) && <p className="text-xs text-muted">1 EUR = {num(rates[local] ?? 0, locale, 2)} {local}</p>}
        </div>
      )}
      <div className="mt-5 border-t border-line/70 pt-4">
        <p className="label">{d.extras.tenEuro}</p>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {ten.map((x) => {
            const Icon = ITEM_ICON[x.key];
            return (
              <li key={x.key} className="rounded-2xl bg-ink/[0.04] px-3 py-2.5">
                <Icon size={16} className="text-muted" aria-hidden />
                <p className="mt-1 text-lg font-semibold tabular-nums">×{num(x.count, locale, 1)}</p>
                <p className="text-xs text-muted">{d.extras.items[x.key]}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}

function Facts({ trip, weather }: { trip: TripInput; weather?: WeatherResult }) {
  const { d, locale } = useI18n();
  const info = countryInfo(trip.to.countryCode);
  const myOffset = -new Date().getTimezoneOffset() * 60;
  const diffH = weather ? (weather.utcOffsetSec - myOffset) / 3600 : undefined;
  const diff =
    diffH === undefined ? '—' : diffH === 0 ? d.extras.timeSame : `${diffH > 0 ? '+' : '−'}${num(Math.abs(diffH), locale, 1)} ${locale === 'uk' ? 'год' : 'h'}`;
  const rows: [React.ReactNode, string, string][] = [
    [<Clock size={15} />, d.extras.timeDiff, weather ? `${diff} · ${weather.timezone}` : diff],
    [<Plug size={15} />, d.extras.plugs, `${info.plugs} · 230 V`],
    [<Siren size={15} />, d.extras.emergency, info.emergency],
    [<HandCoins size={15} />, d.extras.tips, info.tip[locale]],
    [<Phone size={15} />, d.extras.calling, info.callingCode],
    [<Coins size={15} />, d.extras.currency, info.currency],
  ];
  if (['US', 'CA', 'JP'].includes(trip.to.countryCode)) rows[1]![2] = `${info.plugs} · ${trip.to.countryCode === 'JP' ? '100' : '120'} V`;
  return (
    <Card icon={<Sparkles size={18} />} title={`${d.extras.facts} · ${trip.to.country}`} hint={info.known ? undefined : d.extras.unknownCountry}>
      <dl className="divide-y divide-line/70">
        {rows.map(([icon, k, v]) => (
          <div key={k} className="flex items-start justify-between gap-4 py-2.5 text-sm first:pt-0 last:pb-0">
            <dt className="flex shrink-0 items-center gap-2 text-muted">
              {icon} {k}
            </dt>
            <dd className="text-right font-medium">{v}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function Phrases({ trip }: { trip: TripInput }) {
  const { d, locale } = useI18n();
  const info = countryInfo(trip.to.countryCode);
  const set = PHRASES[info.lang] ?? PHRASES.en!;
  if (info.lang === locale && info.lang === 'uk') return null;
  return (
    <Card icon={<Languages size={18} />} title={`${d.extras.phrases} · ${set.name[locale]}`}>
      <ul className="divide-y divide-line/70">
        {set.list.map(([native, ukT, enT], i) => (
          <li key={i} className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
            <span className="shrink-0 text-xs text-muted">{d.extras.phraseNames[PHRASE_KEYS[i]!]}</span>
            <span className="min-w-0 text-right">
              <span className="block text-sm font-semibold" lang={info.lang}>
                {native}
              </span>
              <span className="block text-xs italic text-muted">[{locale === 'uk' ? ukT : enT}]</span>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function ExtrasSection({ trip, weather }: { trip: TripInput; weather?: WeatherResult }) {
  const { d } = useI18n();
  return (
    <Section id="extras" icon={<Sparkles size={20} />} title={d.plan.sections.extras}>
      <div className="grid gap-3 md:grid-cols-2">
        <Packing trip={trip} weather={weather} />
        <Converter trip={trip} />
        <Facts trip={trip} weather={weather} />
        <Phrases trip={trip} />
      </div>
    </Section>
  );
}
