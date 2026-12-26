import type { GEOPlanResponse, PlannerMode } from './types';

interface CacheEntry {
  value: GEOPlanResponse;
  expiresAt: number;
}

const TTL_MS = 30 * 60 * 1000; // 30분
const MAX_ENTRIES = 100;

declare global {
  var __geoAdPlannerCache: Map<string, CacheEntry> | undefined;
}

function getStore(): Map<string, CacheEntry> {
  if (!globalThis.__geoAdPlannerCache) {
    globalThis.__geoAdPlannerCache = new Map<string, CacheEntry>();
  }
  return globalThis.__geoAdPlannerCache;
}

export function makeCacheKey(
  mode: PlannerMode,
  category: string,
  myBrand: string,
  isLive?: boolean
): string {
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
  const sourceMode =
    typeof isLive === 'boolean'
      ? isLive
        ? 'live'
        : 'snap'
      : process.env.USE_MOCK_DATA === 'false'
        ? 'live'
        : 'snap';
  return `v6::${sourceMode}::${mode}::${norm(category)}::${norm(myBrand || 'new-product')}`;
}

export function getCachedPlan(key: string): GEOPlanResponse | null {
  const store = getStore();
  const entry = store.get(key);
  if (!entry) return null;

  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }

  return entry.value;
}

export function setCachedPlan(key: string, plan: GEOPlanResponse): void {
  const store = getStore();

  if (store.size >= MAX_ENTRIES && !store.has(key)) {
    const oldestKey = store.keys().next().value;
    if (oldestKey) {
      store.delete(oldestKey);
    }
  }

  store.set(key, {
    value: plan,
    expiresAt: Date.now() + TTL_MS,
  });
}
