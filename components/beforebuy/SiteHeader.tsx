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
      const data = (await res.json()) as { message?: string };
      setFreshnessMsg(data.message || '이번 주 측정 자료 확인을 마쳤습니다.');
    } catch {
      setFreshnessMsg('잠시 확인이 지연되어 현재 저장된 측정 주 자료를 계속 보여드립니다.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <>
      <header className="border-b border-[#DDD5C7] bg-[#F5EFE6]">
        {/* Midnight edition bar */}
        <div className="bg-[#161513] text-[#C8C0B4]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-4 py-2 text-[11px] sm:px-6">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
              <span className="text-[#C9A96E]">한국 주간 {koWeek || '—'}</span>
              <span aria-hidden="true" className="text-[#44403C]">·</span>
              <span>북미 월간 {enWeek || '—'}</span>
              <span aria-hidden="true" className="text-[#44403C]">·</span>
              <span>일본 월간 {jaWeek || '—'}</span>
              {methodologyVersion && (
                <>
                  <span aria-hidden="true" className="text-[#44403C]">·</span>
                  <span>기준 v{methodologyVersion}</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={handleCheckFreshness}
                disabled={checking}
                className="inline-flex items-center gap-1.5 font-medium text-[#D6CFC3] transition-colors hover:text-[#F5EFE6] disabled:opacity-50"
              >
                <RefreshCw className={`h-3 w-3 ${checking ? 'animate-spin' : ''}`} />
                <span>이번 주 순위 확인</span>
              </button>
              <button
                type="button"
                onClick={openModal}
                className="inline-flex items-center gap-1.5 font-medium text-[#D6CFC3] transition-colors hover:text-[#C9A96E]"
              >
                <KeyRound className="h-3 w-3" />
                <span>{genRankApiKey ? '키 연결됨' : '더 많은 품목 찾기'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Magazine Masthead */}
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
              내일 결제할 물건, 잠들기 전 30초만 해외 추천과 출처를 대조해 봅니다.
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

        {freshnessMsg && (
          <div className="border-t border-[#DDD5C7] bg-[#FBF8F3]">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 text-xs text-[#44403C] sm:px-6">
              <span>{freshnessMsg}</span>
              <button
                type="button"
                onClick={() => setFreshnessMsg(null)}
                className="shrink-0 text-[#716B62] hover:text-[#1A1917]"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#161513]/65 p-4"
        >
          <div className="w-full max-w-md border border-[#1A1917] bg-[#FBF8F3] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="byok-title" className="font-editorial text-xl font-bold text-[#1A1917]">
                  더 많은 품목 실시간으로 찾기
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#716B62]">
                  대표 7개 품목은 별도 설정 없이 바로 열람할 수 있습니다. 다른 카테고리와 브랜드를 실시간 검색하려면 본인의 GenRank 무료 키(<code className="font-mono">grk_…</code>)를 연결해 주세요.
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

            <form onSubmit={handleSaveKey} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="genrank-api-key-input"
                  className="block text-xs font-semibold text-[#1A1917]"
                >
                  GenRank API 키 (선택)
                </label>
                <input
                  id="genrank-api-key-input"
                  type="password"
                  value={draftKey}
                  onChange={(e) => setDraftKey(e.target.value)}
                  placeholder="grk_..."
                  autoComplete="off"
                  className="mt-1.5 w-full border border-[#C4B9A7] bg-white px-3 py-2.5 font-mono text-xs text-[#1A1917] focus:border-[#1A1917] focus:outline-none"
                />
                <p className="mt-1.5 text-[11px] text-[#716B62]">
                  입력한 키는 이 브라우저에만 보관되며, 검색할 때만 안전하게 전달됩니다.
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 pt-1">
                <a
                  href="https://www.genrank.com/api-key"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-[#C84B2A] underline underline-offset-4"
                >
                  무료 키 발급하기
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
                      className="border border-[#C4B9A7] bg-white px-3 py-2 text-xs font-medium text-[#44403C] hover:border-[#1A1917]"
                    >
                      해제
                    </button>
                  )}
                  <button
                    type="submit"
                    className="bg-[#161513] px-4 py-2 text-xs font-semibold text-[#F5EFE6] transition-colors hover:bg-[#C84B2A]"
                  >
                    저장하기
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
