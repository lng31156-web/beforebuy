export type GenRankLang = 'ko' | 'en' | 'ja';

export type CrossCountryVerdict =
  | 'global-consensus'
  | 'kr-us'
  | 'kr-jp'
  | 'korea-only';

export interface CountryRankItem {
  id: string;
  slug: string;
  name: string;
  rank: number;
  score: number;
  previousRank: number | null;
  rankDelta: number | null; // positive = moved up
}

export interface CitationTypeShare {
  type: string;
  labelKo: string;
  responses: number;
  answers: number;
  sharePct: number;
}

export interface CitedDomainEntry {
  domain: string;
  type: string;
  typeLabelKo: string;
  responses: number;
  questions: number;
  sharePct: number;
  urls: Array<{
    url: string;
    title: string;
    responses: number;
  }>;
}

export interface CitationBiasSummary {
  weekStart: string | null;
  totalAnswers: number;
  commercialBiasPct: number; // shopping + portal + community
  editorialPublicPct: number; // media + reference + public
  otherPct: number;
  verdictLabel: string;
  verdictNote: string;
  types: CitationTypeShare[];
  domains: CitedDomainEntry[];
}

export interface SurfaceInfo {
  modelId: string;
  displayName: string;
  role: string;
  weight: number;
}

export interface MatrixBrandRow {
  id: string;
  slug: string;
  name: string;
  rank: number | null;
  totalTrials: number;
  totalMentions: number;
  totalRatePct: number;
  cells: Array<{
    modelId: string;
    displayName: string;
    trials: number;
    mentions: number;
    ratePct: number;
  }>;
}

export interface RankTrendSeries {
  id: string;
  slug: string;
  name: string;
  currentRank: number | null;
  points: Array<{
    weekStart: string;
    rank: number;
    score: number;
  }>;
}

export interface QuestionSignalItem {
  id: string;
  slug: string;
  text: string;
  intent: string;
  naverPc: number | null;
  naverMobile: number | null;
  google: number | null;
  weeksMeasured: number;
  firstMeasuredWeek: string | null;
}

export interface QuestionResponseExcerpt {
  modelId: string;
  displayName: string;
  measuredAt: string;
  excerpt: string;
  entities: Array<{ id: string; slug: string; name: string; rank: number }>;
  citations: Array<{ url: string; domain: string; title: string | null }>;
}

export interface QuestionDetailSnapshot {
  slug: string;
  text: string;
  intent: string;
  categoryKey: string;
  categoryNameKo: string;
  weekStart: string;
  methodologyVersion: string;
  naverPc: number | null;
  naverMobile: number | null;
  google: number | null;
  responses: QuestionResponseExcerpt[];
}

export interface BrandSiteTransparency {
  host: string;
  citedAnswers: number;
  robotsFound: boolean | null;
  hasSitemap: boolean | null;
  hasLlmsTxt: boolean | null;
  crawlers: Record<string, string>;
}

export interface BrandDetailSnapshot {
  id: string;
  slug: string;
  name: string;
  categoryKey: string;
  categoryNameKo: string;
  rankKo: number | null;
  totalKo: number;
  previousRankKo: number | null;
  scoreSummary: {
    inclusionRate4w: number;
    trials4w: number;
    mentions4w: number;
    questions: number;
  } | null;
  website: string | null;
  description: string | null;
  site: BrandSiteTransparency | null;
  matchedInEn: CountryRankItem | null;
  matchedInJa: CountryRankItem | null;
  verdict: CrossCountryVerdict;
  sources: Array<{
    domain: string;
    type: string;
    typeLabelKo: string;
    answers: number;
    questions: number;
  }>;
  topQuestions: Array<{
    slug: string;
    text: string;
    inclusionRate4w: number;
    meanRank: number | null;
  }>;
  coMentions: Array<{
    id: string;
    slug: string;
    name: string;
    answers: number;
  }>;
}

export interface CrossCountryAnalysis {
  overlapRateKoEn: number; // % of KO top 10 found in EN top 10
  overlapRateKoJa: number; // % of KO top 10 found in JA top 10
  consensusBrands: Array<{
    brandKey: string;
    ko: CountryRankItem | null;
    en: CountryRankItem | null;
    ja: CountryRankItem | null;
    verdict: CrossCountryVerdict;
  }>;
  koreaOnlyTopBrands: CountryRankItem[];
  divergenceHeadline: string;
  divergenceSummary: string;
  verdictBadge: string;
}

export interface CategoryFactCheck {
  key: string;
  nameKo: string;
  nameEn: string;
  nameJa: string;
  shortLabel: string;
  personaMoment: string;
  weekStartKo: string;
  weekStartEn: string;
  weekStartJa: string;
  previousWeekKo: string | null;
  methodologyVersion: string;
  totalBrandsKo: number;
  rankingsKo: CountryRankItem[];
  rankingsEn: CountryRankItem[];
  rankingsJa: CountryRankItem[];
  crossCountry: CrossCountryAnalysis;
  citationBias: CitationBiasSummary;
  surfaces: SurfaceInfo[];
  matrixRows: MatrixBrandRow[];
  historyWeeks: string[];
  historySeries: RankTrendSeries[];
  questions: QuestionSignalItem[];
  featuredQuestion: QuestionDetailSnapshot | null;
  brandDetails: Record<string, BrandDetailSnapshot>;
}

