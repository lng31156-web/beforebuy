'use client';

import Link from 'next/link';
import { ArrowRight, X } from 'lucide-react';
import { encodeSlugSegment } from '@/lib/beforebuy-types';
import { useCompare } from './CompareContext';

export interface RankLookupEntry {
  categoryKey: string;
  slug: string;
  rank: number;
  weekStart: string;
}

export function CompareTray({
  rankLookup,
}: {
  rankLookup: RankLookupEntry[];
}) {
  const { items, removeItem, clearAll, lastLimitNotice, clearNotice } = useCompare();

  if (items.length === 0 && !lastLimitNotice) return null;

  const lookupMap = new Map<string, RankLookupEntry>();
  for (const r of rankLookup) {
    lookupMap.set(`${r.categoryKey}::${r.slug}`, r);
  }

  // Prefer pairing two items from the same category for direct /vs URL
  let vsHref: string | null = null;
  let vsLabel = '두 제품 견주기';
  if (items.length >= 2) {
    const byCategory = new Map<string, typeof items>();
    for (const item of items) {
      const group = byCategory.get(item.categoryKey) ?? [];
      group.push(item);
      byCategory.set(item.categoryKey, group);
    }
    for (const [catKey, group] of byCategory) {
      if (group.length >= 2) {
        vsHref = `/vs/${encodeURIComponent(catKey)}/${encodeSlugSegment(group[0].slug)}/${encodeSlugSegment(group[1].slug)}`;
        vsLabel = `${group[0].name} vs ${group[1].name}`;
        break;
      }
    }
  }

  return (
    <div
      role="region"
      aria-label="비교함 및 관심 제품"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#C8C0B4] bg-[#FFFFFF]"
    >
      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
        {lastLimitNotice && (
          <div className="mb-2 flex items-center justify-between gap-2 border border-[#B9381F]/30 bg-[#FEF2EE] px-3 py-1.5 text-xs text-[#9A2E19]">
            <span>{lastLimitNotice}</span>
            <button
              type="button"
              onClick={clearNotice}
              className="shrink-0 font-medium underline"
            >
              닫기
            </button>
          </div>
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#18181B] tabular-nums">
              비교함 {items.length}/3
            </span>
            {items.map((item) => {
              const latest = lookupMap.get(`${item.categoryKey}::${item.slug}`);
              const delta =
                latest && item.savedRank !== null
                  ? item.savedRank - latest.rank
                  : null;
              return (
                <span
                  key={`${item.categoryKey}::${item.slug}`}
                  className="inline-flex max-w-[230px] items-center gap-1.5 border border-[#E2DDD4] bg-[#F8F6F1] px-2.5 py-1 text-xs text-[#18181B]"
                >
                  <Link
                    href={`/brand/${encodeSlugSegment(item.slug)}`}
                    className="truncate font-medium hover:underline"
                  >
                    {item.name}
                  </Link>
                  {delta !== null && delta !== 0 && (
                    <span
                      className={`shrink-0 tabular-nums font-semibold ${
                        delta > 0 ? 'text-[#166534]' : 'text-[#B9381F]'
                      }`}
                    >
                      {delta > 0 ? `+${delta}` : delta}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeItem(item.categoryKey, item.slug)}
                    aria-label={`${item.name} 비교함에서 제거`}
                    className="shrink-0 text-[#57534E] hover:text-[#18181B]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              );
            })}
          </div>
          <div className="flex items-center gap-3">
            {vsHref ? (
              <Link
                href={vsHref}
                className="inline-flex items-center gap-1.5 bg-[#18181B] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B9381F]"
              >
                <span className="max-w-[220px] truncate">{vsLabel}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Link>
            ) : (
              <span className="text-xs text-[#57534E]">
                같은 품목 2개를 담으면 바로 견줍니다
              </span>
            )}
            <button
              type="button"
              onClick={clearAll}
              className="shrink-0 text-xs text-[#57534E] underline underline-offset-2 hover:text-[#18181B]"
            >
              비우기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
