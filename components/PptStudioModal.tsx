'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Globe,
  Loader2,
  Palette,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  applyMoodToBlueprint,
  type BrandDeckBlueprint,
  DECK_MOOD_CATALOG,
  type DeckVisualMood,
  getMoodCatalogItem,
  mixHex,
  pickReadableInk,
} from '@/lib/brand-deck-types';
import { downloadStudioPptx } from '@/lib/export-pptx-studio';
import type { GEOPlanResponse } from '@/lib/types';

interface PptStudioModalProps {
  open: boolean;
  onClose: () => void;
  result: GEOPlanResponse;
  geminiApiKey?: string;
  blueprint: BrandDeckBlueprint | null;
  onBlueprintReady: (bp: BrandDeckBlueprint) => void;
}

const SLIDE_NAMES = ['01. 커버', '02. 데이터 근거', '03. 브랜드 스토리', '04. 채널 실행', '05. 캠페인 피날레'];

function getPreviewTheme(
  mood: DeckVisualMood,
  pal: BrandDeckBlueprint['profile']['palette'],
  slideIndex: number
) {
  switch (mood) {
    case 'obsidian-keynote': {
      const bg = slideIndex === 0 ? pal.deep : slideIndex === 4 ? mixHex(pal.deep, pal.primary, 0.22) : mixHex(pal.deep, '#111827', 0.35);
      return {
        bg,
        ink: pickReadableInk(bg, '#F8FAFC', '#0F172A'),
        muted: '#94A3B8',
        cardBg: mixHex(bg, '#FFFFFF', 0.08),
        cardBorder: mixHex(bg, pal.accent, 0.38),
        isDark: true,
      };
    }
    case 'bold-brand-block': {
      const bg = slideIndex === 0 ? pal.primary : slideIndex === 4 ? pal.deep : pal.surface;
      const isDark = pickReadableInk(bg, 'LIGHT', 'DARK') === 'LIGHT';
      return {
        bg,
        ink: isDark ? '#FFFFFF' : '#111827',
        muted: isDark ? mixHex(bg, '#FFFFFF', 0.72) : '#475569',
        cardBg: isDark ? mixHex(bg, '#FFFFFF', 0.1) : '#FFFFFF',
        cardBorder: isDark ? mixHex(bg, '#FFFFFF', 0.22) : mixHex(pal.primary, '#CBD5E1', 0.65),
        isDark,
      };
    }
    case 'warm-craft-poster': {
      const bg = slideIndex === 4 ? pal.deep : slideIndex === 0 ? '#FFF7E8' : pal.surface;
      const isDark = pickReadableInk(bg, 'LIGHT', 'DARK') === 'LIGHT';
      return {
        bg,
        ink: isDark ? '#FFF8EB' : '#23180F',
        muted: isDark ? '#D6C7B5' : '#6B5645',
        cardBg: isDark ? mixHex(pal.deep, '#FFFFFF', 0.08) : '#FFFFFF',
        cardBorder: isDark ? mixHex(pal.accent, pal.deep, 0.45) : mixHex(pal.primary, '#E7D8C5', 0.72),
        isDark,
      };
    }
    case 'swiss-fintech-grid': {
      const bg = slideIndex === 4 ? pal.deep : '#FFFFFF';
      const isDark = pickReadableInk(bg, 'LIGHT', 'DARK') === 'LIGHT';
      return {
        bg,
        ink: isDark ? '#FFFFFF' : '#0F172A',
        muted: isDark ? '#CBD5E1' : '#475569',
        cardBg: isDark ? mixHex(pal.deep, '#FFFFFF', 0.08) : '#F8FAFC',
        cardBorder: isDark ? mixHex(pal.deep, '#FFFFFF', 0.2) : '#E2E8F0',
        isDark,
      };
    }
    case 'editorial-magazine':
    default: {
      const bg = slideIndex === 0 ? '#FAF7F2' : slideIndex === 4 ? pal.deep : mixHex(pal.surface, '#FAF7F2', 0.45);
      const isDark = pickReadableInk(bg, 'LIGHT', 'DARK') === 'LIGHT';
      return {
        bg,
        ink: isDark ? '#FAF7F2' : '#1A1A1A',
        muted: isDark ? '#CBD5E1' : '#57534E',
        cardBg: isDark ? mixHex(pal.deep, '#FFFFFF', 0.08) : '#FFFFFF',
        cardBorder: isDark ? mixHex(pal.deep, '#FFFFFF', 0.2) : '#E7E2DA',
        isDark,
      };
    }
  }
}

