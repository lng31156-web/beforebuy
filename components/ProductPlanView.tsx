'use client';

import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Lightbulb,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { type CategoryTheme, isPublicInstitutionDomain } from '@/lib/theme';
import type { ProductPlan } from '@/lib/types';
import { DomainFavicon } from './DomainFavicon';

interface ProductPlanViewProps {
  productPlan: ProductPlan;
  theme: CategoryTheme;
}

const PRIORITY_STYLE = {
  필수: { bg: '#DC2626', text: '#FFFFFF' },
  높음: { bg: '#0B0F19', text: '#FFFFFF' },
  권장: { bg: '#E2E8F0', text: '#0B0F19' },
} as const;

export function ProductPlanView({ productPlan, theme }: ProductPlanViewProps) {
  const [conceptCopied, setConceptCopied] = useState(false);

  const handleCopyConcept = async () => {
    const text = [
      `[${productPlan.productConceptSheet.workingTitle}]`,
      `타깃 페르소나: ${productPlan.productConceptSheet.targetPersona}`,
      '핵심 USP:',
      ...productPlan.productConceptSheet.coreUsp.map((u, i) => `${i + 1}. ${u}`),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setConceptCopied(true);
      window.setTimeout(() => setConceptCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div id="product-plan-view" className="space-y-7">
      <section className="editorial-card p-6 sm:p-8">
        <div className="border-b border-[#EEF2F6] pb-5">
          <p
            style={{ color: theme.accent }}
            className="font-mono text-[11px] font-bold uppercase tracking-widest"
          >
            01 · Must-Have Checklist
          </p>
          <h2 className="mt-1.5 text-[22px] font-extrabold tracking-tight text-[#0B0F19] sm:text-2xl">
            AI 진입 필수 스펙
          </h2>
          <p className="mt-1.5 text-[13.5px] leading-[1.68] text-[#475569]">
            상위 1~3위 브랜드의 AI 답변에서 공통 필수 조건으로 반복 추출된 최소 통과 스펙입니다.
          </p>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {productPlan.mustHaveSpecs.map((item, idx) => (
            <article
              key={`${item.spec}-${idx}`}
              className="editorial-subcard flex flex-col justify-between p-5"
            >
              <div>
                <span
                  style={{ backgroundColor: theme.accent }}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold text-white"
                >
                  <CheckCircle2 className="h-3 w-3" />
                  MUST 0{idx + 1}
                </span>
                <h3 className="mt-3.5 text-[15.5px] font-extrabold leading-[1.45] text-[#0B0F19]">
                  {item.spec}
                </h3>
                <p className="mt-2 text-[13px] leading-[1.68] text-[#475569]">
                  {item.reason}
                </p>
              </div>
              <div className="mt-4 border-t border-[#E5EAF1] pt-3">
                <span className="inline-block rounded-full border border-[#DCE3EC] bg-white px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#334155]">
                  근거: {item.evidenceBadge}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="editorial-card p-6 sm:p-8">
        <div className="border-b border-[#EEF2F6] pb-5">
          <p
            style={{ color: theme.accent }}
            className="font-mono text-[11px] font-bold uppercase tracking-widest"
          >
            02 · White Space Opportunity
          </p>
          <h2 className="mt-1.5 text-[22px] font-extrabold tracking-tight text-[#0B0F19] sm:text-2xl">
            경쟁사 빈틈 공략 (기존 한계 vs 신제품 기회)
          </h2>
        </div>

        <div className="mt-6 space-y-4">
          {productPlan.whiteSpaceGaps.map((gap, idx) => (
            <article
              key={idx}
              className="overflow-hidden rounded-2xl border border-[#DCE3EC]"
            >
              <div className="grid divide-y divide-[#E5EAF1] md:grid-cols-2 md:divide-x md:divide-y-0">
                <div className="bg-[#F8FAFC] p-5 sm:p-6">
                  <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#DC2626]">
                    기존 상위권 한계 0{idx + 1}
                  </p>
                  <p className="mt-2.5 text-[14.5px] font-medium leading-[1.7] text-[#475569]">
                    {gap.competitorWeakness}
                  </p>
                </div>
                <div
                  style={{ backgroundColor: theme.softBg }}
                  className="p-5 sm:p-6"
                >
                  <p
                    style={{ color: theme.accentDark }}
                    className="inline-flex items-center gap-1 font-mono text-[10.5px] font-bold uppercase tracking-wider"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    신제품 공략 기회
                  </p>
                  <p className="mt-2.5 text-[14.5px] font-bold leading-[1.7] text-[#0B0F19]">
                    {gap.opportunity}
                  </p>
                </div>
              </div>
              <div className="border-t border-[#EEF2F6] bg-white px-5 py-3">
                <span className="inline-block rounded-full border border-[#DCE3EC] bg-[#F8FAFC] px-3 py-0.5 font-mono text-[10.5px] font-semibold text-[#334155]">
                  근거: {gap.evidenceBadge}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="editorial-card p-6 sm:p-8">
        <div className="border-b border-[#EEF2F6] pb-5">
          <p
            style={{ color: theme.accent }}
            className="font-mono text-[11px] font-bold uppercase tracking-widest"
          >
            03 · Pre-Launch R&amp;D &amp; Certification Roadmap
          </p>
          <h2 className="mt-1.5 text-[22px] font-extrabold tracking-tight text-[#0B0F19] sm:text-2xl">
            출시 전 R&amp;D · 인증 로드맵
          </h2>
          <p className="mt-1.5 text-[13.5px] leading-[1.68] text-[#475569]">
            인용 출처 도메인별로 출시 전에 확보해야 할 인증과 실측 데이터 체크리스트입니다.
          </p>
        </div>

        <div className="mt-6 divide-y divide-[#EEF2F6] overflow-hidden rounded-2xl border border-[#E5EAF1]">
          {productPlan.preLaunchChecklist.map((item, idx) => {
            const isGov = isPublicInstitutionDomain(item.targetDomain);
            const prio = PRIORITY_STYLE[item.priority] ?? PRIORITY_STYLE.권장;
            return (
              <div
                key={`${item.targetDomain}-${idx}`}
                className="flex flex-col gap-3 bg-white p-5 transition-colors hover:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3.5">
                  <DomainFavicon
                    domain={item.targetDomain}
                    size={30}
                    accentColor={theme.accent}
                    className="rounded-lg"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[13px] font-bold text-[#0B0F19]">
                        {item.targetDomain}
                      </span>
                      {isGov && (
                        <span
                          style={{
                            backgroundColor: theme.softBg,
                            borderColor: theme.border,
                            color: theme.accentDark,
                          }}
                          className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold"
                        >
                          <ShieldCheck className="h-3 w-3" />
                          공공 DB 교차 검증
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-[13.5px] leading-[1.68] text-[#334155]">
                      {item.action}
                    </p>
                  </div>
                </div>
                <span
                  style={{ backgroundColor: prio.bg, color: prio.text }}
                  className="w-fit shrink-0 rounded-full px-3 py-1 font-mono text-[11px] font-bold"
                >
                  {item.priority}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="relative overflow-hidden rounded-2xl border border-[#0B0F19] bg-[#0B0F19] p-6 text-white shadow-[0_20px_50px_-24px_rgba(11,15,25,0.45)] sm:p-8">
        <span
          style={{ backgroundColor: theme.accent }}
          className="absolute inset-x-0 top-0 h-1.5"
        />
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-5">
          <div>
            <p
              style={{ color: theme.border }}
              className="font-mono text-[11px] font-bold uppercase tracking-widest"
            >
              04 · 1-Page Product Concept Sheet
            </p>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {productPlan.productConceptSheet.workingTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => void handleCopyConcept()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-white/50 hover:bg-white/[0.12]"
          >
            {conceptCopied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#6EE7B7]" />
                복사됨
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                컨셉 시트 복사
              </>
            )}
          </button>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-12">
          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-5 lg:col-span-5">
            <p className="font-mono text-[10.5px] font-bold uppercase tracking-widest text-[#94A3B8]">
              Target Persona
            </p>
            <p className="mt-2.5 text-[14.5px] font-semibold leading-[1.7] text-white">
              {productPlan.productConceptSheet.targetPersona}
            </p>
          </div>

          <div className="space-y-3 lg:col-span-7">
            <p className="font-mono text-[10.5px] font-bold uppercase tracking-widest text-[#94A3B8]">
              Core USP 3 Lines
            </p>
            {productPlan.productConceptSheet.coreUsp.map((usp, i) => (
              <div
                key={i}
                style={{ borderLeftColor: theme.accent }}
                className="flex items-start gap-3 rounded-xl border border-white/10 border-l-4 bg-white/[0.04] px-4 py-3.5"
              >
                <Sparkles
                  style={{ color: theme.accent }}
                  className="mt-0.5 h-4 w-4 shrink-0"
                />
                <p className="text-[14px] font-semibold leading-[1.6] text-white">
                  {usp}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
