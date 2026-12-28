import fs from 'node:fs';
import path from 'node:path';
import type {
  BrandDetailSnapshot,
  CategoryFactCheck,
  CountryRankItem,
  CrossCountryVerdict,
  MatrixBrandRow,
  RankTrendSeries,
} from './beforebuy-types';
import { matchRankItemAcrossCountries } from './beforebuy-api';

export type DecisionPresetId =
  | 'balanced'
  | 'global-first'
  | 'anti-ad'
  | 'korea-steady'
  | 'custom';

export interface DecisionWeights {
  global: number; // 해외(북미·일본) 교차 검증
  sourceTrust: number; // 출처 신뢰도 (광고·포털 편향 회피)
  aiConsensus: number; // 여러 AI 서비스의 고른 합의
  stability: number; // 국내 추천 순위와 꾸준함
}

export interface DecisionPreset {
  id: Exclude<DecisionPresetId, 'custom'>;
  label: string;
  shortDesc: string;
  weights: DecisionWeights;
}

export const DECISION_PRESETS: DecisionPreset[] = [
  {
    id: 'balanced',
    label: '균형 기준',
    shortDesc: '해외 검증·출처·AI 합의·꾸준함을 고르게 반영',
    weights: { global: 30, sourceTrust: 25, aiConsensus: 25, stability: 20 },
  },
  {
    id: 'global-first',
    label: '해외 검증 최우선',
    shortDesc: '북미·일본 상위권에서도 통하는 제품을 우선',
    weights: { global: 55, sourceTrust: 20, aiConsensus: 15, stability: 10 },
  },
  {
    id: 'anti-ad',
    label: '광고·편향 회피',
    shortDesc: '언론·공식 문서 기반 근거와 해외 교차 검증을 중시',
    weights: { global: 25, sourceTrust: 50, aiConsensus: 15, stability: 10 },
  },
  {
    id: 'korea-steady',
    label: '국내 대세·꾸준함',
    shortDesc: '국내 여러 AI와 최근 주간 순위의 안정성을 중시',
    weights: { global: 10, sourceTrust: 10, aiConsensus: 40, stability: 40 },
  },
];

export const WEIGHT_META: Array<{
  key: keyof DecisionWeights;
  label: string;
  hint: string;
}> = [
  { key: 'global', label: '해외 검증', hint: '북미·일본 AI 상위 10위 동시 진입' },
  { key: 'sourceTrust', label: '출처 신뢰', hint: '언론·공식 문서 비중 vs 상업·포털 쏠림' },
  { key: 'aiConsensus', label: 'AI 합의', hint: '6개 AI 서비스에 고르게 언급되는 정도' },
  { key: 'stability', label: '국내 꾸준함', hint: '한국 순위, 최근 4주 언급률, 주간 추이' },
];

export interface SideMetrics {
  slug: string;
  name: string;
  rankKo: number;
  enRank: number | null;
  jaRank: number | null;
  verdict: CrossCountryVerdict;
  totalRatePct: number;
  coveredSurfaces: number;
  totalSurfaces: number;
  editorialSourcePct: number | null;
  commercialSourcePct: number | null;
  sourceAnswers: number;
  historyWeeksPresent: number;
  globalScore: number;
  sourceTrustScore: number;
  aiConsensusScore: number;
  stabilityScore: number;
  weightedScore: number;
  evidence: {
    global: string;
    sourceTrust: string;
    aiConsensus: string;
    stability: string;
  };
  website?: string | null;
  enName?: string | null;
}

export interface WeightedComparisonResult {
  categoryKey: string;
  categoryLabel: string;
  categoryNameKo: string;
  weekStartKo: string;
  weights: DecisionWeights; // normalized to sum 100
  presetId: DecisionPresetId;
  sideA: SideMetrics;
  sideB: SideMetrics;
  winnerSide: 'A' | 'B' | 'tie';
  gap: number;
  breakdownRows: Array<{
    key: keyof DecisionWeights;
    label: string;
    weightPct: number;
    scoreA: number;
    scoreB: number;
    noteA: string;
    noteB: string;
  }>;
}

export interface VerdictResult {
  winnerSide: 'A' | 'B' | 'tie';
  winnerName: string;
  winnerSlug: string | null;
  headline: string;
  summary: string;
  reasons: string[];
  whenToPickOther: string;
  watchOut: string;
  engine: 'gemini-live' | 'gemini-precomputed' | 'weighted-rules';
  modelName?: string;
  generatedAt: string;
  disclaimer: string;
}

export interface VerdictCacheStore {
  generatedAt: string;
  model: string;
  items: Record<string, VerdictResult>;
}

export const VERDICT_DISCLAIMER =
  'GenRank.com 원본 순위를 변경하지 않으며, 실측 지표에 내 기준 가중치를 적용한 결제 전야 참고 판정입니다. · 출처: GenRank.com';

export function normalizeWeights(input?: Partial<DecisionWeights> | null): DecisionWeights {
  const g = Math.max(0, Number(input?.global ?? 30));
  const s = Math.max(0, Number(input?.sourceTrust ?? 25));
  const a = Math.max(0, Number(input?.aiConsensus ?? 25));
  const st = Math.max(0, Number(input?.stability ?? 20));
  const sum = g + s + a + st;
  if (!Number.isFinite(sum) || sum <= 0) {
    return { ...DECISION_PRESETS[0].weights };
  }
  const nG = Math.round((g / sum) * 100);
  const nS = Math.round((s / sum) * 100);
  const nA = Math.round((a / sum) * 100);
  const nSt = Math.max(0, 100 - nG - nS - nA);
  return { global: nG, sourceTrust: nS, aiConsensus: nA, stability: nSt };
}

