import { ArrowUpRight } from 'lucide-react';
import {
  genRankCategoryUrl,
  genRankHomeUrl,
  genRankQuestionUrl,
  type GenRankLang,
} from '@/lib/beforebuy-types';

interface GenRankLinkProps {
  kind: 'category' | 'question' | 'home';
  slug?: string;
  lang?: GenRankLang;
  label?: string;
  weekStart?: string;
  compact?: boolean;
  className?: string;
}

export function GenRankLink({
  kind,
  slug,
  lang = 'ko',
  label,
  weekStart,
  compact = false,
  className = '',
}: GenRankLinkProps) {
  const href =
    kind === 'category' && slug
      ? genRankCategoryUrl(slug, lang)
      : kind === 'question' && slug
        ? genRankQuestionUrl(slug, lang)
        : genRankHomeUrl(lang);

  const langBadge = lang === 'ko' ? '한국' : lang === 'en' ? '북미' : '일본';
  const text =
    label ||
    (kind === 'category'
      ? `GenRank ${langBadge} 원본`
      : kind === 'question'
        ? `GenRank 질문 원본`
        : 'GenRank.com');

  return (
    <span className={`inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-xs ${className}`}>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 border-b border-[#C8C0B4] pb-px font-medium text-[#3F3F46] transition-colors hover:border-[#18181B] hover:text-[#18181B]"
      >
        <span>{text}</span>
        <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
      </a>
      {weekStart && !compact && (
        <span className="tabular-nums text-[#57534E]">측정 주 {weekStart}</span>
      )}
    </span>
  );
}
