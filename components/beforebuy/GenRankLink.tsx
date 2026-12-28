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
  dark?: boolean;
  className?: string;
}

export function GenRankLink({
  kind,
  slug,
  lang = 'ko',
  label,
  weekStart,
  compact = false,
  dark = false,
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
      ? `GenRank ${langBadge} 원문`
      : kind === 'question'
        ? `GenRank 질문 원문`
        : 'GenRank.com');

  const linkCls = dark
    ? 'border-[#C9A96E]/50 text-[#F5EFE6] hover:border-[#C9A96E] hover:text-[#C9A96E]'
    : 'border-[#C4B9A7] text-[#44403C] hover:border-[#1A1917] hover:text-[#1A1917]';

  const dateCls = dark ? 'text-[#A8A095]' : 'text-[#716B62]';

  return (
    <span className={`inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs ${className}`}>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center gap-1 border-b pb-px font-medium transition-colors ${linkCls}`}
      >
        <span>{text}</span>
        <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
      </a>
      {weekStart && !compact && (
        <span className={`tabular-nums ${dateCls}`}>{weekStart} 기준</span>
      )}
    </span>
  );
}
