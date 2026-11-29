/** Tiny localStorage cache with TTL — used for geocoding (Nominatim/Photon usage policy asks clients to cache). */
const PREFIX = 'tp-cache:';

export function cacheGet<T>(key: string): T | undefined {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return undefined;
    const { v, e } = JSON.parse(raw) as { v: T; e: number };
    if (Date.now() > e) {
      localStorage.removeItem(PREFIX + key);
      return undefined;
    }
    return v;
  } catch {
    return undefined;
  }
}

export function cacheSet<T>(key: string, value: T, ttlMs: number): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify({ v: value, e: Date.now() + ttlMs }));
  } catch {
    // Quota exceeded or private mode — caching is best-effort.
  }
}

export async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = cacheGet<T>(key);
  if (hit !== undefined) return hit;
  const v = await fn();
  cacheSet(key, v, ttlMs);
  return v;
}
