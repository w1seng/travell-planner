import type { z } from 'zod';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly kind: 'timeout' | 'http' | 'rate-limit' | 'invalid' | 'network',
    readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface FetchOptions extends Omit<RequestInit, 'signal'> {
  timeoutMs?: number;
  signal?: AbortSignal;
  /** Retries on 429/5xx with exponential backoff. */
  retries?: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** fetch + timeout + abort + retry on rate limits + zod validation. */
export async function fetchJson<S extends z.ZodType>(url: string, schema: S, opts: FetchOptions = {}): Promise<z.infer<S>> {
  const { timeoutMs = 12_000, retries = 1, signal, ...init } = opts;
  let attempt = 0;
  for (;;) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(new DOMException('timeout', 'TimeoutError')), timeoutMs);
    const onAbort = () => ctrl.abort(signal?.reason);
    signal?.addEventListener('abort', onAbort, { once: true });
    try {
      const res = await fetch(url, { ...init, signal: ctrl.signal });
      if (res.status === 429 || res.status >= 500) {
        if (attempt < retries) {
          attempt++;
          await sleep(600 * 2 ** attempt);
          continue;
        }
        throw new ApiError(`HTTP ${res.status} for ${url}`, res.status === 429 ? 'rate-limit' : 'http', res.status);
      }
      if (!res.ok) throw new ApiError(`HTTP ${res.status} for ${url}`, 'http', res.status);
      const json: unknown = await res.json();
      const parsed = schema.safeParse(json);
      if (!parsed.success) throw new ApiError(`Invalid response from ${new URL(url).host}: ${parsed.error.message.slice(0, 200)}`, 'invalid');
      return parsed.data;
    } catch (e) {
      if (e instanceof ApiError) throw e;
      if (ctrl.signal.aborted && !signal?.aborted) throw new ApiError(`Timeout after ${timeoutMs} ms: ${url}`, 'timeout');
      if (signal?.aborted) throw e;
      throw new ApiError(`Network error: ${(e as Error).message}`, 'network');
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
  }
}

export interface Sourced<T> {
  data: T;
  source: string;
}

/**
 * Run providers in order and return the first success. Every provider failure is
 * collected so the UI can explain what happened if all of them fail.
 */
export async function withFallback<T>(
  providers: { name: string; run: () => Promise<T>; accept?: (t: T) => boolean }[],
): Promise<Sourced<T>> {
  const errors: string[] = [];
  for (const p of providers) {
    try {
      const data = await p.run();
      if (p.accept && !p.accept(data)) {
        errors.push(`${p.name}: empty`);
        continue;
      }
      return { data, source: p.name };
    } catch (e) {
      errors.push(`${p.name}: ${(e as Error).message}`);
    }
  }
  throw new Error(`All providers failed — ${errors.join('; ')}`);
}