export function detectPresetId(weights: DecisionWeights): DecisionPresetId {
  const norm = normalizeWeights(weights);
  for (const p of DECISION_PRESETS) {
    if (
      Math.abs(norm.global - p.weights.global) <= 1 &&
      Math.abs(norm.sourceTrust - p.weights.sourceTrust) <= 1 &&
      Math.abs(norm.aiConsensus - p.weights.aiConsensus) <= 1 &&
      Math.abs(norm.stability - p.weights.stability) <= 1
    ) {
      return p.id;
    }
  }
  return 'custom';
}

export function makeVerdictCacheKey(
  categoryKey: string,
  slugA: string,
  slugB: string,
  presetId: DecisionPresetId
): string {
  const [first, second] = [slugA, slugB].sort();
  return `${categoryKey}::${first}::${second}::${presetId}`;
}

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function resolveCrossVerdict(
  enHit: CountryRankItem | null,
  jaHit: CountryRankItem | null
): CrossCountryVerdict {
  if (enHit && jaHit) return 'global-consensus';
  if (enHit) return 'kr-us';
  if (jaHit) return 'kr-jp';
  return 'korea-only';
}

const EDITORIAL_TYPES = new Set(['media', 'reference', 'public']);
const COMMERCIAL_TYPES = new Set(['shopping', 'portal', 'community']);

function computeSourceTrust(
  cat: CategoryFactCheck,
  detail: BrandDetailSnapshot | undefined,
  enHit: CountryRankItem | null,
  jaHit: CountryRankItem | null
): {
  score: number;
  editorialPct: number | null;
  commercialPct: number | null;
  answers: number;
  note: string;
} {
  const catBase = 50 + (cat.citationBias.editorialPublicPct - cat.citationBias.commercialBiasPct) * 0.9;
  const crossBonus = enHit && jaHit ? 14 : enHit || jaHit ? 7 : -3;

  const sources = detail?.sources ?? [];
  const totalAnswers = sources.reduce((acc, s) => acc + Math.max(0, s.answers), 0);

  if (totalAnswers > 0) {
    const editorialAns = sources
      .filter((s) => EDITORIAL_TYPES.has(s.type))
      .reduce((acc, s) => acc + Math.max(0, s.answers), 0);
    const commercialAns = sources
      .filter((s) => COMMERCIAL_TYPES.has(s.type))
      .reduce((acc, s) => acc + Math.max(0, s.answers), 0);
    const editorialPct = Math.round((editorialAns / totalAnswers) * 100);
    const commercialPct = Math.round((commercialAns / totalAnswers) * 100);
    const brandScore = 50 + (editorialPct - commercialPct) * 0.55 + crossBonus * 0.5;
    const blended = clamp(brandScore * 0.65 + catBase * 0.35, 8, 98);
    return {
      score: blended,
      editorialPct,
      commercialPct,
      answers: totalAnswers,
      note: `공식·언론 ${editorialPct}% / 상업·포털 ${commercialPct}%`,
    };
  }

  const fallbackScore = clamp(catBase + crossBonus, 12, 92);
  return {
    score: fallbackScore,
    editorialPct: null,
    commercialPct: null,
    answers: 0,
    note: `품목 기준 공식·언론 ${cat.citationBias.editorialPublicPct}% / 상업·포털 ${cat.citationBias.commercialBiasPct}%`,
  };
}

function computeAiConsensus(
  row: MatrixBrandRow | undefined,
  totalSurfaceCount: number
): { score: number; covered: number; total: number; totalRatePct: number; note: string } {
  if (!row || row.cells.length === 0) {
    return {
      score: 18,
      covered: 0,
      total: Math.max(1, totalSurfaceCount),
      totalRatePct: 0,
      note: '4주 집계 기록 없음',
    };
  }

  const activeCells = row.cells.filter((c) => c.trials > 0);
  const total = Math.max(1, activeCells.length || totalSurfaceCount);
  if (activeCells.length === 0) {
    return {
      score: clamp(row.totalRatePct),
      covered: 0,
      total,
      totalRatePct: row.totalRatePct,
      note: `최근 4주 ${row.totalRatePct}%`,
    };
  }

  const rates = activeCells.map((c) => c.ratePct);
  const covered = rates.filter((r) => r > 0).length;
  const mean = rates.reduce((a, b) => a + b, 0) / rates.length;
  const variance = rates.reduce((acc, r) => acc + (r - mean) ** 2, 0) / rates.length;
  const stdDev = Math.sqrt(variance);
  const coverageRatio = covered / total;
  // Combine coverage (breadth), mean mention rate, and low variance (evenness)
  const score = clamp(coverageRatio * 42 + mean * 0.58 + Math.max(0, 14 - stdDev * 0.35), 5, 98);
  return {
    score,
    covered,
    total,
    totalRatePct: row.totalRatePct,
    note: `${covered}/${total}개 AI 언급 · 평균 ${Math.round(mean)}%`,
  };
}

