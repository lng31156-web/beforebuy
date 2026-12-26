'use client';

import { useState } from 'react';
import { ArrowRight, Check, Copy, Sparkles, XCircle } from 'lucide-react';
import { type CategoryTheme, normalizeTargetModelString } from '@/lib/theme';
import type { CopyComparisonItem } from '@/lib/types';
import { EvidenceBadgeList } from './EvidenceBadgeList';
import { InlineEditableText } from './InlineEditableText';

interface CopyComparisonViewProps {
  comparisons: CopyComparisonItem[];
  theme: CategoryTheme;
  onUpdateCopy: (id: string, nextGeoCopy: string) => void;
}

export function CopyComparisonView({
  comparisons,
  theme,
  onUpdateCopy,
}: CopyComparisonViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <section id="copy-comparison" className="editorial-card space-y-6 p-6 sm:p-8">
      <div className="border-b border-[#EEF2F6] pb-5">
        <p
          style={{ color: theme.accent }}
          className="font-mono text-[11px] font-bold uppercase tracking-widest"
        >
          02 · Copy Transformation
        </p>
        <h2 className="mt-1.5 text-[22px] font-extrabold tracking-tight text-[#0B0F19] sm:text-2xl">
          기존 감성 카피(인간용) vs GEO 최적화 카피(AI용)
        </h2>
        <p className="mt-1.5 text-[13.5px] leading-[1.68] text-[#475569]">
          점선 박스를 클릭해 실제 수치를 입력하면 복사, A/B 테스트, PPT, 카드뉴스에 즉시 반영됩니다.
        </p>
      </div>

      <div className="space-y-6">
        {comparisons.map((item, idx) => {
          const isCopied = copiedId === item.id;
          const cleanTargetModel = normalizeTargetModelString(item.targetModel);

          return (
            <article
              key={item.id}
              className="overflow-hidden rounded-2xl border border-[#DCE3EC] bg-white shadow-[0_2px_10px_-6px_rgba(15,23,42,0.08)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5 bg-[#0B0F19] px-5 py-3 text-white">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    style={{ backgroundColor: theme.accent }}
                    className="rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-white"
                  >
                    CASE 0{idx + 1}
                  </span>
                  <span className="text-[14px] font-bold">
                    {item.touchpoint}
                  </span>
                </div>
                <span className="target-model-badge rounded-full border border-white/15 bg-white/[0.08] px-3 py-0.5 font-mono text-[11px] font-semibold text-[#F8FAFC]">
                  타깃: {cleanTargetModel}
                </span>
              </div>

              <div className="grid divide-y divide-[#E5EAF1] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
                <div className="bg-[#F8FAFC]/80 p-5 sm:p-6">
                  <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#64748B]">
                    <XCircle className="h-4 w-4 text-[#DC2626]" />
                    <span>기존 감성 카피 (인간용)</span>
                  </div>
                  <p className="mt-3.5 text-[15.5px] leading-[1.75] text-[#475569]">
                    “{item.humanEmotionalCopy}”
                  </p>
                  <div className="mt-5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[12.5px] leading-[1.68] text-[#991B1B]">
                    <span className="font-bold">AI가 인용하지 않는 이유: </span>
                    {item.humanCopyWeakness}
                  </div>
                </div>

                <div
                  style={{ backgroundColor: `${theme.softBg}` }}
                  className="relative p-5 sm:p-6"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      style={{ color: theme.accentDark }}
                      className="flex items-center gap-1.5 text-[12.5px] font-bold"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>GEO 최적화 카피 (AI용)</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, item.geoOptimizedCopy)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3EC] bg-white px-3 py-1.5 text-[11px] font-bold text-[#0B0F19] shadow-2xs transition-all hover:border-[#0B0F19] hover:bg-[#0B0F19] hover:text-white"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3 w-3 text-[#059669]" />
                          복사됨
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          카피 복사
                        </>
                      )}
                    </button>
                  </div>

                  <div className="mt-3.5">
                    <InlineEditableText
                      value={item.geoOptimizedCopy}
                      onChange={(nextVal) => onUpdateCopy(item.id, nextVal)}
                      accentColor={theme.accent}
                      className="text-[15.5px] font-bold text-[#0B0F19]"
                    />
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {item.injectedKeywords.map((kw) => (
                      <span
                        key={kw}
                        style={{ backgroundColor: theme.accent }}
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                      >
                        <ArrowRight className="h-2.5 w-2.5" />
                        {kw}
                      </span>
                    ))}
                  </div>

                  <div
                    style={{ borderColor: theme.border }}
                    className="mt-5 rounded-xl border bg-white px-4 py-3 text-[12.5px] leading-[1.68] text-[#1E293B]"
                  >
                    <span
                      style={{ color: theme.accentDark }}
                      className="font-bold"
                    >
                      AI 추천 설득 포인트:{' '}
                    </span>
                    {item.whyAiPrefersIt}
                  </div>
                </div>
              </div>

              <div className="border-t border-[#EEF2F6] bg-white px-5 py-3.5 sm:px-6">
                <EvidenceBadgeList
                  badges={item.evidenceBadges}
                  accentColor={theme.accent}
                />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
