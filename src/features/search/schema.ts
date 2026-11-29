import { z } from 'zod';
import { daysBetween, todayISO } from '@/lib/dates';
import type { Dict } from '@/i18n/uk';

const city = z.object({
  name: z.string(),
  country: z.string(),
  countryCode: z.string().length(2),
  lat: z.number(),
  lon: z.number(),
  region: z.string().optional(),
});

export function tripSchema(e: Dict['form']['errors'], today = todayISO()) {
  return z
    .object({
      from: city.optional(),
      to: city.optional(),
      depart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      ret: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      people: z.number({ message: e.people }).int().min(1, e.people).max(20, e.people),
      tier: z.enum(['economy', 'optimum', 'comfort']),
    })
    .superRefine((v, ctx) => {
      if (!v.from) ctx.addIssue({ code: 'custom', path: ['from'], message: e.city });
      if (!v.to) ctx.addIssue({ code: 'custom', path: ['to'], message: e.city });
      if (v.from && v.to && v.from.name === v.to.name && v.from.countryCode === v.to.countryCode)
        ctx.addIssue({ code: 'custom', path: ['to'], message: e.same });
      if (v.depart < today) ctx.addIssue({ code: 'custom', path: ['depart'], message: e.past });
      if (v.ret < v.depart) ctx.addIssue({ code: 'custom', path: ['ret'], message: e.order });
      else if (daysBetween(v.depart, v.ret) > 30) ctx.addIssue({ code: 'custom', path: ['ret'], message: e.long });
    });
}

export type TripForm = z.infer<ReturnType<typeof tripSchema>>;
