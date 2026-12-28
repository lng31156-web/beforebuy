import { z } from 'zod';

export type PlannerMode = 'ad' | 'product';

export type AIModelId =
  | 'chatgpt'
  | 'naver_ai_briefing'
  | 'claude'
  | 'gemini'
  | 'google_ai_overview'
  | 'naver_ai_tab';

export interface ModelRanking {
  modelId: AIModelId;
  modelName: string;
  myRank: number | null;
  myMentionRate: number;
  topBrand: string;
  topRank: number;
  topMentionRate: number;
  gapScore: number;
  isBlindSpot: boolean;
  samplePrompt: string;
}

export interface CompetitorAnswer {
  rank: 1 | 2 | 3;
  brandName: string;
  modelId: AIModelId;
  modelName: string;
  rawAnswerExcerpt: string;
  winningKeywords: string[];
  citedReasons: string[];
}

export interface CitationDomain {
  domain: string;
  channelType: string;
  sharePercent: number;
  sampleTitle: string;
  topBrandMentions: number;
  myBrandMentions: number;
  favoredModels: AIModelId[];
}

export interface GenRankData {
  category: string;
  myBrand: string;
  queryIntent: string;
  fetchedAt: string;
  editionDate?: string;
  dataSource: 'genrank-v2' | 'mock';
  methodologyVersion?: string;
  categoryKey?: string;
  categoryNameKo?: string;
  matchedEntityName?: string;
  matchedEntityRank?: number | null;
  entityWebsite?: string;
  entityDescription?: string;
  questionSlug?: string;
  questionText?: string;
  snapshotCached?: boolean;
  models: ModelRanking[];
  topCompetitors: CompetitorAnswer[];
  citations: CitationDomain[];
}

export interface ExtractedWinningKeyword {
  keyword: string;
  models: string[];
  count: number;
}

export interface GapAnalysis {
  blindSpotModels: ModelRanking[];
  strongestModel: ModelRanking | null;
  topCompetitorBrand: string;
  divergenceSummary: string;
  extractedWinningKeywords: ExtractedWinningKeyword[];
  priorityCitationChannels: CitationDomain[];
}

export const EvidenceBadgeSchema = z.object({
  label: z.string().min(1),
  type: z.enum(['keyword', 'citation', 'model_gap', 'competitor_quote']),
  sourceDetail: z.string().min(1),
});

export type EvidenceBadge = z.infer<typeof EvidenceBadgeSchema>;

export const CopyComparisonItemSchema = z.object({
  id: z.string().min(1),
  touchpoint: z.string().min(1),
  targetModel: z.string().min(1),
  humanEmotionalCopy: z.string().min(1),
  humanCopyWeakness: z.string().min(1),
  geoOptimizedCopy: z.string().min(1),
  whyAiPrefersIt: z.string().min(1),
  injectedKeywords: z.array(z.string().min(1)).min(1),
  evidenceBadges: z.array(EvidenceBadgeSchema).min(1),
});

export type CopyComparisonItem = z.infer<typeof CopyComparisonItemSchema>;

export const ContentExecutionBriefSchema = z.object({
  id: z.string().min(1),
  channel: z.string().min(1),
  format: z.string().min(1),
  targetCitationDomain: z.string().min(1),
  title: z.string().min(1),
  objective: z.string().min(1),
  keyFactsToInclude: z.array(z.string().min(1)).min(1),
  draftOutlineOrSnippet: z.string().min(1),
  expectedImpact: z.string().min(1),
  evidenceBadges: z.array(EvidenceBadgeSchema).min(1),
});

export type ContentExecutionBrief = z.infer<typeof ContentExecutionBriefSchema>;

export const ExecutiveSummarySchema = z.object({
  headline: z.string().min(1),
  diagnosis: z.string().min(1),
  blindSpotAlert: z.string().min(1),
  corePrescription: z.string().min(1),
  evidenceBadges: z.array(EvidenceBadgeSchema).min(1),
});

export const GeminiGeoPlanSchema = z.object({
  executiveSummary: ExecutiveSummarySchema,
  copyComparisons: z.array(CopyComparisonItemSchema).min(1),
  contentBriefs: z.array(ContentExecutionBriefSchema).min(1),
});

export type GeminiGeoPlan = z.infer<typeof GeminiGeoPlanSchema>;

// ============================================================================
// 신제품 스펙 기획 모드 (mode: "product")
// ============================================================================
export const ProductMustHaveSpecSchema = z.object({
  spec: z.string().min(1),
  reason: z.string().min(1),
  evidenceBadge: z.string().min(1),
});

