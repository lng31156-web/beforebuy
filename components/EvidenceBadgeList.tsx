'use client';

import type { EvidenceBadge } from '@/lib/types';

interface EvidenceBadgeListProps {
  badges: EvidenceBadge[];
  accentColor?: string;
  darkSurface?: boolean;
  className?: string;
}

const LIGHT_STYLE: Record<
  EvidenceBadge['type'],
  { dot: string; border: string; bg: string; text: string }
> = {
  keyword: {
    dot: '#0B0F19',
    border: '#DCE3EC',
    bg: '#F8FAFC',
    text: '#1E293B',
  },
  citation: {
    dot: '#059669',
    border: '#A7F3D0',
    bg: '#ECFDF5',
    text: '#065F46',
  },
  model_gap: {
    dot: '#DC2626',
    border: '#FECACA',
    bg: '#FEF2F2',
    text: '#991B1B',
  },
  competitor_quote: {
    dot: '#475569',
    border: '#CBD5E1',
    bg: '#F1F5F9',
    text: '#1E293B',
  },
};

const DARK_STYLE: Record<
  EvidenceBadge['type'],
  { dot: string; border: string; bg: string; text: string }
> = {
  keyword: {
    dot: '#94A3B8',
    border: 'rgba(255,255,255,0.16)',
    bg: 'rgba(255,255,255,0.06)',
    text: '#E2E8F0',
  },
  citation: {
    dot: '#34D399',
    border: 'rgba(52,211,153,0.35)',
    bg: 'rgba(16,185,129,0.12)',
    text: '#A7F3D0',
  },
  model_gap: {
    dot: '#F87171',
    border: 'rgba(248,113,113,0.4)',
    bg: 'rgba(220,38,38,0.16)',
    text: '#FECACA',
  },
  competitor_quote: {
    dot: '#CBD5E1',
    border: 'rgba(255,255,255,0.16)',
    bg: 'rgba(255,255,255,0.06)',
    text: '#E2E8F0',
  },
};

export function EvidenceBadgeList({
  badges,
  accentColor,
  darkSurface = false,
  className = '',
}: EvidenceBadgeListProps) {
  if (!badges || badges.length === 0) return null;

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {badges.map((badge, index) => {
        const tone = (darkSurface ? DARK_STYLE : LIGHT_STYLE)[badge.type] ?? LIGHT_STYLE.keyword;
        const dotColor =
          badge.type === 'keyword' && accentColor && !darkSurface
            ? accentColor
            : tone.dot;
        return (
          <span
            key={`${badge.label}-${index}`}
            title={badge.sourceDetail}
            style={{
              backgroundColor: tone.bg,
              borderColor: tone.border,
              color: tone.text,
            }}
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold leading-tight"
          >
            <span
              style={{ backgroundColor: dotColor }}
              className="h-1.5 w-1.5 shrink-0 rounded-full"
            />
            <span>근거: {badge.label}</span>
          </span>
        );
      })}
    </div>
  );
}
