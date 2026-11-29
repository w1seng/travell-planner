import { useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeftRight, ArrowRight, CalendarDays, Minus, Navigation, Plus, Shuffle } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useApp } from '@/store/app';
import { addDays, todayISO } from '@/lib/dates';
import { countryInfo } from '@/data/countries';
import { SURPRISE_CITIES } from '@/data/surprise';
import { Button, Segmented, cx } from '@/components/ui';
import { openPlan } from '@/app/router';
import type { BudgetTier, TripInput } from '@/types';
import { CityInput } from './CityInput';
import { tripSchema, type TripForm } from './schema';

const PRICE_CAP: Record<BudgetTier, [number, number]> = { economy: [0, 0.7], optimum: [0.55, 1.1], comfort: [0.85, 9] };

export function pickSurprise(tier: BudgetTier, exclude?: string, rnd = Math.random): TripInput['to'] {
  const [lo, hi] = PRICE_CAP[tier];
  const pool = SURPRISE_CITIES.filter((c) => {
    const pl = countryInfo(c.countryCode).priceLevel;
    return pl >= lo && pl <= hi && c.name !== exclude;
  });
  const list = pool.length ? pool : SURPRISE_CITIES;
  return list[Math.floor(rnd() * list.length)]!;
}

export function SearchForm({ initial }: { initial?: Partial<TripInput> }) {
  const { d } = useI18n();
  const addHistory = useApp((s) => s.addHistory);
  const today = todayISO();
  const schema = useMemo(() => tripSchema(d.form.errors, today), [d, today]);
  const defaultDepart = addDays(today, 14);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    getValues,
    watch,
    formState: { errors },
  } = useForm<TripForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      from: initial?.from,
      to: initial?.to,
      depart: initial?.depart && initial.depart >= today ? initial.depart : defaultDepart,
      ret: initial?.ret && initial.ret >= today ? initial.ret : addDays(defaultDepart, 3),
      people: initial?.people ?? 2,
      tier: initial?.tier ?? 'optimum',
    },
  });

  const depart = watch('depart');
  const people = watch('people');

  const onSubmit = handleSubmit((v) => {
    const trip: TripInput = { from: v.from!, to: v.to!, depart: v.depart, ret: v.ret, people: v.people, tier: v.tier };
    addHistory(trip);
    openPlan(trip);
  });

  const swap = () => {
    const { from, to } = getValues();
    setValue('from', to, { shouldValidate: false });
    setValue('to', from, { shouldValidate: false });
  };

  const surprise = () => {
    const v = getValues();
    setValue('to', pickSurprise(v.tier, v.from?.name), { shouldValidate: true });
  };

  return (
    <form onSubmit={onSubmit} noValidate className="card relative p-4 text-left sm:p-6" aria-label={d.form.submit}>
      <div className="grid items-start gap-3 md:grid-cols-[1fr_auto_1fr]">
        <Controller
          control={control}
          name="from"
          render={({ field }) => (
            <CityInput
              name="from"
              label={d.form.from}
              placeholder={d.form.fromPh}
              value={field.value}
              onChange={field.onChange}
              error={errors.from?.message}
              icon={<Navigation size={17} />}
            />
          )}
        />
        <button
          type="button"
          onClick={swap}
          aria-label={d.form.swap}
          title={d.form.swap}
          className="mx-auto -my-1 grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-muted transition hover:rotate-180 hover:text-brand-600 md:mt-8"
        >
          <ArrowLeftRight size={16} />
        </button>
        <Controller
          control={control}
          name="to"
          render={({ field }) => (
            <CityInput name="to" label={d.form.to} placeholder={d.form.toPh} value={field.value} onChange={field.onChange} error={errors.to?.message} />
          )}
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-[1fr_1fr_auto_auto]">
        <div>
          <label className="label" htmlFor="depart">
            {d.form.depart}
          </label>
          <div className="relative">
            <CalendarDays size={17} className="pointer-events-none absolute left-4 top-1/2 hidden -translate-y-1/2 text-muted sm:block" />
            <input
              id="depart"
              type="date"
              min={today}
              {...register('depart', {
                onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                  if (getValues('ret') < e.target.value) setValue('ret', addDays(e.target.value, 3));
                },
              })}
              aria-invalid={!!errors.depart}
              className={cx('field h-14 px-3 sm:pl-11', errors.depart && 'border-red-400')}
            />
          </div>
          {errors.depart && <p className="mt-1.5 text-xs text-red-500">{errors.depart.message}</p>}
        </div>
        <div>
          <label className="label" htmlFor="ret">
            {d.form.ret}
          </label>
          <div className="relative">
            <CalendarDays size={17} className="pointer-events-none absolute left-4 top-1/2 hidden -translate-y-1/2 text-muted sm:block" />
            <input
              id="ret"
              type="date"
              min={depart || today}
              {...register('ret')}
              aria-invalid={!!errors.ret}
              className={cx('field h-14 px-3 sm:pl-11', errors.ret && 'border-red-400')}
            />
          </div>
          {errors.ret && <p className="mt-1.5 text-xs text-red-500">{errors.ret.message}</p>}
        </div>
        <div className="col-span-2 sm:col-span-1">
          <span className="label" id="people-label">
            {d.form.people}
          </span>
          <div role="group" aria-labelledby="people-label" className="flex h-14 items-center justify-between gap-1 rounded-2xl border border-line bg-surface px-1.5">
            <button
              type="button"
              aria-label="−1"
              onClick={() => setValue('people', Math.max(1, people - 1))}
              className="grid h-10 w-10 place-items-center rounded-xl text-muted hover:bg-ink/5 hover:text-ink disabled:opacity-40"
              disabled={people <= 1}
            >
              <Minus size={16} />
            </button>
            <output aria-live="polite" className="w-8 text-center text-base font-semibold tabular-nums">
              {people}
            </output>
            <button
              type="button"
              aria-label="+1"
              onClick={() => setValue('people', Math.min(20, people + 1))}
              className="grid h-10 w-10 place-items-center rounded-xl text-muted hover:bg-ink/5 hover:text-ink disabled:opacity-40"
              disabled={people >= 20}
            >
              <Plus size={16} />
            </button>
          </div>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <span className="label">{d.form.tier}</span>
          <Controller
            control={control}
            name="tier"
            render={({ field }) => (
              <Segmented
                label={d.form.tier}
                value={field.value}
                onChange={field.onChange}
                className="flex h-14 w-full items-stretch"
                options={[
                  { value: 'economy', label: d.form.economy },
                  { value: 'optimum', label: d.form.optimum },
                  { value: 'comfort', label: d.form.comfort },
                ]}
              />
            )}
          />
        </div>
      </div>

      <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button type="button" variant="ghost" onClick={surprise} className="self-center sm:self-auto">
          <Shuffle size={16} /> {d.form.surprise}
        </Button>
        <Button type="submit" variant="primary" size="lg" className="w-full sm:w-auto">
          {d.form.submit} <ArrowRight size={18} />
        </Button>
      </div>
    </form>
  );
}
