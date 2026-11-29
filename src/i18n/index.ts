import { useCallback } from 'react';
import { useApp } from '@/store/app';
import type { Locale } from '@/types';
import { en } from './en';
import { uk, type Dict } from './uk';

export const DICTS: Record<Locale, Dict> = { uk, en };

type Vars = Record<string, string | number>;
export type Plural = { zero?: string; one: string; few: string; many: string };

export function fmt(s: string, vars: Vars = {}): string {
  return s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
}

/** Plural form via Intl.PluralRules (uk: one/few/many, en: one/other). */
export function plural(locale: Locale, forms: Plural, n: number, vars: Vars = {}): string {
  if (n === 0 && forms.zero) return fmt(forms.zero, { n, ...vars });
  const cat = new Intl.PluralRules(locale).select(n);
  const s = cat === 'one' ? forms.one : cat === 'few' ? forms.few : forms.many;
  return fmt(s, { n, ...vars });
}

export function useI18n() {
  const locale = useApp((s) => s.locale);
  const d = DICTS[locale];
  const p = useCallback((forms: Plural, n: number, vars?: Vars) => plural(locale, forms, n, vars), [locale]);
  return { d, locale, fmt, p };
}
