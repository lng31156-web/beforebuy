import { z } from 'zod';

export type DeckVisualMood =
  | 'editorial-magazine'
  | 'bold-brand-block'
  | 'obsidian-keynote'
  | 'swiss-fintech-grid'
  | 'warm-craft-poster';

export const DeckVisualMoodSchema = z.enum([
  'editorial-magazine',
  'bold-brand-block',
  'obsidian-keynote',
  'swiss-fintech-grid',
  'warm-craft-poster',
]);

export const CoverLayoutSchema = z.enum([
  'asymmetric-split',
  'full-bleed-poster',
  'magazine-masthead',
  'bento-cover',
]);
export const ProofLayoutSchema = z.enum([
  'bento-kpi-grid',
  'hero-stat-split',
  'editorial-rows',
]);
export const StoryLayoutSchema = z.enum([
  'three-pillar-columns',
  'before-after-contrast',
  'manifesto-split',
]);
export const ChannelLayoutSchema = z.enum([
  'journey-ribbon',
  'search-and-channel-board',
  'channel-tactics-grid',
]);
export const FinaleLayoutSchema = z.enum([
  'billboard-hero',
  'triptych-campaign',
]);

export const DeckLayoutPlanSchema = z.object({
  coverLayout: CoverLayoutSchema,
  proofLayout: ProofLayoutSchema,
  storyLayout: StoryLayoutSchema,
  channelLayout: ChannelLayoutSchema,
  finaleLayout: FinaleLayoutSchema,
});

export type DeckLayoutPlan = z.infer<typeof DeckLayoutPlanSchema>;

export interface DeckMoodCatalogItem {
  id: DeckVisualMood;
  nameKo: string;
  nameEn: string;
  summary: string;
  defaultLayouts: DeckLayoutPlan;
  previewBg: string;
  previewFg: string;
  badgeStyle: string;
}

export const DECK_MOOD_CATALOG: DeckMoodCatalogItem[] = [
  {
    id: 'editorial-magazine',
    nameKo: '에디토리얼 매거진',
    nameEn: 'EDITORIAL',
    summary: '여백과 세련된 마스트헤드, 뷰티·라이프스타일 매거진 무드',
    defaultLayouts: {
      coverLayout: 'magazine-masthead',
      proofLayout: 'editorial-rows',
      storyLayout: 'manifesto-split',
      channelLayout: 'search-and-channel-board',
      finaleLayout: 'triptych-campaign',
    },
    previewBg: '#FAF8F5',
    previewFg: '#171717',
    badgeStyle: 'border border-stone-300 bg-stone-50 text-stone-900',
  },
  {
    id: 'bold-brand-block',
    nameKo: '볼드 브랜드 컬러',
    nameEn: 'BOLD BLOCK',
    summary: '기업 시그니처 컬러를 대담하게 면 분할한 임팩트 캠페인 덱',
    defaultLayouts: {
      coverLayout: 'full-bleed-poster',
      proofLayout: 'hero-stat-split',
      storyLayout: 'before-after-contrast',
      channelLayout: 'journey-ribbon',
      finaleLayout: 'billboard-hero',
    },
    previewBg: '#111827',
    previewFg: '#FFFFFF',
    badgeStyle: 'border border-transparent bg-amber-400 text-slate-950',
  },
  {
    id: 'obsidian-keynote',
    nameKo: '옵시디언 키노트',
    nameEn: 'KEYNOTE',
    summary: '딥 다크 배경과 선명한 포인트 발광, 테크·신제품 런칭 무드',
    defaultLayouts: {
      coverLayout: 'bento-cover',
      proofLayout: 'bento-kpi-grid',
      storyLayout: 'three-pillar-columns',
      channelLayout: 'channel-tactics-grid',
      finaleLayout: 'billboard-hero',
    },
    previewBg: '#090D16',
    previewFg: '#F8FAFC',
    badgeStyle: 'border border-slate-700 bg-slate-900 text-sky-300',
  },
  {
    id: 'swiss-fintech-grid',
    nameKo: '스위스 클린 그리드',
    nameEn: 'SWISS GRID',
    summary: '정밀한 1px 격자와 데이터 타이포 중심, 금융·플랫폼 신뢰 무드',
    defaultLayouts: {
      coverLayout: 'asymmetric-split',
      proofLayout: 'bento-kpi-grid',
      storyLayout: 'before-after-contrast',
      channelLayout: 'search-and-channel-board',
      finaleLayout: 'triptych-campaign',
    },
    previewBg: '#FFFFFF',
    previewFg: '#0F172A',
    badgeStyle: 'border border-slate-300 bg-white text-slate-900',
  },
  {
    id: 'warm-craft-poster',
    nameKo: '웜 크래프트 포스터',
    nameEn: 'WARM CRAFT',
    summary: '따뜻한 크림·에스프레소 대비와 포스터 프레임, F&B·로컬 브랜드 무드',
    defaultLayouts: {
      coverLayout: 'full-bleed-poster',
      proofLayout: 'editorial-rows',
      storyLayout: 'manifesto-split',
      channelLayout: 'journey-ribbon',
      finaleLayout: 'triptych-campaign',
    },
    previewBg: '#FFF8ED',
    previewFg: '#23180F',
    badgeStyle: 'border border-amber-300 bg-amber-50 text-amber-950',
  },
];

