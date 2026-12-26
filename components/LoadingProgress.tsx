'use client';

import { CheckCircle2, FileText, Loader2, Search, Sparkles } from 'lucide-react';

interface LoadingProgressProps {
  activeStage: 0 | 1 | 2;
  targetBrand: string;
  targetCategory: string;
}

const STAGES = [
  {
    title: '데이터 조회',
    description: 'AI 모델별 브랜드 순위와 언급률, 인용 도메인 비중을 수집합니다.',
    icon: Search,
  },
  {
    title: '경쟁사 답변 해부',
    description: '사각지대 모델을 식별하고 1위 경쟁사 추천 키워드를 역추적합니다.',
    icon: FileText,
  },
  {
    title: 'GEO 기획안 작성',
    description: 'AI 최적화 카피 대조안과 광고 시안, 실행 브리프를 생성합니다.',
    icon: Sparkles,
  },
] as const;

export function LoadingProgress({
  activeStage,
  targetBrand,
  targetCategory,
}: LoadingProgressProps) {
  return (
    <section
      id="loading-progress"
      aria-live="polite"
      className="editorial-card animate-fade-in p-6 sm:p-8"
    >
      <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#64748B]">
            Analysis Pipeline
          </p>
          <h2 className="mt-1 text-lg font-extrabold text-[#0B0F19]">
            {targetCategory} · {targetBrand} 분석 리포트를 작성하고 있습니다
          </h2>
        </div>
        <span className="rounded-full bg-[#EEF2F6] px-3 py-1 font-mono text-xs font-bold text-[#0B0F19] tabular-nums">
          STEP {activeStage + 1} / 3
        </span>
      </div>

      <ol className="grid gap-3.5 md:grid-cols-3">
        {STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          const isDone = idx < activeStage;
          const isActive = idx === activeStage;

          return (
            <li
              key={stage.title}
              className={`rounded-xl border p-5 transition-all duration-300 ${
                isActive
                  ? 'border-[#0B0F19] bg-[#0B0F19] text-white shadow-md'
                  : isDone
                    ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#0B0F19]'
                    : 'border-[#E5EAF1] bg-[#F8FAFC] text-[#475569]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-[14px] font-bold">
                  {isDone ? (
                    <CheckCircle2 className="h-4 w-4 text-[#059669]" />
                  ) : isActive ? (
                    <Loader2 className="h-4 w-4 animate-spin text-white" />
                  ) : (
                    <Icon className="h-4 w-4 text-[#94A3B8]" />
                  )}
                  <span>
                    {idx + 1}. {stage.title}
                  </span>
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                    isDone
                      ? 'bg-[#059669]/15 text-[#047857]'
                      : isActive
                        ? 'bg-white/15 text-white'
                        : 'text-[#94A3B8]'
                  }`}
                >
                  {isDone ? '완료' : isActive ? '진행 중' : '대기'}
                </span>
              </div>
              <p
                className={`mt-2.5 text-[12.5px] leading-[1.65] ${
                  isActive ? 'text-[#CBD5E1]' : 'text-[#475569]'
                }`}
              >
                {stage.description}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
