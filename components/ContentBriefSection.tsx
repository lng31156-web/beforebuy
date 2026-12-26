'use client';

import { useState } from 'react';
import {
  Check,
  CheckSquare,
  Copy,
  FileSpreadsheet,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { type CategoryTheme, isPublicInstitutionDomain } from '@/lib/theme';
import type { ContentExecutionBrief } from '@/lib/types';
import { DomainFavicon } from './DomainFavicon';
import { EvidenceBadgeList } from './EvidenceBadgeList';

interface ContentBriefSectionProps {
  briefs: ContentExecutionBrief[];
  theme: CategoryTheme;
}

export function ContentBriefSection({ briefs, theme }: ContentBriefSectionProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopySnippet = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <section id="content-briefs" className="editorial-card space-y-6 p-6 sm:p-8">
      <div className="border-b border-[#EEF2F6] pb-5">
        <p
          style={{ color: theme.accent }}
          className="font-mono text-[11px] font-bold uppercase tracking-widest"
        >
          03 · Citation Execution Briefs
        </p>
        <h2 className="mt-1.5 text-[22px] font-extrabold tracking-tight text-[#0B0F19] sm:text-2xl">
          인용 출처(Citation) 맞춤형 콘텐츠 실행 브리프
        </h2>
        <p className="mt-1.5 text-[13.5px] leading-[1.68] text-[#475569]">
          AI 모델이 실제로 높은 비중으로 인용하는 핵심 도메인 특성에 맞춰 비교 콘텐츠, 보도자료, 공공 DB 교차 검증 전략을 처방했습니다.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {briefs.map((brief, idx) => {
          const isCopied = copiedId === brief.id;
          const isGov = isPublicInstitutionDomain(brief.targetCitationDomain);

          return (
            <article
              key={brief.id}
              style={isGov ? { borderColor: `${theme.accent}99` } : undefined}
              className={`flex flex-col rounded-2xl border bg-[#F8FAFC]/80 p-5 transition-all duration-200 hover:shadow-md ${
                isGov ? 'border-2' : 'border-[#E5EAF1]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="inline-flex min-w-0 items-center gap-2 rounded-full border border-[#DCE3EC] bg-white px-3 py-1">
                  <DomainFavicon
                    domain={brief.targetCitationDomain}
                    size={18}
                    accentColor={theme.accent}
                    className="rounded"
                  />
                  <span className="truncate font-mono text-[11px] font-bold text-[#0B0F19]">
                    {brief.targetCitationDomain}
                  </span>
                </div>
                <span className="shrink-0 rounded-full bg-[#0B0F19] px-2.5 py-1 font-mono text-[10px] font-bold text-white">
                  BRIEF 0{idx + 1}
                </span>
              </div>

              {isGov && (
                <div
                  style={{
                    backgroundColor: theme.softBg,
                    borderColor: theme.border,
                    color: theme.accentDark,
                  }}
                  className="mt-3.5 inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  공공 DB 교차 검증(Cross-check) 전략
                </div>
              )}

              <div className="mt-3.5">
                <p className="text-[11.5px] font-semibold text-[#64748B]">
                  {brief.channel} · {brief.format}
                </p>
                <h3 className="mt-1.5 text-[16px] font-extrabold leading-[1.45] text-[#0B0F19]">
                  {brief.title}
                </h3>
              </div>

              <div className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-[#E5EAF1] bg-white px-3.5 py-3 text-[12.5px] leading-[1.68] text-[#1E293B]">
                <Target
                  style={{ color: theme.accent }}
                  className="mt-0.5 h-3.5 w-3.5 shrink-0"
                />
                <span>{brief.objective}</span>
              </div>

              <div className="mt-4">
                <p className="mb-2.5 flex items-center gap-1.5 text-[12.5px] font-bold text-[#0B0F19]">
                  <CheckSquare
                    style={{ color: theme.accent }}
                    className="h-3.5 w-3.5"
                  />
                  반드시 포함할 근거 팩트
                </p>
                <ul className="space-y-2">
                  {brief.keyFactsToInclude.map((fact, factIdx) => (
                    <li
                      key={`${brief.id}-fact-${factIdx}`}
                      className="flex items-start gap-2 text-[12.5px] leading-[1.68] text-[#334155]"
                    >
                      <span
                        style={{ backgroundColor: theme.accent }}
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                      />
                      <span>{fact}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 flex-1">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-[12px] font-bold text-[#0B0F19]">
                    <FileSpreadsheet className="h-3.5 w-3.5 text-[#64748B]" />
                    초안 아웃라인 / 스니펫
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopySnippet(brief.id, brief.draftOutlineOrSnippet)
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DCE3EC] bg-white px-2.5 py-1 text-[10.5px] font-bold text-[#0B0F19] transition-colors hover:border-[#0B0F19] hover:bg-[#0B0F19] hover:text-white"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-2.5 w-2.5 text-[#059669]" />
                        복사됨
                      </>
                    ) : (
                      <>
                        <Copy className="h-2.5 w-2.5" />
                        복사
                      </>
                    )}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap rounded-xl border border-[#E5EAF1] bg-white p-3.5 font-mono text-[11px] leading-[1.72] text-[#1E293B]">
                  {brief.draftOutlineOrSnippet}
                </pre>
              </div>

              <p
                style={{ color: theme.accentDark }}
                className="mt-4 text-[12.5px] font-bold leading-[1.65]"
              >
                기대 효과:{' '}
                <span className="font-medium text-[#1E293B]">
                  {brief.expectedImpact}
                </span>
              </p>

              <div className="mt-4 border-t border-[#E5EAF1] pt-3.5">
                <EvidenceBadgeList
                  badges={brief.evidenceBadges}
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
