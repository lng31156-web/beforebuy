'use client';

import { BarChart2, ShieldCheck, XCircle } from 'lucide-react';
import type { CategoryTheme } from '@/lib/theme';
import type { ProofOfDataComparison } from '@/lib/types';

interface ProofOfDataSectionProps {
  proofOfData: ProofOfDataComparison;
  theme: CategoryTheme;
}

export function ProofOfDataSection({
  proofOfData,
  theme,
}: ProofOfDataSectionProps) {
  const { baseline, geoPlan, scoreDelta, baselineSample } = proofOfData;

  const bars = [
    {
      label: '1위 핵심 추천 키워드 반영률',
      base: baseline.keywordCoverage,
      geo: geoPlan.keywordCoverage,
      unit: '%',
      max: 100,
    },
    {
      label: '상위 인용 도메인(Top 3) 적중률',
      base: baseline.citationHitRate,
      geo: geoPlan.citationHitRate,
      unit: '%',
      max: 100,
    },
    {
      label: '원본 실측 데이터 근거 인용 건수',
      base: baseline.verifiedDataPoints,
      geo: geoPlan.verifiedDataPoints,
      unit: '건',
      max: Math.max(10, geoPlan.verifiedDataPoints + 2),
    },
  ];

  return (
    <section id="proof-of-data" className="editorial-card p-6 sm:p-8">
      <div className="flex flex-col gap-3 border-b border-[#EEF2F6] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p
            style={{ color: theme.accent }}
            className="font-mono text-[11px] font-bold uppercase tracking-widest"
          >
            Proof of Data · GenRank 데이터 정합도 검증 (Data Grounding)
          </p>
          <h2 className="mt-1.5 text-[22px] font-extrabold tracking-tight text-[#0B0F19] sm:text-2xl">
            일반 AI 단독 기획 vs GenRank 연동 GEO 기획
          </h2>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#0B0F19] px-3.5 py-1.5 font-mono text-xs font-bold text-white">
          <BarChart2 className="h-3.5 w-3.5" />
          데이터 정합도 +{scoreDelta}점
        </span>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <article className="editorial-subcard flex flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#64748B]">
                <XCircle className="h-4 w-4 text-[#94A3B8]" />
                {baselineSample.label}
              </span>
              <span className="rounded-full border border-[#DCE3EC] bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#64748B]">
                NO DATA
              </span>
            </div>

            <div className="mt-5 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold leading-none tracking-tight text-[#64748B] tabular-nums sm:text-5xl">
                {baseline.geoReadinessScore}점
              </span>
              <span className="font-mono text-xs font-semibold text-[#94A3B8]">
                / 100점
              </span>
            </div>

            <p className="mt-4 border-l-2 border-[#CBD5E1] pl-3.5 text-[13.5px] leading-[1.7] text-[#64748B]">
              “{baselineSample.sampleOutput}”
            </p>
          </div>

          <p className="mt-5 border-t border-[#E5EAF1] pt-3.5 text-[12px] font-medium text-[#64748B]">
            접근 채널: {baselineSample.channelApproach}
          </p>
        </article>

        <article className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#0B0F19] bg-[#0B0F19] p-5 text-white shadow-[0_14px_34px_-18px_rgba(11,15,25,0.4)] sm:p-6">
          <span
            style={{ backgroundColor: theme.accent }}
            className="absolute inset-x-0 top-0 h-1.5"
          />
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-white">
                <ShieldCheck
                  style={{ color: theme.accent }}
                  className="h-4 w-4"
                />
                GenRank 연동 GEO 기획 (실측 근거)
              </span>
              <span
                style={{ backgroundColor: theme.accent }}
                className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold text-white"
              >
                DATA-GROUNDED
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-baseline gap-3">
              <span className="text-4xl font-extrabold leading-none tracking-tight text-white tabular-nums sm:text-5xl">
                {geoPlan.geoReadinessScore}점
              </span>
              <span
                style={{ color: theme.border }}
                className="font-mono text-base font-bold tabular-nums"
              >
                (+{scoreDelta}점 정합도)
              </span>
            </div>

            <p className="mt-4 text-[13.5px] leading-[1.7] text-[#CBD5E1]">
              1위 핵심 키워드{' '}
              <strong className="font-bold text-white">
                {geoPlan.matchedKeywords.length}개
              </strong>
              와 상위 인용 도메인{' '}
              <strong className="font-bold text-white">
                {geoPlan.matchedDomains.join(', ') || '-'}
              </strong>
              , 원본 실측 수치{' '}
              <strong className="font-bold text-white">
                {geoPlan.verifiedDataPoints}건
              </strong>
              을 코드로 직접 교차 검증해 반영했습니다.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-1.5 border-t border-white/10 pt-3.5">
            {geoPlan.matchedKeywords.slice(0, 4).map((kw) => (
              <span
                key={kw}
                className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#E2E8F0]"
              >
                ✓ {kw}
              </span>
            ))}
          </div>
        </article>
      </div>

      <div className="mt-6 grid gap-3.5 border-t border-[#EEF2F6] pt-6 md:grid-cols-3">
        {bars.map((bar) => (
          <div key={bar.label} className="editorial-subcard p-4">
            <p className="text-[12.5px] font-bold text-[#0B0F19]">{bar.label}</p>
            <div className="mt-3.5 space-y-2.5">
              <div>
                <div className="mb-1.5 flex justify-between font-mono text-[11px] font-semibold text-[#64748B]">
                  <span>일반 AI</span>
                  <span className="tabular-nums">
                    {bar.base}
                    {bar.unit}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                  <div
                    className="h-full rounded-full bg-[#94A3B8] transition-all duration-500"
                    style={{ width: `${Math.min(100, (bar.base / bar.max) * 100)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="mb-1.5 flex justify-between font-mono text-[11px] font-bold text-[#0B0F19]">
                  <span>GenRank 연동</span>
                  <span style={{ color: theme.accentDark }} className="tabular-nums">
                    {bar.geo}
                    {bar.unit}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, (bar.geo / bar.max) * 100)}%`,
                      backgroundColor: theme.accent,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-4 text-[11.5px] leading-[1.6] text-[#64748B]">
        ※ 본 점수는 현재 GenRank.com 인덱스(1위 추천 키워드·상위 인용 도메인·실측 수치)가 기획안에 누락 없이 반영된 정도를 코드로 검증한 <strong className="font-semibold text-[#334155]">데이터 정합도(Data Grounding)</strong>이며, 실제 AI 추천 순위 상승 효과는 하단 4주 추적 KPI로 검증합니다.
      </p>
    </section>
  );
}
