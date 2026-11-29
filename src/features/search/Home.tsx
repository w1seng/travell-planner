import { motion } from 'framer-motion';
import { ArrowRight, History, X } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useApp } from '@/store/app';
import { openPlan } from '@/app/router';
import { dateLabel } from '@/lib/format';
import { todayISO } from '@/lib/dates';
import { SearchForm } from './SearchForm';

function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute -left-[10%] -top-[20%] h-[640px] w-[640px] animate-drift rounded-full bg-brand-300/30 blur-[120px] dark:bg-brand-600/25" />
      <div
        className="absolute -right-[10%] top-[10%] h-[520px] w-[520px] animate-drift rounded-full bg-mint-200/40 blur-[120px] dark:bg-mint-500/10"
        style={{ animationDelay: '-6s' }}
      />
      {/* faint dotted "map" grid */}
      <div
        className="absolute inset-0 opacity-[0.35] dark:opacity-[0.18]"
        style={{
          backgroundImage: 'radial-gradient(rgb(var(--muted) / 0.35) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
          maskImage: 'radial-gradient(ellipse 70% 60% at 50% 40%, black 30%, transparent 75%)',
          WebkitMaskImage: 'radial-gradient(ellipse 70% 60% at 50% 40%, black 30%, transparent 75%)',
        }}
      />
    </div>
  );
}

export function Home() {
  const { d, locale } = useI18n();
  const history = useApp((s) => s.history);
  const clear = useApp((s) => s.clearHistory);
  const today = todayISO();
  const last = history[0];

  return (
    <div className="relative isolate">
      <Backdrop />
      <div className="mx-auto max-w-4xl px-4 pb-12 pt-10 sm:px-6 sm:pt-20">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="text-center">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-3 py-1 text-xs font-medium text-muted backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-mint-500" /> {d.hero.kicker}
          </p>
          <h1 className="text-balance text-[44px] font-semibold leading-[1.02] tracking-[-0.035em] sm:text-7xl">{d.hero.title}</h1>
          <p className="mx-auto mt-5 max-w-xl text-balance text-base leading-relaxed text-muted sm:text-lg">{d.hero.subtitle}</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }} className="mt-10">
          <SearchForm initial={last ? { from: last.from, people: last.people, tier: last.tier } : undefined} />
        </motion.div>

        {history.length > 0 && (
          <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-10" aria-labelledby="recent-title">
            <div className="mb-3 flex items-center justify-between">
              <h2 id="recent-title" className="flex items-center gap-2 text-sm font-medium text-muted">
                <History size={15} /> {d.recent.title}
              </h2>
              <button onClick={clear} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted hover:text-ink">
                <X size={13} /> {d.recent.clear}
              </button>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {history.map((h) => (
                <li key={`${h.from.name}-${h.to.name}-${h.depart}`}>
                  <button
                    onClick={() => openPlan(h.depart < today ? { ...h, depart: today, ret: h.ret < today ? today : h.ret } : h)}
                    className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-line/70 bg-surface/80 px-4 py-3 text-left backdrop-blur transition hover:border-brand-300 hover:shadow-soft"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">
                        {h.from.name} → {h.to.name}
                      </span>
                      <span className="block text-xs text-muted">
                        {dateLabel(h.depart, locale)} – {dateLabel(h.ret, locale)} · {h.people}×
                      </span>
                    </span>
                    <ArrowRight size={16} className="shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
                  </button>
                </li>
              ))}
            </ul>
          </motion.section>
        )}
      </div>
    </div>
  );
}