function computeStability(
  item: CountryRankItem,
  row: MatrixBrandRow | undefined,
  series: RankTrendSeries | null,
  historyWeeksCount: number
): { score: number; weeksPresent: number; note: string } {
  const rankBase = Math.max(12, 100 - (item.rank - 1) * 9);
  const rateVal = row?.totalRatePct ?? Math.max(15, 70 - item.rank * 6);
  const points = series?.points ?? [];
  const weeksPresent = points.length;
  const totalWeeks = Math.max(1, historyWeeksCount);
  const presenceScore =
    historyWeeksCount > 1 ? (weeksPresent / totalWeeks) * 100 : rankBase;

  let avgTrendScore = rankBase;
  if (points.length > 0) {
    const avgRank = points.reduce((acc, p) => acc + p.rank, 0) / points.length;
    avgTrendScore = Math.max(15, 100 - (avgRank - 1) * 8);
  }

  const deltaBonus =
    item.rankDelta !== null ? Math.max(-5, Math.min(6, item.rankDelta * 2)) : 0;

  const score = clamp(
    rankBase * 0.4 + rateVal * 0.25 + presenceScore * 0.2 + avgTrendScore * 0.15 + deltaBonus,
    10,
    99
  );
  const trendNote =
    weeksPresent > 0
      ? `한국 ${item.rank}위 · 추이 ${weeksPresent}/${totalWeeks}주`
      : `한국 ${item.rank}위 · 4주 언급 ${row?.totalRatePct ?? 0}%`;

  return { score, weeksPresent, note: trendNote };
}

function computeGlobalScore(
  enHit: CountryRankItem | null,
  jaHit: CountryRankItem | null
): { score: number; note: string } {
  const enScore = enHit ? Math.max(20, 50 - (enHit.rank - 1) * 3.5) : 0;
  const jaScore = jaHit ? Math.max(20, 50 - (jaHit.rank - 1) * 3.5) : 0;
  const score = clamp(enScore + jaScore, 0, 100);
  const enText = enHit ? `북미 ${enHit.rank}위` : '북미 권외';
  const jaText = jaHit ? `일본 ${jaHit.rank}위` : '일본 권외';
  return { score, note: `${enText} · ${jaText}` };
}

function buildSideMetrics(
  cat: CategoryFactCheck,
  item: CountryRankItem,
  weights: DecisionWeights
): SideMetrics {
  const enHit = matchRankItemAcrossCountries(item.name, cat.rankingsEn.slice(0, 10));
  const jaHit = matchRankItemAcrossCountries(item.name, cat.rankingsJa.slice(0, 10));
  const matrixRow = cat.matrixRows.find((r) => r.slug === item.slug || r.id === item.id);
  const series = cat.historySeries.find((s) => s.slug === item.slug || s.id === item.id) ?? null;
  const detail = cat.brandDetails[item.slug];

  const global = computeGlobalScore(enHit, jaHit);
  const sourceTrust = computeSourceTrust(cat, detail, enHit, jaHit);
  const consensus = computeAiConsensus(matrixRow, cat.surfaces.length);
  const stability = computeStability(item, matrixRow, series, cat.historyWeeks.length);

  const weightedScore = clamp(
    (global.score * weights.global +
      sourceTrust.score * weights.sourceTrust +
      consensus.score * weights.aiConsensus +
      stability.score * weights.stability) /
      100,
    0,
    100
  );

  return {
    slug: item.slug,
    name: item.name,
    rankKo: item.rank,
    enRank: enHit?.rank ?? null,
    jaRank: jaHit?.rank ?? null,
    verdict: resolveCrossVerdict(enHit, jaHit),
    totalRatePct: consensus.totalRatePct,
    coveredSurfaces: consensus.covered,
    totalSurfaces: consensus.total,
    editorialSourcePct: sourceTrust.editorialPct,
    commercialSourcePct: sourceTrust.commercialPct,
    sourceAnswers: sourceTrust.answers,
    historyWeeksPresent: stability.weeksPresent,
    globalScore: global.score,
    sourceTrustScore: sourceTrust.score,
    aiConsensusScore: consensus.score,
    stabilityScore: stability.score,
    weightedScore,
    evidence: {
      global: global.note,
      sourceTrust: sourceTrust.note,
      aiConsensus: consensus.note,
      stability: stability.note,
    },
    website: detail?.website ?? null,
    enName: enHit?.name ?? null,
  };
}

export function computeWeightedComparison(
  cat: CategoryFactCheck,
  slugA: string,
  slugB: string,
  rawWeights?: Partial<DecisionWeights> | null,
  explicitPresetId?: DecisionPresetId
): WeightedComparisonResult | null {
  const itemA = cat.rankingsKo.find((r) => r.slug === slugA);
  const itemB = cat.rankingsKo.find((r) => r.slug === slugB);
  if (!itemA || !itemB) return null;

  const weights = normalizeWeights(rawWeights);
  const presetId = explicitPresetId ?? detectPresetId(weights);
  const sideA = buildSideMetrics(cat, itemA, weights);
  const sideB = buildSideMetrics(cat, itemB, weights);
  const diff = sideA.weightedScore - sideB.weightedScore;
  const winnerSide: 'A' | 'B' | 'tie' =
    Math.abs(diff) <= 1 ? 'tie' : diff > 0 ? 'A' : 'B';

  return {
    categoryKey: cat.key,
    categoryLabel: cat.shortLabel,
    categoryNameKo: cat.nameKo,
    weekStartKo: cat.weekStartKo,
    weights,
    presetId,
    sideA,
    sideB,
    winnerSide,
    gap: Math.abs(diff),
    breakdownRows: [
      {
        key: 'global',
        label: '해외 검증',
        weightPct: weights.global,
        scoreA: sideA.globalScore,
        scoreB: sideB.globalScore,
        noteA: sideA.evidence.global,
        noteB: sideB.evidence.global,
      },
      {
        key: 'sourceTrust',
        label: '출처 신뢰',
        weightPct: weights.sourceTrust,
        scoreA: sideA.sourceTrustScore,
        scoreB: sideB.sourceTrustScore,
        noteA: sideA.evidence.sourceTrust,
        noteB: sideB.evidence.sourceTrust,
      },
      {
        key: 'aiConsensus',
        label: 'AI 합의',
        weightPct: weights.aiConsensus,
        scoreA: sideA.aiConsensusScore,
        scoreB: sideB.aiConsensusScore,
        noteA: sideA.evidence.aiConsensus,
        noteB: sideB.evidence.aiConsensus,
      },
      {
        key: 'stability',
        label: '국내 꾸준함',
        weightPct: weights.stability,
        scoreA: sideA.stabilityScore,
        scoreB: sideB.stabilityScore,
        noteA: sideA.evidence.stability,
        noteB: sideB.evidence.stability,
      },
    ],
  };
}

