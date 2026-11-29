import { useEffect, useId, useRef, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Loader2, MapPin } from 'lucide-react';
import { searchCities } from '@/providers/geocoding';
import { useI18n } from '@/i18n';
import { cx } from '@/components/ui';
import type { City } from '@/types';

function useDebounced<T>(v: T, ms: number): T {
  const [d, set] = useState(v);
  useEffect(() => {
    const t = setTimeout(() => set(v), ms);
    return () => clearTimeout(t);
  }, [v, ms]);
  return d;
}

const cityLabel = (c?: City) => (c ? c.name : '');

/** Accessible combobox with 400 ms debounce (Photon/Nominatim usage policy) and cached results. */
export function CityInput({
  label,
  placeholder,
  value,
  onChange,
  error,
  icon,
  name,
}: {
  label: string;
  placeholder: string;
  value?: City;
  onChange: (c?: City) => void;
  error?: string;
  icon?: React.ReactNode;
  name: string;
}) {
  const { d, locale } = useI18n();
  const [text, setText] = useState(cityLabel(value));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const inputId = useId();
  const errId = useId();
  const wrap = useRef<HTMLDivElement>(null);

  // Keep text in sync when the value is set from outside (swap, surprise, history).
  useEffect(() => setText(cityLabel(value)), [value]);

  // Open-Meteo answers in ~50 ms, so a short debounce feels instant; Nominatim (1 req/s policy) is only a cached fallback.
  const q = useDebounced(text.trim(), 250);
  const enabled = open && q.length >= 2 && q !== cityLabel(value);
  const { data = [], isFetching, isError } = useQuery({
    queryKey: ['geocode', q.toLowerCase(), locale],
    queryFn: ({ signal }) => searchCities(q, locale, signal),
    enabled,
    staleTime: Infinity,
    retry: 0,
    // Keep the previous suggestions on screen while the next keystroke loads — no flicker to "nothing found".
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  useEffect(() => setActive(0), [data]);

  const pick = (c: City) => {
    onChange(c);
    setText(c.name);
    setOpen(false);
  };

  const showList = open && enabled;

  return (
    <div ref={wrap} className="relative">
      <label htmlFor={inputId} className="label">
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted">{icon ?? <MapPin size={18} />}</span>
        <input
          id={inputId}
          name={name}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-invalid={!!error}
          aria-describedby={error ? errId : undefined}
          aria-activedescendant={showList && data[active] ? `${listId}-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
            if (value) onChange(undefined);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (!showList) return;
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, data.length - 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === 'Enter' && data[active]) {
              e.preventDefault();
              pick(data[active]);
            } else if (e.key === 'Escape') setOpen(false);
          }}
          className={cx('field h-14 pl-11 pr-10 text-base', error && 'border-red-400 focus:border-red-400')}
        />
        {isFetching && (
          // Positioning lives on the wrapper: `animate-spin` animates `transform`, which would wipe out `-translate-y-1/2`.
          <span className="pointer-events-none absolute right-4 top-1/2 flex -translate-y-1/2 text-muted" aria-hidden>
            <Loader2 size={16} className="animate-spin" />
          </span>
        )}
        {value && !isFetching && (
          <span className="absolute right-4 top-1/2 -translate-y-1/2 rounded-md bg-ink/5 px-1.5 py-0.5 text-[11px] font-semibold text-muted">
            {value.countryCode}
          </span>
        )}
      </div>
      {error && (
        <p id={errId} className="mt-1.5 text-xs text-red-500">
          {error}
        </p>
      )}
      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-30 mt-2 max-h-80 overflow-auto rounded-2xl border border-line bg-surface p-1.5 shadow-lift"
        >
          {isFetching && !data.length && <li className="px-3 py-2.5 text-sm text-muted">{d.form.searching}</li>}
          {!isFetching && (isError || !data.length) && <li className="px-3 py-2.5 text-sm text-muted">{d.form.noCities}</li>}
          {data.map((c, i) => (
            <li
              key={`${c.name}-${c.lat}-${c.lon}`}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(c);
              }}
              onMouseEnter={() => setActive(i)}
              className={cx('flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5', i === active && 'bg-brand-50 dark:bg-brand-500/10')}
            >
              <MapPin size={16} className="shrink-0 text-muted" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{c.name}</span>
                <span className="block truncate text-xs text-muted">{[c.region, c.country].filter(Boolean).join(', ')}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
