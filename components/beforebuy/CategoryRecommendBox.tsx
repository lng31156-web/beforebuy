'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Loader2, RefreshCw, SlidersHorizontal, Sparkles } from 'lucide-react';
import type {
  CategoryRecommendHistoryItem,
  CategoryRecommendationResult,
  DecisionPresetId,
  DecisionWeights,
} from '@/lib/beforebuy-decision';
import { encodeSlugSegment } from '@/lib/beforebuy-types';
import { useCompare } from './CompareContext';
import { RecommendedPricePanel } from './RecommendedPricePanel';

interface CategoryRecommendBoxProps {
  categoryKey: string;
  categoryLabel: string;
  categoryNameKo: string;
  presets: Array<{
    id: Exclude<DecisionPresetId, 'custom'>;
    label: string;
    shortDesc: string;
    weights: DecisionWeights;
  }>;
  weightMeta: Array<{
    key: keyof DecisionWeights;
    label: string;
    hint: string;
  }>;
}

const DEFAULT_CHIPS = [
  '해외에서도 검증된 모델 추천',
  '광고·블로그 편향 적은 제품',
  '국내에서 가장 꾸준한 무난한 선택',
];

export function CategoryRecommendBox({
  categoryKey,
  categoryLabel,
  categoryNameKo,
  presets,
  weightMeta,
}: CategoryRecommendBoxProps) {
  const { geminiConnected, setKeyModalOpen } = useCompare();

  const initialPreset = presets[0];
  const [activePreset, setActivePreset] = useState<DecisionPresetId>(initialPreset.id);
  const [draftWeights, setDraftWeights] = useState<DecisionWeights>(initialPreset.weights);

  const [requestText, setRequestText] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<CategoryRecommendationResult | null>(null);
  const [history, setHistory] = useState<CategoryRecommendHistoryItem[]>([]);

  const submitRecommendation = async (args: {
    text: string;
    presetId: DecisionPresetId;
    weights: DecisionWeights;
  }) => {
    const trimmed = args.text.trim();
    setLoading(true);
    setErrorMsg(null);
    setRequestText(trimmed);

    try {
      const res = await fetch('/api/beforebuy/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoryKey,
          userRequest: trimmed,
          presetId: args.presetId,
          weights: args.weights,
          history,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        recommendation?: CategoryRecommendationResult;
      };
      if (!res.ok || !data.recommendation) {
        setErrorMsg(data.error || '추천 결과를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.');
        return;
      }
      const rec = data.recommendation;
      setResult(rec);
      setHistory((prev) => [
        ...prev.slice(-5),
        {
          request: trimmed || rec.appliedPresetLabel,
          pickedSlug: rec.primaryPick.slug,
          pickedName: rec.primaryPick.name,
        },
      ]);
    } catch {
      setErrorMsg('연결이 고르지 않습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPreset = (preset: CategoryRecommendBoxProps['presets'][number]) => {
    setActivePreset(preset.id);
    setDraftWeights(preset.weights);
    void submitRecommendation({
      text: requestText,
      presetId: preset.id,
      weights: preset.weights,
    });
  };

  const handleCustomWeightsSubmit = () => {
    void submitRecommendation({
      text: requestText,
      presetId: 'custom',
      weights: draftWeights,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitRecommendation({
      text: requestText,
      presetId: activePreset,
      weights: draftWeights,
    });
  };

  const rawSum =
    draftWeights.global +
    draftWeights.sourceTrust +
    draftWeights.aiConsensus +
    draftWeights.stability;
  const pctFor = (key: keyof DecisionWeights) =>
    rawSum > 0 ? Math.round((draftWeights[key] / rawSum) * 100) : 25;

  const vsHref = result
    ? `/vs/${encodeURIComponent(categoryKey)}/${encodeSlugSegment(result.primaryPick.slug)}/${encodeSlugSegment(result.runnerUp.slug)}`
    : null;

  return (
    <section
      id="recommend-box"
      aria-label="내 기준과 요청사항으로 맞춤 추천받기"
      className="space-y-4 border border-[#1A1917] border-l-4 border-l-[#C84B2A] bg-[#FBF8F3] p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C84B2A]">
            My Criteria &amp; Request
          </p>
          <h2 className="mt-1 font-editorial text-xl font-bold text-[#1A1917] sm:text-2xl">
            내 기준·요청사항으로 {categoryLabel} 맞춤 추천받기
          </h2>
          <p className="mt-1 text-xs text-[#716B62] sm:text-[13px]">
            추천 방식을 고르거나 조건을 적으면 {categoryNameKo} 상위 10개 실측 데이터를 바탕으로 후보를 다시 골라 드립니다.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 border border-[#C4B9A7] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#44403C]">
          <Sparkles className="h-3 w-3 text-[#C84B2A]" />
          {result
            ? result.engine === 'gemini-live'
              ? '실시간 맞춤 추천 · Gemini'
              : '실측 기준 맞춤 추천'
            : geminiConnected
              ? 'Gemini 실시간 추천 연결됨'
              : '키 없이도 기본 추천 가능'}
        </span>
      </div>

      {/* 4 Recommendation Criteria Presets */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {presets.map((p) => {
          const isActive = activePreset === p.id;
          return (
            <button
              key={p.id}
              type="button"
              disabled={loading}
              onClick={() => handleSelectPreset(p)}
              aria-pressed={isActive}
              className={`border p-3 text-left transition-colors disabled:opacity-60 ${
                isActive
                  ? 'border-[#161513] bg-[#161513] text-[#F5EFE6]'
                  : 'border-[#C4B9A7] bg-white text-[#1A1917] hover:border-[#1A1917]'
              }`}
            >
              <span className="block text-sm font-semibold">{p.label}</span>
              <span
                className={`mt-1 block text-[11px] leading-snug ${
                  isActive ? 'text-[#CFC7BB]' : 'text-[#716B62]'
                }`}
              >
                {p.shortDesc}
              </span>
            </button>
          );
        })}
      </div>

      {/* Collapsible 4-Slider Fine-Tuning */}
      <details className="border border-[#DDD5C7] bg-white">
        <summary className="flex cursor-pointer items-center justify-between gap-2 px-4 py-3 text-xs font-semibold text-[#44403C] hover:text-[#1A1917]">
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#C84B2A]" />
            세부 기준 직접 조절하기
          </span>
          <span className="tabular-nums text-[11px] font-normal text-[#716B62]">
            해외 {pctFor('global')}% · 출처 {pctFor('sourceTrust')}% · 합의 {pctFor('aiConsensus')}% · 꾸준함 {pctFor('stability')}%
          </span>
        </summary>
        <div className="space-y-4 border-t border-dashed border-[#DDD5C7] p-4 sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {weightMeta.map((wm) => (
              <div key={wm.key} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <label htmlFor={`cat-slider-${wm.key}`} className="font-semibold text-[#1A1917]">
                    {wm.label}
                  </label>
                  <span className="tabular-nums font-bold text-[#C84B2A]">
                    {pctFor(wm.key)}%
                  </span>
                </div>
                <input
                  id={`cat-slider-${wm.key}`}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={draftWeights[wm.key]}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setDraftWeights((prev) => ({ ...prev, [wm.key]: v }));
                    setActivePreset('custom');
                  }}
                  className="h-1.5 w-full cursor-pointer appearance-none bg-[#EBE4D7] accent-[#C84B2A]"
                />
                <p className="text-[11px] text-[#716B62]">{wm.hint}</p>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              disabled={loading}
              onClick={handleCustomWeightsSubmit}
              className="bg-[#161513] px-4 py-2 text-xs font-semibold text-[#F5EFE6] transition-colors hover:bg-[#C84B2A] disabled:opacity-60"
            >
              직접 조절값으로 추천받기
            </button>
          </div>
        </div>
      </details>

      {/* Custom Request Input Form */}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="category-recommend-input"
            type="text"
            value={requestText}
            onChange={(e) => setRequestText(e.target.value)}
            maxLength={240}
            placeholder="추가 요청사항 (선택) · 예: 민감성 피부라 순하고 무난한 제품으로 골라줘"
            className="min-w-0 flex-1 border border-[#C4B9A7] bg-white px-3.5 py-3 text-sm text-[#1A1917] placeholder:text-[#8E867B] focus:border-[#1A1917] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 bg-[#C84B2A] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#AE3E20] disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{result ? '조건 더해 다시 추천받기' : '맞춤 추천받기'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {DEFAULT_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={loading}
              onClick={() =>
                void submitRecommendation({
                  text: chip,
                  presetId: activePreset,
                  weights: draftWeights,
                })
              }
              className="border border-[#C4B9A7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#44403C] transition-colors hover:border-[#1A1917] hover:text-[#1A1917] disabled:opacity-50"
            >
              {chip}
            </button>
          ))}
          {!geminiConnected && (
            <button
              type="button"
              onClick={() => setKeyModalOpen(true)}
              className="ml-auto text-[11px] font-semibold text-[#C84B2A] underline underline-offset-4"
            >
              Gemini 키 연결 시 문장 맞춤 추천
            </button>
          )}
        </div>
      </form>

      {errorMsg && (
        <p role="alert" className="border border-[#C84B2A]/35 bg-[#FBF0EC] px-3 py-2 text-xs text-[#9C371D]">
          {errorMsg}
        </p>
      )}

      {result && (
        <div
          className={`space-y-4 border-t border-dashed border-[#C4B9A7] pt-5 ${
            loading ? 'opacity-65' : ''
          }`}
        >
          {history.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#716B62]">
              <RefreshCw className="h-3 w-3" />
              <span>이전 추천 기록:</span>
              {history.slice(0, -1).map((h, i) => (
                <span key={`${h.pickedSlug}-${i}`} className="border border-[#DDD5C7] bg-white px-2 py-0.5 text-[#44403C]">
                  {h.pickedName}
                </span>
              ))}
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-12">
            <div className="space-y-3 bg-white p-5 lg:col-span-8">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#C84B2A]">
                  1순위 추천 · {result.appliedPresetLabel}
                </p>
                <span className="tabular-nums text-[11px] text-[#716B62]">
                  한국 {result.primaryPick.rankKo}위 · {result.primaryPick.evidence.global}
                </span>
              </div>
              <h3 className="font-editorial text-xl font-bold leading-snug text-[#1A1917] sm:text-2xl">
                {result.primaryPick.name}
              </h3>
              <p className="text-sm font-semibold text-[#1A1917]">{result.headline}</p>
              <p className="text-sm leading-[1.7] text-[#44403C]">{result.summary}</p>
              <ul className="space-y-1.5 border-t border-dashed border-[#E5DEC9] pt-3 text-xs leading-relaxed text-[#44403C]">
                {result.reasons.map((r, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="shrink-0 tabular-nums font-semibold text-[#C84B2A]">
                      0{i + 1}
                    </span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col justify-between gap-4 bg-[#F5EFE6] p-5 lg:col-span-4">
              <div className="space-y-3">
                <div>
                  <p className="text-[11px] font-semibold text-[#716B62]">대안 후보</p>
                  <p className="mt-1 font-editorial text-lg font-bold text-[#1A1917]">
                    {result.runnerUp.name}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#44403C]">
                    {result.runnerUpReason}
                  </p>
                </div>
                <div className="border-t border-dashed border-[#C4B9A7] pt-3">
                  <p className="text-[11px] font-semibold text-[#9C371D]">결제 전 주의할 점</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#44403C]">
                    {result.watchOut}
                  </p>
                </div>
              </div>

              {vsHref && result.primaryPick.slug !== result.runnerUp.slug && (
                <Link
                  href={vsHref}
                  className="inline-flex w-full items-center justify-center gap-1.5 bg-[#161513] px-4 py-2.5 text-xs font-semibold text-[#F5EFE6] transition-colors hover:bg-[#C84B2A]"
                >
                  <span>1순위 vs 대안 1:1 판정 열기</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>

          <RecommendedPricePanel
            primary={{
              name: result.primaryPick.name,
              website: result.primaryPick.website,
              enName: result.primaryPick.enName,
            }}
            secondary={
              result.runnerUp.slug !== result.primaryPick.slug
                ? {
                    name: result.runnerUp.name,
                    website: result.runnerUp.website,
                    enName: result.runnerUp.enName,
                  }
                : null
            }
            categoryName={categoryNameKo}
          />

          {result.followUpSuggestions.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-[#716B62]">
                한 번 더 추천받기
              </p>
              <div className="flex flex-wrap gap-2">
                {result.followUpSuggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      void submitRecommendation({
                        text: s,
                        presetId: activePreset,
                        weights: draftWeights,
                      })
                    }
                    className="inline-flex items-center gap-1 border border-[#C84B2A]/40 bg-white px-3 py-1.5 text-xs font-medium text-[#9C371D] transition-colors hover:bg-[#FBF0EC] disabled:opacity-50"
                  >
                    <RefreshCw className="h-3 w-3 shrink-0" />
                    <span>{s}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="text-[11px] leading-relaxed text-[#716B62]">
            {result.disclaimer}
          </p>
        </div>
      )}
    </section>
  );
}
