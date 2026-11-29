import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Locale, TripInput } from '@/types';
import { tripKey } from '@/lib/url';

export type ThemePref = 'system' | 'light' | 'dark';

interface AppState {
  theme: ThemePref;
  locale: Locale;
  /** The user's home currency for displaying prices. */
  currency: string;
  history: TripInput[];
  /** Packing list check states, keyed `${tripKey}:${itemId}`. */
  packed: Record<string, boolean>;
  setTheme: (t: ThemePref) => void;
  setLocale: (l: Locale) => void;
  setCurrency: (c: string) => void;
  addHistory: (t: TripInput) => void;
  clearHistory: () => void;
  togglePacked: (key: string) => void;
}

const browserLocale = (): Locale => (typeof navigator !== 'undefined' && !navigator.language.startsWith('uk') ? 'en' : 'uk');

export const useApp = create<AppState>()(
  persist(
    (set) => ({
      theme: 'system',
      locale: browserLocale(),
      currency: browserLocale() === 'uk' ? 'UAH' : 'EUR',
      history: [],
      packed: {},
      setTheme: (theme) => set({ theme }),
      setLocale: (locale) => set({ locale }),
      setCurrency: (currency) => set({ currency }),
      addHistory: (t) =>
        set((s) => {
          const k = `${t.from.name}|${t.to.name}`;
          return { history: [t, ...s.history.filter((h) => `${h.from.name}|${h.to.name}` !== k)].slice(0, 6) };
        }),
      clearHistory: () => set({ history: [] }),
      togglePacked: (key) => set((s) => ({ packed: { ...s.packed, [key]: !s.packed[key] } })),
    }),
    { name: 'travel-planner', version: 1 },
  ),
);

/** Per-plan selection (which transport/stay goes into the budget). Not persisted. */
interface PlanState {
  transportId?: string;
  stayId?: string;
  selectTransport: (id: string) => void;
  selectStay: (id: string) => void;
  reset: () => void;
}

export const usePlanSelection = create<PlanState>()((set) => ({
  selectTransport: (transportId) => set({ transportId }),
  selectStay: (stayId) => set({ stayId }),
  reset: () => set({ transportId: undefined, stayId: undefined }),
}));

export { tripKey };