function SlideBrandHeader({
  profile,
  ink,
  muted,
  compact = false,
}: {
  profile: BrandDeckBlueprint['profile'];
  ink: string;
  muted: string;
  compact?: boolean;
}) {
  const monogram =
    profile.wordmark.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() ||
    profile.wordmark.replace(/\s+/g, '').slice(0, 2) ||
    'BR';
  return (
    <div className="flex items-center gap-2.5">
      <div
        style={{
          backgroundColor: profile.logoDataUri ? '#FFFFFF' : profile.palette.primary,
          borderColor: profile.palette.primary,
          color: pickReadableInk(profile.palette.primary),
        }}
        className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg border font-black ${
          compact ? 'h-6 w-6 text-[9px]' : 'h-9 w-9 text-[12px]'
        }`}
      >
        {profile.logoDataUri ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={profile.logoDataUri}
            alt={profile.brandName}
            className="h-full w-full object-contain p-1"
          />
        ) : (
          monogram
        )}
      </div>
      <div className="min-w-0 leading-tight">
        <p
          style={{ color: ink }}
          className={`truncate font-black tracking-[0.08em] ${compact ? 'text-[10px]' : 'text-[13px]'}`}
        >
          {profile.wordmark.toUpperCase()}
        </p>
        {!compact && (
          <p
            style={{ color: muted }}
            className="truncate font-mono text-[8.5px] font-bold tracking-[0.12em]"
          >
            {profile.parentOrGroup.toUpperCase()}
          </p>
        )}
      </div>
    </div>
  );
}

function SlidePreviewStage({
  bp,
  slideIndex,
  editionDate,
}: {
  bp: BrandDeckBlueprint;
  slideIndex: number;
  editionDate: string;
}) {
  const { profile, slides, layouts, mood } = bp;
  const pal = profile.palette;
  const t = getPreviewTheme(mood, pal, slideIndex);
  const pInk = pickReadableInk(pal.primary);
  const accentText = t.isDark ? pal.accent : pal.primary;

  const gridOverlay =
    mood === 'swiss-fintech-grid'
      ? {
          backgroundImage: `linear-gradient(to right, ${t.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.045)'} 1px, transparent 1px), linear-gradient(to bottom, ${t.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.045)'} 1px, transparent 1px)`,
          backgroundSize: '36px 36px',
        }
      : mood === 'obsidian-keynote'
        ? {
            backgroundImage: `radial-gradient(circle at 82% 18%, ${pal.primary}66 0%, transparent 45%), radial-gradient(circle at 18% 85%, ${pal.accent}33 0%, transparent 42%)`,
          }
        : mood === 'editorial-magazine'
          ? {
              backgroundImage: `radial-gradient(circle at 86% 12%, ${pal.primary}1F 0%, transparent 48%)`,
            }
          : mood === 'warm-craft-poster'
            ? {
                backgroundImage: `radial-gradient(circle at 84% 16%, ${pal.primary}22 0%, transparent 50%)`,
              }
            : {};

  return (
    <div
      style={{
        backgroundColor: t.bg,
        color: t.ink,
        ...gridOverlay,
      }}
      className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[#CBD5E1]/70 shadow-[0_24px_60px_-28px_rgba(15,23,42,0.35)] transition-colors duration-300"
    >
      {/* Mood-specific frame details */}
      {mood === 'bold-brand-block' && slideIndex > 0 && slideIndex < 4 && (
        <>
          <div style={{ backgroundColor: pal.primary }} className="absolute inset-y-0 left-0 w-2.5" />
          <div style={{ backgroundColor: pal.deep }} className="absolute inset-x-0 top-0 h-1.5" />
        </>
      )}
      {mood === 'swiss-fintech-grid' && (
        <div className="absolute inset-x-0 top-0 flex h-1.5">
          <div style={{ backgroundColor: pal.primary }} className="flex-1" />
          <div style={{ backgroundColor: pal.accent }} className="w-24" />
        </div>
      )}
      {mood === 'warm-craft-poster' && (
        <div
          style={{ borderColor: t.isDark ? `${pal.accent}44` : `${pal.primary}3A` }}
          className="pointer-events-none absolute inset-3 rounded-xl border-2"
        />
      )}

      {/* Slide 0: Cover */}
      {slideIndex === 0 && (
        <div className="relative flex h-full w-full flex-col justify-between p-6 sm:p-8">
          {layouts.coverLayout === 'asymmetric-split' && (
            <div
              style={{ backgroundColor: pal.primary }}
              className="pointer-events-none absolute inset-y-0 right-0 w-[36%]"
            />
          )}
          {mood === 'bold-brand-block' && layouts.coverLayout === 'full-bleed-poster' && (
            <>
              <div
                style={{ backgroundColor: pal.deep }}
                className="pointer-events-none absolute inset-y-0 right-0 w-[34%]"
              />
              <div
                style={{ backgroundColor: pal.accent }}
                className="pointer-events-none absolute inset-x-0 bottom-0 h-2.5"
              />
            </>
          )}

          <div className="relative z-10 flex items-center justify-between gap-4">
            <SlideBrandHeader profile={profile} ink={t.ink} muted={t.muted} />
            <span
              style={{
                backgroundColor: layouts.coverLayout === 'asymmetric-split' ? 'rgba(255,255,255,0.16)' : pal.primary,
                color: layouts.coverLayout === 'asymmetric-split' ? pInk : pInk,
              }}
              className="rounded-full px-3 py-1 font-mono text-[9.5px] font-bold tracking-[0.12em]"
            >
              {slides.cover.kicker.toUpperCase()}
            </span>
          </div>

          <div className="relative z-10 grid flex-1 grid-cols-12 items-center gap-5 py-3">
            <div className={layouts.coverLayout === 'magazine-masthead' ? 'col-span-8' : 'col-span-8'}>
              {layouts.coverLayout === 'magazine-masthead' && (
                <p
                  style={{ color: pal.primary }}
                  className="mb-1 text-3xl font-black tracking-[0.14em] sm:text-5xl"
                >
                  {profile.wordmark.toUpperCase()}
                </p>
              )}
              <h3 className="whitespace-pre-line text-xl font-black leading-[1.2] tracking-tight sm:text-3xl">
                {slides.cover.headline}
              </h3>
              <p
                style={{ color: t.muted }}
                className="mt-3 line-clamp-2 max-w-lg text-[11.5px] leading-[1.6] sm:text-[13px]"
              >
                {slides.cover.subcopy}
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {slides.cover.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    style={{
                      backgroundColor: t.cardBg,
                      borderColor: t.cardBorder,
                      color: t.ink,
                    }}
                    className="rounded-full border px-2.5 py-1 text-[10px] font-bold"
                  >
                    # {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="col-span-4 flex h-full items-center">
              <div
                style={
                  layouts.coverLayout === 'asymmetric-split'
                    ? { color: pInk }
                    : layouts.coverLayout === 'full-bleed-poster' && mood === 'bold-brand-block'
                      ? { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: pal.accent, color: '#FFFFFF' }
                      : { backgroundColor: t.cardBg, borderColor: t.cardBorder, color: t.ink }
                }
                className={`w-full rounded-2xl p-4 sm:p-5 ${
                  layouts.coverLayout === 'asymmetric-split' ? '' : 'border'
                }`}
              >
                <p
                  style={{
                    color:
                      layouts.coverLayout === 'asymmetric-split'
                        ? pInk
                        : mood === 'bold-brand-block'
                          ? pal.accent
                          : accentText,
                  }}
                  className="font-mono text-[9.5px] font-bold tracking-[0.14em]"
                >
                  {slides.cover.heroCalloutLabel.toUpperCase()}
                </p>
                <p className="mt-1 text-2xl font-black leading-none tracking-tight sm:text-4xl">
                  {slides.cover.heroCalloutValue}
                </p>
                <div className="my-3 h-px w-full bg-current opacity-20" />
                <p className="text-[11px] font-extrabold sm:text-[12px]">{profile.taglineKo}</p>
                <p className="mt-1 line-clamp-2 text-[9.5px] opacity-80 sm:text-[10.5px]">
                  {profile.brandPhilosophy}
                </p>
              </div>
            </div>
          </div>

          <div
            style={{ color: t.muted }}
            className="relative z-10 flex items-center justify-between font-mono text-[9px] font-semibold"
          >
            <span>{profile.officialDomain || ''}</span>
            <span>
              {profile.wordmark} · 출처: GenRank.com ({editionDate}) · 01 / 05
            </span>
          </div>
        </div>
      )}

      {/* Slide 1: Proof */}
      {slideIndex === 1 && (
        <div className="flex h-full flex-col justify-between p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <SlideBrandHeader profile={profile} ink={t.ink} muted={t.muted} compact />
              <p
                style={{ color: accentText }}
                className="mt-3 font-mono text-[9.5px] font-bold tracking-[0.14em]"
              >
                {slides.proof.kicker}
              </p>
              <h3 className="mt-0.5 whitespace-pre-line text-lg font-black leading-[1.22] sm:text-2xl">
                {slides.proof.headline}
              </h3>
            </div>
            <div
              style={{ backgroundColor: pal.primary, color: pInk }}
              className="shrink-0 rounded-2xl px-4 py-3 text-right"
            >
              <p className="text-xl font-black leading-none sm:text-3xl">
                {slides.proof.bigStatValue}
              </p>
              <p className="mt-1 text-[9.5px] font-bold opacity-85">
                {slides.proof.bigStatLabel}
              </p>
            </div>
          </div>

          {layouts.proofLayout === 'editorial-rows' ? (
            <div className="my-2 divide-y" style={{ borderColor: t.cardBorder }}>
              {slides.proof.metrics.slice(0, 4).map((m, i) => (
                <div
                  key={m.label}
                  style={{ borderColor: t.cardBorder }}
                  className="grid grid-cols-12 items-center gap-3 py-2"
                >
                  <span style={{ color: accentText }} className="col-span-1 font-mono text-xs font-black">
                    0{i + 1}
                  </span>
                  <span style={{ color: t.muted }} className="col-span-3 text-[10.5px] font-bold">
                    {m.label}
                  </span>
                  <span className="col-span-3 text-[13px] font-black">{m.value}</span>
                  <span style={{ color: t.muted }} className="col-span-5 line-clamp-1 text-[10.5px]">
                    {m.detail}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="my-2 grid grid-cols-4 gap-2.5">
              {slides.proof.metrics.slice(0, 4).map((m, i) => (
                <div
                  key={m.label}
                  style={{ backgroundColor: t.cardBg, borderColor: t.cardBorder }}
                  className="flex flex-col justify-between rounded-xl border p-3 sm:p-3.5"
                >
                  <div>
                    <div
                      style={{ backgroundColor: i % 2 === 0 ? pal.primary : pal.accent }}
                      className="mb-2 h-1 w-7 rounded-full"
                    />
                    <p style={{ color: t.muted }} className="text-[9.5px] font-bold">
                      {m.label}
                    </p>
                    <p className="mt-1 text-sm font-black leading-tight sm:text-base">{m.value}</p>
                  </div>
                  <p style={{ color: t.muted }} className="mt-2 line-clamp-2 text-[9.5px] leading-[1.45]">
                    {m.detail}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div
            style={{ color: t.muted }}
            className="flex items-center justify-between font-mono text-[9px] font-semibold"
          >
            <span>{slides.proof.bigStatNote}</span>
            <span>02 / 05</span>
          </div>
        </div>
      )}

      {/* Slide 2: Story */}
      {slideIndex === 2 && (
        <div className="flex h-full flex-col justify-between p-6 sm:p-7">
          <div>
            <SlideBrandHeader profile={profile} ink={t.ink} muted={t.muted} compact />
            <p
              style={{ color: accentText }}
              className="mt-3 font-mono text-[9.5px] font-bold tracking-[0.14em]"
            >
              {slides.story.kicker}
            </p>
            <h3 className="mt-0.5 whitespace-pre-line text-lg font-black leading-[1.22] sm:text-2xl">
              {slides.story.headline}
            </h3>
          </div>

          {layouts.storyLayout === 'before-after-contrast' ? (
            <div className="my-2 grid flex-1 grid-cols-2 gap-3.5">
              <div
                style={{
                  backgroundColor: t.isDark ? mixHex(t.bg, '#FFFFFF', 0.05) : '#F1F5F9',
                  borderColor: t.cardBorder,
                }}
                className="flex flex-col justify-center rounded-2xl border p-4"
              >
                <span className="w-fit rounded-full bg-slate-300/70 px-2.5 py-0.5 text-[9.5px] font-bold text-slate-800">
                  {slides.story.beforeLabel}
                </span>
                <ul className="mt-3 space-y-2 text-[10.5px] sm:text-[11.5px]" style={{ color: t.muted }}>
                  {slides.story.beforeItems.slice(0, 3).map((item) => (
                    <li key={item} className="line-clamp-2">✕ {item}</li>
                  ))}
                </ul>
              </div>
              <div
                style={{ backgroundColor: pal.primary, color: pInk }}
                className="flex flex-col justify-center rounded-2xl p-4"
              >
                <span
                  style={{ backgroundColor: pal.deep, color: pickReadableInk(pal.deep) }}
                  className="w-fit rounded-full px-2.5 py-0.5 text-[9.5px] font-bold"
                >
                  {slides.story.afterLabel}
                </span>
                <ul className="mt-3 space-y-2 text-[10.5px] font-bold sm:text-[11.5px]">
                  {slides.story.afterItems.slice(0, 3).map((item) => (
                    <li key={item} className="line-clamp-2">✓ {item}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : layouts.storyLayout === 'manifesto-split' ? (
            <div className="my-2 grid flex-1 grid-cols-12 gap-3.5">
              <div
                style={{ backgroundColor: pal.deep, color: pickReadableInk(pal.deep) }}
                className="col-span-5 flex flex-col justify-between rounded-2xl p-4 sm:p-5"
              >
                <span style={{ color: pal.accent }} className="text-3xl font-black leading-none">
                  “
                </span>
                <p className="line-clamp-4 text-[12px] font-bold leading-[1.55] sm:text-[13.5px]">
                  {slides.story.manifestoQuote}
                </p>
                <span style={{ color: pal.accent }} className="font-mono text-[9.5px] font-bold">
                  — {profile.wordmark}
                </span>
              </div>
              <div className="col-span-7 flex flex-col justify-between gap-2">
                {slides.story.pillars.slice(0, 3).map((pl) => (
                  <div
                    key={pl.num}
                    style={{ backgroundColor: t.cardBg, borderColor: t.cardBorder }}
                    className="flex items-start gap-3 rounded-xl border p-3"
                  >
                    <span style={{ color: accentText }} className="font-mono text-base font-black">
                      {pl.num}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11.5px] font-black">{pl.title}</p>
                      <p style={{ color: t.muted }} className="mt-0.5 line-clamp-1 text-[10px]">
                        {pl.body}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="my-2 grid flex-1 grid-cols-3 gap-3">
              {slides.story.pillars.slice(0, 3).map((pl) => (
                <div
                  key={pl.num}
                  style={{ backgroundColor: t.cardBg, borderColor: t.cardBorder }}
                  className="flex flex-col justify-between rounded-2xl border p-4"
                >
                  <div>
                    <p style={{ color: accentText }} className="font-mono text-xl font-black">
                      {pl.num}
                    </p>
                    <div style={{ backgroundColor: pal.primary }} className="my-2 h-0.5 w-8" />
                    <p className="text-[12.5px] font-black">{pl.title}</p>
                  </div>
                  <p style={{ color: t.muted }} className="mt-2 line-clamp-3 text-[10px] leading-[1.5]">
                    {pl.body}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div
            style={{ color: t.muted }}
            className="flex items-center justify-between font-mono text-[9px] font-semibold"
          >
            <span>{profile.toneOfVoice}</span>
            <span>03 / 05</span>
          </div>
        </div>
      )}

      {/* Slide 3: Channel */}
      {slideIndex === 3 && (
        <div className="flex h-full flex-col justify-between p-6 sm:p-7">
          <div>
            <SlideBrandHeader profile={profile} ink={t.ink} muted={t.muted} compact />
            <p
              style={{ color: accentText }}
              className="mt-3 font-mono text-[9.5px] font-bold tracking-[0.14em]"
            >
              {slides.channel.kicker}
            </p>
            <h3 className="mt-0.5 whitespace-pre-line text-lg font-black leading-[1.22] sm:text-2xl">
              {slides.channel.headline}
            </h3>
          </div>

          <div className="my-2 grid flex-1 grid-cols-12 gap-3.5">
            <div
              style={{ backgroundColor: t.cardBg, borderColor: t.cardBorder }}
              className="col-span-7 flex flex-col justify-between rounded-2xl border p-4"
            >
              <div
                style={{
                  backgroundColor: t.isDark ? mixHex(t.bg, '#FFFFFF', 0.1) : '#F1F5F9',
                  borderColor: t.cardBorder,
                }}
                className="rounded-full border px-3 py-1.5 text-[10.5px] font-bold"
              >
                ⌕ {slides.channel.searchQuery}
              </div>
              <div className="my-2">
                <p style={{ color: t.muted }} className="font-mono text-[9px]">
                  {slides.channel.searchDomain}
                </p>
                <p style={{ color: accentText }} className="mt-0.5 text-[13px] font-black">
                  {slides.channel.searchTitle}
                </p>
                <p className="mt-1 line-clamp-2 text-[10.5px] leading-[1.5]">
                  {slides.channel.searchSnippet}
                </p>
              </div>
              <div style={{ borderColor: t.cardBorder }} className="border-t pt-2">
                <p className="text-[10px] font-extrabold">Q. {slides.channel.faqQuestion}</p>
                <p style={{ color: t.muted }} className="mt-0.5 line-clamp-2 text-[9.5px]">
                  {slides.channel.faqAnswer}
                </p>
              </div>
            </div>

            <div className="col-span-5 flex flex-col justify-between gap-2">
              {slides.channel.tactics.slice(0, 3).map((tc, i) => (
                <div
                  key={tc.step}
                  style={{
                    backgroundColor: i === 0 && mood === 'bold-brand-block' ? pal.primary : t.cardBg,
                    borderColor: i === 0 && mood === 'bold-brand-block' ? pal.primary : t.cardBorder,
                    color: i === 0 && mood === 'bold-brand-block' ? pInk : t.ink,
                  }}
                  className="rounded-xl border p-2.5 sm:p-3"
                >
                  <p className="font-mono text-[8.5px] font-bold opacity-80">
                    {tc.step} · {tc.channel}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] font-black">{tc.action}</p>
                  <p className="mt-0.5 line-clamp-1 text-[9.5px] opacity-75">{tc.copyLine}</p>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{ color: t.muted }}
            className="flex items-center justify-between font-mono text-[9px] font-semibold"
          >
            <span>{profile.officialDomain || ''}</span>
            <span>04 / 05</span>
          </div>
        </div>
      )}

      {/* Slide 4: Finale */}
      {slideIndex === 4 && (
        <div className="flex h-full flex-col justify-between p-6 sm:p-8">
          <SlideBrandHeader profile={profile} ink={t.ink} muted={t.muted} />

          {layouts.finaleLayout === 'triptych-campaign' ? (
            <div className="my-2 flex flex-1 flex-col justify-center gap-4">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p
                    style={{ color: pal.accent }}
                    className="font-mono text-[9.5px] font-bold tracking-[0.16em]"
                  >
                    {slides.finale.kicker}
                  </p>
                  <h3 className="mt-1 whitespace-pre-line text-xl font-black leading-[1.2] sm:text-3xl">
                    {slides.finale.headline}
                  </h3>
                </div>
                <span
                  style={{ backgroundColor: pal.primary, color: pInk }}
                  className="shrink-0 rounded-full px-4 py-2 text-[11px] font-extrabold"
                >
                  {slides.finale.ctaLabel}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {slides.finale.cards.slice(0, 3).map((card) => (
                  <div
                    key={card.title}
                    style={{ backgroundColor: t.cardBg, borderColor: t.cardBorder }}
                    className="rounded-xl border p-3.5"
                  >
                    <p style={{ color: pal.accent }} className="font-mono text-[9px] font-bold">
                      {card.tag}
                    </p>
                    <p className="mt-1 text-[12px] font-black">{card.title}</p>
                    <p style={{ color: t.muted }} className="mt-1 line-clamp-2 text-[10px]">
                      {card.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <p
                style={{ color: pal.accent }}
                className="font-mono text-[10px] font-bold tracking-[0.2em]"
              >
                {slides.finale.kicker}
              </p>
              <h3 className="mt-2 whitespace-pre-line text-2xl font-black leading-[1.2] sm:text-4xl">
                {slides.finale.headline}
              </h3>
              <p style={{ color: t.muted }} className="mt-3 max-w-lg text-[12px] sm:text-[13.5px]">
                {slides.finale.subcopy}
              </p>
              <span
                style={{ backgroundColor: pal.primary, color: pInk }}
                className="mt-5 rounded-full px-6 py-2.5 text-[12px] font-black"
              >
                {slides.finale.ctaLabel} →
              </span>
              <p style={{ color: t.muted }} className="mt-3 font-mono text-[9.5px]">
                {slides.finale.channelLine}
              </p>
            </div>
          )}

          <div
            style={{ color: t.muted }}
            className="flex items-center justify-between font-mono text-[9px] font-semibold"
          >
            <span>{profile.brandName}</span>
            <span>출처: GenRank.com ({editionDate}) · 05 / 05</span>
          </div>
        </div>
      )}
    </div>
  );
}

export function PptStudioModal({
  open,
  onClose,
  result,
  geminiApiKey,
  blueprint,
  onBlueprintReady,
}: PptStudioModalProps) {
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState<0 | 1>(0);
  const [error, setError] = useState<string | null>(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [downloadDone, setDownloadDone] = useState<string | null>(null);

  const fetchBlueprint = useCallback(
    async (opts?: { preferredMood?: DeckVisualMood; regenerate?: boolean }) => {
      setLoading(true);
      setLoadingStep(0);
      setError(null);
      const timer = window.setTimeout(() => setLoadingStep(1), 900);
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (geminiApiKey?.trim()) {
          headers['x-gemini-api-key'] = geminiApiKey.trim();
        }
        const res = await fetch('/api/brand-deck', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            result,
            preferredMood: opts?.preferredMood,
            regenerate: opts?.regenerate,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || `브랜드 리서치 요청 실패 (HTTP ${res.status})`);
        }
        onBlueprintReady(data as BrandDeckBlueprint);
        setSlideIndex(0);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : '기업 리서치 중 문제가 발생했습니다.'
        );
      } finally {
        window.clearTimeout(timer);
        setLoading(false);
      }
    },
    [geminiApiKey, onBlueprintReady, result]
  );

  useEffect(() => {
    if (open && !blueprint && !loading && !error) {
      void fetchBlueprint();
    }
  }, [open, blueprint, loading, error, fetchBlueprint]);

  if (!open) return null;

  const handleMoodSelect = (nextMood: DeckVisualMood) => {
    if (!blueprint) return;
    onBlueprintReady(applyMoodToBlueprint(blueprint, nextMood));
  };

  const handleDownload = async () => {
    if (!blueprint) return;
    setDownloading(true);
    setDownloadDone(null);
    setError(null);
    try {
      const fileName = await downloadStudioPptx(blueprint, result);
      setDownloadDone(fileName);
      window.setTimeout(() => setDownloadDone(null), 3500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PPTX 저장 중 오류가 발생했습니다.');
    } finally {
      setDownloading(false);
    }
  };

  const activeMoodItem = blueprint ? getMoodCatalogItem(blueprint.mood) : null;

  return (
    <div
      id="ppt-studio-modal"
      role="dialog"
      aria-modal="true"
      aria-label="AI 브랜드 리서치 & PPT 디자인 스튜디오"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F19]/75 p-3 backdrop-blur-sm sm:p-5"
    >
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#F8FAFC] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-white px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B0F19] text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-extrabold text-[#0B0F19] sm:text-[16px]">
                AI 브랜드 리서치 &amp; 맞춤 PPT 스튜디오
              </h2>
              <p className="text-[11.5px] text-[#64748B]">
                공식 사이트·로고·브랜드 컬러 리서치 → 5종 에디토리얼 무드 → 수정 가능한 .pptx 생성
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="스튜디오 닫기"
            className="rounded-xl p-2 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0B0F19]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
          {loading && !blueprint && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white px-6 py-16 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#0B0F19]" />
              <p className="mt-4 text-[15px] font-extrabold text-[#0B0F19]">
                {loadingStep === 0
                  ? `${result.meta.myBrand} 공식 사이트·로고·브랜드 철학 리서치 중...`
                  : '리서치 결과에 맞는 에디토리얼 무드와 5장 레이아웃 설계 중...'}
              </p>
              <p className="mt-1.5 text-[12.5px] text-[#64748B]">
                GenRank 실데이터와 공식 아이덴티티를 결합해 고유한 캠페인 덱을 만들고 있습니다.
              </p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13px] font-semibold text-[#991B1B]"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => void fetchBlueprint({ regenerate: true })}
                className="rounded-lg bg-[#991B1B] px-3 py-1.5 text-xs font-bold text-white"
              >
                다시 시도
              </button>
            </div>
          )}

          {blueprint && (
            <>
              {/* Brand DNA Banner */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex items-start gap-3.5">
                    <div
                      style={{
                        backgroundColor: blueprint.profile.logoDataUri ? '#FFFFFF' : blueprint.profile.palette.primary,
                        borderColor: blueprint.profile.palette.primary,
                        color: pickReadableInk(blueprint.profile.palette.primary),
                      }}
                      className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border font-black"
                    >
                      {blueprint.profile.logoDataUri ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={blueprint.profile.logoDataUri}
                          alt={blueprint.profile.brandName}
                          className="h-full w-full object-contain p-1.5"
                        />
                      ) : (
                        blueprint.profile.wordmark.slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-extrabold text-[#0B0F19]">
                          {blueprint.profile.brandName}
                        </span>
                        <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 font-mono text-[10px] font-bold text-[#475569]">
                          {blueprint.profile.parentOrGroup}
                        </span>
                        {blueprint.profile.officialDomain && (
                          <span className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold text-[#2563EB]">
                            <Globe className="h-3 w-3" />
                            {blueprint.profile.officialDomain}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[12.5px] font-bold text-[#1E293B]">
                        “{blueprint.profile.taglineKo}”
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-[#64748B]">
                        {blueprint.profile.brandPhilosophy}
                      </p>
                    </div>
                  </div>

                  {/* Color Swatches */}
                  <div className="shrink-0">
                    <p className="mb-1.5 flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                      <Palette className="h-3 w-3" /> Researched Palette
                    </p>
                    <div className="flex items-center gap-1.5">
                      {Object.entries(blueprint.profile.palette).map(([key, hex]) => (
                        <div key={key} className="text-center">
                          <div
                            style={{ backgroundColor: hex }}
                            title={`${key}: ${hex}`}
                            className="h-7 w-10 rounded-lg border border-black/10 shadow-sm"
                          />
                          <span className="mt-0.5 block font-mono text-[8.5px] font-semibold text-[#64748B]">
                            {hex}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-2.5 text-[11px] text-[#64748B]">
                  <span>톤앤매너: <strong className="text-[#334155]">{blueprint.profile.toneOfVoice}</strong></span>
                  <span className="font-mono text-[10px]">{blueprint.profile.researchSourceNote}</span>
                </div>
              </div>

              {/* 5-Mood Selector + Regenerate */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[12px] font-extrabold text-[#0B0F19]">
                    디자인 무드 선택 <span className="font-normal text-[#64748B]">(클릭 즉시 레이아웃·색감 전환)</span>
                  </p>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      void fetchBlueprint({ preferredMood: blueprint.mood, regenerate: true })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5 text-[11.5px] font-bold text-[#0B0F19] transition-colors hover:bg-[#F1F5F9] disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                    AI 디자인 새로고침
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {DECK_MOOD_CATALOG.map((m) => {
                    const active = blueprint.mood === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleMoodSelect(m.id)}
                        className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition-all ${
                          active
                            ? 'border-[#0B0F19] bg-white shadow-md ring-2 ring-[#0B0F19]/10'
                            : 'border-[#E2E8F0] bg-white/70 hover:border-[#94A3B8] hover:bg-white'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-1">
                          <span
                            style={{ backgroundColor: m.previewBg, color: m.previewFg }}
                            className="rounded px-1.5 py-0.5 font-mono text-[8.5px] font-black border border-black/10"
                          >
                            {m.nameEn}
                          </span>
                          {active && <Check className="h-3.5 w-3.5 text-[#0B0F19]" />}
                        </div>
                        <p className="mt-1.5 text-[11.5px] font-extrabold text-[#0B0F19]">
                          {m.nameKo}
                        </p>
                      </button>
                    );
                  })}
                </div>
                {activeMoodItem && (
                  <p className="text-[11px] text-[#64748B]">
                    ✦ 추천 사유: {blueprint.moodReason}
                  </p>
                )}
              </div>

              {/* 16:9 Live Preview */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex flex-wrap gap-1.5">
                    {SLIDE_NAMES.map((label, idx) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => setSlideIndex(idx)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                          slideIndex === idx
                            ? 'bg-[#0B0F19] text-white'
                            : 'bg-white text-[#475569] border border-[#E2E8F0] hover:bg-[#F1F5F9]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                      disabled={slideIndex === 0}
                      className="rounded-lg border border-[#E2E8F0] bg-white p-1.5 text-[#0B0F19] disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSlideIndex((i) => Math.min(4, i + 1))}
                      disabled={slideIndex === 4}
                      className="rounded-lg border border-[#E2E8F0] bg-white p-1.5 text-[#0B0F19] disabled:opacity-40"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <SlidePreviewStage
                  bp={blueprint}
                  slideIndex={slideIndex}
                  editionDate={result.meta.editionDate}
                />
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] bg-white px-5 py-3.5 sm:px-6">
          <p className="text-[11.5px] text-[#64748B]">
            파워포인트에서 모든 텍스트·표·컬러를 직접 수정할 수 있는 네이티브 <code className="font-mono font-bold text-[#0B0F19]">.pptx</code>로 저장됩니다.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-xs font-bold text-[#334155] hover:bg-[#F8FAFC]"
            >
              닫기
            </button>
            <button
              id="btn-studio-download-pptx"
              type="button"
              disabled={!blueprint || downloading}
              onClick={() => void handleDownload()}
              style={
                blueprint
                  ? {
                      backgroundColor: blueprint.profile.palette.primary,
                      color: pickReadableInk(blueprint.profile.palette.primary),
                    }
                  : undefined
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B0F19] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition-all hover:opacity-95 disabled:opacity-50"
            >
              {downloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : downloadDone ? (
                <Check className="h-4 w-4" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {downloading
                ? 'PPTX 생성 중...'
                : downloadDone
                  ? '다운로드 완료'
                  : '수정 가능한 PPTX 다운로드 (.pptx)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
