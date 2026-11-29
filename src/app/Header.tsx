import { Monitor, Moon, Sun } from 'lucide-react';
import { useApp, type ThemePref } from '@/store/app';
import { useI18n } from '@/i18n';
import { cx } from '@/components/ui';
import { goHome } from './router';

export const CURRENCIES = ['UAH', 'EUR', 'USD', 'PLN', 'GBP', 'CZK', 'CHF'];

export function Header({ compact }: { compact?: boolean }) {
  const { d } = useI18n();
  const { theme, setTheme, locale, setLocale, currency, setCurrency } = useApp();
  const next: Record<ThemePref, ThemePref> = { system: 'light', light: 'dark', dark: 'system' };
  const ThemeIcon = theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor;
  const themeLabel = { system: d.nav.system, light: d.nav.light, dark: d.nav.dark }[theme];

  return (
    <header
      className={cx(
        'no-print sticky top-0 z-40 border-b transition',
        compact ? 'border-line/60 bg-canvas/80 backdrop-blur-xl' : 'border-transparent bg-transparent',
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <button onClick={goHome} className="flex items-center gap-2.5 rounded-xl font-semibold tracking-tight" aria-label={d.nav.newSearch}>
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-8 w-8" width={32} height={32} />
          <span className="hidden text-[17px] sm:inline">{d.appName}</span>
        </button>
        <div className="flex items-center gap-1.5">
          <label className="sr-only" htmlFor="currency">
            {d.nav.currency}
          </label>
          <select
            id="currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="h-9 cursor-pointer rounded-xl border border-line bg-surface px-2 text-sm font-medium text-ink hover:border-brand-300"
          >
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <div role="group" aria-label={d.nav.language} className="flex h-9 rounded-xl border border-line bg-surface p-0.5">
            {(['uk', 'en'] as const).map((l) => (
              <button
                key={l}
                onClick={() => {
                  setLocale(l);
                  document.documentElement.lang = l;
                }}
                aria-pressed={locale === l}
                className={cx(
                  'rounded-[10px] px-2.5 text-xs font-semibold uppercase transition',
                  locale === l ? 'bg-ink text-canvas' : 'text-muted hover:text-ink',
                )}
              >
                {l === 'uk' ? 'УКР' : 'ENG'}
              </button>
            ))}
          </div>
          <button
            onClick={() => setTheme(next[theme])}
            className="grid h-9 w-9 place-items-center rounded-xl border border-line bg-surface text-muted transition hover:text-ink"
            aria-label={`${d.nav.theme}: ${themeLabel}`}
            title={`${d.nav.theme}: ${themeLabel}`}
          >
            <ThemeIcon size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}
