'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useCompare } from './CompareContext';

export function SiteHeader() {
  const {
    genRankApiKey,
    setGenRankApiKey,
    geminiApiKey,
    setGeminiApiKey,
    keyModalOpen,
    setKeyModalOpen,
  } = useCompare();

  const [draftGenRank, setDraftGenRank] = useState('');
  const [draftGemini, setDraftGemini] = useState('');

  useEffect(() => {
    if (keyModalOpen) {
      setDraftGenRank(genRankApiKey);
      setDraftGemini(geminiApiKey);
    }
  }, [keyModalOpen, genRankApiKey, geminiApiKey]);

  const handleSaveKeys = (e: React.FormEvent) => {
    e.preventDefault();
    setGenRankApiKey(draftGenRank);
    setGeminiApiKey(draftGemini);
    setKeyModalOpen(false);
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#161513]/65 p-4"
        >
          <div className="w-full max-w-md border border-[#1A1917] bg-[#FBF8F3] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="byok-title" className="font-editorial text-xl font-bold text-[#1A1917]">
                  추가 검색·판정 키 연결 (선택)
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#716B62]">
                  대표 7개 품목의 1위 vs 2위 판정은 키 없이 바로 열람할 수 있습니다.
                  다른 품목을 실시간으로 찾거나 나만의 조건으로 맞춤 문장을 생성하고 싶을 때만 연결하세요.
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

            <form onSubmit={handleSaveKeys} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="genrank-api-key-input"
                  className="block text-xs font-semibold text-[#1A1917]"
                >
                  GenRank 무료 키 (더 많은 품목 실시간 검색)
                </label>
                <input
                  id="genrank-api-key-input"
                  type="password"
                  value={draftGenRank}
                  onChange={(e) => setDraftGenRank(e.target.value)}
                  placeholder="grk_..."
                  autoComplete="off"
                  className="mt-1.5 w-full border border-[#C4B9A7] bg-white px-3 py-2.5 font-mono text-xs text-[#1A1917] focus:border-[#1A1917] focus:outline-none"
                />
                <div className="mt-1 flex items-center justify-between text-[11px] text-[#716B62]">
                  <span>브라우저에만 저장됩니다.</span>
                  <a
                    href="https://www.genrank.com/api-key"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#C84B2A] underline underline-offset-4"
                  >
                    무료 키 발급
                  </a>
                </div>
              </div>

              <div>
                <label
                  htmlFor="gemini-api-key-input"
                  className="block text-xs font-semibold text-[#1A1917]"
                >
                  Gemini 키 (직접 입력한 조건 실시간 판정, 선택)
                </label>
                <input
                  id="gemini-api-key-input"
                  type="password"
                  value={draftGemini}
                  onChange={(e) => setDraftGemini(e.target.value)}
                  placeholder="AIza..."
                  autoComplete="off"
                  className="mt-1.5 w-full border border-[#C4B9A7] bg-white px-3 py-2.5 font-mono text-xs text-[#1A1917] focus:border-[#1A1917] focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-[#716B62]">
                  없어도 실측 가중치 기반 판정이 즉시 계산됩니다.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                {(genRankApiKey || geminiApiKey) && (
                  <button
                    type="button"
                    onClick={() => {
                      setGenRankApiKey('');
                      setGeminiApiKey('');
                      setDraftGenRank('');
                      setDraftGemini('');
                      setKeyModalOpen(false);
                    }}
                    className="border border-[#C4B9A7] bg-white px-3 py-2 text-xs font-medium text-[#44403C] hover:border-[#1A1917]"
                  >
                    모두 해제
                  </button>
                )}
                <button
                  type="submit"
                  className="bg-[#161513] px-4 py-2 text-xs font-semibold text-[#F5EFE6] transition-colors hover:bg-[#C84B2A]"
                >
                  저장하기
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