export function buildDeterministicVerdict(
  comparison: WeightedComparisonResult,
  cat: CategoryFactCheck,
  userNeed?: string
): VerdictResult {
  const { sideA, sideB, winnerSide, gap, weights } = comparison;
  const winner = winnerSide === 'B' ? sideB : sideA;
  const other = winnerSide === 'B' ? sideA : sideB;
  const cleanNeed = userNeed?.trim() || '';

  const topDimension = [...comparison.breakdownRows].sort(
    (x, y) => y.weightPct - x.weightPct
  )[0];

  const headline =
    winnerSide === 'tie'
      ? `두 후보가 ${sideA.weightedScore}점 대 ${sideB.weightedScore}점으로 사실상 동률입니다`
      : cleanNeed
        ? `“${cleanNeed.slice(0, 28)}${cleanNeed.length > 28 ? '…' : ''}” 기준으로는 ${winner.name} 쪽이 우세합니다`
        : `현재 기준에서는 ${winner.name}이 ${gap}점 앞섭니다`;

  const reasons: string[] = [];
  if (winner.globalScore > other.globalScore) {
    reasons.push(
      `해외 검증에서 ${winner.name}(${winner.evidence.global})이 ${other.name}(${other.evidence.global})보다 앞섭니다.`
    );
  }
  if (winner.aiConsensusScore > other.aiConsensusScore) {
    reasons.push(
      `국내 여러 AI의 고른 언급(${winner.evidence.aiConsensus})에서 ${winner.name}이 상대(${other.evidence.aiConsensus})보다 넓게 확인됩니다.`
    );
  }
  if (winner.sourceTrustScore > other.sourceTrustScore) {
    reasons.push(
      `출처 신뢰 기준(${winner.evidence.sourceTrust})에서도 ${winner.name}이 더 안정적인 점수를 받았습니다.`
    );
  }
  if (winner.stabilityScore > other.stabilityScore) {
    reasons.push(
      `국내 추천 흐름(${winner.evidence.stability})이 ${other.name}(${other.evidence.stability})보다 꾸준합니다.`
    );
  }
  if (reasons.length === 0) {
    reasons.push(
      `가중치를 가장 크게 둔 ‘${topDimension.label}(${topDimension.weightPct}%)’을 비롯해 네 가지 지표가 모두 비슷한 수준입니다.`
    );
    reasons.push(
      `${cat.shortLabel} 품목의 한·미 겹침은 ${cat.crossCountry.overlapRateKoEn}%, 상업·포털 인용 비중은 ${cat.citationBias.commercialBiasPct}%입니다.`
    );
  }

  const whenToPickOther =
    other.stabilityScore > winner.stabilityScore
      ? `국내에서 가장 많이 추천되고 AS·접근성이 편한 제품을 찾으신다면 ${other.name}(${other.evidence.stability})도 충분히 좋은 선택입니다.`
      : other.globalScore > winner.globalScore
        ? `해외 평가와 글로벌 표준을 더 중시하신다면 ${other.name}(${other.evidence.global})을 먼저 살펴보세요.`
        : `실제 결제 가격, 디자인 취향, 국내 정식 AS 조건에서 ${other.name}이 더 유리하다면 과감히 바꾸셔도 좋습니다.`;

  const watchOut =
    cat.citationBias.commercialBiasPct >= 35
      ? `이 품목은 한국 AI 참고 출처의 ${cat.citationBias.commercialBiasPct}%가 쇼핑몰·포털·커뮤니티 글입니다. 실사용 단점과 AS 조건을 한 번 더 확인하세요.`
      : cat.crossCountry.overlapRateKoEn === 0 && cat.crossCountry.overlapRateKoJa === 0
        ? `한·미·일 상위 10위가 겹치지 않는 품목입니다. 국내 유행과 해외 인기 기준이 다르므로 사용 환경을 꼭 대조해 보세요.`
        : `가중치 합산 점수는 참고용이며, 현재 실가격·옵션 차이·재고 상태는 결제 직전에 직접 확인하셔야 합니다.`;

  const summary =
    winnerSide === 'tie'
      ? `현재 가중치(해외 ${weights.global}% · 출처 ${weights.sourceTrust}% · AI 합의 ${weights.aiConsensus}% · 꾸준함 ${weights.stability}%)로는 두 제품의 우열을 가리기 어렵습니다. 조건 한 줄이나 실가격·AS 조건으로 마지막 결정을 내려 보세요.`
      : `선택하신 기준(해외 ${weights.global}% · 출처 ${weights.sourceTrust}% · AI 합의 ${weights.aiConsensus}% · 꾸준함 ${weights.stability}%)을 적용하면 ${winner.name}이 ${winner.weightedScore}점, ${other.name}이 ${other.weightedScore}점입니다.${cleanNeed ? ` 입력하신 조건(“${cleanNeed}”)을 함께 고려해 실제 매장·후기에서 확인할 부분도 함께 정리했습니다.` : ''}`;

  return {
    winnerSide,
    winnerName: winnerSide === 'tie' ? `${sideA.name} · ${sideB.name} 동률` : winner.name,
    winnerSlug: winnerSide === 'tie' ? null : winner.slug,
    headline,
    summary,
    reasons: reasons.slice(0, 3),
    whenToPickOther,
    watchOut,
    engine: 'weighted-rules',
    generatedAt: new Date().toISOString(),
    disclaimer: VERDICT_DISCLAIMER,
  };
}

