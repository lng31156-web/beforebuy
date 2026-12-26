'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, KeyRound, ShieldCheck, Trash2, X } from 'lucide-react';

interface ApiKeysModalProps {
  open: boolean;
  onClose: () => void;
  genRankKey: string;
  geminiKey: string;
  serverGenRankConfigured: boolean;
  serverGeminiConfigured: boolean;
  onSave: (keys: { genRankKey: string; geminiKey: string }) => void;
}

export function ApiKeysModal({
  open,
  onClose,
  genRankKey,
  geminiKey,
  serverGenRankConfigured,
  serverGeminiConfigured,
  onSave,
}: ApiKeysModalProps) {
  const [draftGenRank, setDraftGenRank] = useState(genRankKey);
  const [draftGemini, setDraftGemini] = useState(geminiKey);

  useEffect(() => {
    if (open) {
      setDraftGenRank(genRankKey);
      setDraftGemini(geminiKey);
    }
  }, [open, genRankKey, geminiKey]);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      genRankKey: draftGenRank.trim(),
      geminiKey: draftGemini.trim(),
    });
    onClose();
  };

  const handleClear = () => {
    setDraftGenRank('');
    setDraftGemini('');
    onSave({ genRankKey: '', geminiKey: '' });
    onClose();
  };

  return (
    <div
      id="api-keys-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-keys-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F19]/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#DCE3EC] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#EEF2F6] bg-[#0B0F19] px-6 py-5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
              <KeyRound className="h-5 w-5 text-[#6EE7B7]" />
            </div>
            <div>
              <h2 id="api-keys-modal-title" className="text-[17px] font-extrabold">
                실시간 API 키 연결 (BYOK)
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#CBD5E1]">
                임의 브랜드·카테고리 자동완성 검색 &amp; 실시간 AI 생성
              </p>
            </div>
          </div>
          <button
            id="btn-close-api-modal"
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-lg p-1.5 text-[#CBD5E1] transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-5 p-6">
          <div className="flex flex-wrap gap-2 text-[11.5px] font-bold">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 ${
                serverGenRankConfigured || genRankKey
                  ? 'bg-[#ECFDF5] text-[#047857]'
                  : 'bg-[#F1F5F9] text-[#475569]'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              GenRank: {serverGenRankConfigured ? '서버 연결됨' : genRankKey ? '세션 연결됨' : '미연결'}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 ${
                serverGeminiConfigured || geminiKey
                  ? 'bg-[#ECFDF5] text-[#047857]'
                  : 'bg-[#F1F5F9] text-[#475569]'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Gemini: {serverGeminiConfigured ? '서버 연결됨' : geminiKey ? '세션 연결됨' : '미연결'}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="input-byok-genrank"
                className="text-[13px] font-bold text-[#0B0F19]"
              >
                GenRank.com API Key <span className="font-normal text-[#64748B]">(실시간 브랜드·카테고리 검색 필수)</span>
              </label>
              <a
                href="https://www.genrank.com/api-key"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#2563EB] hover:underline"
              >
                무료 발급
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <input
              id="input-byok-genrank"
              type="password"
              value={draftGenRank}
              onChange={(e) => setDraftGenRank(e.target.value)}
              placeholder="grk_..."
              autoComplete="off"
              className="w-full rounded-xl border border-[#DCE3EC] bg-[#F8FAFC] px-4 py-2.5 font-mono text-[13px] text-[#0B0F19] placeholder:text-[#94A3B8] focus:border-[#0B0F19] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#0B0F19]/5"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="input-byok-gemini"
                className="text-[13px] font-bold text-[#0B0F19]"
              >
                Gemini API Key <span className="font-normal text-[#64748B]">(선택 · 실시간 카피/A/B 생성)</span>
              </label>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#2563EB] hover:underline"
              >
                키 발급
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <input
              id="input-byok-gemini"
              type="password"
              value={draftGemini}
              onChange={(e) => setDraftGemini(e.target.value)}
              placeholder="AIza..."
              autoComplete="off"
              className="w-full rounded-xl border border-[#DCE3EC] bg-[#F8FAFC] px-4 py-2.5 font-mono text-[13px] text-[#0B0F19] placeholder:text-[#94A3B8] focus:border-[#0B0F19] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#0B0F19]/5"
            />
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-[12px] leading-[1.6] text-[#475569]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
            <span>
              입력한 API 키는 현재 브라우저 <strong>세션(sessionStorage)</strong>에만 임시 보관되며,
              서버에 저장되거나 로그에 기록되지 않습니다. 탭을 닫으면 즉시 삭제됩니다.
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleClear}
              disabled={!genRankKey && !geminiKey && !draftGenRank && !draftGemini}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-[13px] font-bold text-[#64748B] transition-colors hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#B91C1C] disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              연결 해제
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-[13px] font-bold text-[#334155] hover:bg-[#F8FAFC]"
              >
                취소
              </button>
              <button
                id="btn-save-api-keys"
                type="submit"
                className="rounded-xl bg-[#0B0F19] px-5 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#1E293B]"
              >
                저장하고 연결
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
