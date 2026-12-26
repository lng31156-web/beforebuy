'use client';

import { useState } from 'react';
import {
  Check,
  Copy,
  FileDown,
  Film,
  Image as ImageIcon,
  Loader2,
} from 'lucide-react';
import { resolveBrandIdentity } from '@/lib/brand-identity';
import { getCreativeProfile } from '@/lib/creative-presets';
import { buildGeoPlanMarkdown } from '@/lib/export-markdown';
import { downloadGeoPptx } from '@/lib/export-pptx';
import type { CategoryTheme } from '@/lib/theme';
import type { GEOPlanResponse } from '@/lib/types';

interface AssetStudioBarProps {
  result: GEOPlanResponse;
  theme: CategoryTheme;
  onOpenCardNews: () => void;
  onOpenProModal: () => void;
}

export function AssetStudioBar({
  result,
  theme,
  onOpenCardNews,
  onOpenProModal,
}: AssetStudioBarProps) {
  const [pptxBusy, setPptxBusy] = useState(false);
  const [pptxDone, setPptxDone] = useState<string | null>(null);
  const [pptxError, setPptxError] = useState<string | null>(null);
  const [mdCopied, setMdCopied] = useState(false);

  const handleDownloadPptx = async () => {
    setPptxBusy(true);
    setPptxError(null);
    setPptxDone(null);
    try {
      const fileName = await downloadGeoPptx(result);
      setPptxDone(fileName);
      window.setTimeout(() => setPptxDone(null), 3500);
    } catch (err) {
      setPptxError(
        err instanceof Error ? err.message : 'PPT 생성 중 오류가 발생했습니다.'
      );
    } finally {
      setPptxBusy(false);
    }
  };

  const handleCopyMarkdown = async () => {
    const md = buildGeoPlanMarkdown(result);
    try {
      await navigator.clipboard.writeText(md);
      setMdCopied(true);
      window.setTimeout(() => setMdCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = md;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setMdCopied(true);
      window.setTimeout(() => setMdCopied(false), 2000);
    }
  };

  const creative = getCreativeProfile(result.meta.category);
  const brand = resolveBrandIdentity(result);

  return (
    <div
      id="asset-studio-bar"
      className="sticky top-3 z-30 rounded-2xl border border-[#E2E8F0]/90 bg-white/92 px-4 py-3.5 shadow-[0_12px_32px_-16px_rgba(15,23,42,0.18)] backdrop-blur-md sm:px-5"
    >
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-center gap-3">
          <span
            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: theme.accent }}
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#64748B]">
                One-Click Ad Asset Studio
              </p>
              <span
                id="creative-concept-badge"
                style={{
                  backgroundColor: brand.brandTint,
                  color: brand.brandPrimary,
                }}
                className="rounded-full px-2 py-0.5 font-mono text-[9.5px] font-extrabold tracking-wider"
              >
                {brand.wordmark} · {creative.conceptLabel}
              </span>
            </div>
            <p className="mt-0.5 text-[13px] font-extrabold text-[#0B0F19]">
              {result.mode === 'product'
                ? '브랜드 철학·로고 반영 런칭 광고 시안 5종 · 카드뉴스 4장'
                : '브랜드 철학·로고 반영 완성 광고 시안 5종 · 카드뉴스 4장'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 lg:flex lg:flex-wrap lg:items-center">
          <button
            id="btn-download-pptx"
            type="button"
            disabled={pptxBusy}
            onClick={() => void handleDownloadPptx()}
            style={{ backgroundColor: theme.accent }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-[11.5px] font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-[1px] hover:opacity-95 hover:shadow disabled:opacity-60 sm:px-4 sm:text-xs"
          >
            {pptxBusy ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
            ) : pptxDone ? (
              <Check className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <FileDown className="h-3.5 w-3.5 shrink-0" />
            )}
            <span className="truncate">
              {pptxBusy
                ? '시안 생성 중...'
                : pptxDone
                  ? '다운로드 완료'
                  : '완성 광고 PPT 다운로드 (.pptx)'}
            </span>
          </button>

          <button
            id="btn-open-cardnews"
            type="button"
            onClick={onOpenCardNews}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B0F19] px-3.5 py-2.5 text-[11.5px] font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-[1px] hover:bg-[#1E293B] hover:shadow sm:px-4 sm:text-xs"
          >
            <ImageIcon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">완성 카드뉴스 저장 (.png)</span>
          </button>

          <button
            id="btn-copy-markdown"
            type="button"
            onClick={() => void handleCopyMarkdown()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-2.5 text-[11.5px] font-bold text-[#0B0F19] transition-all duration-200 hover:-translate-y-[1px] hover:border-[#0B0F19]/40 hover:bg-[#F8FAFC] sm:px-4 sm:text-xs"
          >
            {mdCopied ? (
              <Check className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
            ) : (
              <Copy className="h-3.5 w-3.5 shrink-0" />
            )}
            <span className="truncate">
              {mdCopied ? 'Markdown 복사됨' : '전체 전략 & 카피 복사 (Markdown)'}
            </span>
          </button>

          <button
            id="btn-pro-shorts"
            type="button"
            onClick={onOpenProModal}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-[11.5px] font-bold text-[#0B0F19] transition-all duration-200 hover:-translate-y-[1px] hover:border-[#CBD5E1] hover:bg-[#EEF2F6] sm:px-4 sm:text-xs"
          >
            <Film className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">15초 숏폼 영상 생성</span>
            <span className="ml-0.5 shrink-0 rounded-full bg-[#0B0F19] px-2 py-0.5 font-mono text-[9px] font-extrabold tracking-wider text-white">
              PRO
            </span>
          </button>
        </div>
      </div>

      {pptxError && (
        <p className="mt-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
          PPT 생성 오류: {pptxError}
        </p>
      )}
    </div>
  );
}
