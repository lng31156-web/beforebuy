'use client';

import { Bookmark, Check } from 'lucide-react';
import { useCompare } from './CompareContext';

interface SaveCompareButtonProps {
  categoryKey: string;
  categoryLabel: string;
  slug: string;
  name: string;
  rank: number | null;
  weekStart: string;
  compact?: boolean;
}

export function SaveCompareButton({
  categoryKey,
  categoryLabel,
  slug,
  name,
  rank,
  weekStart,
  compact = false,
}: SaveCompareButtonProps) {
  const { isSaved, toggleItem } = useCompare();
  const saved = isSaved(categoryKey, slug);

  return (
    <button
      type="button"
      onClick={() =>
        toggleItem({
          categoryKey,
          categoryLabel,
          slug,
          name,
          savedRank: rank,
          savedWeekStart: weekStart,
        })
      }
      aria-pressed={saved}
      className={`inline-flex shrink-0 items-center gap-1 border font-medium transition-colors ${
        compact ? 'px-2 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
      } ${
        saved
          ? 'border-[#18181B] bg-[#18181B] text-white'
          : 'border-[#C8C0B4] bg-white text-[#18181B] hover:border-[#18181B]'
      }`}
    >
      {saved ? (
        <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : (
        <Bookmark className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      <span>{saved ? '담김' : compact ? '담기' : '비교함 담기'}</span>
    </button>
  );
}
