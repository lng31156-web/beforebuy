'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, Loader2, Search } from 'lucide-react';
import { encodeSlugSegment } from '@/lib/beforebuy-types';
import { useCompare } from './CompareContext';

export interface HomeCategoryOption {
  key: string;
  shortLabel: string;
  nameKo: string;
  brands: Array<{ slug: string; name: string; rank: number }>;
}

interface SearchHit {
  categories: Array<{
    key: string;
    nameKo: string;
    source: 'snapshot' | 'live';
    subtitle: string;
  }>;
  brands: Array<{
    id: string;
    slug: string;
    name: string;
    categoryKey: string | null;
    categoryNameKo: string | null;
    rankKo: number | null;
    source: 'snapshot' | 'live';
  }>;
  mode: 'snapshot' | 'live';
  warning?: string;
}

export function HomeWorkbenchClient({
  categories,
  defaultCategoryKey,
}: {
  categories: HomeCategoryOption[];
  defaultCategoryKey?: string;
}) {
  const router = useRouter();
  const { genRankConnected, setKeyModalOpen } = useCompare();

  const [tab, setTab] = useState<'search' | 'compare'>('search');

  // Search tab state
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [slowNotice, setSlowNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<SearchHit | null>(null);
  const [searchedQuery, setSearchedQuery] = useState('');

  // Compare tab state
  const initialCat =
    categories.find((c) => c.key === defaultCategoryKey) ?? categories[0];
  const [catKey, setCatKey] = useState(initialCat?.key || '');
  const selectedCat = categories.find((c) => c.key === catKey) ?? categories[0];
  const [slugA, setSlugA] = useState(selectedCat?.brands[0]?.slug || '');
  const [slugB, setSlugB] = useState(selectedCat?.brands[1]?.slug || '');

  const runSearch = async (qInput: string) => {
    const trimmed = qInput.trim();
    if (trimmed.length < 2) {
      setErrorMsg('찾으시는 품목이나 브랜드를 2자 이상 적어 주세요.');
      setResult(null);
      return;
    }

    setLoading(true);
    setSlowNotice(false);
    setErrorMsg(null);
    setSearchedQuery(trimmed);

    const slowTimer = window.setTimeout(() => setSlowNotice(true), 2500);
    try {
      const res = await fetch(
        `/api/beforebuy/search?q=${encodeURIComponent(trimmed)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          data?.error ||
            (res.status === 429
              ? '조회가 잠시 몰렸습니다. 30초 뒤에 다시 찾아 주세요.'
              : '잠시 조회가 원활하지 않습니다. 조금 뒤 다시 시도해 주세요.')
        );
        setResult(null);
        return;
      }
      setResult(data as SearchHit);
    } catch {
      setErrorMsg('연결이 고르지 않습니다. 잠시 후 다시 시도해 주세요.');
      setResult(null);
    } finally {
      window.clearTimeout(slowTimer);
      setSlowNotice(false);
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch(query);
  };

  const handleCategoryChange = (nextKey: string) => {
    setCatKey(nextKey);
    const nextCat = categories.find((c) => c.key === nextKey);
    setSlugA(nextCat?.brands[0]?.slug || '');
    setSlugB(nextCat?.brands[1]?.slug || '');
  };

  const sameBrand = Boolean(slugA && slugB && slugA === slugB);

  const handleCompareSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCat || !slugA || !slugB || sameBrand) return;
    router.push(
      `/vs/${encodeURIComponent(selectedCat.key)}/${encodeSlugSegment(slugA)}/${encodeSlugSegment(slugB)}`
    );
  };

  const totalHits = (result?.categories.length ?? 0) + (result?.brands.length ?? 0);

  return (
    <div className="border border-[#3E3A33] bg-[#1D1B18] p-4 sm:p-5">
      {/* 2-Tab Switcher */}
      <div
        role="tablist"
        aria-label="검색 또는 바로 판정 선택"
        className="mb-4 grid grid-cols-2 border border-[#3E3A33] bg-[#161513]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'search'}
          onClick={() => setTab('search')}
          className={`px-3 py-2.5 text-xs font-semibold transition-colors sm:text-[13px] ${
            tab === 'search'
              ? 'bg-[#C84B2A] text-white'
              : 'text-[#CFC7BB] hover:text-[#F5EFE6]'
          }`}
        >
          품목·브랜드 검색
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'compare'}
          onClick={() => setTab('compare')}
          className={`px-3 py-2.5 text-xs font-semibold transition-colors sm:text-[13px] ${
            tab === 'compare'
              ? 'bg-[#C84B2A] text-white'
              : 'text-[#CFC7BB] hover:text-[#F5EFE6]'
          }`}
        >
          두 후보 바로 판정
        </button>
      </div>

      {tab === 'search' ? (
        <div className="space-y-3">
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A8A095]"
                aria-hidden="true"
              />
              <input
                id="beforebuy-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="공기청정기, 커피머신, 로보락, 선크림…"
                className="w-full border border-[#4B463E] bg-[#161513] py-3 pl-10 pr-3 text-sm text-[#F5EFE6] placeholder:text-[#8E867B] focus:border-[#C9A96E] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="shrink-0 bg-[#C84B2A] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#AE3E20] disabled:opacity-60"
            >
              {loading ? (
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  찾는 중
                </span>
              ) : (
                '찾기'
              )}
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A8A095]">
            {genRankConnected ? (
              <span className="inline-flex items-center gap-1.5 text-[#7BC49B]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#7BC49B]" />
                실시간 전체 품목 검색 연결됨
              </span>
            ) : (
              <span>
                기본 데이터 검색 · 다른 품목은{' '}
                <button
                  type="button"
                  onClick={() => setKeyModalOpen(true)}
                  className="font-semibold text-[#C9A96E] underline underline-offset-4 hover:text-[#F5EFE6]"
                >
                  실시간 키 연결
                </button>
              </span>
            )}
          </div>

          {slowNotice && (
            <p className="border border-[#3E3A33] bg-[#161513] px-3 py-2 text-xs text-[#CFC7BB]">
              자료를 불러오는 데 조금 더 걸리고 있습니다. 잠시만 기다려 주세요.
            </p>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 border border-[#E87A5D]/40 bg-[#2C1A15] px-3 py-2.5 text-xs text-[#F4B8A8]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="flex-1">
                <p>{errorMsg}</p>
                <button
                  type="button"
                  onClick={() => void runSearch(query)}
                  className="mt-1 font-semibold underline underline-offset-4"
                >
                  다시 찾아보기
                </button>
              </div>
            </div>
          )}

          {result && !loading && (
            <div className="max-h-60 overflow-y-auto border border-[#3E3A33] bg-[#161513] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#3E3A33] pb-2 text-[11px]">
                <span className="font-semibold text-[#F5EFE6]">
                  &ldquo;{searchedQuery}&rdquo; 결과 {totalHits}건
                </span>
                <span className="text-[#C9A96E]">
                  {result.mode === 'live' ? '실시간 조회 포함' : '기본 데이터'}
                </span>
              </div>

              {result.warning && (
                <p className="mt-2 text-[11px] text-[#E87A5D]">{result.warning}</p>
              )}

              {totalHits === 0 ? (
                <div className="py-3 text-xs leading-relaxed text-[#A8A095]">
                  <p>일치하는 항목을 찾지 못했습니다.</p>
                  {!genRankConnected && (
                    <p className="mt-1">
                      더 많은 품목을 찾으시려면{' '}
                      <button
                        type="button"
                        onClick={() => setKeyModalOpen(true)}
                        className="font-semibold text-[#C9A96E] underline underline-offset-4"
                      >
                        실시간 키 연결
                      </button>
                      을 이용해 주세요.
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-2.5 space-y-2.5">
                  {result.categories.length > 0 && (
                    <div>
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#A8A095]">
                        품목
                      </p>
                      <div className="divide-y divide-[#2C2A26]">
                        {result.categories.map((c) => (
                          <Link
                            key={c.key}
                            href={`/category/${encodeURIComponent(c.key)}`}
                            className="flex items-center justify-between gap-3 py-2 text-xs transition-colors hover:text-[#C9A96E]"
                          >
                            <div className="min-w-0">
                              <span className="font-semibold text-[#F5EFE6]">{c.nameKo}</span>
                              <span className="ml-2 text-[11px] text-[#A8A095]">{c.subtitle}</span>
                            </div>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#A8A095]" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {result.brands.length > 0 && (
                    <div>
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#A8A095]">
                        브랜드·제품
                      </p>
                      <div className="divide-y divide-[#2C2A26]">
                        {result.brands.map((b) => (
                          <Link
                            key={`${b.id}-${b.slug}`}
                            href={`/brand/${encodeSlugSegment(b.slug)}`}
                            className="flex items-center justify-between gap-3 py-2 text-xs transition-colors hover:text-[#C9A96E]"
                          >
                            <div className="min-w-0">
                              <span className="font-semibold text-[#F5EFE6]">{b.name}</span>
                              <span className="ml-2 text-[11px] text-[#A8A095]">
                                {b.categoryNameKo || 'GenRank 등록'}
                                {b.rankKo ? ` · 한국 ${b.rankKo}위` : ''}
                              </span>
                            </div>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#A8A095]" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <form
          onSubmit={handleCompareSubmit}
          aria-label="두 후보 바로 판정 시작"
          className="space-y-3"
        >
          <select
            id="hero-category-select"
            aria-label="비교할 품목 선택"
            value={catKey}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className="w-full border border-[#4B463E] bg-[#161513] px-3 py-2.5 text-sm text-[#F5EFE6] focus:border-[#C9A96E] focus:outline-none"
          >
            {categories.map((c) => (
              <option key={c.key} value={c.key}>
                {c.shortLabel} ({c.nameKo})
              </option>
            ))}
          </select>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
            <select
              id="hero-brand-a"
              aria-label="첫 번째 후보 선택"
              value={slugA}
              onChange={(e) => setSlugA(e.target.value)}
              className="min-w-0 w-full border border-[#4B463E] bg-[#161513] px-3 py-2.5 text-xs text-[#F5EFE6] focus:border-[#C9A96E] focus:outline-none sm:text-sm"
            >
              {selectedCat?.brands.map((b) => (
                <option key={`ha-${b.slug}`} value={b.slug}>
                  {b.rank}위 · {b.name}
                </option>
              ))}
            </select>
            <span className="hidden font-editorial text-xs italic text-[#A8A095] sm:inline">
              vs
            </span>
            <select
              id="hero-brand-b"
              aria-label="두 번째 후보 선택"
              value={slugB}
              onChange={(e) => setSlugB(e.target.value)}
              className="min-w-0 w-full border border-[#4B463E] bg-[#161513] px-3 py-2.5 text-xs text-[#F5EFE6] focus:border-[#C9A96E] focus:outline-none sm:text-sm"
            >
              {selectedCat?.brands.map((b) => (
                <option key={`hb-${b.slug}`} value={b.slug}>
                  {b.rank}위 · {b.name}
                </option>
              ))}
            </select>
          </div>

          {sameBrand && (
            <p className="text-xs text-[#E87A5D]">서로 다른 두 후보를 골라 주세요.</p>
          )}

          <button
            type="submit"
            disabled={sameBrand}
            className="inline-flex w-full items-center justify-center gap-2 bg-[#C84B2A] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#AE3E20] disabled:opacity-50"
          >
            <span>내 기준으로 판정받기</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      )}
    </div>
  );
}
