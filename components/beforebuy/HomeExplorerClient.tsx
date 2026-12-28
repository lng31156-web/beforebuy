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

export function HomeExplorerClient({
  categories,
}: {
  categories: HomeCategoryOption[];
}) {
  const router = useRouter();
  const { genRankApiKey, setKeyModalOpen } = useCompare();

  // Instant VS Pair selector
  const [catKey, setCatKey] = useState(categories[0]?.key || '');
  const selectedCat = categories.find((c) => c.key === catKey) ?? categories[0];
  const [slugA, setSlugA] = useState(selectedCat?.brands[0]?.slug || '');
  const [slugB, setSlugB] = useState(selectedCat?.brands[1]?.slug || '');

  // Live search state
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [slowNotice, setSlowNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<SearchHit | null>(null);
  const [searchedQuery, setSearchedQuery] = useState('');

  const handleCategoryChange = (nextKey: string) => {
    setCatKey(nextKey);
    const nextCat = categories.find((c) => c.key === nextKey);
    setSlugA(nextCat?.brands[0]?.slug || '');
    setSlugB(nextCat?.brands[1]?.slug || '');
  };

  const handleGoVs = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCat || !slugA || !slugB || slugA === slugB) return;
    router.push(
      `/vs/${encodeURIComponent(selectedCat.key)}/${encodeSlugSegment(slugA)}/${encodeSlugSegment(slugB)}`
    );
  };

  const runSearch = async (qInput: string) => {
    const trimmed = qInput.trim();
    if (trimmed.length < 2) {
      setErrorMsg('검색어는 2자 이상 입력해 주세요. (예: 유모차, 로보락, 선크림, 에어팟)');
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
              ? '요청이 몰려 잠시 대기해야 합니다. 30초 뒤 다시 검색해 주세요.'
              : '검색 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.')
        );
        setResult(null);
        return;
      }
      setResult(data as SearchHit);
    } catch {
      setErrorMsg('네트워크 응답이 원활하지 않습니다. 잠시 후 다시 시도해 주세요.');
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

  const sameBrand = slugA && slugB && slugA === slugB;
  const totalHits = (result?.categories.length ?? 0) + (result?.brands.length ?? 0);

  return (
    <section
      aria-label="검색 및 두 제품 바로 견주기"
      className="grid gap-6 border-y border-[#E2DDD4] py-6 lg:grid-cols-12 lg:gap-8"
    >
      {/* Left: Search */}
      <div className="lg:col-span-7">
        <label
          htmlFor="beforebuy-search-input"
          className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#57534E]"
        >
          품목·브랜드 검색
        </label>
        <form onSubmit={handleSearchSubmit} className="mt-2 flex gap-2">
          <div className="relative flex-1 min-w-0">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#57534E]"
              aria-hidden="true"
            />
            <input
              id="beforebuy-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="예: 로보락, 부가부, 선크림, 에어팟"
              className="w-full border border-[#C8C0B4] bg-white py-2.5 pl-9 pr-3 text-sm text-[#18181B] placeholder:text-[#78716C] focus:border-[#18181B] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="shrink-0 bg-[#18181B] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B9381F] disabled:opacity-60"
          >
            {loading ? (
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="h-4 w-4 animate-spin" />
                조회
              </span>
            ) : (
              '찾기'
            )}
          </button>
        </form>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#57534E]">
          <span>자주 찾는 검색:</span>
          {['유모차', '로보락', '매트리스', '라운드랩', '노트북'].map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => {
                setQuery(term);
                void runSearch(term);
              }}
              className="underline decoration-[#C8C0B4] underline-offset-2 hover:text-[#18181B] hover:decoration-[#18181B]"
            >
              {term}
            </button>
          ))}
        </div>

        {slowNotice && (
          <p className="mt-3 border border-[#E2DDD4] bg-[#FFFFFF] px-3 py-2 text-xs text-[#57534E]">
            GenRank API 응답이 다소 길어지고 있습니다. 최대 12초 내로 결과를 정리해 보여드립니다.
          </p>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 border border-[#B9381F]/35 bg-[#FEF2EE] px-3 py-2.5 text-xs text-[#9A2E19]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="flex-1">
              <p>{errorMsg}</p>
              <button
                type="button"
                onClick={() => void runSearch(query)}
                className="mt-1 font-semibold underline underline-offset-2"
              >
                다시 시도
              </button>
            </div>
          </div>
        )}

        {result && !loading && (
          <div className="mt-4 border border-[#E2DDD4] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DDD4] pb-2 text-xs">
              <span className="font-semibold text-[#18181B]">
                &ldquo;{searchedQuery}&rdquo; 검색 결과 {totalHits}건
              </span>
              <span className="text-[#57534E]">
                {result.mode === 'live' ? '실시간 GenRank 조회 포함' : '검증 스냅샷 기준'}
              </span>
            </div>

            {result.warning && (
              <p className="mt-2 text-xs text-[#9A2E19]">{result.warning}</p>
            )}

            {totalHits === 0 ? (
              <div className="py-4 text-xs leading-relaxed text-[#57534E]">
                <p>현재 검증된 7개 대표 품목에서 일치하는 결과를 찾지 못했습니다.</p>
                <p className="mt-1">
                  더 많은 카테고리·브랜드를 실시간으로 조회하려면{' '}
                  <button
                    type="button"
                    onClick={() => setKeyModalOpen(true)}
                    className="font-semibold text-[#B9381F] underline underline-offset-2"
                  >
                    GenRank 실시간 조회 키
                  </button>
                  를 연결하거나 위 대표 품목에서 직접 골라보세요.
                </p>
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                {result.categories.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold text-[#57534E]">품목</p>
                    <div className="divide-y divide-[#E2DDD4]">
                      {result.categories.map((c) => (
                        <Link
                          key={c.key}
                          href={`/category/${encodeURIComponent(c.key)}`}
                          className="flex items-center justify-between gap-3 py-2 text-sm hover:bg-[#F8F6F1]"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold text-[#18181B]">{c.nameKo}</span>
                            <span className="ml-2 text-xs text-[#57534E]">{c.subtitle}</span>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#57534E]" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {result.brands.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold text-[#57534E]">브랜드·제품</p>
                    <div className="divide-y divide-[#E2DDD4]">
                      {result.brands.map((b) => (
                        <Link
                          key={`${b.id}-${b.slug}`}
                          href={`/brand/${encodeSlugSegment(b.slug)}`}
                          className="flex items-center justify-between gap-3 py-2 text-sm hover:bg-[#F8F6F1]"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold text-[#18181B]">{b.name}</span>
                            <span className="ml-2 text-xs text-[#57534E]">
                              {b.categoryNameKo || 'GenRank 등록'}
                              {b.rankKo ? ` · 한국 ${b.rankKo}위` : ''}
                            </span>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#57534E]" />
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

      {/* Right: Direct 1:1 VS Picker */}
      <div className="border-t border-[#E2DDD4] pt-5 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#B9381F]">
          전날 밤 1:1 대조
        </p>
        <h2 className="mt-1 font-editorial text-lg font-bold text-[#18181B]">
          고민 중인 두 제품 바로 견주기
        </h2>
        <form onSubmit={handleGoVs} className="mt-3 space-y-2.5">
          <select
            aria-label="비교할 품목 선택"
            value={catKey}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className="w-full border border-[#C8C0B4] bg-white px-3 py-2 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none"
          >
            {categories.map((c) => (
              <option key={c.key} value={c.key}>
                {c.shortLabel} ({c.nameKo})
              </option>
            ))}
          </select>

          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <select
              aria-label="첫 번째 제품 선택"
              value={slugA}
              onChange={(e) => setSlugA(e.target.value)}
              className="min-w-0 w-full border border-[#C8C0B4] bg-white px-2.5 py-2 text-xs text-[#18181B] focus:border-[#18181B] focus:outline-none sm:text-sm"
            >
              {selectedCat?.brands.map((b) => (
                <option key={`a-${b.slug}`} value={b.slug}>
                  {b.rank}위 · {b.name}
                </option>
              ))}
            </select>
            <span className="text-xs font-semibold text-[#57534E]">vs</span>
            <select
              aria-label="두 번째 제품 선택"
              value={slugB}
              onChange={(e) => setSlugB(e.target.value)}
              className="min-w-0 w-full border border-[#C8C0B4] bg-white px-2.5 py-2 text-xs text-[#18181B] focus:border-[#18181B] focus:outline-none sm:text-sm"
            >
              {selectedCat?.brands.map((b) => (
                <option key={`b-${b.slug}`} value={b.slug}>
                  {b.rank}위 · {b.name}
                </option>
              ))}
            </select>
          </div>

          {sameBrand && (
            <p className="text-xs text-[#B9381F]">서로 다른 두 제품을 선택해 주세요.</p>
          )}

          <button
            type="submit"
            disabled={Boolean(sameBrand)}
            className="inline-flex w-full items-center justify-center gap-1.5 bg-[#B9381F] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#9A2E19] disabled:opacity-50"
          >
            <span>두 제품 대조표 열기</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </section>
  );
}
