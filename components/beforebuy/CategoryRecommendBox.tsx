'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import type {
  CategoryRecommendHistoryItem,
  CategoryRecommendationResult,
} from '@/lib/beforebuy-decision';
import { encodeSlugSegment } from '@/lib/beforebuy-types';
import { useCompare } from './CompareContext';

interface CategoryRecommendBoxProps {
  categoryKey: string;
  categoryLabel: string;
  categoryNameKo: string;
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
}: CategoryRecommendBoxProps) {
  const { geminiConnected, setKeyModalOpen } = useCompare();

  const [requestText, setRequestText] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<CategoryRecommendationResult | null>(null);
  const [history, setHistory] = useState<CategoryRecommendHistoryItem[]>([]);

  const submitRecommendation = async (text: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 2) {
      setErrorMsg('원하시는 조건이나 요청사항을 2자 이상 적어 주세요.');
      return;
    }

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
          request: trimmed,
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitRecommendation(requestText);
  };

  const vsHref = result
    ? `/vs/${encodeURIComponent(categoryKey)}/${encodeSlugSegment(result.primaryPick.slug)}/${encodeSlugSegment(result.runnerUp.slug)}`
    : null;

  return (
    <section
      id="recommend-box"
      aria-label="내 요청사항으로 맞춤 추천받기"
      className="space-y-4 border border-[#1A1917] border-l-4 border-l-[#C84B2A] bg-[#FBF8F3] p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C84B2A]">
            Request Again
          </p>
          <h2 className="mt-1 font-editorial text-xl font-bold text-[#1A1917] sm:text-2xl">
            내 요청사항으로 {categoryLabel} 맞춤 추천받기
          </h2>
          <p className="mt-1 text-xs text-[#716B62] sm:text-[13px]">
            {categoryNameKo} 상위 10개 실측 데이터를 바탕으로 조건을 적을 때마다 후보를 다시 골라 드립니다.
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

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="category-recommend-input"
            type="text"
            value={requestText}
            onChange={(e) => setRequestText(e.target.value)}
            maxLength={240}
            placeholder="예: 해외에서도 검증되고 광고 편향이 적은 제품으로 골라줘"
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
              onClick={() => void submitRecommendation(chip)}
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

          {/* Iterative Follow-up Chips */}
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
                    onClick={() => void submitRecommendation(s)}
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