let cachedVerdicts: { mtimeMs: number; store: VerdictCacheStore } | null = null;

export function loadPrecomputedVerdicts(): VerdictCacheStore | null {
  try {
    const filePath = path.join(process.cwd(), 'data', 'beforebuy-verdicts.json');
    if (!fs.existsSync(filePath)) return null;
    const stat = fs.statSync(filePath);
    if (cachedVerdicts && cachedVerdicts.mtimeMs === stat.mtimeMs) {
      return cachedVerdicts.store;
    }
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as VerdictCacheStore;
    if (!parsed || typeof parsed.items !== 'object') return null;
    cachedVerdicts = { mtimeMs: stat.mtimeMs, store: parsed };
    return parsed;
  } catch {
    return null;
  }
}

export function lookupPrecomputedVerdict(
  categoryKey: string,
  slugA: string,
  slugB: string,
  presetId: DecisionPresetId
): VerdictResult | null {
  if (presetId === 'custom') return null;
  const store = loadPrecomputedVerdicts();
  if (!store) return null;
  const key = makeVerdictCacheKey(categoryKey, slugA, slugB, presetId);
  return store.items[key] ?? null;
}

const GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-3.1-flash-lite-preview',
];

export async function generateGeminiVerdict(args: {
  comparison: WeightedComparisonResult;
  cat: CategoryFactCheck;
  userNeed?: string;
  apiKey: string;
  engineLabel?: 'gemini-live' | 'gemini-precomputed';
}): Promise<VerdictResult | null> {
  const { comparison, cat, userNeed, apiKey, engineLabel = 'gemini-live' } = args;
  const { sideA, sideB, winnerSide, weights } = comparison;
  const presetLabel =
    DECISION_PRESETS.find((p) => p.id === comparison.presetId)?.label ?? '직접 조정';

  const hasNeed = Boolean(userNeed?.trim());
  const rule3 = hasNeed
    ? `3. 사용자의 요청사항(userNeed)과 실측 지표를 함께 판단해 recommendedSide("A" | "B" | "tie")를 정하세요. 가중치 총점(${winnerSide})과 다른 제품을 권할 때는 "가중치 점수는 OO가 높지만, 요청하신 조건에는 △△가 더 맞습니다"처럼 솔직히 설명하세요.`
    : `3. 결론(recommendedSide)은 제공된 가중치 점수 판정(${winnerSide})과 일치시키세요. 동률(tie)이면 두 제품 모두 존중하되 갈리는 지점을 짚으세요.`;

  const systemPrompt = `당신은 소비자가 결제 전날 밤에 읽는 차분하고 솔직한 매거진 에디터 '결제 전야'입니다.
반드시 아래 규칙을 지켜 JSON으로만 답하세요.
1. 과장·AI 미사여구("혁신적인", "인사이트", "한눈에", "스마트한", "완벽한", "강력 추천") 금지. 담백하고 신뢰감 있는 한국어 사용.
2. 입력에 없는 스펙·가격·성능·AS 기간을 절대 지어내지 마세요. 제공된 실측 수치와 일반적 소비자 확인 포인트만 사용하세요.
${rule3}
4. GenRank 원본 순위와 별개의 '결제 전야 참고 판정'임을 자연스럽게 반영하세요.
5. 출력 JSON 스키마:
{
  "recommendedSide": "A" | "B" | "tie",
  "headline": "한 줄 핵심 결론 (25~45자)",
  "summary": "왜 이런 판정이 나왔는지 2~3문장",
  "reasons": ["실측 수치가 포함된 근거 문장 1", "근거 문장 2", "근거 문장 3"],
  "whenToPickOther": "상대 제품을 고르는 편이 나은 상황 1~2문장",
  "watchOut": "결제 전 꼭 확인할 주의점 1~2문장"
}`;

  const payload = {
    category: cat.nameKo,
    weekStartKo: cat.weekStartKo,
    preset: presetLabel,
    weightsPct: weights,
    categoryContext: {
      overlapKoEnPct: cat.crossCountry.overlapRateKoEn,
      overlapKoJaPct: cat.crossCountry.overlapRateKoJa,
      commercialBiasPct: cat.citationBias.commercialBiasPct,
      editorialPublicPct: cat.citationBias.editorialPublicPct,
      topDomains: cat.citationBias.domains.slice(0, 4).map((d) => `${d.domain}(${d.typeLabelKo} ${d.sharePct}%)`),
    },
    candidateA: {
      name: sideA.name,
      weightedScore: sideA.weightedScore,
      rankKo: sideA.rankKo,
      enRank: sideA.enRank,
      jaRank: sideA.jaRank,
      scores: {
        global: sideA.globalScore,
        sourceTrust: sideA.sourceTrustScore,
        aiConsensus: sideA.aiConsensusScore,
        stability: sideA.stabilityScore,
      },
      evidence: sideA.evidence,
    },
    candidateB: {
      name: sideB.name,
      weightedScore: sideB.weightedScore,
      rankKo: sideB.rankKo,
      enRank: sideB.enRank,
      jaRank: sideB.jaRank,
      scores: {
        global: sideB.globalScore,
        sourceTrust: sideB.sourceTrustScore,
        aiConsensus: sideB.aiConsensusScore,
        stability: sideB.stabilityScore,
      },
      evidence: sideB.evidence,
    },
    computedWinnerSide: winnerSide,
    scoreGap: comparison.gap,
    userNeed: userNeed?.trim() || '별도 조건 없음 (선택한 기준 가중치 중심)',
  };

  for (const model of GEMINI_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `${systemPrompt}\n\n[비교 데이터]\n${JSON.stringify(payload, null, 2)}`,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.35,
            responseMimeType: 'application/json',
          },
        }),
        signal: AbortSignal.timeout(18000),
      });

      if (!res.ok) {
        if (res.status === 429 || res.status === 404 || res.status >= 500) {
          continue;
        }
        return null;
      }

      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) continue;

      const parsed = JSON.parse(text) as {
        recommendedSide?: string;
        headline?: string;
        summary?: string;
        reasons?: string[];
        whenToPickOther?: string;
        watchOut?: string;
      };

      if (!parsed.headline || !parsed.summary || !Array.isArray(parsed.reasons)) {
        continue;
      }

      const finalSide: 'A' | 'B' | 'tie' =
        hasNeed && (parsed.recommendedSide === 'A' || parsed.recommendedSide === 'B' || parsed.recommendedSide === 'tie')
          ? parsed.recommendedSide
          : winnerSide;

      const winner = finalSide === 'B' ? sideB : sideA;
      return {
        winnerSide: finalSide,
        winnerName: finalSide === 'tie' ? `${sideA.name} · ${sideB.name} 동률` : winner.name,
        winnerSlug: finalSide === 'tie' ? null : winner.slug,
        headline: parsed.headline.trim(),
        summary: parsed.summary.trim(),
        reasons: parsed.reasons.map((r) => String(r).trim()).filter(Boolean).slice(0, 3),
        whenToPickOther: (parsed.whenToPickOther || '').trim(),
        watchOut: (parsed.watchOut || '').trim(),
        engine: engineLabel,
        modelName: model,
        generatedAt: new Date().toISOString(),
        disclaimer: VERDICT_DISCLAIMER,
      };
    } catch {
      continue;
    }
  }

  return null;
}

