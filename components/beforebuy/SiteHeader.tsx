'use client';

import Link from 'next/link';
import { useState } from 'react';
import { KeyRound, RefreshCw, X } from 'lucide-react';
import { useCompare } from './CompareContext';

interface SiteHeaderProps {
  koWeek: string;
  enWeek: string;
  jaWeek: string;
  methodologyVersion: string;
}

export function SiteHeader({
  koWeek,
  enWeek,
  jaWeek,
  methodologyVersion,
}: SiteHeaderProps) {
  const { genRankApiKey, setGenRankApiKey, keyModalOpen, setKeyModalOpen } = useCompare();
  const [draftKey, setDraftKey] = useState('');
  const [freshnessMsg, setFreshnessMsg] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const openModal = () => {
    setDraftKey(genRankApiKey);
    setKeyModalOpen(true);
  };

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    setGenRankApiKey(draftKey);
    setKeyModalOpen(false);
  };

  const handleCheckFreshness = async () => {
    setChecking(true);
    setFreshnessMsg(null);
    try {
      const headers: Record<string, string> = {};
      if (genRankApiKey) headers['x-genrank-key'] = genRankApiKey;
      const res = await fetch('/api/beforebuy/freshness', { headers });
      const data = (await res.json()) as {
        message?: string;
        isStale?: boolean;
        latestKoWeek?: string;
      };
      setFreshnessMsg(data.message || '최신 측정 주 확인을 마쳤습니다.');
    } catch {
      setFreshnessMsg('서버 응답이 지연되어 현재 저장된 측정 주 데이터를 유지합니다.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <>
      <header className="border-b border-[#18181B] bg-[#F8F6F1]">
        {/* Top edition bar */}
        <div className="border-b border-[#E2DDD4]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-4 py-2 text-[11px] text-[#57534E] sm:px-6">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
              <span>한국 주간 {koWeek || '—'}</span>
              <span aria-hidden="true" className="text-[#C8C0B4]">·</span>
              <span>북미 월간 {enWeek || '—'}</span>
              <span aria-hidden="true" className="text-[#C8C0B4]">·</span>
              <span>일본 월간 {jaWeek || '—'}</span>
              {methodologyVersion && (
                <>
                  <span aria-hidden="true" className="text-[#C8C0B4]">·</span>
                  <span>측정 기준 v{methodologyVersion}</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleCheckFreshness}
                disabled={checking}
                className="inline-flex items-center gap-1 font-medium text-[#3F3F46] hover:text-[#18181B] disabled:opacity-50"
              >
                <RefreshCw className={`h-3 w-3 ${checking ? 'animate-spin' : ''}`} />
                <span>최신 주 확인</span>
              </button>
              <button
                type="button"
                onClick={openModal}
                className="inline-flex items-center gap-1 font-medium text-[#3F3F46] hover:text-[#18181B]"
              >
                <KeyRound className="h-3 w-3" />
                <span>{genRankApiKey ? '내 키 연결됨' : '실시간 조회 키'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Masthead */}
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-6 sm:py-5">
          <div className="min-w-0">
            <Link href="/" className="group inline-flex items-baseline gap-2.5">
              <span className="font-editorial text-2xl font-bold tracking-tight text-[#18181B] sm:text-3xl">
                결제 전야
              </span>
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B9381F]">
                BeforeBuy
              </span>
            </Link>
            <p className="mt-1 text-xs text-[#57534E] sm:text-[13px]">
              내일 결제할 물건, 한국 AI 추천 1위가 해외에서도 통하는지 출처까지 대조하고 두 제품을 견줍니다.
            </p>
          </div>
          <nav
            aria-label="주요 메뉴"
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#3F3F46] sm:text-[13px]"
          >
            <Link href="/" className="hover:text-[#18181B] hover:underline underline-offset-4">
              품목별 검증
            </Link>
            <Link
              href="/category/products-baby-strollers"
              className="hover:text-[#18181B] hover:underline underline-offset-4"
            >
              유모차
            </Link>
            <Link
              href="/category/products-home-vacuums"
              className="hover:text-[#18181B] hover:underline underline-offset-4"
            >
              로봇청소기
            </Link>
            <Link
              href="/category/products-beauty-suncare"
              className="hover:text-[#18181B] hover:underline underline-offset-4"
            >
              선크림
            </Link>
            <a
              href="https://www.genrank.com/ko-kr"
              target="_blank"
              rel="noopener noreferrer"
              className="border-b border-[#C8C0B4] pb-px text-[#18181B] hover:border-[#B9381F] hover:text-[#B9381F]"
            >
              출처: GenRank.com
            </a>
          </nav>
        </div>

        {freshnessMsg && (
          <div className="border-t border-[#E2DDD4] bg-[#FFFFFF]">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 text-xs text-[#3F3F46] sm:px-6">
              <span>{freshnessMsg}</span>
              <button
                type="button"
                onClick={() => setFreshnessMsg(null)}
                className="shrink-0 text-[#57534E] hover:text-[#18181B]"
                aria-label="알림 닫기"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </header>

      {keyModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="byok-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-md border border-[#18181B] bg-[#F8F6F1] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="byok-title" className="font-editorial text-lg font-bold text-[#18181B]">
                  GenRank 실시간 조회 키 연결 (선택)
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#57534E]">
                  대표 7개 품목은 키 없이 바로 열람할 수 있습니다. 그 밖의 전체 카테고리와 브랜드를 실시간 검색하려면 본인의 GenRank.com API 키(<code className="font-mono">grk_…</code>)를 입력하세요.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setKeyModalOpen(false)}
                aria-label="닫기"
                className="text-[#57534E] hover:text-[#18181B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveKey} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="genrank-api-key-input"
                  className="block text-xs font-semibold text-[#18181B]"
                >
                  GenRank API Key
                </label>
                <input
                  id="genrank-api-key-input"
                  type="password"
                  value={draftKey}
                  onChange={(e) => setDraftKey(e.target.value)}
                  placeholder="grk_..."
                  autoComplete="off"
                  className="mt-1.5 w-full border border-[#C8C0B4] bg-white px-3 py-2 font-mono text-xs text-[#18181B] focus:border-[#18181B] focus:outline-none"
                />
                <p className="mt-1.5 text-[11px] text-[#57534E]">
                  입력한 키는 이 브라우저에만 저장되며, 검색 요청 시에만 서버 프록시를 통해 GenRank API로 전달됩니다.
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 pt-1">
                <a
                  href="https://www.genrank.com/api-key"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-[#B9381F] underline underline-offset-2"
                >
                  무료 키 발급 안내
                </a>
                <div className="flex items-center gap-2">
                  {genRankApiKey && (
                    <button
                      type="button"
                      onClick={() => {
                        setGenRankApiKey('');
                        setDraftKey('');
                        setKeyModalOpen(false);
                      }}
                      className="border border-[#C8C0B4] bg-white px-3 py-1.5 text-xs font-medium text-[#3F3F46] hover:border-[#18181B]"
                    >
                      연결 해제
                    </button>
                  )}
                  <button
                    type="submit"
                    className="bg-[#18181B] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#B9381F]"
                  >
                    저장
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
