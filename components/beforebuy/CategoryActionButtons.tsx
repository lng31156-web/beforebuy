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
  dark?: boolean;
}

export function SaveCompareButton({
  categoryKey,
  categoryLabel,
  slug,
  name,
  rank,
  weekStart,
  compact = false,
  dark = false,
}: SaveCompareButtonProps) {
  const { isSaved, toggleItem } = useCompare();
  const saved = isSaved(categoryKey, slug);

  const cls = saved
    ? 'border-[#C84B2A] bg-[#C84B2A] text-white'
    : dark
      ? 'border-[#575148] bg-[#22201D] text-[#F5EFE6] hover:border-[#C9A96E]'
      : 'border-[#C4B9A7] bg-white text-[#1A1917] hover:border-[#1A1917]';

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
        compact ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-2 text-xs'
      } ${cls}`}
    >
      {saved ? (
        <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : (
        <Bookmark className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      <span>{saved ? '담김' : compact ? '담기' : '비교함에 담기'}</span>
    </button>
  );
}