export interface CategoryRecommendHistoryItem {
  request: string;
  pickedSlug: string;
  pickedName: string;
}

export interface CategoryRecommendationResult {
  categoryKey: string;
  categoryLabel: string;
  primaryPick: SideMetrics;
  runnerUp: SideMetrics;
  appliedPresetLabel: string;
  headline: string;
  summary: string;
  reasons: string[];
  runnerUpReason: string;
  watchOut: string;
  followUpSuggestions: string[];
  engine: 'gemini-live' | 'weighted-rules';
  modelName?: string;
  generatedAt: string;
  disclaimer: string;
}

export function scoreCategoryCandidates(
  cat: CategoryFactCheck,
  rawWeights?: Partial<DecisionWeights> | null
): SideMetrics[] {
  const weights = normalizeWeights(rawWeights);
  return cat.rankingsKo.slice(0, 10).map((item) => buildSideMetrics(cat, item, weights));
}

function inferWeightsFromRequest(userRequest: string): {
  weights: DecisionWeights;
  label: string;
} {
  const q = userRequest.toLowerCase();
  if (/(해외|미국|북미|일본|글로벌|직구|세계|외국)/.test(q)) {
    return { weights: DECISION_PRESETS[1].weights, label: '해외 검증 최우선' };
  }
  if (/(광고|블로그|편향|신뢰|언론|공식|바이럴|협찬|순한|객관)/.test(q)) {
    return { weights: DECISION_PRESETS[2].weights, label: '광고·편향 회피' };
  }
  if (/(국내|한국|as|에이에스|무난|인기|꾸준|대세|입문|실패\s*없)/.test(q)) {
    return { weights: DECISION_PRESETS[3].weights, label: '국내 대세·꾸준함' };
  }
  return { weights: DECISION_PRESETS[0].weights, label: '균형 기준' };
}

function resolveCategoryCriteria(
  userRequest: string,
  rawWeights?: Partial<DecisionWeights> | null,
  presetId?: DecisionPresetId
): { weights: DecisionWeights; label: string } {
  if (rawWeights && typeof rawWeights === 'object') {
    const weights = normalizeWeights(rawWeights);
    const matchedId = presetId ?? detectPresetId(weights);
    const matchedPreset = DECISION_PRESETS.find((p) => p.id === matchedId);
    return {
      weights,
      label: matchedPreset?.label ?? '직접 조절',
    };
  }
  if (presetId && presetId !== 'custom') {
    const found = DECISION_PRESETS.find((p) => p.id === presetId);
    if (found) {
      return { weights: found.weights, label: found.label };
    }
  }
  return inferWeightsFromRequest(userRequest);
}

