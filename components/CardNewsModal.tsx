'use client';

import { useEffect, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import type { BrandResearchProfile } from '@/lib/brand-deck-types';
import { type BrandIdentity, resolveBrandIdentity } from '@/lib/brand-identity';
import {
  type CategoryCreativeProfile,
  getCreativeProfile,
} from '@/lib/creative-presets';
import type { GEOPlanResponse } from '@/lib/types';

interface CardNewsModalProps {
  open: boolean;
  onClose: () => void;
  result: GEOPlanResponse;
  brandProfile?: BrandResearchProfile;
}

type CardThemeMode = 'dark' | 'light';

interface CardCanvasProps {
  slideIndex: number;
  result: GEOPlanResponse;
  profile: CategoryCreativeProfile;
  brand: BrandIdentity;
  mode: CardThemeMode;
}

/* =========================================================================
   Brand Vector Logo Lockups (LABO·H / SAMSUNG BESPOKE AI / Kelly / Custom)
   ========================================================================= */
function BrandLogoLockup({
  brand,
  tone = 'light',
  scale = 1,
}: {
  brand: BrandIdentity;
  tone?: 'light' | 'dark';
  scale?: number;
}) {
  const fg = tone === 'light' ? '#FFFFFF' : brand.brandDeep;
  const sub = tone === 'light' ? 'rgba(255,255,255,0.78)' : '#475569';
  const accent = brand.brandKey === 'kelly' ? '#FBBF24' : brand.brandKey === 'bespoke' ? '#38BDF8' : '#6EE7B7';

  if (brand.brandKey === 'laboh') {
    return (
      <div style={{ transform: `scale(${scale})`, transformOrigin: 'left center' }} className="inline-flex items-center gap-3.5">
        <svg viewBox="0 0 48 48" width="46" height="46" aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill="none" stroke={tone === 'light' ? '#6EE7B7' : brand.brandPrimary} strokeWidth="2.5" />
          <path d="M24 11 V37 M15 24 H33" stroke={tone === 'light' ? '#FFFFFF' : brand.brandPrimary} strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="24" cy="24" r="4" fill={tone === 'light' ? '#6EE7B7' : brand.brandAccent} />
        </svg>
        <div className="leading-none">
          <div style={{ color: fg }} className="text-[28px] font-black tracking-[0.14em]">
            LABO<span style={{ color: tone === 'light' ? '#6EE7B7' : brand.brandAccent }}>·</span>H
          </div>
          <div style={{ color: sub }} className="mt-1 font-mono text-[10px] font-bold tracking-[0.2em]">
            AMOREPACIFIC SCALP LAB
          </div>
        </div>
      </div>
    );
  }

  if (brand.brandKey === 'bespoke') {
    return (
      <div style={{ transform: `scale(${scale})`, transformOrigin: 'left center' }} className="inline-flex items-center gap-3.5">
        <div
          style={{
            backgroundColor: tone === 'light' ? '#1428A0' : '#1428A0',
            color: '#FFFFFF',
          }}
          className="rounded-full px-4 py-1.5 font-mono text-[13px] font-black tracking-[0.22em]"
        >
          SAMSUNG
        </div>
        <div className="leading-none">
          <div style={{ color: fg }} className="text-[26px] font-black tracking-[0.06em]">
            BESPOKE <span style={{ color: tone === 'light' ? '#38BDF8' : '#2563EB' }}>AI</span>
          </div>
          <div style={{ color: sub }} className="mt-1 font-mono text-[10px] font-bold tracking-[0.16em]">
            STEAM · KNOX SECURITY
          </div>
        </div>
      </div>
    );
  }

  if (brand.brandKey === 'kelly') {
    return (
      <div style={{ transform: `scale(${scale})`, transformOrigin: 'left center' }} className="inline-flex items-center gap-3">
        <svg viewBox="0 0 48 54" width="44" height="50" aria-hidden="true">
          <path
            d="M24 3 L43 10 V27 C43 39 34 47 24 51 C14 47 5 39 5 27 V10 Z"
            fill={tone === 'light' ? '#FBBF24' : '#1A120B'}
            stroke={tone === 'light' ? '#1A120B' : '#D97706'}
            strokeWidth="2.5"
          />
          <text x="24" y="34" textAnchor="middle" fill={tone === 'light' ? '#1A120B' : '#FBBF24'} fontSize="24" fontWeight="900" fontFamily="Georgia, serif">
            K
          </text>
        </svg>
        <div className="leading-none">
          <div style={{ color: fg, fontFamily: 'Georgia, "Noto Serif CJK KR", serif' }} className="text-[36px] font-black italic tracking-tight">
            Kelly
          </div>
          <div style={{ color: sub }} className="mt-0.5 font-mono text-[10px] font-extrabold tracking-[0.16em]">
            DOUBLE IMPACT LAGER
          </div>
        </div>
      </div>
    );
  }

  // Custom brand logo / monogram emblem
  return (
    <div style={{ transform: `scale(${scale})`, transformOrigin: 'left center' }} className="inline-flex items-center gap-3">
      <div
        style={{
          backgroundColor: brand.logoDataUri ? '#FFFFFF' : 'transparent',
          borderColor: tone === 'light' ? accent : brand.brandPrimary,
          color: tone === 'light' ? accent : brand.brandPrimary,
        }}
        className="flex h-[46px] w-[46px] items-center justify-center overflow-hidden rounded-xl border-[2.5px] font-mono text-[18px] font-black"
      >
        {brand.logoDataUri ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={brand.logoDataUri}
            alt={brand.displayBrand}
            className="h-full w-full object-contain p-1"
          />
        ) : (
          brand.monogram
        )}
      </div>
      <div className="leading-none">
        <div style={{ color: fg }} className="text-[24px] font-black tracking-[0.06em]">
          {brand.wordmark}
        </div>
        <div style={{ color: sub }} className="mt-1 font-mono text-[10px] font-bold tracking-[0.15em]">
          {brand.parentLockup}
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   Product Vector Illustrations
   ========================================================================= */
function BeautyBottleSvg({ accent, bg }: { accent: string; bg: string }) {
  return (
    <svg viewBox="0 0 220 340" width="210" height="324" aria-hidden="true">
      <circle cx="110" cy="175" r="88" fill="none" stroke={accent} strokeWidth="1.5" strokeDasharray="4 6" opacity="0.5" />
      <rect x="96" y="42" width="28" height="22" rx="4" fill={bg} stroke={accent} strokeWidth="2.5" />
      <path d="M78 44 H142 L138 30 H82 Z" fill={accent} />
      <rect x="130" y="34" width="26" height="8" rx="4" fill={accent} />
      <rect x="86" y="64" width="48" height="16" rx="5" fill={bg} stroke={accent} strokeWidth="2.5" />
      <path
        d="M86 80 C62 88, 52 108, 52 132 V276 C52 292, 64 304, 80 304 H140 C156 304, 168 292, 168 276 V132 C168 108, 158 88, 134 80 Z"
        fill={bg}
        stroke={accent}
        strokeWidth="3"
      />
      <rect x="66" y="142" width="88" height="114" rx="10" fill={accent} opacity="0.14" />
      <text x="110" y="182" textAnchor="middle" fill={accent} fontSize="13" fontWeight="900" letterSpacing="2">
        LABO·H
      </text>
      <line x1="82" y1="196" x2="138" y2="196" stroke={accent} strokeWidth="2" />
      <text x="110" y="218" textAnchor="middle" fill={accent} fontSize="10" fontWeight="700">
        pH 5.5
      </text>
      <circle cx="110" cy="238" r="7" fill={accent} opacity="0.9" />
      <path
        d="M178 96 C178 96, 198 122, 198 136 C198 147, 189 156, 178 156 C167 156, 158 147, 158 136 C158 122, 178 96, 178 96 Z"
        fill={accent}
      />
      <circle cx="171" cy="136" r="3" fill={bg} opacity="0.85" />
    </svg>
  );
}

function RobotVacuumSteamSvg({ accent, secondary, surface }: { accent: string; secondary: string; surface: string }) {
  return (
    <svg viewBox="0 0 360 360" width="346" height="346" aria-hidden="true">
      <circle cx="180" cy="180" r="168" fill="none" stroke={secondary} strokeWidth="1" strokeDasharray="6 8" opacity="0.35" />
      <circle cx="180" cy="180" r="136" fill="none" stroke={secondary} strokeWidth="1.3" opacity="0.5" />
      <circle cx="180" cy="180" r="108" fill="none" stroke={accent} strokeWidth="1.8" opacity="0.7" />
      <path d="M180 180 L76 76 A147 147 0 0 1 284 76 Z" fill={secondary} opacity="0.12" />
      <circle cx="180" cy="180" r="82" fill={surface} stroke={secondary} strokeWidth="2.8" />
      <circle cx="180" cy="180" r="68" fill="none" stroke={accent} strokeWidth="1.5" opacity="0.8" />
      <path d="M108 144 A82 82 0 0 1 252 144" fill="none" stroke={secondary} strokeWidth="6" strokeLinecap="round" />
      <circle cx="180" cy="166" r="24" fill="#070B14" stroke={secondary} strokeWidth="2.5" />
      <circle cx="180" cy="166" r="9" fill={secondary} />
      <text x="180" y="226" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="900" letterSpacing="2">
        AI STEAM
      </text>
    </svg>
  );
}

function BeerFrostySvg() {
  return (
    <svg viewBox="0 0 260 320" width="248" height="306" aria-hidden="true">
      <circle cx="52" cy="52" r="10" fill="#FDE68A" stroke="#1A120B" strokeWidth="2.5" />
      <circle cx="212" cy="40" r="14" fill="#FFFFFF" stroke="#1A120B" strokeWidth="2.5" />
      <circle cx="228" cy="88" r="7" fill="#F59E0B" stroke="#1A120B" strokeWidth="2" />
      <path d="M190 124 H216 C236 124, 242 140, 242 158 V206 C242 224, 232 238, 214 238 H190" fill="none" stroke="#1A120B" strokeWidth="16" strokeLinecap="round" />
      <path d="M190 124 H216 C232 124, 238 138, 238 158 V206 C238 222, 230 234, 214 234 H190" fill="none" stroke="#FFF6E5" strokeWidth="8" strokeLinecap="round" />
      <rect x="64" y="92" width="128" height="202" rx="18" fill="#F59E0B" stroke="#1A120B" strokeWidth="5" />
      <rect x="86" y="136" width="16" height="128" rx="8" fill="#FCD34D" opacity="0.72" />
      <rect x="122" y="144" width="14" height="114" rx="7" fill="#D97706" opacity="0.45" />
      <rect x="154" y="136" width="14" height="128" rx="7" fill="#D97706" opacity="0.38" />
      <circle cx="94" cy="242" r="5" fill="#FFFBEB" />
      <circle cx="118" cy="212" r="6" fill="#FFFBEB" />
      <circle cx="148" cy="226" r="4" fill="#FFFBEB" />
      <circle cx="136" cy="176" r="5" fill="#FFFBEB" />
      <path d="M52 104 C52 82, 70 68, 92 70 C100 50, 128 46, 142 64 C156 54, 180 60, 186 76 C204 78, 210 92, 204 108 C196 124, 178 118, 166 116 C158 134, 140 138, 134 118 C122 128, 102 124, 92 114 C78 122, 54 122, 52 104 Z" fill="#FFFFFF" stroke="#1A120B" strokeWidth="5" />
      <path d="M84 110 C84 134, 96 140, 96 114" fill="#FFFFFF" stroke="#1A120B" strokeWidth="4" />
      <rect x="58" y="280" width="140" height="22" rx="9" fill="#1A120B" />
    </svg>
  );
}

function StarburstBadge({ text, fill, stroke, textColor }: { text: string; fill: string; stroke: string; textColor: string }) {
  const pts: string[] = [];
  for (let i = 0; i < 24; i++) {
    const r = i % 2 === 0 ? 80 : 62;
    const angle = (Math.PI * i) / 12 - Math.PI / 2;
    pts.push(`${90 + r * Math.cos(angle)},${90 + r * Math.sin(angle)}`);
  }
  const lines = text.split('\n');
  return (
    <svg viewBox="0 0 180 180" width="160" height="160" aria-hidden="true">
      <polygon points={pts.join(' ')} fill={fill} stroke={stroke} strokeWidth="4" />
      <text x="90" y={lines.length > 1 ? '82' : '96'} textAnchor="middle" fill={textColor} fontSize="20" fontWeight="900">
        {lines[0]}
      </text>
      {lines[1] && (
        <text x="90" y="110" textAnchor="middle" fill={textColor} fontSize="18" fontWeight="900">
          {lines[1]}
        </text>
      )}
    </svg>
  );
}

function BrandCreditFooter({ brand, tone = 'dark' }: { brand: BrandIdentity; tone?: 'light' | 'dark' }) {
  const color = tone === 'light' ? 'rgba(255,255,255,0.75)' : '#64748B';
  return (
    <div style={{ color }} className="flex items-center justify-between gap-2 pt-3 font-mono text-[14px] font-bold">
      <span className="truncate">{brand.wordmark}  ·  {brand.philosophyEn}</span>
      <span className="shrink-0">출처: GenRank.com</span>
    </div>
  );
}

/* =========================================================================
   1. BEAUTY — Finished Consumer Ad (LABO·H Scalp Skinification Editorial)
   ========================================================================= */
function BeautyAdCanvas({ slideIndex, brand, mode }: CardCanvasProps) {
  const isDark = mode === 'dark';
  const bg = isDark ? '#071B15' : brand.brandSurface;
  const fg = isDark ? '#ECFDF5' : brand.brandDeep;
  const subFg = isDark ? '#B7DFCE' : '#35594D';
  const cardBg = isDark ? '#0E2A21' : '#FFFFFF';
  const border = isDark ? '#1F4B3D' : '#CBE3D7';

  // Slide 1: Full-bleed Left Deep Green Arch Cover + Philosophy Hero
  if (slideIndex === 0) {
    return (
      <div
        style={{
          width: 1080,
          height: 1080,
          backgroundColor: bg,
          color: fg,
          fontFamily: '"Pretendard Variable", "Pretendard", "Noto Sans KR", sans-serif',
          wordBreak: 'keep-all',
        }}
        className="relative flex shrink-0 overflow-hidden"
      >
        <div style={{ backgroundColor: brand.brandDeep }} className="relative flex w-[430px] shrink-0 flex-col items-center justify-between px-9 py-12">
          <div className="w-full">
            <BrandLogoLockup brand={brand} tone="light" scale={0.9} />
          </div>

          <div
            style={{ backgroundColor: '#F4F9F6' }}
            className="relative flex h-[540px] w-[300px] items-end justify-center overflow-hidden rounded-t-[150px] rounded-b-[20px] pb-8"
          >
            <BeautyBottleSvg accent={brand.brandPrimary} bg="#FFFFFF" />
          </div>

          <div
            style={{ backgroundColor: brand.brandAccent, transform: 'rotate(-8deg)' }}
            className="absolute right-[-44px] top-[190px] z-10 flex h-[126px] w-[126px] flex-col items-center justify-center rounded-full border-[3px] border-dashed border-white text-center text-white shadow-lg"
          >
            <span className="font-mono text-[10px] font-bold tracking-widest opacity-90">SCALP CARE</span>
            <span className="mt-1 text-[17px] font-black leading-tight">
              pH 5.5
              <br />
              약산성
            </span>
          </div>

          <p className="font-mono text-[14px] font-bold tracking-[0.18em] text-[#6EE7B7]">
            {brand.philosophyEn}
          </p>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between px-[50px] py-[56px] pl-[66px]">
          <div className="flex items-center justify-between">
            <span style={{ color: isDark ? '#6EE7B7' : brand.brandPrimary }} className="font-mono text-[15px] font-bold tracking-[0.18em]">
              {brand.heritageBadge}
            </span>
          </div>

          <div className="min-w-0">
            <h2 className="whitespace-pre-line text-[60px] font-extrabold leading-[1.16] tracking-tight">
              {brand.adHeroHeadline}
            </h2>
            <p style={{ color: subFg }} className="mt-6 line-clamp-3 text-[23px] font-semibold leading-[1.48]">
              {brand.adHeroSub}
            </p>

            <div className="mt-9 flex flex-wrap gap-2.5">
              {brand.adHeroChips.map((chip) => (
                <span
                  key={chip}
                  style={{ borderColor: brand.brandAccent, color: isDark ? '#A7F3D0' : brand.brandPrimary, backgroundColor: cardBg }}
                  className="rounded-full border-[1.5px] px-5 py-2 text-[18px] font-bold"
                >
                  ✓ {chip}
                </span>
              ))}
            </div>
          </div>

          <div className="min-w-0">
            <div
              style={{ backgroundColor: brand.brandDeep, color: '#ECFDF5' }}
              className="mb-3 rounded-full px-7 py-4 text-center text-[21px] font-extrabold"
            >
              {brand.adCtaLabel}
            </div>
            <BrandCreditFooter brand={brand} tone={isDark ? 'light' : 'dark'} />
          </div>
        </div>
      </div>
    );
  }

  // Slide 2: Clinical & Ingredient Proof (Apothecary Spread)
  if (slideIndex === 1) {
    return (
      <div
        style={{
          width: 1080,
          height: 1080,
          backgroundColor: bg,
          color: fg,
          fontFamily: '"Pretendard Variable", "Pretendard", "Noto Sans KR", sans-serif',
          wordBreak: 'keep-all',
        }}
        className="flex shrink-0 flex-col justify-between p-[60px]"
      >
        <div className="flex items-center justify-between">
          <BrandLogoLockup brand={brand} tone={isDark ? 'light' : 'dark'} scale={0.85} />
          <span style={{ color: isDark ? '#6EE7B7' : brand.brandPrimary }} className="font-mono text-[16px] font-bold tracking-[0.16em]">
            {brand.adProofBadge}
          </span>
        </div>

        <h2 className="mt-2 whitespace-pre-line text-[52px] font-extrabold leading-[1.15]">
          {brand.adProofTitle}
        </h2>

        <div className="my-5 flex flex-1 gap-8">
          <div
            style={{ backgroundColor: brand.brandDeep, color: '#ECFDF5' }}
            className="flex w-[400px] shrink-0 flex-col justify-between rounded-t-[190px] rounded-b-[28px] p-10 text-center"
          >
            <div className="pt-16">
              <p className="font-mono text-[15px] font-bold tracking-[0.2em] text-[#6EE7B7]">
                {brand.adProofMetrics[0].label}
              </p>
              <p className="mt-4 text-[56px] font-black leading-none text-white">
                {brand.adProofMetrics[0].value}
              </p>
            </div>
            <p className="border-t border-[#1F4B3D] pt-5 text-[21px] font-semibold leading-[1.4] text-[#A7F3D0]">
              {brand.adProofMetrics[0].note}
            </p>
          </div>

          <div className="flex flex-1 flex-col justify-center">
            {brand.adProofMetrics.slice(1, 4).map((m, i) => (
              <div key={m.label} style={{ borderColor: border }} className={`py-7 ${i > 0 ? 'border-t' : ''}`}>
                <span style={{ color: isDark ? '#6EE7B7' : brand.brandAccent }} className="font-mono text-[16px] font-bold tracking-wider">
                  0{i + 2} · {m.label}
                </span>
                <p className="mt-1.5 text-[42px] font-black leading-tight">{m.value}</p>
                <p style={{ color: subFg }} className="mt-1.5 text-[21px] font-semibold leading-[1.35]">
                  {m.note}
                </p>
              </div>
            ))}
          </div>
        </div>

        <BrandCreditFooter brand={brand} tone={isDark ? 'light' : 'dark'} />
      </div>
    );
  }

  // Slide 3: Brand Philosophy & Story Tear-out Collage
  if (slideIndex === 2) {
    return (
      <div
        style={{
          width: 1080,
          height: 1080,
          backgroundColor: bg,
          color: fg,
          fontFamily: '"Pretendard Variable", "Pretendard", "Noto Sans KR", sans-serif',
          wordBreak: 'keep-all',
        }}
        className="relative flex shrink-0 flex-col justify-between p-[60px]"
      >
        <div className="flex items-center justify-between">
          <BrandLogoLockup brand={brand} tone={isDark ? 'light' : 'dark'} scale={0.85} />
          <span style={{ color: isDark ? '#6EE7B7' : brand.brandPrimary }} className="font-mono text-[16px] font-bold tracking-[0.16em]">
            BRAND STORY
          </span>
        </div>

        <div className="my-4 flex-1 pt-4">
          <h2 className="whitespace-pre-line text-[52px] font-extrabold leading-[1.15]">
            {brand.adStoryTitle}
          </h2>
          <p style={{ color: subFg }} className="mt-3 text-[23px] font-semibold">
            {brand.adStorySubtitle}
          </p>

          <div
            style={{ backgroundColor: cardBg, borderColor: border, transform: 'rotate(-1.8deg)' }}
            className="mt-8 w-[780px] rounded-[24px] border-[1.5px] p-8 shadow-lg"
          >
            <p style={{ color: brand.brandAccent }} className="font-mono text-[15px] font-bold">
              POINT 01 · {brand.adStoryPoints[0].title}
            </p>
            <p className="mt-2.5 text-[24px] font-bold leading-[1.42]">
              {brand.adStoryPoints[0].body}
            </p>
          </div>

          <div
            style={{ backgroundColor: brand.brandDeep, color: '#ECFDF5', transform: 'rotate(1.1deg)' }}
            className="relative z-10 -mt-3 ml-auto w-[840px] rounded-[28px] p-9 shadow-2xl"
          >
            <div className="space-y-6">
              {brand.adStoryPoints.slice(1, 3).map((pt, i) => (
                <div key={pt.title} className={i > 0 ? 'border-t border-[#1F4B3D] pt-5' : ''}>
                  <p className="font-mono text-[15px] font-bold text-[#6EE7B7]">
                    POINT 0{i + 2} · {pt.title}
                  </p>
                  <p className="mt-2 text-[24px] font-extrabold leading-[1.4] text-white">
                    {pt.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <BrandCreditFooter brand={brand} tone={isDark ? 'light' : 'dark'} />
      </div>
    );
  }

  // Slide 4: Daily Scalp Routine Spine + CTA
  return (
    <div
      style={{
        width: 1080,
        height: 1080,
        backgroundColor: bg,
        color: fg,
        fontFamily: '"Pretendard Variable", "Pretendard", "Noto Sans KR", sans-serif',
        wordBreak: 'keep-all',
      }}
      className="flex shrink-0 flex-col justify-between p-[60px]"
    >
      <div className="flex items-center justify-between">
        <BrandLogoLockup brand={brand} tone={isDark ? 'light' : 'dark'} scale={0.85} />
        <span style={{ color: isDark ? '#6EE7B7' : brand.brandPrimary }} className="font-mono text-[16px] font-bold">
          {brand.adChannelName}
        </span>
      </div>

      <h2 className="mt-2 whitespace-pre-line text-[52px] font-extrabold leading-[1.15]">
        {brand.adRoutineTitle}
      </h2>

      <div className="relative my-6 flex-1">
        <div style={{ backgroundColor: brand.brandAccent }} className="absolute bottom-8 left-[38px] top-8 w-[3px] opacity-40" />
        <div className="flex h-full flex-col justify-between py-2">
          {brand.adRoutineSteps.map((s, idx) => (
            <div key={s.step} className="relative flex items-start gap-7">
              <div
                style={{
                  backgroundColor: idx === 0 ? brand.brandDeep : cardBg,
                  color: idx === 0 ? '#6EE7B7' : brand.brandAccent,
                  borderColor: brand.brandAccent,
                }}
                className="relative z-10 flex h-[78px] w-[78px] shrink-0 items-center justify-center rounded-full border-[2.5px] font-mono text-[22px] font-black"
              >
                0{idx + 1}
              </div>
              <div style={{ borderColor: border }} className={`flex-1 pb-6 ${idx < 2 ? 'border-b' : ''}`}>
                <p style={{ color: isDark ? '#6EE7B7' : brand.brandAccent }} className="font-mono text-[15px] font-bold">
                  {s.step}
                </p>
                <p className="mt-1 text-[29px] font-extrabold">{s.title}</p>
                <p style={{ color: subFg }} className="mt-1.5 text-[21px] font-semibold leading-[1.4]">
                  {s.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div
          style={{ backgroundColor: brand.brandAccent, color: '#FFFFFF' }}
          className="mb-3 rounded-full px-8 py-5 text-center text-[25px] font-extrabold"
        >
          {brand.adCtaLabel}
        </div>
        <BrandCreditFooter brand={brand} tone={isDark ? 'light' : 'dark'} />
      </div>
    </div>
  );
}

/* =========================================================================
   2. TECH — Finished Consumer Ad (SAMSUNG BESPOKE AI Industrial Keynote)
   ========================================================================= */
function TechAdCanvas({ slideIndex, brand, mode }: CardCanvasProps) {
  const isLight = mode === 'light';
  const bg = isLight ? '#F2F5FA' : brand.brandDeep;
  const fg = isLight ? '#0B0F19' : '#FFFFFF';
  const subFg = isLight ? '#334155' : '#CBD5E1';
  const cardBg = isLight ? '#FFFFFF' : '#101726';
  const border = isLight ? '#CBD5E1' : '#233047';
  const accent = isLight ? '#2563EB' : '#38BDF8';

  if (slideIndex === 0) {
    return (
      <div
        style={{
          width: 1080,
          height: 1080,
          backgroundColor: bg,
          color: fg,
          fontFamily: '"Pretendard Variable", "Pretendard", "Noto Sans KR", sans-serif',
          wordBreak: 'keep-all',
        }}
        className="relative flex shrink-0 flex-col justify-between overflow-hidden"
      >
        <svg viewBox="0 0 1080 1080" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          <polygon points="710,0 1080,0 1080,820 560,820" fill="#1428A0" opacity={isLight ? '0.09' : '0.32'} />
          <line x1="710" y1="0" x2="560" y2="820" stroke={accent} strokeWidth="2" opacity="0.55" />
        </svg>

        <div className="pointer-events-none absolute right-[42px] top-[180px]">
          <RobotVacuumSteamSvg accent={brand.brandAccent} secondary={accent} surface={cardBg} />
        </div>

        <div className="relative z-10 flex items-center justify-between px-[58px] pt-[52px]">
          <BrandLogoLockup brand={brand} tone={isLight ? 'dark' : 'light'} scale={0.95} />
          <span style={{ color: accent }} className="font-mono text-[15px] font-bold tracking-[0.18em]">
            {brand.philosophyEn}
          </span>
        </div>

        <div className="relative z-10 max-w-[590px] px-[58px]">
          <p style={{ color: accent }} className="font-mono text-[18px] font-bold tracking-[0.14em]">
            {brand.philosophyKo}
          </p>
          <h2 className="mt-4 whitespace-pre-line text-[58px] font-black leading-[1.12] tracking-tight">
            {brand.adHeroHeadline}
          </h2>
          <p style={{ color: subFg }} className="mt-6 line-clamp-3 text-[23px] font-semibold leading-[1.45]">
            {brand.adHeroSub}
          </p>
        </div>

        <div className="relative z-10">
          <div style={{ backgroundColor: cardBg, borderColor: border }} className="grid grid-cols-3 border-y">
            {brand.adHeroChips.map((chip, i) => (
              <div key={chip} style={{ borderColor: border }} className={`px-8 py-6 ${i > 0 ? 'border-l' : ''}`}>
                <span style={{ color: accent }} className="font-mono text-[13px] font-bold tracking-widest">
                  KEY FEATURE 0{i + 1}
                </span>
                <p className="mt-1.5 text-[22px] font-extrabold">{chip}</p>
              </div>
            ))}
          </div>
          <div className="px-[58px] py-3.5">
            <BrandCreditFooter brand={brand} tone={isLight ? 'dark' : 'light'} />
          </div>
        </div>
      </div>
    );
  }

  if (slideIndex === 1) {
    return (
      <div
        style={{
          width: 1080,
          height: 1080,
          backgroundColor: bg,
          color: fg,
          fontFamily: '"Pretendard Variable", "Pretendard", "Noto Sans KR", sans-serif',
          wordBreak: 'keep-all',
        }}
        className="flex shrink-0 flex-col justify-between p-[58px]"
      >
        <div className="flex items-center justify-between">
          <BrandLogoLockup brand={brand} tone={isLight ? 'dark' : 'light'} scale={0.86} />
          <span style={{ color: accent }} className="font-mono text-[16px] font-bold tracking-[0.18em]">
            {brand.adProofBadge}
          </span>
        </div>

        <h2 className="mt-2 whitespace-pre-line text-[50px] font-black leading-[1.15]">
          {brand.adProofTitle}
        </h2>

        <div className="my-5 flex flex-1 items-center gap-10">
          <div className="flex w-[360px] shrink-0 flex-col items-center">
            <svg viewBox="0 0 320 320" width="320" height="320" aria-hidden="true">
              <circle cx="160" cy="160" r="134" fill="none" stroke={border} strokeWidth="20" />
              <circle cx="160" cy="160" r="134" fill="none" stroke={brand.brandAccent} strokeWidth="20" strokeDasharray="810 842" transform="rotate(-90 160 160)" />
              <circle cx="160" cy="160" r="102" fill="none" stroke={accent} strokeWidth="4" strokeDasharray="8 8" opacity="0.7" />
              <text x="160" y="150" textAnchor="middle" fill={accent} fontSize="44" fontWeight="900">
                ALL-IN
              </text>
              <text x="160" y="196" textAnchor="middle" fill={fg} fontSize="34" fontWeight="900">
                ONE
              </text>
            </svg>
            <p style={{ color: subFg }} className="mt-4 text-center text-[19px] font-bold">
              {brand.heritageBadge}
            </p>
          </div>

          <div className="flex flex-1 flex-col gap-4">
            {brand.adProofMetrics.map((m, i) => (
              <div
                key={m.label}
                style={{ backgroundColor: cardBg, borderColor: i === 0 ? accent : border }}
                className="flex items-center justify-between border-l-[5px] px-7 py-5"
              >
                <div>
                  <span style={{ color: accent }} className="font-mono text-[14px] font-bold">
                    0{i + 1} · {m.label}
                  </span>
                  <p style={{ color: subFg }} className="mt-1 text-[19px] font-semibold">{m.note}</p>
                </div>
                <span className="shrink-0 pl-4 text-[26px] font-black">{m.value}</span>
              </div>
            ))}
          </div>
        </div>

        <BrandCreditFooter brand={brand} tone={isLight ? 'dark' : 'light'} />
      </div>
    );
  }

  if (slideIndex === 2) {
    return (
      <div
        style={{
          width: 1080,
          height: 1080,
          backgroundColor: '#1E293B',
          color: '#FFFFFF',
          fontFamily: '"Pretendard Variable", "Pretendard", "Noto Sans KR", sans-serif',
          wordBreak: 'keep-all',
        }}
        className="relative flex shrink-0 flex-col justify-between overflow-hidden"
      >
        <svg viewBox="0 0 1080 1080" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          <polygon points="0,450 1080,340 1080,1080 0,1080" fill="#1428A0" />
          <polygon points="0,470 1080,360 1080,1080 0,1080" fill="#070B14" />
          <line x1="0" y1="450" x2="1080" y2="340" stroke="#38BDF8" strokeWidth="6" />
        </svg>

        <div className="relative z-10 px-[60px] pt-[52px]">
          <BrandLogoLockup brand={brand} tone="light" scale={0.88} />
          <p className="mt-7 font-mono text-[16px] font-bold text-[#94A3B8]">
            {brand.adStoryPoints[0].title}
          </p>
          <p className="mt-3 max-w-[900px] text-[33px] font-extrabold leading-[1.38] text-[#E2E8F0]">
            {brand.adStoryPoints[0].body}
          </p>
        </div>

        <div className="relative z-10 mt-auto px-[60px] pb-[44px]">
          <span className="inline-block bg-[#38BDF8] px-4 py-1 font-mono text-[16px] font-black text-[#070B14]">
            {brand.wordmark} SOLUTION
          </span>
          <h2 className="mt-4 whitespace-pre-line text-[46px] font-black leading-[1.16] text-white">
            {brand.adStoryTitle}
          </h2>
          <div className="mt-7 space-y-5">
            {brand.adStoryPoints.slice(1, 3).map((pt) => (
              <div key={pt.title} className="border-l-[4px] border-[#38BDF8] pl-5">
                <p className="text-[24px] font-extrabold text-[#7DD3FC]">{pt.title}</p>
                <p className="mt-1 text-[21px] leading-[1.4] text-[#CBD5E1]">{pt.body}</p>
              </div>
            ))}
          </div>
          <div className="mt-8">
            <BrandCreditFooter brand={brand} tone="light" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        width: 1080,
        height: 1080,
        backgroundColor: bg,
        color: fg,
        fontFamily: '"Pretendard Variable", "Pretendard", "Noto Sans KR", sans-serif',
        wordBreak: 'keep-all',
      }}
      className="relative flex shrink-0 flex-col justify-between p-[56px]"
    >
      <div className="flex items-center justify-between">
        <BrandLogoLockup brand={brand} tone={isLight ? 'dark' : 'light'} scale={0.86} />
        <span style={{ color: accent }} className="font-mono text-[16px] font-bold">
          {brand.adChannelName}
        </span>
      </div>

      <h2 className="mt-2 whitespace-pre-line text-[50px] font-black leading-[1.14]">
        {brand.adRoutineTitle}
      </h2>

      <div className="relative my-4 flex-1">
        <svg viewBox="0 0 968 580" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          <polyline points="540,90 680,90 680,210" fill="none" stroke={accent} strokeWidth="3" strokeDasharray="6 6" />
          <polyline points="300,295 170,295 170,415" fill="none" stroke={brand.brandAccent} strokeWidth="3" strokeDasharray="6 6" />
        </svg>

        {brand.adRoutineSteps.map((s, i) => {
          const pos = i === 0 ? 'left-0 top-[10px]' : i === 1 ? 'left-[130px] top-[205px]' : 'left-[260px] top-[400px]';
          return (
            <div
              key={s.step}
              style={{ backgroundColor: cardBg, borderColor: i === 1 ? accent : brand.brandAccent }}
              className={`absolute ${pos} w-[700px] border-2 px-7 py-5 shadow-xl`}
            >
              <span style={{ color: accent }} className="font-mono text-[15px] font-black">
                {s.step}
              </span>
              <p className="mt-1 text-[27px] font-black">{s.title}</p>
              <p style={{ color: subFg }} className="mt-1 text-[20px] font-semibold leading-[1.35]">
                {s.detail}
              </p>
            </div>
          );
        })}
      </div>

      <div>
        <div style={{ backgroundColor: brand.brandAccent }} className="mb-3 rounded-lg px-8 py-5 text-center text-[24px] font-black text-white">
          {brand.adCtaLabel}
        </div>
        <BrandCreditFooter brand={brand} tone={isLight ? 'dark' : 'light'} />
      </div>
    </div>
  );
}

/* =========================================================================
   3. F&B — Finished Consumer Ad (Kelly Double Impact Lager Poster & Coasters)
   ========================================================================= */
function FnbAdCanvas({ slideIndex, brand }: CardCanvasProps) {
  // Slide 1: Two-Tone Diagonal Poster + Kelly Crest + Frosty Beer SVG
  if (slideIndex === 0) {
    return (
      <div
        style={{
          width: 1080,
          height: 1080,
          backgroundColor: brand.brandSurface,
          color: '#1A120B',
          fontFamily: '"Pretendard Variable", "Pretendard", "Noto Sans KR", sans-serif',
          wordBreak: 'keep-all',
        }}
        className="relative flex shrink-0 flex-col justify-between overflow-hidden"
      >
        <svg viewBox="0 0 1080 1080" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          <polygon points="0,630 1080,450 1080,1080 0,1080" fill="#EA580C" />
          <line x1="0" y1="630" x2="1080" y2="450" stroke="#1A120B" strokeWidth="7" />
        </svg>

        <div style={{ transform: 'rotate(8deg)' }} className="pointer-events-none absolute right-[44px] top-[32px] z-20">
          <StarburstBadge
            text={brand.brandKey === 'kelly' ? '덴마크 맥아\n100%!' : 'NEW\nPICK!'}
            fill="#FBBF24"
            stroke="#1A120B"
            textColor="#1A120B"
          />
        </div>

        <div className="pointer-events-none absolute right-[54px] top-[280px] z-10">
          <BeerFrostySvg />
        </div>

        <div className="relative z-10 px-[58px] pt-[52px]">
          <BrandLogoLockup brand={brand} tone="dark" scale={1.0} />
          <h2 className="mt-7 max-w-[660px] whitespace-pre-line text-[66px] font-black leading-[1.1] tracking-tight text-[#1A120B]">
            {brand.adHeroHeadline}
          </h2>
          <p className="mt-4 max-w-[620px] text-[22px] font-extrabold text-[#7C2D12]">
            {brand.philosophyKo}
          </p>
        </div>

        <div className="relative z-10 px-[58px] pb-[42px]">
          <p className="max-w-[640px] text-[25px] font-black leading-[1.38] text-white">
            {brand.adHeroSub}
          </p>

          <div
            style={{ transform: 'rotate(-1.5deg)' }}
            className="mt-7 bg-[#1A120B] px-5 py-3 text-[20px] font-black text-[#FBBF24]"
          >
            {brand.adHeroChips.map((k) => `#${k}`).join('   ·   ')}
          </div>

          <div className="mt-5">
            <BrandCreditFooter brand={brand} tone="light" />
          </div>
        </div>
      </div>
    );
  }

  // Slide 2: 4 Circular Beer Coasters — Tasting & Craft Facts (NO AI rank!)
  if (slideIndex === 1) {
    const coasterLayouts = [
      { size: 360, left: 40, top: 20, bg: '#EA580C', fg: '#FFFFFF', sub: '#FFEDD5', rotate: -6 },
      { size: 300, left: 530, top: 10, bg: '#FBBF24', fg: '#1A120B', sub: '#451A03', rotate: 7 },
      { size: 286, left: 590, top: 332, bg: '#1A120B', fg: '#FFF6E5', sub: '#FDBA74', rotate: -4 },
      { size: 298, left: 190, top: 365, bg: '#FFFFFF', fg: '#1A120B', sub: '#7C6553', rotate: 5 },
    ];
    return (
      <div
        style={{
          width: 1080,
          height: 1080,
          backgroundColor: '#231A14',
          color: '#FFF6E5',
          fontFamily: '"Pretendard Variable", "Pretendard", "Noto Sans KR", sans-serif',
          wordBreak: 'keep-all',
        }}
        className="flex shrink-0 flex-col justify-between p-[54px]"
      >
        <div className="flex items-center justify-between">
          <BrandLogoLockup brand={brand} tone="light" scale={0.92} />
          <span className="bg-[#FBBF24] px-4 py-1.5 font-mono text-[16px] font-black text-[#1A120B]">
            {brand.adProofBadge}
          </span>
        </div>

        <h2 className="mt-2 whitespace-pre-line text-[48px] font-black leading-[1.14]">
          {brand.adProofTitle}
        </h2>

        <div className="relative my-2 h-[650px] w-full">
          {brand.adProofMetrics.slice(0, 4).map((m, i) => {
            const c = coasterLayouts[i];
            return (
              <div
                key={m.label}
                style={{
                  width: c.size,
                  height: c.size,
                  left: c.left,
                  top: c.top,
                  backgroundColor: c.bg,
                  color: c.fg,
                  transform: `rotate(${c.rotate}deg)`,
                  borderColor: i === 3 ? '#1A120B' : 'rgba(255,255,255,0.65)',
                }}
                className="absolute flex flex-col items-center justify-center rounded-full border-[5px] border-dashed p-7 text-center shadow-2xl"
              >
                <span style={{ color: c.sub }} className="font-mono text-[15px] font-black uppercase tracking-wider">
                  {m.label}
                </span>
                <span className="mt-2 text-[36px] font-black leading-tight">
                  {m.value}
                </span>
                <span style={{ color: c.sub }} className="mt-2.5 text-[17px] font-extrabold leading-[1.3]">
                  {m.note}
                </span>
              </div>
            );
          })}
        </div>

        <BrandCreditFooter brand={brand} tone="light" />
      </div>
    );
  }

  // Slide 3: Double Impact Lager Story Poster
  if (slideIndex === 2) {
    return (
      <div
        style={{
          width: 1080,
          height: 1080,
          backgroundColor: brand.brandSurface,
          color: '#1A120B',
          fontFamily: '"Pretendard Variable", "Pretendard", "Noto Sans KR", sans-serif',
          wordBreak: 'keep-all',
        }}
        className="flex shrink-0 flex-col justify-between p-[58px]"
      >
        <div className="flex items-center justify-between">
          <BrandLogoLockup brand={brand} tone="dark" scale={0.92} />
          <span className="bg-[#1A120B] px-4 py-1.5 font-mono text-[16px] font-black text-[#FBBF24]">
            TASTING STORY
          </span>
        </div>

        <h2 className="mt-2 whitespace-pre-line text-[52px] font-black leading-[1.13]">
          {brand.adStoryTitle}
        </h2>

        <div className="my-4 flex-1 space-y-6 pt-2">
          <div
            style={{ transform: 'rotate(-2.2deg)' }}
            className="w-[820px] rounded-xl border-[4px] border-[#1A120B] bg-[#FBBF24] p-7 shadow-[8px_8px_0px_#1A120B]"
          >
            <span className="font-mono text-[15px] font-black text-[#1A120B]">
              01 · {brand.adStoryPoints[0].title}
            </span>
            <p className="mt-2 text-[26px] font-black leading-[1.35]">
              {brand.adStoryPoints[0].body}
            </p>
          </div>

          <div
            style={{ transform: 'rotate(1.4deg)' }}
            className="relative ml-auto w-[860px] rounded-2xl border-[4px] border-[#1A120B] bg-[#EA580C] p-8 text-white shadow-[10px_10px_0px_#1A120B]"
          >
            <div style={{ backgroundColor: brand.brandSurface }} className="absolute -left-5 top-1/2 h-10 w-10 -translate-y-1/2 rounded-full border-r-[4px] border-[#1A120B]" />
            <div style={{ backgroundColor: brand.brandSurface }} className="absolute -right-5 top-1/2 h-10 w-10 -translate-y-1/2 rounded-full border-l-[4px] border-[#1A120B]" />
            <div className="space-y-4">
              {brand.adStoryPoints.slice(1, 3).map((pt, i) => (
                <div key={pt.title} className={i > 0 ? 'border-t-[2px] border-dashed border-white/40 pt-4' : ''}>
                  <span className="font-mono text-[15px] font-black text-[#FBBF24]">
                    0{i + 2} · {pt.title}
                  </span>
                  <p className="mt-1.5 text-[24px] font-extrabold leading-[1.35]">
                    {pt.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <BrandCreditFooter brand={brand} tone="dark" />
      </div>
    );
  }

  // Slide 4: Vertical Masthead Pairing Menu + CTA
  return (
    <div
      style={{
        width: 1080,
        height: 1080,
        backgroundColor: brand.brandSurface,
        color: '#1A120B',
        fontFamily: '"Pretendard Variable", "Pretendard", "Noto Sans KR", sans-serif',
        wordBreak: 'keep-all',
      }}
      className="flex shrink-0 overflow-hidden"
    >
      <div className="flex w-[216px] shrink-0 flex-col items-center justify-between bg-[#1A120B] py-12 text-[#FBBF24]">
        <span className="font-mono text-[15px] font-black tracking-widest">{brand.wordmark.toUpperCase()}</span>
        <div
          style={{ transform: 'rotate(-90deg)' }}
          className="whitespace-nowrap font-mono text-[62px] font-black tracking-[0.1em] text-[#FFF6E5]"
        >
          {brand.philosophyEn}
        </div>
        <span className="font-mono text-[14px] font-bold text-[#EA580C]">PAIRING</span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-[54px]">
        <h2 className="whitespace-pre-line text-[48px] font-black leading-[1.12]">
          {brand.adRoutineTitle}
        </h2>

        <div className="space-y-5">
          {brand.adRoutineSteps.map((s, i) => (
            <div
              key={s.step}
              style={{ marginLeft: i === 1 ? '24px' : '0px' }}
              className="border-[3.5px] border-[#1A120B] bg-white p-6 shadow-[8px_8px_0px_#EA580C]"
            >
              <span className="bg-[#FBBF24] px-3 py-0.5 font-mono text-[15px] font-black text-[#1A120B]">
                {s.step}
              </span>
              <p className="mt-2.5 text-[27px] font-black">{s.title}</p>
              <p className="mt-1 text-[20px] font-bold leading-[1.35] text-[#4A392B]">
                {s.detail}
              </p>
            </div>
          ))}
        </div>

        <div>
          <div className="mb-3 rounded-xl border-[3px] border-[#1A120B] bg-[#EA580C] px-7 py-4 text-center text-[24px] font-black text-white shadow-[5px_5px_0px_#1A120B]">
            {brand.adCtaLabel}
          </div>
          <BrandCreditFooter brand={brand} tone="dark" />
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   4. LIFESTYLE / CUSTOM — Swiss Brand Editorial Ad
   ========================================================================= */
function LifestyleAdCanvas({ slideIndex, brand, mode }: CardCanvasProps) {
  const isDark = mode === 'dark';
  const bg = isDark ? '#0B0F19' : brand.brandSurface;
  const fg = isDark ? '#F8FAFC' : '#111318';
  const subFg = isDark ? '#CBD5E1' : '#475569';
  const border = isDark ? '#273449' : '#DCE3EC';

  return (
    <div
      style={{
        width: 1080,
        height: 1080,
        backgroundColor: bg,
        color: fg,
        fontFamily: '"Pretendard Variable", "Pretendard", "Noto Sans KR", sans-serif',
        wordBreak: 'keep-all',
      }}
      className="flex shrink-0 overflow-hidden"
    >
      <div
        style={{ backgroundColor: slideIndex % 2 === 0 ? brand.brandAccent : brand.brandDeep }}
        className="flex w-[144px] shrink-0 flex-col items-center justify-between py-12 text-white"
      >
        <span className="font-mono text-[15px] font-bold tracking-widest opacity-85">
          {brand.monogram}
        </span>
        <span className="font-mono text-[90px] font-black leading-none">
          0{slideIndex + 1}
        </span>
        <span className="font-mono text-[12px] font-bold opacity-75">EDITION</span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-[60px]">
        <BrandLogoLockup brand={brand} tone={isDark ? 'light' : 'dark'} scale={0.9} />

        <div className="my-6 flex-1 flex flex-col justify-center">
          <p style={{ color: brand.brandAccent }} className="font-mono text-[16px] font-bold tracking-[0.18em]">
            {brand.philosophyKo}
          </p>
          <h2 className="mt-3 whitespace-pre-line text-[52px] font-black leading-[1.15]">
            {slideIndex === 0
              ? brand.adHeroHeadline
              : slideIndex === 1
                ? brand.adProofTitle
                : slideIndex === 2
                  ? brand.adStoryTitle
                  : brand.adRoutineTitle}
          </h2>

          {slideIndex === 0 && (
            <>
              <p style={{ color: subFg }} className="mt-6 text-[24px] font-semibold leading-[1.45]">
                {brand.adHeroSub}
              </p>
              <div className="mt-8 flex flex-wrap gap-2.5">
                {brand.adHeroChips.map((c) => (
                  <span key={c} style={{ borderColor: brand.brandAccent, color: brand.brandAccent }} className="rounded-full border px-5 py-2 text-[19px] font-bold">
                    {c}
                  </span>
                ))}
              </div>
            </>
          )}

          {slideIndex === 1 && (
            <div className="mt-8 grid grid-cols-2 gap-5">
              {brand.adProofMetrics.map((m) => (
                <div key={m.label} style={{ borderColor: border }} className="border-t-[3px] pt-4">
                  <p style={{ color: brand.brandAccent }} className="font-mono text-[15px] font-bold">{m.label}</p>
                  <p className="mt-1 text-[34px] font-black">{m.value}</p>
                  <p style={{ color: subFg }} className="mt-1 text-[19px]">{m.note}</p>
                </div>
              ))}
            </div>
          )}

          {slideIndex === 2 && (
            <div className="mt-8 space-y-5">
              {brand.adStoryPoints.map((pt, i) => (
                <div key={pt.title} style={{ borderColor: brand.brandAccent }} className="border-l-4 pl-6">
                  <p className="text-[24px] font-extrabold">0{i + 1}. {pt.title}</p>
                  <p style={{ color: subFg }} className="mt-1 text-[21px] leading-[1.4]">{pt.body}</p>
                </div>
              ))}
            </div>
          )}

          {slideIndex === 3 && (
            <div className="mt-8 space-y-5">
              {brand.adRoutineSteps.map((s) => (
                <div key={s.step} style={{ borderColor: border }} className="flex items-start gap-5 border-b pb-4">
                  <span style={{ color: brand.brandAccent }} className="font-mono text-[22px] font-black">{s.step}</span>
                  <div>
                    <p className="text-[25px] font-extrabold">{s.title}</p>
                    <p style={{ color: subFg }} className="mt-1 text-[20px]">{s.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          {slideIndex === 3 && (
            <div style={{ backgroundColor: brand.brandAccent }} className="mb-3 rounded-xl px-7 py-4 text-center text-[22px] font-extrabold text-white">
              {brand.adCtaLabel}
            </div>
          )}
          <BrandCreditFooter brand={brand} tone={isDark ? 'light' : 'dark'} />
        </div>
      </div>
    </div>
  );
}

function CardSlideCanvas(props: CardCanvasProps) {
  if (props.profile.id === 'beauty') return <BeautyAdCanvas {...props} />;
  if (props.profile.id === 'tech') return <TechAdCanvas {...props} />;
  if (props.profile.id === 'fnb') return <FnbAdCanvas {...props} />;
  return <LifestyleAdCanvas {...props} />;
}

export function CardNewsModal({ open, onClose, result, brandProfile }: CardNewsModalProps) {
  const profile = getCreativeProfile(result.meta.category);
  const brand = resolveBrandIdentity(result, brandProfile);
  const [activeSlide, setActiveSlide] = useState(0);
  const [mode, setMode] = useState<CardThemeMode>(profile.defaultCardMode);
  const [exporting, setExporting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const captureRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null]);

  useEffect(() => {
    setMode(profile.defaultCardMode);
    setActiveSlide(0);
    setStatusMsg(null);
  }, [profile.id, profile.defaultCardMode, brand.brandKey, result.mode]);

  if (!open) return null;

  const isProduct = result.mode === 'product';
  const slideLabels = isProduct ? brand.slideLabelsProduct : brand.slideLabelsAd;

  const captureSingle = async (idx: number) => {
    const node = captureRefs.current[idx];
    if (!node) return;
    const dataUrl = await toPng(node, {
      width: 1080,
      height: 1080,
      pixelRatio: 1,
      cacheBust: true,
      backgroundColor: mode === 'dark' ? brand.brandDeep : brand.brandSurface,
    });
    const safeBrand =
      brand.wordmark.replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 28) || 'brand';
    const link = document.createElement('a');
    link.download = `AD_Card_${safeBrand}_0${idx + 1}_${mode}.png`;
    link.href = dataUrl;
    link.click();
  };

  const handleDownloadCurrent = async () => {
    setExporting(true);
    setStatusMsg(null);
    try {
      await captureSingle(activeSlide);
      setStatusMsg(`${brand.wordmark} 완성 카드 0${activeSlide + 1} (1080×1080 PNG) 저장 완료`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? `저장 실패: ${err.message}` : 'PNG 저장 중 오류가 발생했습니다.');
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadAll = async () => {
    setExporting(true);
    setStatusMsg(null);
    try {
      for (let i = 0; i < 4; i++) {
        await captureSingle(i);
        await new Promise((r) => window.setTimeout(r, 180));
      }
      setStatusMsg(`${brand.wordmark} 완성 카드뉴스 4장 전체 저장 완료`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? `일괄 저장 실패: ${err.message}` : 'PNG 일괄 저장 중 오류가 발생했습니다.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      id="cardnews-modal"
      role="dialog"
      aria-modal="true"
      aria-label="완성 광고 카드뉴스 1080x1080 미리보기"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F19]/65 p-3 backdrop-blur-xs sm:p-6"
    >
      <div className="flex max-h-[95vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#E5EAF1] bg-white shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2F6] px-6 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                style={{ backgroundColor: brand.brandTint, color: brand.brandPrimary }}
                className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-extrabold tracking-wider"
              >
                {brand.wordmark}
              </span>
              <span className="text-[11px] font-semibold text-[#64748B]">
                {profile.conceptLabel} · 발행용 완성 시안
              </span>
            </div>
            <h3 className="mt-1 text-base font-extrabold text-[#0B0F19]">
              {isProduct ? `${brand.displayBrand} 런칭 카드뉴스 (4장)` : `${brand.displayBrand} 완성 광고 카드뉴스 (4장)`}
            </h3>
          </div>

          <div className="flex items-center gap-2.5">
            {profile.id !== 'fnb' && (
              <div className="flex rounded-xl bg-[#EEF2F6] p-1">
                <button
                  id="btn-theme-dark"
                  type="button"
                  onClick={() => setMode('dark')}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                    mode === 'dark' ? 'bg-[#0B0F19] text-white shadow-xs' : 'text-[#475569] hover:text-[#0B0F19]'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  다크
                </button>
                <button
                  id="btn-theme-light"
                  type="button"
                  onClick={() => setMode('light')}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                    mode === 'light' ? 'bg-white text-[#0B0F19] shadow-xs' : 'text-[#475569] hover:text-[#0B0F19]'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  라이트
                </button>
              </div>
            )}

            <button
              id="btn-close-cardnews"
              type="button"
              onClick={onClose}
              aria-label="닫기"
              className="rounded-xl border border-[#E2E8F0] p-2 text-[#475569] transition-colors hover:border-[#0B0F19] hover:text-[#0B0F19]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-6 overflow-y-auto bg-[#F6F8FB] p-6 lg:flex-row lg:items-start">
          <div className="flex flex-1 flex-col items-center">
            <div className="pointer-events-none relative h-[324px] w-[324px] shrink-0 select-none overflow-hidden rounded-2xl border border-[#DCE3EC] bg-white shadow-lg sm:h-[460px] sm:w-[460px]">
              <div
                style={{ width: 1080, height: 1080, transform: 'scale(0.4259)', transformOrigin: 'top left' }}
                className="hidden sm:block"
              >
                <CardSlideCanvas slideIndex={activeSlide} result={result} profile={profile} brand={brand} mode={mode} />
              </div>
              <div
                style={{ width: 1080, height: 1080, transform: 'scale(0.3)', transformOrigin: 'top left' }}
                className="sm:hidden"
              >
                <CardSlideCanvas slideIndex={activeSlide} result={result} profile={profile} brand={brand} mode={mode} />
              </div>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveSlide((s) => (s + 3) % 4)}
                className="rounded-xl border border-[#DCE3EC] bg-white p-2 text-[#0B0F19] transition-colors hover:border-[#0B0F19]"
                aria-label="이전 카드"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="rounded-full bg-white px-3 py-1 font-mono text-xs font-bold text-[#0B0F19] shadow-2xs">
                {activeSlide + 1} / 4
              </span>
              <button
                type="button"
                onClick={() => setActiveSlide((s) => (s + 1) % 4)}
                className="rounded-xl border border-[#DCE3EC] bg-white p-2 text-[#0B0F19] transition-colors hover:border-[#0B0F19]"
                aria-label="다음 카드"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="w-full space-y-5 lg:w-72">
            <div
              style={{ backgroundColor: brand.brandTint, borderColor: brand.brandAccent }}
              className="rounded-xl border px-3.5 py-3"
            >
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#475569]">
                반영된 브랜드 철학
              </p>
              <p style={{ color: brand.brandDeep }} className="mt-1 text-[13px] font-extrabold leading-[1.45]">
                “{brand.philosophyKo}”
              </p>
              <p className="mt-1 font-mono text-[10px] font-bold text-[#475569]">
                {brand.heritageBadge}
              </p>
            </div>

            <div>
              <p className="mb-2.5 font-mono text-[10.5px] font-bold uppercase tracking-widest text-[#64748B]">
                완성 광고 컷 선택
              </p>
              <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
                {slideLabels.map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    style={
                      activeSlide === idx
                        ? { borderColor: brand.brandAccent, backgroundColor: brand.brandTint }
                        : undefined
                    }
                    className={`rounded-xl border px-3.5 py-2.5 text-left text-[12.5px] font-bold transition-all ${
                      activeSlide === idx
                        ? 'text-[#0B0F19] shadow-2xs'
                        : 'border-[#E5EAF1] bg-white text-[#475569] hover:border-[#CBD5E1]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 border-t border-[#E5EAF1] pt-4">
              <button
                id="btn-download-card-png"
                type="button"
                disabled={exporting}
                onClick={() => void handleDownloadCurrent()}
                style={{ backgroundColor: brand.brandAccent }}
                className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-bold text-white shadow-sm transition-all hover:-translate-y-[1px] hover:opacity-95 disabled:opacity-60"
              >
                {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                현재 카드 PNG 저장 (1080×1080)
              </button>

              <button
                id="btn-download-all-cards"
                type="button"
                disabled={exporting}
                onClick={() => void handleDownloadAll()}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B0F19] px-4 py-3 text-xs font-bold text-white shadow-sm transition-all hover:-translate-y-[1px] hover:bg-[#1E293B] disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
                완성 4장 전체 PNG 저장
              </button>
            </div>

            {statusMsg && (
              <p id="cardnews-status" className="rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-2.5 text-xs font-bold text-[#0B0F19]">
                {statusMsg}
              </p>
            )}

            <p className="text-[11.5px] leading-[1.6] text-[#64748B]">
              내부 진단 수치가 아닌, 브랜드 로고·철학·GEO 핵심 근거가 반영된 <strong>즉시 발행용 소비자 광고 4컷</strong>입니다.
            </p>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="pointer-events-none fixed left-[-9999px] top-0 overflow-hidden">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={`${brand.brandKey}-${profile.id}-${mode}-${idx}`}
            ref={(el) => {
              captureRefs.current[idx] = el;
            }}
          >
            <CardSlideCanvas slideIndex={idx} result={result} profile={profile} brand={brand} mode={mode} />
          </div>
        ))}
      </div>
    </div>
  );
}
