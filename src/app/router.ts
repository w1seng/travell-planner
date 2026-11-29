import { useMemo, useSyncExternalStore } from 'react';
import { tripFromParams, tripToParams } from '@/lib/url';
import type { TripInput } from '@/types';

/** Minimal URL-driven routing: no params → home, trip params → plan. */
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
if (typeof window !== 'undefined') window.addEventListener('popstate', notify);

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

const getSearch = () => window.location.search;

export function useSearch(): string {
  return useSyncExternalStore(subscribe, getSearch, () => '');
}

export function useRoute(): { trip?: TripInput; hasParams: boolean } {
  const search = useSearch();
  // Memoised on the query string so the trip object is stable across re-renders.
  return useMemo(() => {
    const params = new URLSearchParams(search);
    return { trip: tripFromParams(params), hasParams: params.has('from') || params.has('to') };
  }, [search]);
}

export function openPlan(trip: TripInput) {
  window.history.pushState(null, '', `?${tripToParams(trip)}`);
  window.scrollTo({ top: 0 });
  notify();
}

export function goHome() {
  window.history.pushState(null, '', window.location.pathname);
  window.scrollTo({ top: 0 });
  notify();
}