export function buildDeterministicCategoryRecommendation(
  cat: CategoryFactCheck,
  userRequest: string,
  historySlugs: string[] = [],
  rawWeights?: Partial<DecisionWeights> | null,
  presetId?: DecisionPresetId
): CategoryRecommendationResult {
  const { weights, label } = resolveCategoryCriteria(userRequest, rawWeights, presetId);
  const scored = scoreCategoryCandidates(cat, weights).sort(
    (a, b) => b.weightedScore - a.weightedScore
  );

  const wantsDifferent = /(다른|바꿔|제외|말고|대안|다음|또\s*추천)/.test(userRequest);
  const excluded = new Set(wantsDifferent ? historySlugs : []);
  const pool = scored.filter((s) => !excluded.has(s.slug));
  const activePool = pool.length >= 2 ? pool : scored;

  const primaryPick = activePool[0];
  const runnerUp = activePool[1] ?? activePool[0];
  const cleanReq = userRequest.trim();

  const reasons: string[] = [
    `‘${label}’ 기준으로 계산한 실측 가중치 점수는 ${primaryPick.name} ${primaryPick.weightedScore}점입니다 (한국 원본 ${primaryPick.rankKo}위).`,
    `해외 검증: ${primaryPick.evidence.global} · 출처 신뢰: ${primaryPick.evidence.sourceTrust}`,
    `AI 합의 및 흐름: ${primaryPick.evidence.aiConsensus} · ${primaryPick.evidence.stability}`,
  ];

  const watchOut =
    cat.citationBias.commercialBiasPct >= 35
      ? `이 품목은 한국 AI 참고 출처의 ${cat.citationBias.commercialBiasPct}%가 쇼핑몰·포털·커뮤니티 글입니다. 실사용 단점과 국내 AS 조건을 함께 확인하세요.`
      : `가중치 추천은 참고용이며, 실제 결제 가격·옵션·재고는 결제 직전에 직접 확인하셔야 합니다.`;

  const followUpSuggestions = [
    '방금 추천한 것 말고 다른 대안으로 다시 추천해 줘',
    '해외(북미·일본)에서도 검증된 모델로 다시 골라 줘',
    '국내 AS와 꾸준한 인기가 최우선인 쪽으로 추천해 줘',
  ];

  const headline = cleanReq
    ? `“${cleanReq.slice(0, 26)}${cleanReq.length > 26 ? '…' : ''}” 요청에는 ${primaryPick.name}을 먼저 권합니다`
    : `‘${label}’ 기준으로는 ${primaryPick.name}이 가장 앞섭니다`;

  const summary = cleanReq
    ? `선택하신 ‘${label}’ 비중과 요청사항을 반영해 상위 10개 후보를 다시 점수화했습니다. ${primaryPick.name}(${primaryPick.weightedScore}점)이 가장 앞섰고, 대안으로는 ${runnerUp.name}(${runnerUp.weightedScore}점)이 뒤따릅니다.`
    : `선택하신 ‘${label}’ 가중치(해외 ${weights.global}% · 출처 ${weights.sourceTrust}% · AI 합의 ${weights.aiConsensus}% · 꾸준함 ${weights.stability}%)로 상위 10개 후보를 계산했습니다. ${primaryPick.name}(${primaryPick.weightedScore}점)이 1순위, ${runnerUp.name}(${runnerUp.weightedScore}점)이 대안입니다.`;

  return {
    categoryKey: cat.key,
    categoryLabel: cat.shortLabel,
    primaryPick,
    runnerUp,
    appliedPresetLabel: label,
    headline,
    summary,
    reasons,
    runnerUpReason: `${runnerUp.name}은 ${runnerUp.evidence.global} · ${runnerUp.evidence.stability} 지표로 대안 1순위입니다.`,
    watchOut,
    followUpSuggestions,
    engine: 'weighted-rules',
    generatedAt: new Date().toISOString(),
    disclaimer: VERDICT_DISCLAIMER,
  };
}

