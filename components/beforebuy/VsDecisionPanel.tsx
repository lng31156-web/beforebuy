'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Loader2, SlidersHorizontal, Sparkles } from 'lucide-react';
import type {
  DecisionPresetId,
  DecisionWeights,
  VerdictResult,
  WeightedComparisonResult,
} from '@/lib/beforebuy-decision';
import { RecommendedPricePanel } from './RecommendedPricePanel';

interface VsDecisionPanelProps {
  initialComparison: WeightedComparisonResult;
  initialVerdict: VerdictResult;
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

export function VsDecisionPanel({
  initialComparison,
  initialVerdict,
  presets,
  weightMeta,
}: VsDecisionPanelProps) {
  const [comparison, setComparison] = useState<WeightedComparisonResult>(initialComparison);
  const [verdict, setVerdict] = useState<VerdictResult>(initialVerdict);
  const [activePreset, setActivePreset] = useState<DecisionPresetId>(initialComparison.presetId);
  const [draftWeights, setDraftWeights] = useState<DecisionWeights>(initialComparison.weights);
  const [userNeed, setUserNeed] = useState('');
  const [appliedNeed, setAppliedNeed] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchVerdict = async (args: {
    presetId: DecisionPresetId;
    weights: DecisionWeights;
    need: string;
  }) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/beforebuy/verdict', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          categoryKey: initialComparison.categoryKey,
          slugA: initialComparison.sideA.slug,
          slugB: initialComparison.sideB.slug,
          presetId: args.presetId,
          weights: args.weights,
          userNeed: args.need,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || '판정을 다시 불러오지 못했습니다. 잠시 후 시도해 주세요.');
        return;
      }
      setComparison(data.comparison as WeightedComparisonResult);
      setVerdict(data.verdict as VerdictResult);
      setActivePreset((data.comparison as WeightedComparisonResult).presetId);
      setDraftWeights((data.comparison as WeightedComparisonResult).weights);
      setAppliedNeed(args.need.trim());
    } catch {
      setErrorMsg('네트워크 연결이 잠시 고르지 않습니다. 다시 시도해 주세요.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPreset = (preset: VsDecisionPanelProps['presets'][number]) => {
    setActivePreset(preset.id);
    setDraftWeights(preset.weights);
    void fetchVerdict({
      presetId: preset.id,
      weights: preset.weights,
      need: userNeed,
    });
  };

  const handleCustomWeightsSubmit = () => {
    void fetchVerdict({
      presetId: 'custom',
      weights: draftWeights,
      need: userNeed,
    });
  };

  const handleNeedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void fetchVerdict({
      presetId: activePreset,
      weights: draftWeights,
      need: userNeed,
    });
  };

  const rawSum =
    draftWeights.global +
    draftWeights.sourceTrust +
    draftWeights.aiConsensus +
    draftWeights.stability;
  const pctFor = (key: keyof DecisionWeights) =>
    rawSum > 0 ? Math.round((draftWeights[key] / rawSum) * 100) : 25;

  const { sideA, sideB, winnerSide } = comparison;
  const totalAB = Math.max(1, sideA.weightedScore + sideB.weightedScore);
  const barWidthA = Math.round((sideA.weightedScore / totalAB) * 100);

  const engineLabel =
    verdict.engine === 'gemini-live'
      ? '실시간 조건 판정 · Gemini'
      : verdict.engine === 'gemini-precomputed'
        ? '실측 근거 판정 · Gemini'
        : '실측 가중치 요약';

  return (
    <section
      id="decision-panel"
      aria-label="내 기준 가중치와 최종 판정"
      className="space-y-6 border border-[#1A1917] bg-[#FBF8F3] p-5 sm:p-8"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-dashed border-[#C4B9A7] pb-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C84B2A]">
            My Criteria Verdict
          </p>
          <h2 className="mt-1 font-editorial text-2xl font-bold text-[#1A1917] sm:text-[26px]">
            내 기준 가중치와 최종 판정
          </h2>
          <p className="mt-1 text-xs text-[#716B62] sm:text-[13px]">
            중요하게 보는 기준을 누르면 점수와 결론이 바로 바뀝니다.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 border border-[#C4B9A7] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#44403C]">
          <Sparkles className="h-3 w-3 text-[#C84B2A]" />
          {engineLabel}
        </span>
      </div>

      {/* 4 Presets */}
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

      {/* Collapsible 4-slider fine-tuning */}
      <details className="border border-[#DDD5C7] bg-white">
        <summary className="flex cursor-pointer items-center justify-between gap-2 px-4 py-3 text-xs font-semibold text-[#44403C] hover:text-[#1A1917]">
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#C84B2A]" />
            세부 기준 직접 조절하기
          </span>
          <span className="tabular-nums text-[11px] font-normal text-[#716B62]">
            해외 {comparison.weights.global}% · 출처 {comparison.weights.sourceTrust}% · 합의 {comparison.weights.aiConsensus}% · 꾸준함 {comparison.weights.stability}%
          </span>
        </summary>
        <div className="space-y-4 border-t border-dashed border-[#DDD5C7] p-4 sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {weightMeta.map((wm) => (
              <div key={wm.key} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <label htmlFor={`slider-${wm.key}`} className="font-semibold text-[#1A1917]">
                    {wm.label}
                  </label>
                  <span className="tabular-nums font-bold text-[#C84B2A]">
                    {pctFor(wm.key)}%
                  </span>
                </div>
                <input
                  id={`slider-${wm.key}`}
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
              직접 조절값으로 다시 판정
            </button>
          </div>
        </div>
      </details>

      {/* Weighted Score Bar + 4 Metric Breakdown */}
      <div className="space-y-4 border border-[#DDD5C7] bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4 tabular-nums">
          <div>
            <p className="text-xs text-[#716B62]">
              후보 A · 한국 {sideA.rankKo}위
            </p>
            <p className="font-editorial text-lg font-bold text-[#1A1917] sm:text-xl">
              {sideA.name}
            </p>
            <p
              className={`mt-0.5 text-2xl font-bold sm:text-3xl ${
                winnerSide === 'A' ? 'text-[#1A1917]' : 'text-[#8E867B]'
              }`}
            >
              {sideA.weightedScore}
              <span className="ml-0.5 text-sm font-medium">점</span>
            </p>
          </div>

          <div className="text-center">
            <span
              className={`inline-block border px-2.5 py-1 text-xs font-semibold ${
                winnerSide === 'tie'
                  ? 'border-[#C4B9A7] bg-[#F5EFE6] text-[#44403C]'
                  : 'border-[#C84B2A]/40 bg-[#FBF0EC] text-[#9C371D]'
              }`}
            >
              {winnerSide === 'tie'
                ? '동률'
                : `${winnerSide === 'A' ? sideA.name : sideB.name} +${comparison.gap}점 우세`}
            </span>
          </div>

          <div className="text-right">
            <p className="text-xs text-[#716B62]">
              후보 B · 한국 {sideB.rankKo}위
            </p>
            <p className="font-editorial text-lg font-bold text-[#C84B2A] sm:text-xl">
              {sideB.name}
            </p>
            <p
              className={`mt-0.5 text-2xl font-bold sm:text-3xl ${
                winnerSide === 'B' ? 'text-[#C84B2A]' : 'text-[#8E867B]'
              }`}
            >
              {sideB.weightedScore}
              <span className="ml-0.5 text-sm font-medium">점</span>
            </p>
          </div>
        </div>

        <div className="flex h-3.5 w-full overflow-hidden border border-[#C4B9A7] bg-[#EBE4D7]">
          <div
            style={{ width: `${barWidthA}%` }}
            className="bg-[#161513] transition-all duration-300"
          />
          <div
            style={{ width: `${100 - barWidthA}%` }}
            className="bg-[#C84B2A] transition-all duration-300"
          />
        </div>

        <div className="grid gap-3 pt-1 sm:grid-cols-2">
          {comparison.breakdownRows.map((row) => (
            <div key={row.key} className="space-y-1.5 border-t border-dashed border-[#E5DEC9] pt-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#1A1917]">
                  {row.label}{' '}
                  <span className="tabular-nums font-normal text-[#716B62]">
                    (비중 {row.weightPct}%)
                  </span>
                </span>
                <span className="tabular-nums font-semibold">
                  <span className="text-[#1A1917]">{row.scoreA}</span>
                  <span className="mx-1 text-[#A8A095]">vs</span>
                  <span className="text-[#C84B2A]">{row.scoreB}</span>
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="h-1.5 bg-[#EBE4D7]">
                  <div
                    style={{ width: `${row.scoreA}%` }}
                    className="h-full bg-[#161513] transition-all duration-300"
                  />
                </div>
                <div className="h-1.5 bg-[#EBE4D7]">
                  <div
                    style={{ width: `${row.scoreB}%` }}
                    className="h-full bg-[#C84B2A] transition-all duration-300"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px] text-[#716B62]">
                <span className="truncate">{row.noteA}</span>
                <span className="truncate text-right">{row.noteB}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Custom Request Form — Directly above the Final Verdict Card */}
      <form
        onSubmit={handleNeedSubmit}
        className="space-y-2.5 border border-[#C4B9A7] bg-[#F5EFE6] p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="custom-need-input" className="block text-xs font-semibold text-[#1A1917]">
            추가 요청사항으로 한 번 더 추천받기
          </label>
          <Link
            href={`/category/${encodeURIComponent(comparison.categoryKey)}#recommend-box`}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C84B2A] hover:underline underline-offset-4"
          >
            <span>이 품목 전체에서 다른 후보 추천받기</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="custom-need-input"
            type="text"
            value={userNeed}
            onChange={(e) => setUserNeed(e.target.value)}
            maxLength={160}
            placeholder="예: 반려동물 털이 많고 AS가 중요해요"
            className="min-w-0 flex-1 border border-[#C4B9A7] bg-white px-3.5 py-2.5 text-sm text-[#1A1917] placeholder:text-[#8E867B] focus:border-[#1A1917] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="shrink-0 bg-[#C84B2A] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#AE3E20] disabled:opacity-60"
          >
            이 조건으로 다시 추천받기
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            '해외 검증이 더 중요한 편이에요',
            '국내 AS와 안정성이 최우선이에요',
            '블로그·광고 편향이 적은 쪽이 좋아요',
          ].map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={loading}
              onClick={() => {
                setUserNeed(chip);
                void fetchVerdict({
                  presetId: activePreset,
                  weights: draftWeights,
                  need: chip,
                });
              }}
              className="border border-[#C4B9A7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#44403C] transition-colors hover:border-[#1A1917] hover:text-[#1A1917] disabled:opacity-50"
            >
              {chip}
            </button>
          ))}
        </div>
        {errorMsg && (
          <p role="alert" className="text-xs text-[#9C371D]">
            {errorMsg}
          </p>
        )}
      </form>

      {/* Final Verdict Card */}
      <div
        className={`relative border-l-4 border-[#C84B2A] bg-[#F5EFE6] p-5 sm:p-6 ${
          loading ? 'opacity-65' : ''
        }`}
      >
        {loading && (
          <div className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#C84B2A]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>바뀐 요청사항으로 다시 추천하는 중…</span>
          </div>
        )}

        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C84B2A]">
          추천 결론{appliedNeed ? ` · 조건 반영됨` : ''}
        </p>
        <h3 className="mt-1.5 font-editorial text-xl font-bold leading-snug text-[#1A1917] sm:text-2xl">
          {verdict.headline}
        </h3>
        <p className="mt-2.5 text-sm leading-[1.75] text-[#44403C]">
          {verdict.summary}
        </p>

        <div className="mt-4 space-y-2 border-t border-dashed border-[#C4B9A7] pt-4">
          <p className="text-xs font-semibold text-[#1A1917]">핵심 근거</p>
          <ul className="space-y-1.5 text-xs leading-relaxed text-[#44403C] sm:text-[13px]">
            {verdict.reasons.map((r, i) => (
              <li key={i} className="flex gap-2">
                <span className="shrink-0 tabular-nums font-semibold text-[#C84B2A]">
                  0{i + 1}
                </span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-4 grid gap-3 border-t border-dashed border-[#C4B9A7] pt-4 sm:grid-cols-2">
          <div className="bg-white p-3.5 text-xs leading-relaxed text-[#44403C]">
            <p className="font-semibold text-[#1A1917]">상대 제품을 고를 때</p>
            <p className="mt-1">{verdict.whenToPickOther}</p>
          </div>
          <div className="bg-white p-3.5 text-xs leading-relaxed text-[#44403C]">
            <p className="font-semibold text-[#9C371D]">결제 전 주의할 점</p>
            <p className="mt-1">{verdict.watchOut}</p>
          </div>
        </div>

        {(() => {
          const isPickB = verdict.winnerSide === 'B';
          const recPrimary = isPickB ? sideB : sideA;
          const recSecondary = isPickB ? sideA : sideB;
          return (
            <RecommendedPricePanel
              primary={{
                name: recPrimary.name,
                website: recPrimary.website,
                enName: recPrimary.enName,
              }}
              secondary={{
                name: recSecondary.name,
                website: recSecondary.website,
                enName: recSecondary.enName,
              }}
              categoryName={comparison.categoryNameKo}
              label={
                verdict.winnerSide === 'tie'
                  ? '두 후보 최저가 확인'
                  : '추천 제품 최저가 확인'
              }
            />
          );
        })()}
      </div>

      {/* Mandatory GenRank Terms Disclaimer */}
      <p className="border-t border-[#E5DEC9] pt-3 text-[11px] leading-relaxed text-[#716B62]">
        {verdict.disclaimer}
      </p>
    </section>
  );
}
