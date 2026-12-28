'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { encodeSlugSegment } from '@/lib/beforebuy-types';

export interface HomeCategoryOption {
  key: string;
  shortLabel: string;
  nameKo: string;
  brands: Array<{ slug: string; name: string; rank: number }>;
}

export function HeroDecisionPicker({
  categories,
  defaultCategoryKey,
}: {
  categories: HomeCategoryOption[];
  defaultCategoryKey?: string;
}) {
  const router = useRouter();
  const initialCat =
    categories.find((c) => c.key === defaultCategoryKey) ?? categories[0];

  const [catKey, setCatKey] = useState(initialCat?.key || '');
  const selectedCat = categories.find((c) => c.key === catKey) ?? categories[0];
  const [slugA, setSlugA] = useState(selectedCat?.brands[0]?.slug || '');
  const [slugB, setSlugB] = useState(selectedCat?.brands[1]?.slug || '');

  const handleCategoryChange = (nextKey: string) => {
    setCatKey(nextKey);
    const nextCat = categories.find((c) => c.key === nextKey);
    setSlugA(nextCat?.brands[0]?.slug || '');
    setSlugB(nextCat?.brands[1]?.slug || '');
  };

  const sameBrand = Boolean(slugA && slugB && slugA === slugB);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCat || !slugA || !slugB || sameBrand) return;
    router.push(
      `/vs/${encodeURIComponent(selectedCat.key)}/${encodeSlugSegment(slugA)}/${encodeSlugSegment(slugB)}`
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="두 후보 바로 판정 시작"
      className="space-y-3 border border-[#3E3A33] bg-[#1D1B18] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-xs font-semibold text-[#C9A96E]">
          1:1 최종 판정 시작하기
        </p>
        <span className="text-[11px] text-[#A8A095]">키 없이 바로 실행</span>
      </div>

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
  );
}
