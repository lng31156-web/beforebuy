'use client';

import { Activity, CheckSquare, TrendingUp } from 'lucide-react';
import type { CategoryTheme } from '@/lib/theme';
import type { PostCampaignKpi } from '@/lib/types';
import { DomainFavicon } from './DomainFavicon';

interface PostCampaignKpiSectionProps {
  kpi: PostCampaignKpi;
  theme: CategoryTheme;
}

export function PostCampaignKpiSection({
  kpi,
  theme,
}: PostCampaignKpiSectionProps) {
  return (
    <section id="post-campaign-kpi" className="editorial-card p-6 sm:p-8">
      <div className="border-b border-[#EEF2F6] pb-5">
        <p
          style={{ color: theme.accent }}
          className="font-mono text-[11px] font-bold uppercase tracking-widest"
        >
          Post-Campaign KPI · 집행 후 4주 추적 지표
        </p>
        <h2 className="mt-1.5 text-[22px] font-extrabold tracking-tight text-[#0B0F19] sm:text-2xl">
          4주 주간 추적 목표 &amp; GA4 AI 전환 체크리스트
        </h2>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <article className="editorial-subcard p-5">
          <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#64748B]">
            Mention Rate Lift ({kpi.mentionRateTarget.modelName})
          </p>
          <p className="mt-2.5 text-3xl font-extrabold text-[#0B0F19] tabular-nums">
            {kpi.mentionRateTarget.current}% →{' '}
            <span style={{ color: theme.accent }}>
              {kpi.mentionRateTarget.target}%
            </span>
          </p>
          <p
            style={{ color: theme.accentDark }}
            className="mt-2 inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums"
          >
            <TrendingUp className="h-3.5 w-3.5" />
            목표 상승폭 +{kpi.mentionRateTarget.lift}%p
          </p>
        </article>

        <article className="editorial-subcard p-5">
          <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#64748B]">
            Rank Delta ({kpi.rankDeltaTarget.modelName})
          </p>
          <p className="mt-2.5 text-2xl font-extrabold text-[#0B0F19]">
            {kpi.rankDeltaTarget.currentRankLabel} →{' '}
            <span style={{ color: theme.accent }}>
              {kpi.rankDeltaTarget.targetRankLabel}
            </span>
          </p>
          <p className="mt-2.5 font-mono text-xs font-semibold text-[#475569]">
            {kpi.rankDeltaTarget.deltaText}
          </p>
        </article>

        <article className="editorial-subcard p-5">
          <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#64748B]">
            Citation Share Targets (Top 3)
          </p>
          <div className="mt-3 space-y-2.5">
            {kpi.citationShareTargets.map((ct) => (
              <div
                key={ct.domain}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="flex min-w-0 items-center gap-2 font-mono font-semibold text-[#0B0F19]">
                  <DomainFavicon
                    domain={ct.domain}
                    size={18}
                    accentColor={theme.accent}
                    className="rounded"
                  />
                  <span className="truncate">{ct.domain}</span>
                </span>
                <span className="shrink-0 font-mono text-[11px] font-bold text-[#475569] tabular-nums">
                  {ct.currentMentions} →{' '}
                  <span style={{ color: theme.accent }}>{ct.targetMentions}회</span>
                </span>
              </div>
            ))}
          </div>
        </article>
      </div>

      <div className="mt-6 rounded-2xl bg-[#0B0F19] p-5 text-white sm:p-6">
        <p className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-white">
          <Activity style={{ color: theme.accent }} className="h-4 w-4" />
          비즈니스 전환 추적 체크리스트 (GA4 AI 레퍼럴 &amp; Branded Search)
        </p>
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {kpi.ga4Checklist.map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] p-3.5 text-[12.5px] leading-[1.68] text-[#E2E8F0]"
            >
              <CheckSquare
                style={{ color: theme.accent }}
                className="mt-0.5 h-4 w-4 shrink-0"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
