import { useEffect } from 'react';
import { Bus, Car, Check, Clock, ExternalLink, Leaf, Plane, Repeat, Route, Sparkles, TrainFront } from 'lucide-react';
import { useI18n } from '@/i18n';
import { duration, num } from '@/lib/format';
import { transportLinks } from '@/pricing';
import { usePlanSelection } from '@/store/app';
import { Badge, EmptyState, ErrorCard, LinkButton, Section, Skeleton, Tooltip, cx } from '@/components/ui';
import { EstimateTag, useMoney } from '@/features/plan/money';
import { useTransport } from '@/features/plan/queries';
import type { TransportMode, TransportOption, TripInput } from '@/types';

export const MODE_ICON: Record<TransportMode, typeof Plane> = { flight: Plane, train: TrainFront, bus: Bus, car: Car };

function useWhy() {
  const { d, fmt, locale } = useI18n();
  return (vs: { other: TransportOption; pricePct: number; timeMin?: number } | undefined) => {
    if (!vs) return d.transport.why.balanced;
    const other = d.transport.modes[vs.other.mode];
    const t = vs.timeMin ?? 0;
    const time = duration(Math.abs(t), locale);
    if (vs.pricePct > 0 && t > 0) return fmt(d.transport.why.cheaperSlower, { pct: vs.pricePct, time, other });
    if (vs.pricePct > 0 && t <= 0) return fmt(d.transport.why.cheaperFaster, { pct: vs.pricePct, time, other });
    if (vs.pricePct <= 0 && t < 0) return fmt(d.transport.why.pricierFaster, { pct: Math.abs(vs.pricePct), time, other });
    return d.transport.why.balanced;
  };
}

function OptionCard({ o, trip, isBest, why, selected, onSelect }: { o: TransportOption; trip: TripInput; isBest: boolean; why: string; selected: boolean; onSelect: () => void }) {
  const { d, p, fmt, locale } = useI18n();
  const { format } = useMoney();
  const Icon = MODE_ICON[o.mode];
  const sourceLabel = o.source === 'transitous' ? d.transport.realSchedule : o.source === 'osrm' ? d.transport.realRoute : d.transport.estimated;

  return (
    <article
      data-testid={`transport-${o.mode}`}
      className={cx(
        'card group relative flex flex-col gap-4 p-5 transition hover:shadow-lift sm:flex-row sm:items-center',
        isBest && 'border-mint-300 ring-1 ring-mint-300/60 dark:border-mint-500/40 dark:ring-mint-500/30',
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-4">
        <div className={cx('grid h-12 w-12 shrink-0 place-items-center rounded-2xl', isBest ? 'bg-mint-50 text-mint-600 dark:bg-mint-500/15 dark:text-mint-300' : 'bg-ink/5 text-ink')}>
          <Icon size={22} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold tracking-tight">{d.transport.modes[o.mode]}</h3>
            {isBest && (
              <Tooltip content={why}>
                <Badge tone="mint">
                  <Sparkles size={12} /> {d.transport.best}
                </Badge>
              </Tooltip>
            )}
          </div>
          <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted">
            <div className="flex items-center gap-1.5">
              <dt className="sr-only">{d.transport.duration}</dt>
              <Clock size={14} aria-hidden />
              <dd className="font-medium text-ink">{duration(o.durationMin, locale)}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Repeat size={14} aria-hidden />
              <dd>{p(d.transport.transfers, o.transfers)}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Route size={14} aria-hidden />
              <dd>{fmt(d.transport.km, { n: num(o.distanceKm, locale) })}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Leaf size={14} aria-hidden />
              <dd>
                {num(o.co2Kg, locale)} {locale === 'uk' ? 'кг' : 'kg'} {d.transport.co2}
              </dd>
            </div>
          </dl>
          {o.route && <p className="mt-2 truncate text-xs text-muted" title={o.route}>{o.route}</p>}
          <p className="mt-2 text-[11px] uppercase tracking-wide text-muted/80">{sourceLabel}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-line/70 pt-4 sm:w-56 sm:items-end sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
        <div className="sm:text-right">
          <div className="flex items-center gap-2 sm:justify-end">
            <span className="text-2xl font-semibold tabular-nums tracking-tight">{format(o.pricePerPersonEur)}</span>
          </div>
          <p className="text-xs text-muted">
            {d.price.perPerson} · {d.price.roundTrip}
          </p>
          <div className="mt-1.5 flex items-center gap-2 sm:justify-end">
            <EstimateTag />
            <span className="text-xs text-muted">
              {d.price.total} {format(o.priceEur)}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 sm:justify-end">
          {transportLinks(trip, o.mode).map((l) => (
            <LinkButton key={l.label} href={l.href}>
              {l.label} <ExternalLink size={11} />
            </LinkButton>
          ))}
        </div>
        <button
          onClick={onSelect}
          aria-pressed={selected}
          className={cx(
            'no-print inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition',
            selected ? 'bg-brand-600 text-white dark:bg-brand-500' : 'text-muted hover:bg-ink/5 hover:text-ink',
          )}
        >
          {selected && <Check size={12} />} {selected ? d.transport.selected : d.transport.choose}
        </button>
      </div>
      <span className="sr-only">
        {d.price.check}: {transportLinks(trip, o.mode).map((l) => l.label).join(', ')}
      </span>
    </article>
  );
}

export function TransportSection({ trip }: { trip: TripInput }) {
  const { d } = useI18n();
  const q = useTransport(trip);
  const why = useWhy();
  const { transportId, selectTransport } = usePlanSelection();
  const best = q.data?.best?.best;

  useEffect(() => {
    if (best && !transportId) selectTransport(best.id);
  }, [best, transportId, selectTransport]);

  const ordered = q.data ? [...(q.data.best?.ranked.map((r) => r.item) ?? q.data.options)] : [];

  return (
    <Section id="transport" icon={<Route size={20} />} title={d.plan.sections.transport} aside={<span className="text-xs text-muted">{d.price.check} ↗</span>}>
      {q.isPending ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card flex items-center gap-4 p-5">
              <Skeleton className="h-12 w-12" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-4 w-64 max-w-full" />
              </div>
              <Skeleton className="hidden h-10 w-28 sm:block" />
            </div>
          ))}
        </div>
      ) : q.isError ? (
        <ErrorCard title={d.errors.partial} detail={(q.error as Error).message} onRetry={() => q.refetch()} retryLabel={d.errors.retry} />
      ) : !ordered.length ? (
        <EmptyState icon={<Route size={22} />} title={d.transport.empty} />
      ) : (
        <div className="space-y-3">
          {(q.data.noFlightReason === 'noAirports' || q.data.transitMissing) && (
            <div className="flex flex-col gap-1.5 rounded-2xl bg-ink/[0.04] px-4 py-3 text-sm text-muted">
              {q.data.noFlightReason === 'noAirports' && <p>✈︎ {d.transport.noFlight.noAirports}</p>}
              {q.data.transitMissing && <p>🚆 {d.transport.noTransit}</p>}
            </div>
          )}
          {ordered.map((o) => (
            <OptionCard
              key={o.id}
              o={o}
              trip={trip}
              isBest={o.id === best?.id && ordered.length > 1}
              why={why(q.data.best?.vs)}
              selected={transportId === o.id}
              onSelect={() => selectTransport(o.id)}
            />
          ))}
        </div>
      )}
    </Section>
  );
}
