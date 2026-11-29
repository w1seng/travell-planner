import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Cell, Pie, PieChart, Tooltip as RTooltip } from 'recharts';
import { ChevronUp, Wallet, X } from 'lucide-react';
import { useI18n } from '@/i18n';
import { countryInfo } from '@/data/countries';
import { cx } from '@/components/ui';
import { useMoney, EstimateTag } from '@/features/plan/money';
import type { Budget } from '@/pricing';

type Key = 'transport' | 'lodging' | 'food' | 'local' | 'fun';
const KEYS: Key[] = ['transport', 'lodging', 'food', 'local', 'fun'];
// Categorical slots 1–5, validated (CVD + normal-vision) for light and dark surfaces.
const COLORS = {
  light: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac'],
  dark: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b'],
};

function useDark() {
  const [dark, set] = useState(() => document.documentElement.classList.contains('dark'));
  useEffect(() => {
    const o = new MutationObserver(() => set(document.documentElement.classList.contains('dark')));
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => o.disconnect();
  }, []);
  return dark;
}

/** Corner currency converter: local currency ⇄ the user's currency. */
function QuickConvert({ countryCode }: { countryCode: string }) {
  const { d } = useI18n();
  const { rates, currency, format } = useMoney();
  const local = countryInfo(countryCode).currency;
  const [v, setV] = useState('50');
  const rl = rates?.[local];
  if (!rl || local === currency) return null;
  const eur = (Number(v.replace(',', '.')) || 0) / rl;
  return (
    <div className="no-print rounded-2xl border border-line/70 p-3">
      <label htmlFor="quick-conv" className="text-xs text-muted">
        {d.extras.converter}
      </label>
      <div className="mt-1.5 flex items-center gap-2 text-sm">
        <input
          id="quick-conv"
          inputMode="decimal"
          value={v}
          onChange={(e) => setV(e.target.value.replace(/[^\d.,]/g, ''))}
          className="w-20 rounded-xl border border-line bg-surface px-2.5 py-1.5 font-semibold tabular-nums focus:border-brand-400 focus:shadow-glow focus:outline-none"
        />
        <span className="text-muted">{local} ≈</span>
        <output className="font-semibold tabular-nums">{format(eur)}</output>
      </div>
    </div>
  );
}