export interface BeforeBuySnapshot {
  generatedAt: string;
  source: 'genrank-api-v2';
  siteUrl: string;
  koLatestCompletedWeek: string;
  enLatestCompletedWeek: string;
  jaLatestCompletedWeek: string;
  methodologyVersion: string;
  categories: CategoryFactCheck[];
}

export interface FreshnessStatus {
  storedKoWeek: string;
  latestKoWeek: string | null;
  latestEnWeek: string | null;
  latestJaWeek: string | null;
  methodologyVersion: string;
  isStale: boolean;
  checkedAt: string;
  liveKeyConfigured: boolean;
  message: string;
}

export function getSiteBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    'https://beforebuy.cloud.run'
  ).replace(/\/+$/, '');
}

/**
 * GenRank.com 공식 원본 페이지 링크 생성기
 */
export function genRankCategoryUrl(key: string, lang: GenRankLang = 'ko'): string {
  const prefix = lang === 'ko' ? 'ko-kr' : lang === 'en' ? 'en-us' : 'ja-jp';
  return `https://www.genrank.com/${prefix}/c/${encodeURIComponent(key)}`;
}

export function genRankQuestionUrl(slug: string, lang: GenRankLang = 'ko'): string {
  const prefix = lang === 'ko' ? 'ko-kr' : lang === 'en' ? 'en-us' : 'ja-jp';
  return `https://www.genrank.com/${prefix}/q/${encodeURIComponent(slug)}`;
}

export function genRankHomeUrl(lang: GenRankLang = 'ko'): string {
  const prefix = lang === 'ko' ? 'ko-kr' : lang === 'en' ? 'en-us' : 'ja-jp';
  return `https://www.genrank.com/${prefix}`;
}

/**
 * 결제 전 실가격 확인을 위한 외부 쇼핑몰 바로가기 (별도 API 키 불필요)
 */
export function buildPriceCheckLinks(productName: string, enFallback?: string) {
  const koQ = encodeURIComponent(productName.trim());
  const globalQ = encodeURIComponent((enFallback || productName).trim());
  return [
    {
      label: '네이버 쇼핑',
      region: 'KR',
      url: `https://search.shopping.naver.com/search/all?query=${koQ}&sort=price_asc`,
    },
    {
      label: '다나와 최저가',
      region: 'KR',
      url: `https://search.danawa.com/dsearch.php?k1=${koQ}`,
    },
    {
      label: '쿠팡',
      region: 'KR',
      url: `https://www.coupang.com/np/search?q=${koQ}&sorter=salePriceAsc`,
    },
    {
      label: 'Amazon US',
      region: 'US',
      url: `https://www.amazon.com/s?k=${globalQ}`,
    },
    {
      label: 'Amazon JP',
      region: 'JP',
      url: `https://www.amazon.co.jp/s?k=${globalQ}`,
    },
  ];
}

export function encodeSlugSegment(slug: string): string {
  return encodeURIComponent(slug);
}

export function decodeSlugSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function verdictMeta(verdict: CrossCountryVerdict): {
  label: string;
  short: string;
  toneClass: string;
  description: string;
} {
  switch (verdict) {
    case 'global-consensus':
      return {
        label: '한·미·일 3개국 공통 추천',
        short: '3개국 공통',
        toneClass: 'border-[#1F5E3B]/30 bg-[#EEF6F1] text-[#1F5E3B]',
        description: '한국·북미·일본 AI 상위권에 함께 오른 제품·브랜드입니다.',
      };
    case 'kr-us':
      return {
        label: '한·미 공통 추천',
        short: '한·미 공통',
        toneClass: 'border-[#716B62]/30 bg-[#F2ECE2] text-[#3F3A32]',
        description: '한국과 북미 AI 상위권에서 함께 추천되었습니다.',
      };
    case 'kr-jp':
      return {
        label: '한·일 공통 추천',
        short: '한·일 공통',
        toneClass: 'border-[#716B62]/30 bg-[#F2ECE2] text-[#3F3A32]',
        description: '한국과 일본 AI 상위권에서 함께 추천되었습니다.',
      };
    case 'korea-only':
    default:
      return {
        label: '한국 AI 전용 추천',
        short: '한국 전용',
        toneClass: 'border-[#C84B2A]/30 bg-[#FBF0EC] text-[#9C371D]',
        description: '한국 AI 상위권에만 노출되며, 북미·일본 상위권에서는 확인되지 않았습니다.',
      };
  }
}
