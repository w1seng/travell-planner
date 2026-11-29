import { lazy, Suspense, useEffect, useState } from 'react';
import { useApp } from '@/store/app';
import { useI18n } from '@/i18n';
import { Home } from '@/features/search/Home';
import { Button, EmptyState, Skeleton } from '@/components/ui';
import { MapPinOff } from 'lucide-react';
import { Header } from './Header';
import { goHome, useRoute } from './router';

// Plan page (Recharts, Leaflet, sections) loads only when a trip is opened.
const PlanPage = lazy(() => import('@/features/plan/PlanPage').then((m) => ({ default: m.PlanPage })));

function PlanFallback() {
  return (
    <div className="mx-auto max-w-6xl space-y-4 px-4 pt-10 sm:px-6" aria-busy="true">
      <Skeleton className="h-6 w-24" />
      <Skeleton className="h-14 w-2/3" />
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="mt-8 h-40 w-full rounded-3xl" />
    </div>
  );
}

function useThemeEffect() {
  const theme = useApp((s) => s.theme);
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => document.documentElement.classList.toggle('dark', theme === 'dark' || (theme === 'system' && mq.matches));
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
}

function useScrolled() {
  const [s, set] = useState(false);
  useEffect(() => {
    const on = () => set(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return s;
}

export function App() {
  useThemeEffect();
  const { d, locale } = useI18n();
  const { trip, hasParams } = useRoute();
  const scrolled = useScrolled();

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    document.title = trip ? `${trip.from.name} → ${trip.to.name} · ${d.appName}` : d.appName;
  }, [trip, d.appName]);

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-surface focus:px-4 focus:py-2">
        Skip to content
      </a>
      <Header compact={!!trip || scrolled} />
      <main id="main" className="flex-1">
        {trip ? (
          <Suspense fallback={<PlanFallback />}>
            <PlanPage key={window.location.search} trip={trip} />
          </Suspense>
        ) : hasParams ? (
          <div className="mx-auto max-w-xl px-4 py-24">
            <EmptyState icon={<MapPinOff size={22} />} title={d.errors.invalidLink}>
              <Button variant="primary" onClick={goHome}>
                {d.nav.newSearch}
              </Button>
            </EmptyState>
          </div>
        ) : (
          <Home />
        )}
      </main>
      <footer className="no-print mx-auto w-full max-w-6xl px-4 pb-28 pt-12 text-center text-xs text-muted sm:px-6 lg:pb-10">{d.footer}</footer>
    </div>
  );
}