export function getMoodCatalogItem(mood: DeckVisualMood): DeckMoodCatalogItem {
  return DECK_MOOD_CATALOG.find((m) => m.id === mood) ?? DECK_MOOD_CATALOG[0];
}

export const BrandPaletteSchema = z.object({
  primary: z.string().min(4),
  secondary: z.string().min(4),
  accent: z.string().min(4),
  surface: z.string().min(4),
  deep: z.string().min(4),
});

export const BrandResearchProfileSchema = z.object({
  brandName: z.string().min(1),
  wordmark: z.string().min(1),
  parentOrGroup: z.string().min(1),
  officialDomain: z.string().optional(),
  logoDataUri: z.string().optional(),
  taglineKo: z.string().min(1),
  taglineEn: z.string().min(1),
  brandPhilosophy: z.string().min(1),
  flagshipOfferings: z.array(z.string().min(1)).min(1).max(5),
  targetAudience: z.string().min(1),
  toneOfVoice: z.string().min(1),
  palette: BrandPaletteSchema,
  researchSourceNote: z.string().min(1),
});

export type BrandResearchProfile = z.infer<typeof BrandResearchProfileSchema>;

export const BrandDeckSlidesSchema = z.object({
  cover: z.object({
    kicker: z.string().min(1),
    headline: z.string().min(1),
    subcopy: z.string().min(1),
    tags: z.array(z.string().min(1)).min(1).max(4),
    heroCalloutLabel: z.string().min(1),
    heroCalloutValue: z.string().min(1),
  }),
  proof: z.object({
    kicker: z.string().min(1),
    headline: z.string().min(1),
    bigStatValue: z.string().min(1),
    bigStatLabel: z.string().min(1),
    bigStatNote: z.string().min(1),
    metrics: z
      .array(
        z.object({
          label: z.string().min(1),
          value: z.string().min(1),
          detail: z.string().min(1),
        })
      )
      .min(3)
      .max(4),
  }),
  story: z.object({
    kicker: z.string().min(1),
    headline: z.string().min(1),
    manifestoQuote: z.string().min(1),
    beforeLabel: z.string().min(1),
    beforeItems: z.array(z.string().min(1)).min(2).max(3),
    afterLabel: z.string().min(1),
    afterItems: z.array(z.string().min(1)).min(2).max(3),
    pillars: z
      .array(
        z.object({
          num: z.string().min(1),
          title: z.string().min(1),
          body: z.string().min(1),
        })
      )
      .min(3)
      .max(3),
  }),
  channel: z.object({
    kicker: z.string().min(1),
    headline: z.string().min(1),
    searchQuery: z.string().min(1),
    searchDomain: z.string().min(1),
    searchTitle: z.string().min(1),
    searchSnippet: z.string().min(1),
    faqQuestion: z.string().min(1),
    faqAnswer: z.string().min(1),
    tactics: z
      .array(
        z.object({
          step: z.string().min(1),
          channel: z.string().min(1),
          action: z.string().min(1),
          copyLine: z.string().min(1),
        })
      )
      .min(3)
      .max(3),
  }),
  finale: z.object({
    kicker: z.string().min(1),
    headline: z.string().min(1),
    subcopy: z.string().min(1),
    ctaLabel: z.string().min(1),
    channelLine: z.string().min(1),
    cards: z
      .array(
        z.object({
          tag: z.string().min(1),
          title: z.string().min(1),
          body: z.string().min(1),
        })
      )
      .min(3)
      .max(3),
  }),
});

export type BrandDeckSlides = z.infer<typeof BrandDeckSlidesSchema>;

export const BrandDeckBlueprintSchema = z.object({
  profile: BrandResearchProfileSchema,
  mood: DeckVisualMoodSchema,
  moodReason: z.string().min(1),
  layouts: DeckLayoutPlanSchema,
  slides: BrandDeckSlidesSchema,
  generatedBy: z.enum(['gemini-research', 'curated-fallback']),
  generatedAt: z.string().min(1),
});

export type BrandDeckBlueprint = z.infer<typeof BrandDeckBlueprintSchema>;

/* =========================================================================
   Color & WCAG Contrast Utilities
   ========================================================================= */

export function sanitizeHex(raw: string | undefined, fallback: string): string {
  const cleaned = (raw || '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((ch) => `${ch}${ch}`)
      .join('');
    return `#${expanded.toUpperCase()}`;
  }
  return fallback.startsWith('#') ? fallback.toUpperCase() : `#${fallback.toUpperCase()}`;
}

export function stripHex(hex: string): string {
  return sanitizeHex(hex, '#0F172A').replace(/^#/, '');
}

function hexToRgb(hex: string): [number, number, number] {
  const h = stripHex(hex);
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function hexLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function pickReadableInk(
  bgHex: string,
  light = '#FFFFFF',
  dark = '#111827'
): string {
  return hexLuminance(bgHex) > 0.48 ? dark : light;
}

export function mixHex(hexA: string, hexB: string, ratioB: number): string {
  const t = Math.max(0, Math.min(1, ratioB));
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

export function applyMoodToBlueprint(
  blueprint: BrandDeckBlueprint,
  nextMood: DeckVisualMood
): BrandDeckBlueprint {
  const item = getMoodCatalogItem(nextMood);
  return {
    ...blueprint,
    mood: nextMood,
    layouts: { ...item.defaultLayouts },
  };
}
