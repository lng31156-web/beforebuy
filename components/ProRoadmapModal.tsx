'use client';

import { useState } from 'react';
import { Bell, Check, Film, Layers, Sparkles, X } from 'lucide-react';
import type { CategoryTheme } from '@/lib/theme';

interface ProRoadmapModalProps {
  open: boolean;
  onClose: () => void;
  brandName: string;
  theme: CategoryTheme;
}

export function ProRoadmapModal({
  open,
  onClose,
  brandName,
  theme,
}: ProRoadmapModalProps) {
  const [notified, setNotified] = useState(false);

  if (!open) return null;

  return (
    <div
      id="pro-roadmap-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Pro 유료 기능 로드맵 안내"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F19]/65 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#E5EAF1] bg-white shadow-2xl">
        <div style={{ backgroundColor: theme.accent }} className="h-1.5 w-full" />

        <div className="p-6 sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B0F19] px-3 py-1 font-mono text-[10px] font-bold tracking-widest text-white">
                PRO · COMING SOON
              </span>
              <h3 className="mt-3 text-xl font-extrabold tracking-tight text-[#0B0F19]">
                15초 숏폼 영상 생성
              </h3>
            </div>
            <button
              id="btn-close-pro-modal"
              type="button"
              onClick={onClose}
              aria-label="닫기"
              className="rounded-xl border border-[#E2E8F0] p-2 text-[#475569] transition-colors hover:border-[#0B0F19] hover:text-[#0B0F19]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-3.5 text-[14px] leading-[1.7] text-[#475569]">
            <strong className="font-bold text-[#0B0F19]">
              GEO 최적화 카피와 스펙 비교 광고 시안을 15초 릴스·쇼츠 모션 영상으로 자동 렌더링하는 기능은 Pro(유료 플랜) 기능으로 차후 업데이트 예정입니다.
            </strong>{' '}
            <span className="text-[#64748B]">({brandName})</span>
          </p>

          <div className="mt-5 space-y-3 border-y border-[#EEF2F6] py-5">
            <div className="flex items-start gap-3">
              <Film className="mt-0.5 h-4 w-4 shrink-0 text-[#0B0F19]" />
              <div className="text-[12.5px] leading-[1.65]">
                <p className="font-bold text-[#0B0F19]">Scene 1 · 훅 (0~3초)</p>
                <p className="text-[#475569]">“AI는 왜 1위 브랜드만 추천할까?” 격차 수치 키네틱 타이포</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#0B0F19]" />
              <div className="text-[12.5px] leading-[1.65]">
                <p className="font-bold text-[#0B0F19]">Scene 2 · 스펙 비교 모션 (3~9초)</p>
                <p className="text-[#475569]">AI 모델 4종 언급률 바 애니메이션과 인용 도메인 로고 자동 삽입</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#0B0F19]" />
              <div className="text-[12.5px] leading-[1.65]">
                <p className="font-bold text-[#0B0F19]">Scene 3 · GEO 카피 &amp; CTA (9~15초)</p>
                <p className="text-[#475569]">인라인 수정 완료된 GEO 카피 자막, 보이스오버, 엔딩 슬레이트</p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setNotified(true)}
              disabled={notified}
              style={!notified ? { backgroundColor: theme.accent } : undefined}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                notified
                  ? 'border border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                  : 'text-white shadow-sm hover:opacity-95'
              }`}
            >
              {notified ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  출시 알림 신청 완료 (데모)
                </>
              ) : (
                <>
                  <Bell className="h-3.5 w-3.5" />
                  Pro 출시 알림 받기
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#DCE3EC] bg-white px-4 py-2.5 text-xs font-bold text-[#0B0F19] hover:border-[#0B0F19] hover:bg-[#F8FAFC]"
            >
              닫기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