export async function generateGeminiCategoryRecommendation(args: {
  cat: CategoryFactCheck;
  userRequest: string;
  history?: CategoryRecommendHistoryItem[];
  apiKey: string;
  weights?: Partial<DecisionWeights> | null;
  presetId?: DecisionPresetId;
}): Promise<CategoryRecommendationResult | null> {
  const { cat, userRequest, history = [], apiKey, weights: rawWeights, presetId } = args;
  const { weights, label } = resolveCategoryCriteria(userRequest, rawWeights, presetId);
  const candidates = scoreCategoryCandidates(cat, weights).sort(
    (a, b) => b.weightedScore - a.weightedScore
  );
  if (candidates.length < 2) return null;

  const validMap = new Map(candidates.map((c) => [c.slug, c]));
  const excerpts = (cat.featuredQuestion?.responses ?? []).slice(0, 3).map((r) => ({
    surface: r.displayName,
    excerpt: r.excerpt.slice(0, 220),
    entities: r.entities.slice(0, 5).map((e) => e.name),
  }));

  const systemPrompt = `당신은 소비자가 결제 전날 밤에 읽는 차분하고 솔직한 매거진 에디터 '결제 전야'입니다.
아래 품목의 상위 10개 후보(실측 GenRank 지표 포함)와 사용자 요청사항, 이전 추천 기록(history)을 검토해 JSON으로만 답하세요.
반드시 지킬 규칙:
1. primarySlug와 runnerUpSlug는 반드시 제공된 candidates의 slug 중 서로 다른 2개여야 합니다. 절대 목록 밖 제품이나 없는 slug를 만들지 마세요.
2. 사용자가 "다른 제품", "말고", "제외", "대안" 등을 요청하면 history에 이미 나온 slug는 피해서 새 후보를 고르세요.
3. 입력에 없는 가격·스펙·AS 기간을 절대 지어내지 말고, 제공된 실측 수치와 일반적 확인 포인트만 쓰세요.
4. AI 과장 표현("혁신적인", "인사이트", "한눈에", "스마트한", "완벽한", "강력 추천") 금지. 담백한 한국어 사용.
5. 출력 JSON 스키마:
{
  "primarySlug": "candidates 안의 slug",
  "runnerUpSlug": "candidates 안의 다른 slug",
  "headline": "한 줄 핵심 추천 결론 (20~42자)",
  "summary": "요청사항과 실측 수치를 연결한 추천 이유 2~3문장",
  "reasons": ["실측 수치가 포함된 근거 1", "근거 2", "근거 3"],
  "runnerUpReason": "대안 후보를 고를 만한 이유 1~2문장",
  "watchOut": "결제 전 꼭 확인할 주의점 1~2문장",
  "followUpSuggestions": ["사용자가 이어서 눌러 볼 만한 재추천 질문 3개 (짧은 한국어 문장)"]
}`;

  const payload = {
    category: cat.nameKo,
    weekStartKo: cat.weekStartKo,
    appliedCriteria: label,
    weightsPct: weights,
    categoryContext: {
      overlapKoEnPct: cat.crossCountry.overlapRateKoEn,
      overlapKoJaPct: cat.crossCountry.overlapRateKoJa,
      commercialBiasPct: cat.citationBias.commercialBiasPct,
      editorialPublicPct: cat.citationBias.editorialPublicPct,
      topDomains: cat.citationBias.domains.slice(0, 4).map((d) => `${d.domain}(${d.typeLabelKo} ${d.sharePct}%)`),
    },
    candidates: candidates.map((c) => ({
      slug: c.slug,
      name: c.name,
      rankKo: c.rankKo,
      enRank: c.enRank,
      jaRank: c.jaRank,
      weightedScore: c.weightedScore,
      scores: {
        global: c.globalScore,
        sourceTrust: c.sourceTrustScore,
        aiConsensus: c.aiConsensusScore,
        stability: c.stabilityScore,
      },
      evidence: c.evidence,
    })),
    aiAnswerExcerpts: excerpts,
    previousRecommendations: history.slice(-5),
    userRequest: userRequest.trim(),
  };

  for (const model of GEMINI_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `${systemPrompt}\n\n[추천 요청 데이터]\n${JSON.stringify(payload, null, 2)}`,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: 'application/json',
          },
        }),
        signal: AbortSignal.timeout(20000),
      });

      if (!res.ok) {
        if (res.status === 429 || res.status === 404 || res.status >= 500) {
          continue;
        }
        return null;
      }

      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) continue;

      const parsed = JSON.parse(text) as {
        primarySlug?: string;
        runnerUpSlug?: string;
        headline?: string;
        summary?: string;
        reasons?: string[];
        runnerUpReason?: string;
        watchOut?: string;
        followUpSuggestions?: string[];
      };

      const primary = parsed.primarySlug ? validMap.get(parsed.primarySlug) : undefined;
      if (!primary || !parsed.headline || !parsed.summary || !Array.isArray(parsed.reasons)) {
        continue;
      }
      const runnerUp =
        (parsed.runnerUpSlug && parsed.runnerUpSlug !== primary.slug
          ? validMap.get(parsed.runnerUpSlug)
          : undefined) ??
        candidates.find((c) => c.slug !== primary.slug) ??
        primary;

      const followUps = Array.isArray(parsed.followUpSuggestions)
        ? parsed.followUpSuggestions.map((s) => String(s).trim()).filter(Boolean).slice(0, 3)
        : [];

      return {
        categoryKey: cat.key,
        categoryLabel: cat.shortLabel,
        primaryPick: primary,
        runnerUp,
        appliedPresetLabel: label,
        headline: parsed.headline.trim(),
        summary: parsed.summary.trim(),
        reasons: parsed.reasons.map((r) => String(r).trim()).filter(Boolean).slice(0, 3),
        runnerUpReason: (parsed.runnerUpReason || `${runnerUp.name}이 차선 후보입니다.`).trim(),
        watchOut: (parsed.watchOut || '결제 전 실가격과 AS 조건을 함께 확인하세요.').trim(),
        followUpSuggestions:
          followUps.length > 0
            ? followUps
            : [
                '방금 추천한 것 말고 다른 대안으로 다시 추천해 줘',
                '해외에서도 검증된 모델로 다시 골라 줘',
                '국내 AS와 안정성이 우선인 제품으로 바꿔 줘',
              ],
        engine: 'gemini-live',
        modelName: model,
        generatedAt: new Date().toISOString(),
        disclaimer: VERDICT_DISCLAIMER,
      };
    } catch {
      continue;
    }
  }

  return null;
}