export const ProductWhiteSpaceGapSchema = z.object({
  competitorWeakness: z.string().min(1),
  opportunity: z.string().min(1),
  evidenceBadge: z.string().min(1),
});

export const ProductPreLaunchItemSchema = z.object({
  targetDomain: z.string().min(1),
  action: z.string().min(1),
  priority: z.enum(['필수', '높음', '권장']),
});

export const ProductConceptSheetSchema = z.object({
  workingTitle: z.string().min(1),
  targetPersona: z.string().min(1),
  coreUsp: z.array(z.string().min(1)).min(1),
});

export const ProductPlanSchema = z.object({
  headline: z.string().min(1),
  mustHaveSpecs: z.array(ProductMustHaveSpecSchema).min(1),
  whiteSpaceGaps: z.array(ProductWhiteSpaceGapSchema).min(1),
  preLaunchChecklist: z.array(ProductPreLaunchItemSchema).min(1),
  productConceptSheet: ProductConceptSheetSchema,
});

export type ProductMustHaveSpec = z.infer<typeof ProductMustHaveSpecSchema>;
export type ProductWhiteSpaceGap = z.infer<typeof ProductWhiteSpaceGapSchema>;
export type ProductPreLaunchItem = z.infer<typeof ProductPreLaunchItemSchema>;
export type ProductConceptSheet = z.infer<typeof ProductConceptSheetSchema>;
export type ProductPlan = z.infer<typeof ProductPlanSchema>;

// ============================================================================
// Proof of Data (코드 기반 결정론적 정량 비교)
// ============================================================================
export interface BaselineWithoutGenRank {
  label: string;
  summary: string;
  sampleOutput: string;
  channelApproach: string;
}

export interface ProofOfDataMetrics {
  keywordCoverage: number;
  citationHitRate: number;
  verifiedDataPoints: number;
  geoReadinessScore: number;
  matchedKeywords: string[];
  matchedDomains: string[];
}

export interface ProofOfDataComparison {
  baseline: ProofOfDataMetrics;
  geoPlan: ProofOfDataMetrics;
  scoreDelta: number;
  baselineSample: BaselineWithoutGenRank;
}

// ============================================================================
// 집행 후 4주 추적 KPI (Post-Campaign KPI)
// ============================================================================
export interface PostCampaignKpi {
  mentionRateTarget: {
    current: number;
    target: number;
    lift: number;
    modelName: string;
  };
  rankDeltaTarget: {
    modelName: string;
    currentRankLabel: string;
    targetRankLabel: string;
    deltaText: string;
  };
  citationShareTargets: Array<{
    domain: string;
    currentMentions: number;
    targetMentions: number;
    sharePercent: number;
  }>;
  ga4Checklist: string[];
}

// ============================================================================
// A/B 블라인드 테스트 응답
// ============================================================================
export interface AbPersonaResult {
  persona: string;
  profile: string;
  winner: 'geo' | 'human';
  reason: string;
}

export interface AbTestResponse {
  personas: AbPersonaResult[];
  humanAdoptionRate: number;
  geoAdoptionRate: number;
  liftPoints: number;
  blindMapping: {
    optionA: 'geo' | 'human';
    optionB: 'geo' | 'human';
  };
  llmMode: 'gemini' | 'mock-fallback';
  modelUsed: string;
}

export interface GEOPlanMeta {
  mode: PlannerMode;
  presetId?: string;
  category: string;
  myBrand: string;
  generatedAt: string;
  editionDate: string;
  cached: boolean;
  dataSource: 'genrank-v2' | 'mock';
  llmMode: 'gemini' | 'mock-fallback';
  modelUsed: string;
}

export interface GEOPlanResponse {
  mode: PlannerMode;
  meta: GEOPlanMeta;
  executiveSummary: GeminiGeoPlan['executiveSummary'];
  genRankData: GenRankData;
  gapAnalysis: GapAnalysis;
  copyComparisons: CopyComparisonItem[];
  contentBriefs: ContentExecutionBrief[];
  productPlan?: ProductPlan;
  proofOfData: ProofOfDataComparison;
  postCampaignKpi: PostCampaignKpi;
}

export interface DemoPreset {
  id: string;
  title: string;
  category: string;
  myBrand: string;
  tag: string;
  summary: string;
}

export interface ProductPreset {
  id: string;
  title: string;
  category: string;
  tag: string;
  summary: string;
}
