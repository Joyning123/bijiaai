interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const MAX_ENTRIES = 80;
const globalCache = globalThis as unknown as {
  __airadarMemCache?: Map<string, CacheEntry<unknown>>;
  __airadarInFlight?: Map<string, Promise<unknown>>;
};

const store =
  globalCache.__airadarMemCache ??
  (globalCache.__airadarMemCache = new Map<string, CacheEntry<unknown>>());

const inFlight =
  globalCache.__airadarInFlight ??
  (globalCache.__airadarInFlight = new Map<string, Promise<unknown>>());

export async function cachedQuery<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>
): Promise<T> {
  const now = Date.now();
  const hit = store.get(key);
  if (hit && hit.expiresAt > now) {
    return hit.value as T;
  }

  const pending = inFlight.get(key);
  if (pending) {
    return pending as Promise<T>;
  }

  const p = (async () => {
    try {
      const value = await loader();
      if (store.size >= MAX_ENTRIES) {
        for (const [k, v] of store.entries()) {
          if (v.expiresAt <= now) store.delete(k);
        }
        if (store.size >= MAX_ENTRIES) {
          const oldest = store.keys().next().value;
          if (oldest !== undefined) store.delete(oldest);
        }
      }
      store.set(key, { value, expiresAt: Date.now() + ttlMs });
      return value;
    } finally {
      inFlight.delete(key);
    }
  })();

  inFlight.set(key, p);
  return p;
}

export function invalidateCache(prefix?: string): void {
  if (!prefix) {
    store.clear();
    return;
  }
  for (const k of store.keys()) {
    if (k.startsWith(prefix)) {
      store.delete(k);
    }
  }
}