function BudgetBody({ budget, people, countryCode }: { budget: Budget; people: number; countryCode: string }) {
  const { d } = useI18n();
  const { format, currency } = useMoney();
  const dark = useDark();
  const palette = dark ? COLORS.dark : COLORS.light;
  const local = countryInfo(countryCode).currency;
  const data = KEYS.map((k, i) => ({ key: k, name: d.budget[k], value: budget[k], color: palette[i]! })).filter((x) => x.value > 0);

  return (
    <div className="space-y-5">
      <div className="relative mx-auto h-48 w-48">
        <PieChart width={192} height={192}>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={70}
              outerRadius={96}
              paddingAngle={2}
              cornerRadius={4}
              stroke="rgb(var(--surface))"
              strokeWidth={2}
              startAngle={90}
              endAngle={-270}
              isAnimationActive
              animationDuration={600}
            >
              {data.map((x) => (
                <Cell key={x.key} fill={x.color} />
              ))}
            </Pie>
            <RTooltip
              cursor={false}
              content={({ active, payload }) => {
                const p = payload?.[0];
                if (!active || !p) return null;
                return (
                  <div className="rounded-xl bg-ink px-3 py-2 text-xs text-canvas shadow-lift">
                    {String(p.name)}: <strong>{format(Number(p.value))}</strong>
                  </div>
                );
              }}
            />
        </PieChart>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xs text-muted">{d.budget.total}</span>
          <span className="text-2xl font-semibold tabular-nums tracking-tight">{format(budget.total)}</span>
          <span className="text-xs text-muted">{currency !== local ? format(budget.total, local) : ''}</span>
        </div>
      </div>

      <ul className="space-y-2" aria-label={d.budget.title}>
        {KEYS.map((k, i) => (
          <li key={k} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2.5 text-muted">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: palette[i] }} aria-hidden />
              {d.budget[k]}
            </span>
            <span className="font-medium tabular-nums">
              {format(budget[k])}
              <span className="ml-2 inline-block w-9 text-right text-xs font-normal text-muted">
                {budget.total ? Math.round((budget[k] / budget.total) * 100) : 0}%
              </span>
            </span>
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-2 gap-2 border-t border-line/70 pt-4">
        <div className="rounded-2xl bg-ink/[0.04] p-3">
          <p className="text-xs text-muted">{d.budget.perPerson}</p>
          <p className="text-lg font-semibold tabular-nums" data-testid="budget-per-person">
            {format(budget.perPerson)}
          </p>
          {currency !== local && <p className="text-xs text-muted tabular-nums">{format(budget.perPerson, local)}</p>}
        </div>
        <div className="rounded-2xl bg-ink/[0.04] p-3">
          <p className="text-xs text-muted">
            {d.budget.total} · {people}×
          </p>
          <p className="text-lg font-semibold tabular-nums" data-testid="budget-total">
            {format(budget.total)}
          </p>
          {currency !== local && <p className="text-xs text-muted tabular-nums">{format(budget.total, local)}</p>}
        </div>
      </div>
      <QuickConvert countryCode={countryCode} />
      <div className="flex items-start gap-2 text-xs leading-relaxed text-muted">
        <EstimateTag />
        <span>{d.budget.note}</span>
      </div>
    </div>
  );
}

export function BudgetSidebar(props: { budget?: Budget; people: number; countryCode: string }) {
  const { d } = useI18n();
  return (
    <aside className="card sticky top-24 hidden p-6 lg:block print:static print:block" aria-labelledby="budget-title">
      <h2 id="budget-title" className="mb-4 flex items-center gap-2 text-lg font-semibold tracking-tight">
        <Wallet size={18} className="text-brand-600 dark:text-brand-300" /> {d.budget.title}
      </h2>
      {props.budget ? <BudgetBody {...props} budget={props.budget} /> : <div className="h-80 animate-pulse rounded-2xl bg-ink/5" />}
    </aside>
  );
}

/** Mobile: compact bar fixed to the bottom; tap to open a sheet with the full breakdown. */
export function BudgetSheet(props: { budget?: Budget; people: number; countryCode: string }) {
  const { d } = useI18n();
  const { format } = useMoney();
  const [open, setOpen] = useState(false);
  if (!props.budget) return null;
  return (
    <div className="no-print lg:hidden">
      <AnimatePresence>
        {open && (
          <motion.div
            key="scrim"
            className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>
      <motion.div
        role="dialog"
        aria-modal={open}
        aria-label={d.budget.title}
        className="fixed inset-x-0 bottom-0 z-50 rounded-t-3xl border-t border-line bg-surface shadow-[0_-8px_40px_rgb(0_0_0/0.12)]"
        animate={{ y: 0 }}
        initial={{ y: 80 }}
      >
        <button
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex w-full items-center justify-between gap-3 px-5 pb-4 pt-3"
          data-testid="budget-sheet-toggle"
        >
          <span className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-ink/15" aria-hidden />
          <span className="flex items-center gap-2.5 text-left">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
              <Wallet size={18} />
            </span>
            <span>
              <span className="block text-xs text-muted">{d.budget.title}</span>
              <span className="block text-lg font-semibold leading-tight tabular-nums">{format(props.budget.total)}</span>
              <span className="block text-xs text-muted tabular-nums">
                {format(props.budget.perPerson)} {d.price.perPerson}
              </span>
            </span>
          </span>
          <span className={cx('grid h-9 w-9 place-items-center rounded-full bg-ink/5 transition', open && 'rotate-180')}>
            {open ? <X size={16} /> : <ChevronUp size={16} />}
          </span>
        </button>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="max-h-[70vh] overflow-y-auto px-5"
            >
              <div className="pb-6">
                <BudgetBody {...props} budget={props.budget} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
