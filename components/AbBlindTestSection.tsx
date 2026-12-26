'use client';

import { useState } from 'react';
import { FlaskConical, Loader2, Sparkles, UserCheck } from 'lucide-react';
import { ALERT_CRIMSON, type CategoryTheme } from '@/lib/theme';
import type { AbTestResponse, CopyComparisonItem } from '@/lib/types';

interface AbBlindTestSectionProps {
  category: string;
  myBrand: string;
  comparisons: CopyComparisonItem[];
  winningKeywords: string[];
  topCompetitorBrand: string;
  theme: CategoryTheme;
  geminiApiKey?: string;
}

export function AbBlindTestSection({
  category,
  myBrand,
  comparisons,
  winningKeywords,
  topCompetitorBrand,
  theme,
  geminiApiKey,
}: AbBlindTestSectionProps) {
  const [selectedCaseIdx, setSelectedCaseIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AbTestResponse | null>(null);

  const activeCase = comparisons[selectedCaseIdx] ?? comparisons[0];

  const handleRunTest = async () => {
    if (!activeCase) return;
    setLoading(true);
    setError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (geminiApiKey?.trim()) {
        headers['x-gemini-api-key'] = geminiApiKey.trim();
      }
      const response = await fetch('/api/ab-test', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          category,
          myBrand,
          humanCopy: activeCase.humanEmotionalCopy,
          geoCopy: activeCase.geoOptimizedCopy,
          winningKeywords,
          topCompetitorBrand,
        }),
      });
      const raw = await response.text();
      const payload = raw ? JSON.parse(raw) : null;
      if (!response.ok) {
        throw new Error(payload?.error || `테스트 실패 (HTTP ${response.status})`);
      }
      setResult(payload as AbTestResponse);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'A/B 테스트 실행 중 오류가 발생했습니다.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (!activeCase) return null;

  return (
    <section
      id="ab-blind-test"
      className="editorial-card p-6 sm:p-8"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p
            style={{ color: theme.accent }}
            className="font-mono text-[11px] font-bold uppercase tracking-widest"
          >
            Instant Verification · 5-Persona Blind A/B Test
          </p>
          <h3 className="mt-1.5 text-xl font-extrabold text-[#0B0F19]">
            AI 추천 채택률 A/B 블라인드 테스트
          </h3>
          <p className="mt-1.5 text-[13px] leading-[1.68] text-[#475569]">
            기존 감성 카피와 GEO 최적화 카피의 순서를 랜덤으로 섞어, 5개 소비자 페르소나가 블라인드로 선택합니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="테스트 대상 케이스 선택"
            value={selectedCaseIdx}
            onChange={(e) => {
              setSelectedCaseIdx(Number(e.target.value));
              setResult(null);
            }}
            className="rounded-xl border border-[#DCE3EC] bg-[#F8FAFC] px-3.5 py-2.5 text-[12.5px] font-bold text-[#0B0F19] focus:border-[#0B0F19] focus:bg-white focus:outline-none"
          >
            {comparisons.map((c, idx) => (
              <option key={c.id} value={idx}>
                CASE 0{idx + 1} · {c.touchpoint}
              </option>
            ))}
          </select>

          <button
            id="btn-run-ab-test"
            type="button"
            disabled={loading}
            onClick={() => void handleRunTest()}
            style={{ backgroundColor: theme.accent }}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[12.5px] font-bold text-white shadow-sm transition-all hover:-translate-y-[1px] hover:opacity-95 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FlaskConical className="h-3.5 w-3.5" />
            )}
            {loading ? '블라인드 평가 중...' : 'AI 추천 채택률 A/B 테스트 실행'}
          </button>
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#991B1B]">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-6 space-y-5 border-t border-[#EEF2F6] pt-6 animate-fade-in">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="editorial-subcard p-5">
              <p className="text-xs font-bold text-[#64748B]">기존 감성 카피 채택률</p>
              <p className="mt-1.5 text-4xl font-extrabold leading-none text-[#64748B] tabular-nums">
                {result.humanAdoptionRate}%
              </p>
              <div className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                <div
                  className="h-full rounded-full bg-[#94A3B8] transition-all duration-500"
                  style={{ width: `${result.humanAdoptionRate}%` }}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-[#0B0F19] bg-[#0B0F19] p-5 text-white">
              <p className="text-xs font-bold text-[#CBD5E1]">GEO 최적화 카피 채택률</p>
              <div className="mt-1.5 flex flex-wrap items-baseline gap-2.5">
                <span className="text-4xl font-extrabold leading-none text-white tabular-nums">
                  {result.geoAdoptionRate}%
                </span>
                <span
                  style={{ color: result.liftPoints >= 0 ? theme.border : ALERT_CRIMSON }}
                  className="font-mono text-base font-bold tabular-nums"
                >
                  ({result.liftPoints >= 0 ? '+' : ''}
                  {result.liftPoints}%p 상승)
                </span>
              </div>
              <div className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${result.geoAdoptionRate}%`,
                    backgroundColor: theme.accent,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-5">
            {result.personas.map((p) => {
              const isGeo = p.winner === 'geo';
              return (
                <article
                  key={p.persona}
                  style={isGeo ? { borderColor: theme.border } : undefined}
                  className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                    isGeo ? 'bg-[#F8FAFC]/90' : 'border-[#E5EAF1] bg-white'
                  }`}
                >
                  <div>
                    <span
                      style={{
                        backgroundColor: isGeo ? theme.accent : '#64748B',
                      }}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold text-white"
                    >
                      {isGeo ? (
                        <Sparkles className="h-2.5 w-2.5" />
                      ) : (
                        <UserCheck className="h-2.5 w-2.5" />
                      )}
                      {isGeo ? 'GEO 채택' : '기존 채택'}
                    </span>
                    <h4 className="mt-2.5 text-[13px] font-extrabold text-[#0B0F19]">
                      {p.persona}
                    </h4>
                    <p className="mt-1.5 text-[12px] leading-[1.65] text-[#475569]">
                      {p.reason}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
          <p className="font-mono text-[11px] font-medium text-[#64748B]">
            블라인드 매핑 검증: Option A ={' '}
            {result.blindMapping.optionA === 'geo' ? 'GEO 카피' : '기존 카피'} / Option B ={' '}
            {result.blindMapping.optionB === 'geo' ? 'GEO 카피' : '기존 카피'} · 랜덤 셔플 완료
          </p>
        </div>
      )}
    </section>
  );
}
