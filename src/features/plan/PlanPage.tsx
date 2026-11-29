import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, CalendarClock, Check, PartyPopper, Pencil, Printer, Share2, Users } from 'lucide-react';
import { useI18n } from '@/i18n';
import { usePlanSelection } from '@/store/app';
import { daysBetween, todayISO } from '@/lib/dates';
import { dateLabel } from '@/lib/format';
import { computeBudget } from '@/pricing';
import { goHome } from '@/app/router';
import { Badge, Button, ErrorBoundary, ErrorCard } from '@/components/ui';
import { TransportSection } from '@/features/transport/TransportSection';
import { StaysSection } from '@/features/lodging/StaysSection';
import { WeatherSection } from '@/features/weather/WeatherSection';
import { PlacesSection } from '@/features/places/PlacesSection';
import { ExtrasSection } from '@/features/extras/Extras';
import { BudgetSheet, BudgetSidebar } from '@/features/budget/BudgetPanel';
import { SearchForm } from '@/features/search/SearchForm';
import type { TripInput } from '@/types';
import { useHolidays, usePlaces, useStays, useTransport, useWeather } from './queries';

function Guard({ children }: { children: ReactNode }) {
  const { d } = useI18n();
  return <ErrorBoundary fallback={(reset) => <ErrorCard title={d.errors.title} onRetry={reset} retryLabel={d.errors.retry} />}>{children}</ErrorBoundary>;
}

function ShareButton() {
  const { d } = useI18n();
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ url, title: document.title });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      /* user cancelled */
    }
  };
  return (
    <Button size="sm" onClick={share} aria-live="polite">
      {copied ? <Check size={15} className="text-mint-600" /> : <Share2 size={15} />} {copied ? d.plan.copied : d.plan.share}
    </Button>
  );
}

export function PlanPage({ trip }: { trip: TripInput }) {
  const { d, p, locale, fmt } = useI18n();
  const [editing, setEditing] = useState(false);
  const reset = usePlanSelection((s) => s.reset);
  const { transportId, stayId } = usePlanSelection();

  // PlanPage is keyed by the query string, so this runs once per trip.
  useEffect(() => reset(), [reset]);

  const transport = useTransport(trip);
  const weather = useWeather(trip);
  const places = usePlaces(trip, locale);
  const stays = useStays(trip, places.data, !places.isPending);
  const holidays = useHolidays(trip);

  const nights = daysBetween(trip.depart, trip.ret);
  const days = nights + 1;
  const until = daysBetween(todayISO(), trip.depart);

  const budget = useMemo(() => {
    if (transport.isPending && stays.isPending) return undefined;
    const t = transport.data?.options.find((o) => o.id === transportId) ?? transport.data?.best?.best;
    const s = stays.data?.stays.find((o) => o.id === stayId) ?? stays.data?.best?.best;
    return computeBudget({ transport: t, stay: s, days, people: trip.people, tier: trip.tier, countryCode: trip.to.countryCode });
  }, [transport.data, transport.isPending, stays.data, stays.isPending, transportId, stayId, days, trip]);

  const tierLabel = { economy: d.form.economy, optimum: d.form.optimum, comfort: d.form.comfort }[trip.tier];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      {/* Trip header */}
      <motion.header initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-8">
        <button onClick={goHome} className="no-print mb-5 inline-flex items-center gap-1.5 rounded-lg text-sm text-muted hover:text-ink">
          <ArrowLeft size={15} /> {d.nav.newSearch}
        </button>
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <p className="mb-2 text-sm font-medium text-muted">
              {trip.to.country}
            </p>
            <h1 className="text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.03em] sm:text-6xl">
              {trip.from.name} <span className="text-muted/60">→</span> {trip.to.name}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              <Badge>
                <CalendarClock size={13} /> {dateLabel(trip.depart, locale)} – {dateLabel(trip.ret, locale, { day: 'numeric', month: 'short', year: 'numeric' })} ·{' '}
                {p(d.plan.nights, nights)}
              </Badge>
              <Badge>
                <Users size={13} /> {p(d.plan.people, trip.people)}
              </Badge>
              <Badge tone="brand">{tierLabel}</Badge>
              <Badge tone="mint" className="font-semibold">
                {until <= 0 ? d.plan.countdown.today : fmt(d.plan.countdown.future, { n: p(d.plan.countdown.days, until) })}
              </Badge>
            </div>
          </div>
          <div className="no-print flex shrink-0 gap-2">
            <Button size="sm" onClick={() => setEditing((e) => !e)} aria-expanded={editing}>
              <Pencil size={15} />
              <span className="sr-only sm:not-sr-only">{d.nav.newSearch}</span>
            </Button>
            <ShareButton />
            <Button size="sm" onClick={() => window.print()}>
              <Printer size={15} /> <span className="sr-only sm:not-sr-only">{d.plan.print}</span>
            </Button>
          </div>
        </div>
        {editing && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="no-print mt-6">
            <SearchForm initial={trip} />
          </motion.div>
        )}
      </motion.header>

      {holidays.data && holidays.data.length > 0 && (
        <div role="status" className="mb-8 flex gap-3 rounded-3xl border border-amber-200 bg-amber-50 p-4 text-amber-900 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-100">
          <PartyPopper size={20} className="mt-0.5 shrink-0" />
          <div className="text-sm">
            <p className="font-semibold">{d.extras.holidays}</p>
            <ul className="mt-1 space-y-0.5">
              {holidays.data.map((h) => (
                <li key={h.date + h.name}>
                  <span className="font-medium">{dateLabel(h.date, locale)}</span> · {h.localName}
                  {h.localName !== h.name && <span className="opacity-70"> ({h.name})</span>}
                </li>
              ))}
            </ul>
            <p className="mt-1 opacity-80">{d.extras.holidayWarn}</p>
          </div>
        </div>
      )}

      <div className="print-full grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-14">
          <Guard>
            <TransportSection trip={trip} />
          </Guard>
          <Guard>
            <StaysSection trip={trip} q={stays} />
          </Guard>
          <Guard>
            <WeatherSection q={weather} />
          </Guard>
          <Guard>
            <PlacesSection trip={trip} q={places} stays={stays.data?.stays ?? []} />
          </Guard>
          <Guard>
            <ExtrasSection trip={trip} weather={weather.data} />
          </Guard>
        </div>
        <div>
          <Guard>
            <BudgetSidebar budget={budget} people={trip.people} countryCode={trip.to.countryCode} />
          </Guard>
        </div>
      </div>
      <BudgetSheet budget={budget} people={trip.people} countryCode={trip.to.countryCode} />
    </div>
  );
}
