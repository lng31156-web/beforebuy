'use client';

import { useState } from 'react';
import { KeyRound, RefreshCw } from 'lucide-react';
import { useCompare } from './CompareContext';

export function SiteFooterActions({ koWeek }: { koWeek: string }) {
  const { genRankApiKey, geminiApiKey, setKeyModalOpen } = useCompare();
  const [checking, setChecking] = useState(false);
  const [freshnessMsg, setFreshnessMsg] = useState<string | null>(null);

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
      setFreshnessMsg('확인이 잠시 지연되어 현재 저장된 주간 자료를 계속 보여드립니다.');
    } finally {
      setChecking(false);
    }
  };

  const hasAnyKey = Boolean(genRankApiKey || geminiApiKey);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 tabular-nums text-[#C8C0B4]">
        <span>출처: GenRank.com</span>
        <a
          href="https://www.genrank.com/ko-kr/methodology"
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-[#3E3A33] underline-offset-4 hover:text-[#F5EFE6]"
        >
          측정 방법론
        </a>
        {koWeek && <span>한국 주간 기준 {koWeek}</span>}
        <button
          type="button"
          onClick={handleCheckFreshness}
          disabled={checking}
          className="inline-flex items-center gap-1.5 underline decoration-[#3E3A33] underline-offset-4 transition-colors hover:text-[#F5EFE6] disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${checking ? 'animate-spin' : ''}`} />
          <span>이번 주 순위 확인</span>
        </button>
        <button
          type="button"
          onClick={() => setKeyModalOpen(true)}
          className="inline-flex items-center gap-1.5 underline decoration-[#3E3A33] underline-offset-4 transition-colors hover:text-[#C9A96E]"
        >
          <KeyRound className="h-3 w-3" />
          <span>{hasAnyKey ? '키 연결됨 (수정)' : '추가 검색·판정 키 연결 (선택)'}</span>
        </button>
      </div>
      {freshnessMsg && (
        <p className="text-[11px] text-[#C9A96E]">{freshnessMsg}</p>
      )}
    </div>
  );
}
