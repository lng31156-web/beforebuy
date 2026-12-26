'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Database,
  Layers,
  Megaphone,
  RefreshCw,
  Search,
  Sparkles,
  Zap,
} from 'lucide-react';
import { DEMO_PRESETS, PRODUCT_PRESETS } from '@/lib/presets';
import { ALERT_CRIMSON, getCategoryTheme } from '@/lib/theme';
import type {
  DemoPreset,
  GEOPlanResponse,
  PlannerMode,
  ProductPreset,
} from '@/lib/types';
import { AbBlindTestSection } from './AbBlindTestSection';
import { AssetStudioBar } from './AssetStudioBar';
import { CardNewsModal } from './CardNewsModal';
import { ContentBriefSection } from './ContentBriefSection';
import { CopyComparisonView } from './CopyComparisonView';
import { EvidenceBadgeList } from './EvidenceBadgeList';
import { LoadingProgress } from './LoadingProgress';
import { PostCampaignKpiSection } from './PostCampaignKpiSection';
import { ProductPlanView } from './ProductPlanView';
import { ProofOfDataSection } from './ProofOfDataSection';
import { ProRoadmapModal } from './ProRoadmapModal';
import { RankingComparison } from './RankingComparison';

export function GeoPlannerClient() {
  const [plannerMode, setPlannerMode] = useState<PlannerMode>('ad');
  const [category, setCategory] = useState('');
  const [myBrand, setMyBrand] = useState('');
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState<0 | 1 | 2>(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GEOPlanResponse | null>(null);
  const [cardNewsOpen, setCardNewsOpen] = useState(false);
  const [proModalOpen, setProModalOpen] = useState(false);

  const stageTimersRef = useRef<number[]>([]);
  const resultRef = useRef<HTMLDivElement | null>(null);

  const clearStageTimers = () => {
    for (const id of stageTimersRef.current) {
      window.clearTimeout(id);
    }
    stageTimersRef.current = [];
  };

  useEffect(() => {
    return () => clearStageTimers();
  }, []);

  const switchMode = (nextMode: PlannerMode) => {
    if (nextMode === plannerMode) return;
    setPlannerMode(nextMode);
    setActivePresetId(null);
    setError(null);
    setResult(null);
    setCardNewsOpen(false);
  };

  const runAnalysis = async (params: {
    mode: PlannerMode;
    category: string;
    myBrand?: string;
    presetId?: string;
    forceRefresh?: boolean;
  }) => {
    const cleanCategory = params.category.trim();
    const cleanBrand = (params.myBrand ?? '').trim();

    if (!cleanCategory) {
      setError('카테고리를 입력해 주세요.');
      return;
    }
    if (params.mode === 'ad' && !cleanBrand) {
      setError('내 브랜드명을 입력해 주세요.');
      return;
    }

    clearStageTimers();
    setError(null);
    setIsLoading(true);
    setLoadingStage(0);

    stageTimersRef.current.push(
      window.setTimeout(() => setLoadingStage(1), 400),
      window.setTimeout(() => setLoadingStage(2), 850)
    );

    const startedAt = Date.now();

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: params.mode,
          category: cleanCategory,
          myBrand: params.mode === 'ad' ? cleanBrand : undefined,
          presetId: params.presetId,
          forceRefresh: params.forceRefresh,
        }),
      });

      const rawText = await response.text();
      let payload: Record<string, unknown> | null = null;
      try {
        payload = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : null;
      } catch {
        payload = null;
      }

      if (!response.ok) {
        const apiError =
          typeof payload?.error === 'string'
            ? payload.error
            : rawText.trim() || `요청 실패 (HTTP ${response.status})`;
        throw new Error(apiError);
      }

      if (!payload) {
        throw new Error('서버 응답이 올바른 JSON 형식이 아닙니다.');
      }

      const meta = payload.meta as { cached?: boolean } | undefined;
      const minDisplayMs = meta?.cached ? 180 : 1000;
      const elapsed = Date.now() - startedAt;
      if (elapsed < minDisplayMs) {
        await new Promise((resolve) => setTimeout(resolve, minDisplayMs - elapsed));
      }

      setLoadingStage(2);
      setResult(payload as unknown as GEOPlanResponse);
      window.setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : '요청 처리 중 문제가 발생했습니다.'
      );
    } finally {
      clearStageTimers();
      setIsLoading(false);
    }
  };

  const handleAdPresetClick = (preset: DemoPreset) => {
    setCategory(preset.category);
    setMyBrand(preset.myBrand);
    setActivePresetId(preset.id);
    void runAnalysis({
      mode: 'ad',
      category: preset.category,
      myBrand: preset.myBrand,
      presetId: preset.id,
    });
  };

  const handleProductPresetClick = (preset: ProductPreset) => {
    setCategory(preset.category);
    setMyBrand('');
    setActivePresetId(preset.id);
    void runAnalysis({
      mode: 'product',
      category: preset.category,
      presetId: preset.id,
    });
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (plannerMode === 'product') {
      const matched = PRODUCT_PRESETS.find((p) => p.category === category.trim());
      setActivePresetId(matched?.id ?? null);
      void runAnalysis({
        mode: 'product',
        category,
        presetId: matched?.id,
      });
      return;
    }

    const matchingPreset = DEMO_PRESETS.find(
      (p) => p.category === category.trim() && p.myBrand === myBrand.trim()
    );
    setActivePresetId(matchingPreset?.id ?? null);
    void runAnalysis({
      mode: 'ad',
      category,
      myBrand,
      presetId: matchingPreset?.id,
    });
  };

  const handleUpdateCopy = (id: string, nextGeoCopy: string) => {
    setResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        copyComparisons: prev.copyComparisons.map((item) =>
          item.id === id ? { ...item, geoOptimizedCopy: nextGeoCopy } : item
        ),
      };
    });
  };

  const activeTheme = result
    ? getCategoryTheme(result.meta.category)
    : getCategoryTheme(category || '테크');

  const weakestModel = result
    ? result.gapAnalysis.blindSpotModels[0] ??
      [...result.genRankData.models].sort((a, b) => b.gapScore - a.gapScore)[0] ??
      result.genRankData.models[0]
    : null;

  const dataSourceBadgeText = result
    ? result.meta.dataSource === 'genrank-v2'
      ? (() => {
          const ver = result.genRankData.methodologyVersion
            ? ` (v${result.genRankData.methodologyVersion})`
            : '';
          return result.genRankData.snapshotCached
            ? `GenRank.com API v2 검증 스냅샷 · ${result.meta.editionDate}${ver}`
            : `Live GenRank.com API v2 · ${result.meta.editionDate}${ver}`;
        })()
      : `Demo Dataset · ${result.meta.editionDate}`
    : '';

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-[#0B0F19]">
      {/* Sleek Frosted Editorial Header */}
      <header className="border-b border-[#E5EAF1] bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B0F19] text-white shadow-sm">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#0B0F19] sm:text-xl">
                GEO-Ad Planner v2
              </h1>
              <p className="text-[12.5px] font-medium text-[#64748B]">
                AI를 설득하는 광고 · 신제품 스펙 기획 스튜디오
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-2 text-xs sm:flex">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-1.5 font-semibold text-[#334155]">
              <Zap className="h-3.5 w-3.5 text-[#0B0F19]" />
              로그인 없이 바로 체험
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-9 px-5 py-9 sm:px-8 sm:py-12">
        {/* Top Hero + Sleek Segmented Control */}
        <section className="space-y-7">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-2.5">
              <h2 className="text-[26px] font-extrabold leading-[1.32] tracking-tight text-[#0B0F19] sm:text-[36px]">
                {plannerMode === 'ad' ? (
                  <>
                    1위 경쟁사의 AI 답변과 인용 출처를 분석해
                    <br className="hidden sm:block" /> 추천 카피와 광고 시안을 한 번에 완성합니다
                  </>
                ) : (
                  <>
                    브랜드 없이 카테고리만으로 역산하는
                    <br className="hidden sm:block" /> 출시 즉시 AI 1위 신제품 · PB 스펙 기획
                  </>
                )}
              </h2>
              <p className="text-[14.5px] leading-[1.7] text-[#475569]">
                {plannerMode === 'ad'
                  ? '프리셋을 눌러 5초 안에 전체 진단을 확인하거나, 분석할 카테고리와 브랜드명을 직접 입력해 보세요.'
                  : '상위 1~3위 브랜드의 공통 필수 조건과 약점을 뽑아내 신제품 컨셉과 런칭 광고 시안을 설계합니다.'}
              </p>
            </div>

            {/* Fluid Segmented Control */}
            <div
              role="tablist"
              aria-label="기획 모드 전환"
              className="grid w-full shrink-0 grid-cols-2 rounded-2xl border border-[#E2E8F0] bg-[#EEF2F6] p-1.5 lg:w-auto"
            >
              <button
                id="tab-mode-ad"
                type="button"
                role="tab"
                aria-selected={plannerMode === 'ad'}
                onClick={() => switchMode('ad')}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-bold transition-all duration-200 sm:text-sm ${
                  plannerMode === 'ad'
                    ? 'bg-[#0B0F19] text-white shadow-sm'
                    : 'text-[#475569] hover:text-[#0B0F19]'
                }`}
              >
                <Megaphone className="h-4 w-4 shrink-0" />
                <span>광고 · GEO 처방 모드</span>
              </button>
              <button
                id="tab-mode-product"
                type="button"
                role="tab"
                aria-selected={plannerMode === 'product'}
                onClick={() => switchMode('product')}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-bold transition-all duration-200 sm:text-sm ${
                  plannerMode === 'product'
                    ? 'bg-[#0B0F19] text-white shadow-sm'
                    : 'text-[#475569] hover:text-[#0B0F19]'
                }`}
              >
                <Layers className="h-4 w-4 shrink-0" />
                <span>신제품 스펙 기획 모드</span>
              </button>
            </div>
          </div>

          {/* Airy Demo Preset Cards */}
          <div>
            <p className="mb-3 font-mono text-[11px] font-bold uppercase tracking-widest text-[#64748B]">
              {plannerMode === 'ad'
                ? 'One-Click Ad Diagnosis Presets'
                : 'One-Click New Product Presets'}
            </p>
            <div className="grid gap-4 md:grid-cols-3">
              {plannerMode === 'ad'
                ? DEMO_PRESETS.map((preset, index) => {
                    const isSelected = activePresetId === preset.id;
                    const pTheme = getCategoryTheme(preset.category);
                    return (
                      <button
                        key={preset.id}
                        id={`preset-${preset.id}`}
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleAdPresetClick(preset)}
                        style={
                          isSelected
                            ? { borderColor: pTheme.accent, boxShadow: `0 12px 28px -16px ${pTheme.accent}66` }
                            : undefined
                        }
                        className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E5EAF1] bg-white p-5 pt-6 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#CBD5E1] hover:shadow-[0_12px_28px_-16px_rgba(15,23,42,0.14)] disabled:opacity-60"
                      >
                        <span
                          style={{ backgroundColor: pTheme.accent }}
                          className={`absolute inset-x-0 top-0 transition-all duration-200 ${
                            isSelected ? 'h-1.5' : 'h-1 opacity-85 group-hover:opacity-100'
                          }`}
                        />
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              style={{ color: pTheme.accentDark }}
                              className="font-mono text-[11px] font-bold tracking-wide"
                            >
                              PRESET 0{index + 1} · {pTheme.label}
                            </span>
                            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#94A3B8] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#0B0F19]" />
                          </div>
                          <p className="mt-2.5 text-[16px] font-extrabold leading-[1.42] text-[#0B0F19]">
                            {preset.title}
                          </p>
                          <p className="mt-2 text-[13px] leading-[1.68] text-[#475569]">
                            {preset.summary}
                          </p>
                        </div>
                        <div className="mt-4 flex items-center gap-2 border-t border-[#F1F5F9] pt-3.5 text-[11.5px]">
                          <span className="rounded-full bg-[#0B0F19] px-2.5 py-0.5 font-semibold text-white">
                            {preset.category}
                          </span>
                          <span
                            style={{ color: pTheme.accentDark }}
                            className="truncate font-bold"
                          >
                            {preset.myBrand}
                          </span>
                        </div>
                      </button>
                    );
                  })
                : PRODUCT_PRESETS.map((preset, index) => {
                    const isSelected = activePresetId === preset.id;
                    const pTheme = getCategoryTheme(preset.category);
                    return (
                      <button
                        key={preset.id}
                        id={`product-preset-${preset.id}`}
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleProductPresetClick(preset)}
                        style={
                          isSelected
                            ? { borderColor: pTheme.accent, boxShadow: `0 12px 28px -16px ${pTheme.accent}66` }
                            : undefined
                        }
                        className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E5EAF1] bg-white p-5 pt-6 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#CBD5E1] hover:shadow-[0_12px_28px_-16px_rgba(15,23,42,0.14)] disabled:opacity-60"
                      >
                        <span
                          style={{ backgroundColor: pTheme.accent }}
                          className={`absolute inset-x-0 top-0 transition-all duration-200 ${
                            isSelected ? 'h-1.5' : 'h-1 opacity-85 group-hover:opacity-100'
                          }`}
                        />
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              style={{ color: pTheme.accentDark }}
                              className="font-mono text-[11px] font-bold tracking-wide"
                            >
                              PRODUCT 0{index + 1} · {preset.tag}
                            </span>
                            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#94A3B8] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#0B0F19]" />
                          </div>
                          <p className="mt-2.5 text-[16px] font-extrabold leading-[1.42] text-[#0B0F19]">
                            {preset.title}
                          </p>
                          <p className="mt-2 text-[13px] leading-[1.68] text-[#475569]">
                            {preset.summary}
                          </p>
                        </div>
                        <div className="mt-4 flex items-center gap-2 border-t border-[#F1F5F9] pt-3.5 text-[11.5px]">
                          <span className="rounded-full bg-[#0B0F19] px-2.5 py-0.5 font-semibold text-white">
                            {preset.category}
                          </span>
                          <span className="font-medium text-[#64748B]">
                            브랜드명 입력 불필요
                          </span>
                        </div>
                      </button>
                    );
                  })}
            </div>
          </div>

          {/* Sleek Direct Input Bar */}
          <form
            onSubmit={handleFormSubmit}
            className="editorial-card p-5 sm:p-6"
          >
            <div className="grid gap-3.5 md:grid-cols-12 md:items-end">
              <div className={plannerMode === 'ad' ? 'md:col-span-4' : 'md:col-span-9'}>
                <label
                  htmlFor="input-category"
                  className="mb-2 block text-[12.5px] font-bold text-[#1E293B]"
                >
                  카테고리 {plannerMode === 'product' && <span className="font-medium text-[#64748B]">(브랜드명 없이 신제품 스펙 역산)</span>}
                </label>
                <input
                  id="input-category"
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="예: 탈모 샴푸, 로봇청소기, 국산 맥주"
                  className="w-full rounded-xl border border-[#DCE3EC] bg-[#F8FAFC] px-4 py-3 text-[14px] font-medium text-[#0B0F19] placeholder:text-[#94A3B8] transition-all focus:border-[#0B0F19] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#0B0F19]/5"
                />
              </div>

              {plannerMode === 'ad' && (
                <div className="md:col-span-5">
                  <label
                    htmlFor="input-brand"
                    className="mb-2 block text-[12.5px] font-bold text-[#1E293B]"
                  >
                    내 브랜드명
                  </label>
                  <input
                    id="input-brand"
                    type="text"
                    value={myBrand}
                    onChange={(e) => setMyBrand(e.target.value)}
                    placeholder="예: 라보에이치(LABO-H), 삼성 비스포크 AI 스팀"
                    className="w-full rounded-xl border border-[#DCE3EC] bg-[#F8FAFC] px-4 py-3 text-[14px] font-medium text-[#0B0F19] placeholder:text-[#94A3B8] transition-all focus:border-[#0B0F19] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#0B0F19]/5"
                  />
                </div>
              )}

              <div className="md:col-span-3">
                <button
                  id="btn-generate"
                  type="submit"
                  disabled={isLoading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B0F19] px-5 py-3 text-[14px] font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-[1px] hover:bg-[#1E293B] hover:shadow-md disabled:opacity-60"
                >
                  <Search className="h-4 w-4" />
                  {isLoading
                    ? '분석 중...'
                    : plannerMode === 'product'
                      ? '신제품 스펙 기획'
                      : 'GEO 기획안 생성'}
                </button>
              </div>
            </div>
          </form>
        </section>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3.5 text-[13.5px] font-semibold text-[#991B1B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {isLoading && (
          <LoadingProgress
            activeStage={loadingStage}
            targetCategory={category || '카테고리'}
            targetBrand={
              plannerMode === 'product'
                ? '차세대 신제품 스펙'
                : myBrand || '분석 대상'
            }
          />
        )}

        {!isLoading && !result && !error && (
          <section className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white/75 px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B0F19] text-white shadow-sm">
              <Database className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-[17px] font-extrabold text-[#0B0F19]">
              {plannerMode === 'product'
                ? '기획할 신제품 카테고리를 선택해 주세요'
                : '분석할 프리셋이나 브랜드를 선택해 주세요'}
            </h3>
            <p className="mx-auto mt-2 max-w-lg text-[13.5px] leading-[1.7] text-[#475569]">
              {plannerMode === 'product'
                ? '1~3위 브랜드의 AI 답변과 인용 출처를 역산해 필수 스펙, 빈틈 공략, R&D 체크리스트, 1-Page 컨셉 시트와 런칭 광고 시안 PPT를 한 번에 생성합니다.'
                : 'AI 4대 모델 순위 진단, Proof of Data 정량 비교, 인라인 카피 편집, 5페르소나 A/B 블라인드 테스트, 광고 시안 5종 PPT를 한 번에 생성합니다.'}
            </p>
          </section>
        )}

        {/* Full Result */}
        {!isLoading && result && (
          <div ref={resultRef} className="animate-fade-in space-y-7">
            <AssetStudioBar
              result={result}
              theme={activeTheme}
              onOpenCardNews={() => setCardNewsOpen(true)}
              onOpenProModal={() => setProModalOpen(true)}
            />

            {/* Sleek Deep Charcoal Executive Hero */}
            <section className="relative overflow-hidden rounded-2xl border border-[#0B0F19] bg-[#0B0F19] p-6 text-white shadow-[0_20px_50px_-24px_rgba(11,15,25,0.45)] sm:p-8">
              <span
                style={{ backgroundColor: activeTheme.accent }}
                className="absolute inset-x-0 top-0 h-1.5"
              />

              <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex-1 space-y-3.5">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                    <span
                      style={{ backgroundColor: activeTheme.accent }}
                      className="rounded-full px-3 py-1 font-bold text-white"
                    >
                      {result.mode === 'product'
                        ? `신제품 스펙 기획 · ${result.meta.category}`
                        : `${activeTheme.label} · ${result.meta.myBrand}`}
                    </span>
                    <span
                      id="data-source-badge"
                      className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-semibold text-[#E2E8F0]"
                    >
                      {dataSourceBadgeText}
                    </span>
                    {result.meta.cached && (
                      <span className="rounded-full border border-[#10B981]/50 bg-[#10B981]/15 px-3 py-1 font-semibold text-[#6EE7B7]">
                        캐시 즉시 응답
                      </span>
                    )}
                    {result.meta.llmMode === 'mock-fallback' && (
                      <span className="rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-semibold text-[#CBD5E1]">
                        데모 생성 모드
                      </span>
                    )}
                  </div>

                  <h2 className="text-[22px] font-extrabold leading-[1.4] tracking-tight text-white sm:text-[26px]">
                    {result.executiveSummary.headline}
                  </h2>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        void runAnalysis({
                          mode: result.mode,
                          category: result.meta.category,
                          myBrand: result.mode === 'ad' ? result.meta.myBrand : undefined,
                          presetId: result.meta.presetId,
                          forceRefresh: true,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white transition-all hover:border-white/50 hover:bg-white/[0.12]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      다시 분석
                    </button>
                  </div>
                </div>

                {/* Oversized ExtraBold KPI Callout */}
                {result.mode === 'product' ? (
                  <div
                    style={{ borderColor: `${activeTheme.accent}99` }}
                    className="shrink-0 rounded-2xl border bg-white/[0.05] px-6 py-5 lg:min-w-[280px]"
                  >
                    <p
                      style={{ color: activeTheme.border }}
                      className="font-mono text-[10.5px] font-bold uppercase tracking-widest"
                    >
                      GEO Readiness Score
                    </p>
                    <p className="mt-1.5 text-4xl font-extrabold leading-none tracking-tight text-white tabular-nums sm:text-5xl">
                      {result.proofOfData.geoPlan.geoReadinessScore}점
                    </p>
                    <p
                      style={{ color: activeTheme.border }}
                      className="mt-2.5 font-mono text-xs font-bold tabular-nums"
                    >
                      일반 AI 대비 +{result.proofOfData.scoreDelta}점 상승
                    </p>
                  </div>
                ) : (
                  weakestModel && (
                    <div className="shrink-0 rounded-2xl border border-[#DC2626]/60 bg-[#DC2626]/[0.12] px-6 py-5 lg:min-w-[280px]">
                      <p className="font-mono text-[10.5px] font-bold uppercase tracking-widest text-[#FCA5A5]">
                        MAX GAP · {weakestModel.modelName}
                      </p>
                      <p
                        style={{ color: '#F87171' }}
                        className="mt-1.5 text-4xl font-extrabold leading-none tracking-tight tabular-nums sm:text-5xl"
                      >
                        -{weakestModel.gapScore}%p 격차
                      </p>
                      <p className="mt-2.5 font-mono text-xs font-bold text-white/90 tabular-nums">
                        1위 {weakestModel.topMentionRate}% vs{' '}
                        {weakestModel.myRank === null ? '권외' : `${weakestModel.myRank}위`}{' '}
                        {weakestModel.myMentionRate}%
                      </p>
                    </div>
                  )
                )}
              </div>

              <div className="mt-7 grid gap-3.5 border-t border-white/10 pt-6 md:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                  <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#94A3B8]">
                    현황 진단
                  </p>
                  <p className="mt-2 text-[13px] leading-[1.7] text-[#E2E8F0]">
                    {result.executiveSummary.diagnosis}
                  </p>
                </div>
                <div className="rounded-xl border border-[#DC2626]/35 bg-[#DC2626]/[0.09] p-4">
                  <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#FCA5A5]">
                    {result.mode === 'product' ? '기존 시장 한계' : '사각지대 경고'}
                  </p>
                  <p className="mt-2 text-[13px] leading-[1.7] text-[#FEE2E2]">
                    {result.executiveSummary.blindSpotAlert}
                  </p>
                </div>
                <div
                  style={{ borderColor: `${activeTheme.accent}66` }}
                  className="rounded-xl border bg-white/[0.05] p-4"
                >
                  <p
                    style={{ color: activeTheme.border }}
                    className="font-mono text-[10.5px] font-bold uppercase tracking-wider"
                  >
                    핵심 처방
                  </p>
                  <p className="mt-2 text-[13px] leading-[1.7] text-white">
                    {result.executiveSummary.corePrescription}
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <EvidenceBadgeList
                  badges={result.executiveSummary.evidenceBadges}
                  accentColor={activeTheme.accent}
                  darkSurface
                />
              </div>
            </section>

            <ProofOfDataSection
              proofOfData={result.proofOfData}
              theme={activeTheme}
            />

            <RankingComparison
              genRankData={result.genRankData}
              gapAnalysis={result.gapAnalysis}
              theme={activeTheme}
            />

            {result.mode === 'product' && result.productPlan ? (
              <ProductPlanView
                productPlan={result.productPlan}
                theme={activeTheme}
              />
            ) : (
              <>
                <CopyComparisonView
                  comparisons={result.copyComparisons}
                  theme={activeTheme}
                  onUpdateCopy={handleUpdateCopy}
                />

                <AbBlindTestSection
                  category={result.meta.category}
                  myBrand={result.meta.myBrand}
                  comparisons={result.copyComparisons}
                  winningKeywords={result.gapAnalysis.extractedWinningKeywords.map(
                    (k) => k.keyword
                  )}
                  topCompetitorBrand={result.gapAnalysis.topCompetitorBrand}
                  theme={activeTheme}
                />

                <ContentBriefSection
                  briefs={result.contentBriefs}
                  theme={activeTheme}
                />
              </>
            )}

            <PostCampaignKpiSection
              kpi={result.postCampaignKpi}
              theme={activeTheme}
            />
          </div>
        )}
      </main>

      {result && (
        <>
          <CardNewsModal
            open={cardNewsOpen}
            onClose={() => setCardNewsOpen(false)}
            result={result}
          />
          <ProRoadmapModal
            open={proModalOpen}
            onClose={() => setProModalOpen(false)}
            brandName={result.meta.myBrand}
            theme={activeTheme}
          />
        </>
      )}

      <footer className="mt-14 border-t border-[#E5EAF1] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-1.5 px-5 py-6 text-[12.5px] text-[#64748B] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span className="font-semibold text-[#334155]">
            GEO-Ad Planner v2 · Dual Mode &amp; One-Click Ad Asset Studio
          </span>
          <span>
            출처: GenRank.com · 모든 카피와 스펙, 브리프는 실측 데이터 근거를 함께 제공합니다.
          </span>
        </div>
      </footer>
    </div>
  );
}
