import { useCallback } from 'react';
import { Info } from 'lucide-react';
import { useApp } from '@/store/app';
import { useI18n } from '@/i18n';
import { money } from '@/lib/format';
import { Tooltip } from '@/components/ui';
import { useRates } from './queries';

/** Converts EUR amounts into the user's currency (or any currency) using live ECB rates. */
export function useMoney() {
  const currency = useApp((s) => s.currency);
  const { locale } = useI18n();
  const { data } = useRates();
  const rates = data?.rates;
  const convert = useCallback(
    (eur: number, to = currency) => {
      const r = rates?.[to];
      return r ? { value: eur * r, currency: to } : { value: eur, currency: 'EUR' };
    },
    [rates, currency],
  );
  const format = useCallback(
    (eur: number, to = currency) => {
      const c = convert(eur, to);
      return money(c.value, c.currency, locale);
    },
    [convert, currency, locale],
  );
  return { format, convert, currency, rates, ratesSource: data?.source };
}

export function EstimateTag() {
  const { d } = useI18n();
  return (
    <Tooltip content={d.price.estimateHint}>
      <span className="chip whitespace-nowrap bg-ink/5 text-[11px] text-muted">
        {d.price.estimate}
        <Info size={11} aria-hidden />
      </span>
    </Tooltip>
  );
}
