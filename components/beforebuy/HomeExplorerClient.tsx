'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowRight, Loader2, Search } from 'lucide-react';
import { encodeSlugSegment } from '@/lib/beforebuy-types';
import { useCompare } from './CompareContext';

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

const QUICK_CHIPS = ['유모차', '로보락', '선크림', '매트리스'];

export function HomeExplorerClient() {
  const { genRankApiKey, setKeyModalOpen } = useCompare();

  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [slowNotice, setSlowNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<SearchHit | null>(null);
  const [searchedQuery, setSearchedQuery] = useState('');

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
      const headers: Record<string, string> = {};
      if (genRankApiKey) headers['x-genrank-key'] = genRankApiKey;
      const res = await fetch(
        `/api/beforebuy/search?q=${encodeURIComponent(trimmed)}`,
        { headers }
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

  const totalHits = (result?.categories.length ?? 0) + (result?.brands.length ?? 0);

  return (
    <section
      aria-label="품목 및 브랜드 검색"
      className="border border-[#DDD5C7] bg-[#FBF8F3] p-5 sm:p-8"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="lg:max-w-sm">
          <h2 className="font-editorial text-xl font-bold text-[#1A1917] sm:text-2xl">
            찾고 계신 물건이 있나요?
          </h2>
          <p className="mt-1 text-xs text-[#716B62] sm:text-[13px]">
            품목명이나 브랜드 이름으로 바로 확인해 보세요.
          </p>
        </div>

        <div className="w-full lg:max-w-xl">
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#716B62]"
                aria-hidden="true"
              />
              <input
                id="beforebuy-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="로보락, 부가부, 선크림, 매트리스…"
                className="w-full border border-[#C4B9A7] bg-white py-3 pl-10 pr-3 text-sm text-[#1A1917] placeholder:text-[#8E867B] focus:border-[#1A1917] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="shrink-0 bg-[#161513] px-5 py-3 text-sm font-semibold text-[#F5EFE6] transition-colors hover:bg-[#C84B2A] disabled:opacity-60"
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

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#716B62]">
            <span>추천 검색</span>
            {QUICK_CHIPS.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setQuery(term);
                  void runSearch(term);
                }}
                className="border-b border-[#C4B9A7] pb-px text-[#44403C] transition-colors hover:border-[#C84B2A] hover:text-[#C84B2A]"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      </div>

      {slowNotice && (
        <p className="mt-4 border border-[#DDD5C7] bg-white px-3.5 py-2.5 text-xs text-[#716B62]">
          자료를 불러오는 데 조금 더 걸리고 있습니다. 잠시만 기다려 주세요.
        </p>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 border border-[#C84B2A]/35 bg-[#FBF0EC] px-3.5 py-2.5 text-xs text-[#9C371D]"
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
        <div className="mt-5 border border-[#DDD5C7] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#C4B9A7] pb-2.5 text-xs">
            <span className="font-semibold text-[#1A1917]">
              &ldquo;{searchedQuery}&rdquo; 관련 결과 {totalHits}건
            </span>
            <span className="text-[#716B62]">
              {result.mode === 'live' ? '실시간 조회 포함' : '대표 7개 품목 기준'}
            </span>
          </div>

          {result.warning && (
            <p className="mt-2 text-xs text-[#9C371D]">{result.warning}</p>
          )}

          {totalHits === 0 ? (
            <div className="py-4 text-xs leading-relaxed text-[#716B62]">
              <p>현재 대표 7개 품목에서는 일치하는 항목이 없습니다.</p>
              <p className="mt-1">
                더 많은 품목을 찾으시려면 하단{' '}
                <button
                  type="button"
                  onClick={() => setKeyModalOpen(true)}
                  className="font-semibold text-[#C84B2A] underline underline-offset-4"
                >
                  추가 검색·판정 키 연결
                </button>
                에서 GenRank 무료 키를 연결해 주세요.
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              {result.categories.length > 0 && (
                <div>
                  <p className="mb-1 text-[11px] font-semibold text-[#716B62]">품목</p>
                  <div className="divide-y divide-[#EBE4D7]">
                    {result.categories.map((c) => (
                      <Link
                        key={c.key}
                        href={`/category/${encodeURIComponent(c.key)}`}
                        className="flex items-center justify-between gap-3 py-2 text-sm transition-colors hover:text-[#C84B2A]"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-[#1A1917]">{c.nameKo}</span>
                          <span className="ml-2 text-xs text-[#716B62]">{c.subtitle}</span>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#716B62]" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {result.brands.length > 0 && (
                <div>
                  <p className="mb-1 text-[11px] font-semibold text-[#716B62]">브랜드·제품</p>
                  <div className="divide-y divide-[#EBE4D7]">
                    {result.brands.map((b) => (
                      <Link
                        key={`${b.id}-${b.slug}`}
                        href={`/brand/${encodeSlugSegment(b.slug)}`}
                        className="flex items-center justify-between gap-3 py-2 text-sm transition-colors hover:text-[#C84B2A]"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-[#1A1917]">{b.name}</span>
                          <span className="ml-2 text-xs text-[#716B62]">
                            {b.categoryNameKo || 'GenRank 등록'}
                            {b.rankKo ? ` · 한국 ${b.rankKo}위` : ''}
                          </span>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#716B62]" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
