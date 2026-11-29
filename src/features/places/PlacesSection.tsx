import { lazy, Suspense, useState } from 'react';
import { motion } from 'framer-motion';
import { ExternalLink, ImageOff, Landmark } from 'lucide-react';
import { useI18n } from '@/i18n';
import { EmptyState, ErrorCard, LinkButton, Section, Skeleton, cx } from '@/components/ui';
import type { usePlaces } from '@/features/plan/queries';
import type { Place, Stay, TripInput } from '@/types';

const PlacesMap = lazy(() => import('./PlacesMap'));

function PlaceCard({ p, n, active, onHover }: { p: Place; n: number; active: boolean; onHover: (id?: string) => void }) {
  const { d } = useI18n();
  const [broken, setBroken] = useState(false);
  return (
    <motion.article
      data-testid="place-card"
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.45, delay: (n % 2) * 0.06 }}
      onMouseEnter={() => onHover(p.id)}
      onMouseLeave={() => onHover(undefined)}
      className={cx('card group flex flex-col overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:shadow-lift', active && 'ring-2 ring-mint-400')}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-ink/5">
        {p.image && !broken ? (
          <img
            src={p.image}
            alt={p.title}
            loading="lazy"
            decoding="async"
            onError={() => setBroken(true)}
            className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="grid h-full place-items-center text-muted">
            <ImageOff size={24} />
          </div>
        )}
        <span className="absolute left-3 top-3 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-xs font-semibold text-zinc-900 shadow-soft backdrop-blur">{n}</span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="text-base font-semibold leading-snug tracking-tight">{p.title}</h3>
        {p.description && <p className="text-xs font-medium uppercase tracking-wide text-muted">{p.description}</p>}
        {p.extract && <p className="line-clamp-4 text-sm leading-relaxed text-muted">{p.extract}</p>}
        <div className="mt-auto pt-2">
          <LinkButton href={p.url}>
            {d.places.wiki} <ExternalLink size={11} />
          </LinkButton>
        </div>
      </div>
    </motion.article>
  );
}

export function PlacesSection({ trip, q, stays }: { trip: TripInput; q: ReturnType<typeof usePlaces>; stays: Stay[] }) {
  const { d, locale } = useI18n();
  const [active, setActive] = useState<string>();
  const places = q.data ?? [];
  const voyage = `https://${locale === 'uk' ? 'uk' : 'en'}.wikivoyage.org/wiki/${encodeURIComponent(trip.to.name)}`;

  return (
    <Section id="places" icon={<Landmark size={20} />} title={d.plan.sections.places}>
      {q.isPending ? (
        <div className="grid gap-3 sm:grid-cols-2" aria-busy="true">
          <Skeleton className="h-72 rounded-3xl sm:col-span-2" />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="card overflow-hidden">
              <Skeleton className="aspect-[16/10] rounded-none" />
              <div className="space-y-2 p-5">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
              </div>
            </div>
          ))}
        </div>
      ) : q.isError ? (
        <ErrorCard title={d.places.empty} onRetry={() => q.refetch()} retryLabel={d.errors.retry} />
      ) : !places.length ? (
        <EmptyState icon={<Landmark size={22} />} title={d.places.empty}>
          <LinkButton href={voyage}>
            {d.places.wikivoyage} <ExternalLink size={11} />
          </LinkButton>
        </EmptyState>
      ) : (
        <div className="space-y-3">
          <div className="card no-print h-72 overflow-hidden p-0 sm:h-96" aria-label={d.places.map}>
            <Suspense fallback={<Skeleton className="h-full w-full rounded-none" />}>
              <PlacesMap center={trip.to} places={places} stays={stays} activeId={active} onSelect={setActive} />
            </Suspense>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {places.map((p, i) => (
              <PlaceCard key={p.id} p={p} n={i + 1} active={p.id === active} onHover={setActive} />
            ))}
          </div>
          <p className="text-xs text-muted">{d.places.source}</p>
        </div>
      )}
    </Section>
  );
}
