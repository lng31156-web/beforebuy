'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Globe2,
  MessageSquareQuote,
  TrendingUp,
} from 'lucide-react';
import { ALERT_CRIMSON, type CategoryTheme } from '@/lib/theme';
import type { GapAnalysis, GenRankData } from '@/lib/types';
import { DomainFavicon } from './DomainFavicon';

interface RankingComparisonProps {
  genRankData: GenRankData;
  gapAnalysis: GapAnalysis;
  theme: CategoryTheme;
}

export function RankingComparison({
  genRankData,
  gapAnalysis,
  theme,
}: RankingComparisonProps) {
  const [activeTab, setActiveTab] = useState<'answers' | 'citations'>('answers');

  return (
    <section id="ranking-comparison" className="editorial-card space-y-6 p-6 sm:p-8">
      <div className="flex flex-col gap-3 border-b border-[#EEF2F6] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p
            style={{ color: theme.accent }}
            className="font-mono text-[11px] font-bold uppercase tracking-widest"
          >
            01 · AI Visibility Diagnosis
          </p>
          <h2 className="mt-1.5 text-[22px] font-extrabold tracking-tight text-[#0B0F19] sm:text-2xl">
            AI 모델별 내 브랜드 순위 vs 1위 경쟁사
          </h2>
          <p className="mt-1.5 text-[13.5px] leading-[1.65] text-[#475569]">
            분석 질의 의도: {genRankData.queryIntent}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-1.5 font-bold text-[#DC2626]">
            <AlertTriangle className="h-3.5 w-3.5" />
            사각지대 모델 {gapAnalysis.blindSpotModels.length}개 감지
          </span>
        </div>
      </div>

      {/* Responsive model ranking cards (4-col or 3x2 grid for 6 Korean AI surfaces) */}
      <div
        className={`grid gap-4 sm:grid-cols-2 ${
          genRankData.models.length > 4 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'
        }`}
      >
        {genRankData.models.map((model) => {
          const isBlind = model.isBlindSpot;
          const myRankLabel =
            model.myRank === null ? '권외' : `${model.myRank}위`;

          return (
            <article
              key={model.modelId}
              className={`flex flex-col justify-between rounded-2xl border p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                isBlind
                  ? 'border-[#FCA5A5] bg-[#FEF2F2]/65'
                  : 'border-[#E5EAF1] bg-[#F8FAFC]/80'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-[14.5px] font-extrabold text-[#0B0F19]">
                    {model.modelName}
                  </h3>
                  {isBlind ? (
                    <span className="shrink-0 rounded-full bg-[#DC2626] px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      사각지대
                    </span>
                  ) : (
                    <span
                      style={{ backgroundColor: theme.accent }}
                      className="inline-flex shrink-0 items-center gap-0.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold text-white"
                    >
                      <TrendingUp className="h-2.5 w-2.5" />
                      경쟁권
                    </span>
                  )}
                </div>

                <div className="mt-5 flex items-end justify-between gap-2 border-b border-[#E2E8F0]/80 pb-3.5">
                  <div>
                    <p className="text-[11px] font-semibold text-[#64748B]">
                      내 브랜드
                    </p>
                    <p
                      style={{ color: isBlind ? ALERT_CRIMSON : '#0B0F19' }}
                      className="mt-1 text-3xl font-extrabold leading-none tracking-tight tabular-nums"
                    >
                      {myRankLabel}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] font-semibold text-[#64748B]">
                      언급 격차
                    </p>
                    <p
                      style={{ color: isBlind ? ALERT_CRIMSON : theme.accent }}
                      className="mt-1 font-mono text-2xl font-extrabold leading-none tracking-tight tabular-nums"
                    >
                      -{model.gapScore}%p
                    </p>
                  </div>
                </div>

                <p className="mt-3 truncate text-[12px] text-[#475569]">
                  1위: <span className="font-bold text-[#0B0F19]">{model.topBrand}</span>
                </p>

                <div className="mt-3.5 space-y-2.5">
                  <div>
                    <div className="mb-1.5 flex justify-between text-[11px]">
                      <span className="font-semibold text-[#475569]">내 브랜드</span>
                      <span
                        style={{ color: isBlind ? ALERT_CRIMSON : theme.accent }}
                        className="font-mono font-bold tabular-nums"
                      >
                        {model.myMentionRate}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, model.myMentionRate)}%`,
                          backgroundColor: isBlind ? ALERT_CRIMSON : theme.accent,
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="mb-1.5 flex justify-between text-[11px]">
                      <span className="font-medium text-[#64748B]">1위 언급률</span>
                      <span className="font-mono font-bold text-[#0B0F19] tabular-nums">
                        {model.topMentionRate}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                      <div
                        className="h-full rounded-full bg-[#0B0F19] transition-all duration-500"
                        style={{ width: `${Math.min(100, model.topMentionRate)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-2">
                <p className="font-mono text-[10.5px] font-semibold text-[#64748B] tabular-nums">
                  1위 {model.topMentionRate}% vs {myRankLabel} {model.myMentionRate}%
                </p>
              </div>
            </article>
          );
        })}
      </div>

      {/* Extracted winning keywords strip */}
      {gapAnalysis.extractedWinningKeywords.length > 0 && (
        <div className="editorial-subcard px-5 py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="shrink-0 text-[12.5px] font-bold text-[#0B0F19]">
              1위 경쟁사 답변 핵심 추천 키워드
            </span>
            <div className="flex flex-wrap gap-2">
              {gapAnalysis.extractedWinningKeywords.map((kw) => (
                <span
                  key={kw.keyword}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE3EC] bg-white px-3 py-1 text-[11.5px] font-semibold text-[#0B0F19]"
                >
                  <span>{kw.keyword}</span>
                  <span className="font-mono text-[10px] font-medium text-[#64748B]">
                    ({kw.models.join(', ')})
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Pill-Track Inspector Tabs */}
      <div className="pt-1">
        <div className="inline-flex flex-wrap gap-1 rounded-xl bg-[#EEF2F6] p-1">
          <button
            id="tab-competitor-answers"
            type="button"
            onClick={() => setActiveTab('answers')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-[13px] font-bold transition-all ${
              activeTab === 'answers'
                ? 'bg-white text-[#0B0F19] shadow-sm'
                : 'text-[#64748B] hover:text-[#0B0F19]'
            }`}
          >
            <MessageSquareQuote className="h-4 w-4" />
            1~3위 경쟁사 AI 답변 원문 ({genRankData.topCompetitors.length})
          </button>
          <button
            id="tab-citations"
            type="button"
            onClick={() => setActiveTab('citations')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-[13px] font-bold transition-all ${
              activeTab === 'citations'
                ? 'bg-white text-[#0B0F19] shadow-sm'
                : 'text-[#64748B] hover:text-[#0B0F19]'
            }`}
          >
            <Globe2 className="h-4 w-4" />
            인용 출처(Citation) 도메인 비중 ({genRankData.citations.length})
          </button>
        </div>

        {activeTab === 'answers' ? (
          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            {genRankData.topCompetitors.map((comp) => (
              <div
                key={`${comp.rank}-${comp.brandName}-${comp.modelId}`}
                className="editorial-subcard flex flex-col p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      style={
                        comp.rank === 1
                          ? { backgroundColor: theme.accent }
                          : { backgroundColor: '#0B0F19' }
                      }
                      className="inline-flex h-6 w-6 items-center justify-center rounded-lg font-mono text-xs font-extrabold text-white"
                    >
                      {comp.rank}
                    </span>
                    <h3 className="text-[14.5px] font-extrabold text-[#0B0F19]">
                      {comp.brandName}
                    </h3>
                  </div>
                  <span className="rounded-full border border-[#DCE3EC] bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#475569]">
                    {comp.modelName}
                  </span>
                </div>

                <blockquote
                  style={{ borderLeftColor: comp.rank === 1 ? theme.accent : '#CBD5E1' }}
                  className="mt-4 flex-1 border-l-2 pl-3.5 text-[13.5px] leading-[1.72] text-[#1E293B]"
                >
                  “{comp.rawAnswerExcerpt}”
                </blockquote>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {comp.winningKeywords.map((keyword) => (
                    <span
                      key={keyword}
                      style={{
                        backgroundColor: comp.rank === 1 ? theme.softBg : '#FFFFFF',
                        borderColor: comp.rank === 1 ? theme.border : '#DCE3EC',
                        color: comp.rank === 1 ? theme.accentDark : '#0B0F19',
                      }}
                      className="rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                    >
                      #{keyword}
                    </span>
                  ))}
                </div>

                {comp.citedReasons.length > 0 && (
                  <p className="mt-4 border-t border-[#E5EAF1] pt-3 text-[12px] leading-[1.65] text-[#475569]">
                    <span className="font-bold text-[#0B0F19]">인용 포인트: </span>
                    {comp.citedReasons[0]}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto rounded-2xl border border-[#E5EAF1]">
            <div className="min-w-[640px] divide-y divide-[#EEF2F6]">
              <div className="grid grid-cols-12 bg-[#0B0F19] px-5 py-3 text-[11.5px] font-bold text-white">
                <span className="col-span-4">인용 도메인 / 채널</span>
                <span className="col-span-3">인용 비중</span>
                <span className="col-span-2 text-center">1위 vs 내 브랜드</span>
                <span className="col-span-3">주요 선호 모델</span>
              </div>
              {gapAnalysis.priorityCitationChannels.map((cite) => (
                <div
                  key={cite.domain}
                  className="grid grid-cols-12 items-center gap-3 bg-white px-5 py-4 text-sm transition-colors hover:bg-[#F8FAFC]"
                >
                  <div className="col-span-4 flex min-w-0 items-center gap-3">
                    <DomainFavicon
                      domain={cite.domain}
                      size={26}
                      accentColor={theme.accent}
                      className="rounded-lg"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-mono text-[12.5px] font-bold text-[#0B0F19]">
                        {cite.domain}
                      </p>
                      <p className="mt-0.5 truncate text-[11.5px] text-[#64748B]">
                        {cite.channelType} · {cite.sampleTitle}
                      </p>
                    </div>
                  </div>
                  <div className="col-span-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#E2E8F0]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, cite.sharePercent * 2.8)}%`,
                            backgroundColor: theme.accent,
                          }}
                        />
                      </div>
                      <span className="w-10 text-right font-mono text-xs font-extrabold text-[#0B0F19] tabular-nums">
                        {cite.sharePercent}%
                      </span>
                    </div>
                  </div>
                  <div className="col-span-2 text-center font-mono text-xs tabular-nums">
                    <span className="font-bold text-[#0B0F19]">
                      {cite.topBrandMentions}회
                    </span>
                    <span className="mx-1.5 text-[#94A3B8]">vs</span>
                    <span
                      style={{
                        color:
                          cite.myBrandMentions < cite.topBrandMentions / 2
                            ? ALERT_CRIMSON
                            : theme.accent,
                      }}
                      className="font-extrabold"
                    >
                      {cite.myBrandMentions}회
                    </span>
                  </div>
                  <div className="col-span-3 flex flex-wrap gap-1.5">
                    {cite.favoredModels.map((m) => (
                      <span
                        key={m}
                        className="rounded-full border border-[#DCE3EC] bg-[#F8FAFC] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#334155]"
                      >
                        {m === 'naver_ai_briefing'
                          ? '네이버 AI 브리핑'
                          : m === 'naver_ai_tab'
                            ? '네이버 AI탭'
                            : m === 'google_ai_overview'
                              ? '구글 AI 개요'
                              : m === 'chatgpt'
                                ? 'ChatGPT'
                                : m === 'claude'
                                  ? 'Claude'
                                  : 'Gemini'}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
