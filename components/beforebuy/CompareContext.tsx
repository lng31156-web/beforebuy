'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export interface SavedCompareItem {
  categoryKey: string;
  categoryLabel: string;
  slug: string;
  name: string;
  savedRank: number | null;
  savedWeekStart: string;
  savedAt: string;
}

export interface WatchAlert {
  categoryKey: string;
  slug: string;
  name: string;
  previousRank: number;
  currentRank: number;
  weekStart: string;
}

interface CompareContextValue {
  items: SavedCompareItem[];
  genRankConnected: boolean;
  geminiConnected: boolean;
  setKeyStatus: (status: { genRankConnected: boolean; geminiConnected: boolean }) => void;
  refreshKeyStatus: () => Promise<void>;
  toggleItem: (item: Omit<SavedCompareItem, 'savedAt'>) => void;
  removeItem: (categoryKey: string, slug: string) => void;
  clearAll: () => void;
  isSaved: (categoryKey: string, slug: string) => boolean;
  lastLimitNotice: string | null;
  clearNotice: () => void;
  keyModalOpen: boolean;
  setKeyModalOpen: (open: boolean) => void;
}

const STORAGE_KEY = 'beforebuy:compare-tray:v1';
const LEGACY_GENRANK_KEY = 'beforebuy:genrank-api-key:v1';
const LEGACY_GEMINI_KEY = 'beforebuy:gemini-api-key:v1';
const MAX_COMPARE_ITEMS = 3;

const CompareContext = createContext<CompareContextValue | null>(null);

export function CompareProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<SavedCompareItem[]>([]);
  const [genRankConnected, setGenRankConnected] = useState(false);
  const [geminiConnected, setGeminiConnected] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [lastLimitNotice, setLastLimitNotice] = useState<string | null>(null);
  const [keyModalOpen, setKeyModalOpen] = useState(false);

  const refreshKeyStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/beforebuy/session-keys', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        genRankConnected?: boolean;
        geminiConnected?: boolean;
      };
      setGenRankConnected(Boolean(data.genRankConnected));
      setGeminiConnected(Boolean(data.geminiConnected));
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setItems(parsed.slice(0, MAX_COMPARE_ITEMS));
        }
      }
      // Remove legacy plaintext API keys if any were stored in localStorage
      window.localStorage.removeItem(LEGACY_GENRANK_KEY);
      window.localStorage.removeItem(LEGACY_GEMINI_KEY);
    } catch {
      // ignore corrupted local storage
    } finally {
      setHydrated(true);
    }
    void refreshKeyStatus();
  }, [refreshKeyStatus]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore quota errors
    }
  }, [items, hydrated]);

  const setKeyStatus = useCallback(
    (status: { genRankConnected: boolean; geminiConnected: boolean }) => {
      setGenRankConnected(Boolean(status.genRankConnected));
      setGeminiConnected(Boolean(status.geminiConnected));
    },
    []
  );

  const toggleItem = useCallback((item: Omit<SavedCompareItem, 'savedAt'>) => {
    setItems((prev) => {
      const exists = prev.some(
        (x) => x.categoryKey === item.categoryKey && x.slug === item.slug
      );
      if (exists) {
        setLastLimitNotice(null);
        return prev.filter(
          (x) => !(x.categoryKey === item.categoryKey && x.slug === item.slug)
        );
      }
      if (prev.length >= MAX_COMPARE_ITEMS) {
        setLastLimitNotice('비교함에는 최대 3개까지 담을 수 있습니다. 하나를 비운 뒤 추가해 주세요.');
        return prev;
      }
      setLastLimitNotice(null);
      return [
        ...prev,
        {
          ...item,
          savedAt: new Date().toISOString(),
        },
      ];
    });
  }, []);

  const removeItem = useCallback((categoryKey: string, slug: string) => {
    setLastLimitNotice(null);
    setItems((prev) =>
      prev.filter((x) => !(x.categoryKey === categoryKey && x.slug === slug))
    );
  }, []);

  const clearAll = useCallback(() => {
    setLastLimitNotice(null);
    setItems([]);
  }, []);

  const isSaved = useCallback(
    (categoryKey: string, slug: string) =>
      items.some((x) => x.categoryKey === categoryKey && x.slug === slug),
    [items]
  );

  const clearNotice = useCallback(() => setLastLimitNotice(null), []);

  const value = useMemo<CompareContextValue>(
    () => ({
      items,
      genRankConnected,
      geminiConnected,
      setKeyStatus,
      refreshKeyStatus,
      toggleItem,
      removeItem,
      clearAll,
      isSaved,
      lastLimitNotice,
      clearNotice,
      keyModalOpen,
      setKeyModalOpen,
    }),
    [
      items,
      genRankConnected,
      geminiConnected,
      setKeyStatus,
      refreshKeyStatus,
      toggleItem,
      removeItem,
      clearAll,
      isSaved,
      lastLimitNotice,
      clearNotice,
      keyModalOpen,
    ]
  );

  return (
    <CompareContext.Provider value={value}>{children}</CompareContext.Provider>
  );
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) {
    throw new Error('useCompare must be used inside CompareProvider');
  }
  return ctx;
}
