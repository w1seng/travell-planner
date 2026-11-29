import { useEffect } from 'react';
import { BedDouble, Building2, Check, ExternalLink, Globe, Home, Hotel, MapPin, Sparkles, Star } from 'lucide-react';
import { useI18n } from '@/i18n';
import { airbnb, booking } from '@/pricing';
import { usePlanSelection } from '@/store/app';
import { Badge, EmptyState, ErrorCard, LinkButton, Section, Skeleton, Tooltip, cx } from '@/components/ui';
import { EstimateTag, useMoney } from '@/features/plan/money';
import type { useStays } from '@/features/plan/queries';
import type { Stay, StayKind, TripInput } from '@/types';

const KIND_ICON: Record<StayKind, typeof Hotel> = { hotel: Hotel, hostel: BedDouble, guest_house: Home, apartment: Building2 };

export function StaysSection({ trip, q }: { trip: TripInput; q: ReturnType<typeof useStays> & { waiting?: boolean } }) {
  const { d, p, fmt } = useI18n();
  const { format } = useMoney();
  const { stayId, selectStay } = usePlanSelection();
  const best = q.data?.best;

  useEffect(() => {
    if (best?.best && !stayId) selectStay(best.best.id);
  }, [best, stayId, selectStay]);

  const why = (() => {
    const vs = best?.vs;
    if (!vs) return d.stays.why.balanced;
    const other = vs.other.name;
    const km = Math.abs(vs.distanceKm ?? 0).toFixed(1);
    if (vs.pricePct > 0 && (vs.distanceKm ?? 0) > 0.05) return fmt(d.stays.why.cheaperFar, { pct: vs.pricePct, km, other });
    if (vs.pricePct > 0) return fmt(d.stays.why.cheaper, { pct: vs.pricePct, other });
    if ((vs.distanceKm ?? 0) < 0) return fmt(d.stays.why.closer, { km, other });
    return d.stays.why.balanced;
  })();

  const card = (s: Stay) => {
    const Icon = KIND_ICON[s.kind];
    const isBest = s.id === best?.best.id && (q.data?.stays.length ?? 0) > 1;
    const selected = s.id === stayId;
    const generic = s.source === 'estimate';
    const name = generic ? fmt(d.stays.generic[s.kind], { n: s.stars ?? 3 }) : s.name;
    return (
      <article
        key={s.id}
        data-testid="stay-card"
        className={cx('card flex flex-col gap-4 p-5 transition hover:shadow-lift', isBest && 'border-mint-300 ring-1 ring-mint-300/60 dark:border-mint-500/40 dark:ring-mint-500/30')}
      >
        <div className="flex items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-ink/5">
            <Icon size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge>{d.stays.kinds[s.kind]}</Badge>
              {s.stars && (
                <span className="inline-flex items-center gap-0.5 text-xs font-medium text-amber-500" aria-label={`${s.stars}★`}>
                  {Array.from({ length: Math.round(s.stars) }, (_, i) => (
                    <Star key={i} size={11} fill="currentColor" aria-hidden />
                  ))}
                </span>
              )}
              {isBest && (
                <Tooltip content={why}>
                  <Badge tone="mint">
                    <Sparkles size={12} /> {d.stays.best}
                  </Badge>
                </Tooltip>
              )}
            </div>
            <h3 className="mt-1.5 line-clamp-2 text-base font-semibold leading-snug tracking-tight">{name}</h3>
            <p className="mt-1 flex items-center gap-1 text-xs text-muted">
              <MapPin size={12} aria-hidden /> {fmt(d.stays.fromSights, { km: s.distanceKm.toFixed(1) })} ·{' '}
              {p(s.kind === 'hostel' ? d.stays.beds : d.stays.rooms, s.rooms)}
            </p>
          </div>
        </div>
        <div className="mt-auto flex items-end justify-between gap-3">
          <div>
            <div className="text-xl font-semibold tabular-nums tracking-tight">{format(s.pricePerNightEur)}</div>
            <p className="text-xs text-muted">
              {d.price.perNight} · {d.price.total} {format(s.totalEur)}
            </p>
            <div className="mt-1.5">
              <EstimateTag />
            </div>
          </div>
          <button
            onClick={() => selectStay(s.id)}
            aria-pressed={selected}
            className={cx(
              'no-print inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium transition',
              selected ? 'bg-brand-600 text-white dark:bg-brand-500' : 'text-muted hover:bg-ink/5 hover:text-ink',
            )}
          >
            {selected && <Check size={12} />} {selected ? d.transport.selected : d.transport.choose}
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5 border-t border-line/70 pt-3">
          <LinkButton href={generic ? booking(trip) : booking(trip, s.name)}>
            Booking.com <ExternalLink size={11} />
          </LinkButton>
          {generic && (
            <LinkButton href={airbnb(trip)}>
              Airbnb <ExternalLink size={11} />
            </LinkButton>
          )}
          {s.website && (
            <LinkButton href={s.website}>
              <Globe size={11} /> {d.stays.website}
            </LinkButton>
          )}
        </div>
      </article>
    );
  };

  return (
    <Section
      id="stays"
      icon={<BedDouble size={20} />}
      title={d.plan.sections.stays}
      aside={
        <div className="flex gap-1.5">
          <LinkButton href={booking(trip)}>
            Booking.com <ExternalLink size={11} />
          </LinkButton>
          <LinkButton href={airbnb(trip)}>
            Airbnb <ExternalLink size={11} />
          </LinkButton>
        </div>
      }
    >
      {q.isPending || q.waiting ? (
        <div className="grid gap-3 sm:grid-cols-2" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="card space-y-3 p-5">
              <div className="flex gap-3">
                <Skeleton className="h-11 w-11" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-5 w-40" />
                </div>
              </div>
              <Skeleton className="h-8 w-28" />
            </div>
          ))}
        </div>
      ) : q.isError ? (
        <ErrorCard title={d.stays.empty} detail={(q.error as Error).message} onRetry={() => q.refetch()} retryLabel={d.errors.retry} />
      ) : !q.data.stays.length ? (
        <EmptyState icon={<BedDouble size={22} />} title={d.stays.empty} />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">{q.data.stays.map(card)}</div>
          <p className="mt-3 text-xs text-muted">{d.stays.source[q.data.source as keyof typeof d.stays.source] ?? d.stays.source.overpass}</p>
        </>
      )}
    </Section>
  );
}
