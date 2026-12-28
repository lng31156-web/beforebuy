'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, ShieldCheck, X } from 'lucide-react';
import { useCompare } from './CompareContext';

interface KeyCheckResult {
  ok: boolean;
  message: string;
}

const RUNNING_VS_PATH =
  '/vs/products-sports-running/%EB%82%98%EC%9D%B4%ED%82%A4-%ED%8E%98%EA%B0%80%EC%88%98%EC%8A%A4-41/%EC%95%84%EC%8B%9D%EC%8A%A4-%EB%85%B8%EB%B0%94%EB%B8%94%EB%9D%BC%EC%8A%A4%ED%8A%B85';

export function SiteHeader() {
  const {
    genRankConnected,
    geminiConnected,
    setKeyStatus,
    keyModalOpen,
    setKeyModalOpen,
  } = useCompare();

  const [draftGenRank, setDraftGenRank] = useState('');
  const [draftGemini, setDraftGemini] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [results, setResults] = useState<{
    genrank?: KeyCheckResult;
    gemini?: KeyCheckResult;
  }>({});

  // Auto-open modal when arriving via direct /?connect=1 link
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('connect') === '1') {
        setKeyModalOpen(true);
      }
    } catch {
      // ignore
    }
  }, [setKeyModalOpen]);

  useEffect(() => {
    if (!keyModalOpen) {
      setDraftGenRank('');
      setDraftGemini('');
      setFormError(null);
    }
  }, [keyModalOpen]);

  const handleSaveKeys = async (e: React.FormEvent) => {
    e.preventDefault();
    const gKey = draftGenRank.trim();
    const mKey = draftGemini.trim();
    if (!gKey && !mKey) {
      setFormError('연결할 GenRank 또는 Gemini 키를 최소 하나 입력해 주세요.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    setResults({});
    try {
      const res = await fetch('/api/beforebuy/session-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          genRankApiKey: gKey || undefined,
          geminiApiKey: mKey || undefined,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        genRankConnected?: boolean;
        geminiConnected?: boolean;
        results?: { genrank?: KeyCheckResult; gemini?: KeyCheckResult };
      };
      if (!res.ok) {
        setFormError(data.error || '키 확인에 실패했습니다. 잠시 후 다시 시도해 주세요.');
        return;
      }
      setKeyStatus({
        genRankConnected: Boolean(data.genRankConnected),
        geminiConnected: Boolean(data.geminiConnected),
      });
      setResults(data.results || {});
      if (data.results?.genrank?.ok) setDraftGenRank('');
      if (data.results?.gemini?.ok) setDraftGemini('');
    } catch {
      setFormError('연결이 고르지 않습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDisconnectAll = async () => {
    setClearing(true);
    setFormError(null);
    setResults({});
    try {
      await fetch('/api/beforebuy/session-keys', { method: 'DELETE' });
      setKeyStatus({ genRankConnected: false, geminiConnected: false });
      setDraftGenRank('');
      setDraftGemini('');
    } catch {
      setFormError('키 해제 중 오류가 발생했습니다.');
    } finally {
      setClearing(false);
    }
  };

  return (
    <>
      <header className="border-b border-[#DDD5C7] bg-[#F5EFE6]">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-6 sm:py-6">
          <div className="min-w-0">
            <Link href="/" className="group inline-flex items-baseline gap-3">
              <span className="font-editorial text-2xl font-bold tracking-tight text-[#1A1917] sm:text-[32px]">
                결제 전야
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C84B2A]">
                BeforeBuy
              </span>
            </Link>
            <p className="mt-1 text-xs text-[#716B62] sm:text-[13px]">
              내일 결제할 물건, 내 기준으로 골라 봅니다.
            </p>
          </div>
          <nav
            aria-label="주요 메뉴"
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#44403C] sm:text-[13px]"
          >
            <Link href="/" className="transition-colors hover:text-[#C84B2A]">
              전체 품목
            </Link>
            <Link
              href="/category/products-baby-strollers"
              className="transition-colors hover:text-[#C84B2A]"
            >
              유모차
            </Link>
            <Link
              href="/category/products-home-vacuums"
              className="transition-colors hover:text-[#C84B2A]"
            >
              로봇청소기
            </Link>
            <Link
              href="/category/products-beauty-suncare"
              className="transition-colors hover:text-[#C84B2A]"
            >
              선크림
            </Link>
            <a
              href="https://www.genrank.com/ko-kr"
              target="_blank"
              rel="noopener noreferrer"
              className="border-b border-[#C4B9A7] pb-px font-semibold text-[#1A1917] transition-colors hover:border-[#C84B2A] hover:text-[#C84B2A]"
            >
              출처: GenRank.com
            </a>
          </nav>
        </div>
      </header>

      {keyModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="byok-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#161513]/70 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto border border-[#1A1917] bg-[#FBF8F3] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="byok-title" className="font-editorial text-xl font-bold text-[#1A1917]">
                  실시간 키 연결 및 테스트
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#716B62]">
                  대표 7개 품목은 키 없이 바로 열람됩니다. 다른 품목 실시간 검색과 내 조건 실시간 Gemini 판정을 테스트하려면 본인 키를 연결하세요.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setKeyModalOpen(false)}
                aria-label="닫기"
                className="text-[#716B62] hover:text-[#1A1917]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Live Connection Status Pills */}
            <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold">
              <span
                className={`inline-flex items-center gap-1.5 border px-2.5 py-1 ${
                  genRankConnected
                    ? 'border-[#1F5E3B]/35 bg-[#EEF6F1] text-[#1F5E3B]'
                    : 'border-[#C4B9A7] bg-white text-[#716B62]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    genRankConnected ? 'bg-[#1F5E3B]' : 'bg-[#A8A095]'
                  }`}
                />
                GenRank: {genRankConnected ? '연결됨' : '미연결'}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 border px-2.5 py-1 ${
                  geminiConnected
                    ? 'border-[#1F5E3B]/35 bg-[#EEF6F1] text-[#1F5E3B]'
                    : 'border-[#C4B9A7] bg-white text-[#716B62]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    geminiConnected ? 'bg-[#1F5E3B]' : 'bg-[#A8A095]'
                  }`}
                />
                Gemini: {geminiConnected ? '연결됨' : '미연결'}
              </span>
            </div>

            <form onSubmit={handleSaveKeys} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="genrank-api-key-input"
                  className="block text-xs font-semibold text-[#1A1917]"
                >
                  GenRank API 키 (실시간 품목·브랜드 검색)
                </label>
                <input
                  id="genrank-api-key-input"
                  type="password"
                  value={draftGenRank}
                  onChange={(e) => setDraftGenRank(e.target.value)}
                  placeholder={genRankConnected ? '새 키로 교체할 때만 입력 (grk_...)' : 'grk_...'}
                  autoComplete="off"
                  className="mt-1.5 w-full border border-[#C4B9A7] bg-white px-3 py-2.5 font-mono text-xs text-[#1A1917] focus:border-[#1A1917] focus:outline-none"
                />
                {results.genrank && (
                  <p
                    className={`mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium ${
                      results.genrank.ok ? 'text-[#1F5E3B]' : 'text-[#9C371D]'
                    }`}
                  >
                    {results.genrank.ok ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{results.genrank.message}</span>
                  </p>
                )}
                <div className="mt-1 flex items-center justify-end text-[11px]">
                  <a
                    href="https://www.genrank.com/api-key"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#C84B2A] underline underline-offset-4"
                  >
                    GenRank 무료 키 발급
                  </a>
                </div>
              </div>

              <div>
                <label
                  htmlFor="gemini-api-key-input"
                  className="block text-xs font-semibold text-[#1A1917]"
                >
                  Gemini API 키 (내 조건 실시간 최종 판정)
                </label>
                <input
                  id="gemini-api-key-input"
                  type="password"
                  value={draftGemini}
                  onChange={(e) => setDraftGemini(e.target.value)}
                  placeholder={geminiConnected ? '새 키로 교체할 때만 입력 (AIza...)' : 'AIza...'}
                  autoComplete="off"
                  className="mt-1.5 w-full border border-[#C4B9A7] bg-white px-3 py-2.5 font-mono text-xs text-[#1A1917] focus:border-[#1A1917] focus:outline-none"
                />
                {results.gemini && (
                  <p
                    className={`mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium ${
                      results.gemini.ok ? 'text-[#1F5E3B]' : 'text-[#9C371D]'
                    }`}
                  >
                    {results.gemini.ok ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{results.gemini.message}</span>
                  </p>
                )}
              </div>

              {formError && (
                <p role="alert" className="border border-[#C84B2A]/35 bg-[#FBF0EC] px-3 py-2 text-xs text-[#9C371D]">
                  {formError}
                </p>
              )}

              <div className="flex items-start gap-2 border-t border-dashed border-[#DDD5C7] pt-3 text-[11px] leading-relaxed text-[#716B62]">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1F5E3B]" />
                <span>
                  입력한 키는 브라우저의 HttpOnly 세션 쿠키(24시간)로만 전달되며 서버나 데이터베이스에 저장되지 않습니다.
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                {(genRankConnected || geminiConnected) && (
                  <button
                    type="button"
                    disabled={clearing || submitting}
                    onClick={handleDisconnectAll}
                    className="border border-[#C4B9A7] bg-white px-3 py-2 text-xs font-medium text-[#44403C] hover:border-[#1A1917] disabled:opacity-50"
                  >
                    {clearing ? '해제 중…' : '모두 해제'}
                  </button>
                )}
                <button
                  type="submit"
                  disabled={submitting || clearing}
                  className="inline-flex items-center gap-1.5 bg-[#161513] px-4 py-2 text-xs font-semibold text-[#F5EFE6] transition-colors hover:bg-[#C84B2A] disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{submitting ? '연결 확인 중…' : '저장 및 연결 테스트'}</span>
                </button>
              </div>
            </form>

            {(genRankConnected || geminiConnected) && (
              <div className="mt-5 space-y-2 border-t border-[#DDD5C7] pt-4">
                <p className="text-[11px] font-semibold text-[#1A1917]">바로 테스트하기</p>
                <div className="flex flex-col gap-2">
                  <Link
                    href={RUNNING_VS_PATH}
                    onClick={() => setKeyModalOpen(false)}
                    className="inline-flex items-center justify-between bg-[#C84B2A] px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-[#AE3E20]"
                  >
                    <span>실시간 조건 판정 테스트 (러닝화)</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setKeyModalOpen(false);
                      document.getElementById('beforebuy-search-input')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className="border border-[#1A1917] bg-white px-3.5 py-2 text-xs font-semibold text-[#1A1917] hover:bg-[#F5EFE6]"
                  >
                    닫고 검색해보기
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
