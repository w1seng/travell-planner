import { Component, useId, useState, type ButtonHTMLAttributes, type ErrorInfo, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { clsx } from 'clsx';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export const cx = clsx;

/* ---------- Button ---------- */

type Variant = 'primary' | 'secondary' | 'ghost';
export function Button({
  variant = 'secondary',
  size = 'md',
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex select-none items-center justify-center gap-2 rounded-2xl font-medium transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50',
        size === 'sm' && 'h-9 px-3 text-sm',
        size === 'md' && 'h-11 px-4 text-sm',
        size === 'lg' && 'h-14 px-6 text-base',
        variant === 'primary' && 'bg-brand-600 text-white shadow-soft hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400',
        variant === 'secondary' && 'border border-line bg-surface text-ink hover:border-brand-300 hover:text-brand-700 dark:hover:text-brand-300',
        variant === 'ghost' && 'text-muted hover:bg-ink/5 hover:text-ink',
        className,
      )}
    />
  );
}

export function LinkButton({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cx(
        'inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-1.5 text-xs font-medium text-ink transition hover:border-brand-300 hover:text-brand-700 dark:hover:text-brand-300',
        className,
      )}
    >
      {children}
    </a>
  );
}

/* ---------- Badge ---------- */

export function Badge({ tone = 'neutral', children, className }: { tone?: 'neutral' | 'brand' | 'mint' | 'warn'; children: ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        'chip',
        tone === 'neutral' && 'bg-ink/5 text-muted',
        tone === 'brand' && 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200',
        tone === 'mint' && 'bg-mint-50 text-mint-700 dark:bg-mint-500/15 dark:text-mint-300',
        tone === 'warn' && 'bg-amber-50 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200',
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ---------- Tooltip (hover + focus + tap, accessible) ---------- */

export function Tooltip({ content, children, className }: { content: ReactNode; children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span
      className={cx('relative inline-flex', className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      <span
        tabIndex={0}
        role="button"
        aria-describedby={id}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        className="inline-flex cursor-help rounded-full"
      >
        {children}
      </span>
      <span
        id={id}
        role="tooltip"
        className={cx(
          'pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 w-max max-w-[260px] -translate-x-1/2 rounded-xl bg-ink px-3 py-2 text-xs font-normal leading-snug text-canvas shadow-lift transition',
          open ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0',
        )}
      >
        {content}
      </span>
    </span>
  );
}

/* ---------- Skeleton ---------- */

export function Skeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cx('relative overflow-hidden rounded-2xl bg-ink/[0.06]', className)}>
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/40 to-transparent dark:via-white/5" />
    </div>
  );
}

/* ---------- Section with scroll reveal ---------- */

export function Section({
  id,
  icon,
  title,
  aside,
  children,
}: {
  id: string;
  icon: ReactNode;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <motion.section
      id={id}
      aria-labelledby={`${id}-title`}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="scroll-mt-24"
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 id={`${id}-title`} className="flex items-center gap-3 text-2xl font-semibold tracking-tight sm:text-[28px]">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">{icon}</span>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </motion.section>
  );
}

/* ---------- Empty / error states ---------- */

export function EmptyState({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-10 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-ink/5 text-muted">{icon}</div>
      <p className="max-w-md text-[15px] font-medium">{title}</p>
      {children}
    </div>
  );
}

export function ErrorCard({ title, detail, onRetry, retryLabel }: { title: string; detail?: string; onRetry?: () => void; retryLabel?: string }) {
  return (
    <div role="alert" className="card flex flex-col items-center gap-3 px-6 py-8 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300">
        <AlertTriangle size={22} />
      </div>
      <p className="max-w-md text-[15px] font-medium">{title}</p>
      {detail && <p className="max-w-md text-xs text-muted">{detail}</p>}
      {onRetry && (
        <Button size="sm" onClick={onRetry}>
          <RotateCcw size={14} /> {retryLabel ?? 'Retry'}
        </Button>
      )}
    </div>
  );
}

/** Isolates render errors so one broken section never blanks the page. */
export class ErrorBoundary extends Component<{ fallback: (reset: () => void) => ReactNode; children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {};
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Section crashed', error, info.componentStack);
  }
  render() {
    if (this.state.error) return this.props.fallback(() => this.setState({ error: undefined }));
    return this.props.children;
  }
}

/* ---------- Segmented control ---------- */

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode }[];
  label: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cx('inline-flex rounded-2xl bg-ink/5 p-1', className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cx(
              'relative flex-1 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition',
              active ? 'bg-surface text-ink shadow-soft' : 'text-muted hover:text-ink',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
