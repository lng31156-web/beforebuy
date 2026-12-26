import { extractCleanDomain } from './theme';
import type {
  BaselineWithoutGenRank,
  GapAnalysis,
  GeminiGeoPlan,
  GenRankData,
  PlannerMode,
  PostCampaignKpi,
  ProductPlan,
  ProofOfDataComparison,
  ProofOfDataMetrics,
} from './types';

export function buildGenericBaseline(
  category: string,
  myBrand: string,
  mode: PlannerMode
): BaselineWithoutGenRank {
  if (mode === 'product') {
    return {
      label: '일반 AI 단독 기획 (데이터 근거 없음)',
      summary: '외부 순위나 인용 출처 없이 보편적인 신제품 아이디어만 나열합니다.',
      sampleOutput: `차별화된 ${category} 신제품을 출시하려면 소비자 니즈에 맞춘 프리미엄 품질과 합리적인 가격대, 세련된 패키지 디자인을 갖추고 SNS 바이럴 마케팅을 병행하는 것이 좋습니다.`,
      channelApproach: '일반 블로그 체험단, 인스타그램 광고, 오픈마켓 기획전 위주',
    };
  }

  return {
    label: '일반 AI 단독 기획 (데이터 근거 없음)',
    summary: '경쟁사 AI 답변과 인용 도메인 조회 없이 추상적인 감성 카피만 작성합니다.',
    sampleOutput: `일상을 더 특별하게 만들어 주는 ${category}, ${myBrand}. 오랜 노하우와 차별화된 기술력으로 믿고 선택할 수 있는 프리미엄 경험을 지금 만나 보세요.`,
    channelApproach: '일반 키워드 검색 광고, 브랜드 홍보 보도자료, 감성 SNS 콘텐츠',
  };
}

function normalizeForMatch(text: string): string {
  return (text || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function extractKeywordTokens(keyword: string): string[] {
  return keyword
    .toLowerCase()
    .split(/[\s·,/+()-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
}

function matchesKeyword(haystack: string, keyword: string): boolean {
  const normKw = normalizeForMatch(keyword);
  if (!normKw) return false;
  if (haystack.includes(normKw)) return true;

  const tokens = extractKeywordTokens(keyword);
  if (tokens.length === 0) return false;

  const hitCount = tokens.filter((tok) => haystack.includes(tok)).length;
  return hitCount / tokens.length >= 0.5;
}

function buildVerifiableDataTokens(
  genRankData: GenRankData,
  gapAnalysis: GapAnalysis
): string[] {
  const tokens = new Set<string>();

  for (const m of genRankData.models) {
    tokens.add(`${m.myMentionRate}%`);
    tokens.add(`${m.topMentionRate}%`);
    if (m.gapScore > 0) {
      tokens.add(`${m.gapScore}%p`);
    }
    if (m.myRank !== null) {
      tokens.add(`${m.myRank}위`);
    }
    tokens.add(`${m.topRank}위`);
    tokens.add(m.modelName.toLowerCase());
  }

  for (const c of gapAnalysis.priorityCitationChannels) {
    tokens.add(extractCleanDomain(c.domain));
    tokens.add(`${c.sharePercent}%`);
    tokens.add(`${c.topBrandMentions}회`);
    tokens.add(`${c.myBrandMentions}회`);
  }

  const shortCompetitor = gapAnalysis.topCompetitorBrand.split('(')[0].trim().toLowerCase();
  if (shortCompetitor.length >= 2) {
    tokens.add(shortCompetitor);
  }

  return Array.from(tokens).filter((t) => t.length >= 2);
}

function scoreTextDeterministically(params: {
  fullText: string;
  targetDomainsText: string;
  topKeywords: string[];
  topDomains: string[];
  dataTokens: string[];
}): ProofOfDataMetrics {
  const haystack = normalizeForMatch(params.fullText);
  const domainHaystack = normalizeForMatch(params.targetDomainsText);

  const matchedKeywords = params.topKeywords.filter((kw) =>
    matchesKeyword(haystack, kw)
  );
  const keywordCoverage =
    params.topKeywords.length > 0
      ? Math.round((matchedKeywords.length / params.topKeywords.length) * 100)
      : 0;

  const matchedDomains = params.topDomains.filter((domain) => {
    const clean = extractCleanDomain(domain);
    return clean && (domainHaystack.includes(clean) || haystack.includes(clean));
  });
  const citationHitRate =
    params.topDomains.length > 0
      ? Math.round((matchedDomains.length / params.topDomains.length) * 100)
      : 0;

  const verifiedDataPoints = params.dataTokens.filter((token) =>
    haystack.includes(token.toLowerCase())
  ).length;

  const geoReadinessScore = Math.round(
    keywordCoverage * 0.4 +
      citationHitRate * 0.4 +
      Math.min(verifiedDataPoints * 4, 20)
  );

  return {
    keywordCoverage,
    citationHitRate,
    verifiedDataPoints,
    geoReadinessScore,
    matchedKeywords,
    matchedDomains,
  };
}

/**
 * LLM 임의 채점이 아닌 GenRank 원본 데이터와 생성 텍스트 간 코드 기반 결정론적 매칭 채점
 */
export function evaluateProofOfData(params: {
  mode: PlannerMode;
  genRankData: GenRankData;
  gapAnalysis: GapAnalysis;
  baseline: BaselineWithoutGenRank;
  adPlan?: GeminiGeoPlan;
  productPlan?: ProductPlan;
}): ProofOfDataComparison {
  const topKeywords = params.gapAnalysis.extractedWinningKeywords
    .slice(0, 6)
    .map((kw) => kw.keyword);
  const topDomains = params.gapAnalysis.priorityCitationChannels
    .slice(0, 3)
    .map((c) => c.domain);
  const dataTokens = buildVerifiableDataTokens(
    params.genRankData,
    params.gapAnalysis
  );

  const baselineText = [
    params.baseline.label,
    params.baseline.summary,
    params.baseline.sampleOutput,
    params.baseline.channelApproach,
  ].join(' ');

  const baselineMetrics = scoreTextDeterministically({
    fullText: baselineText,
    targetDomainsText: params.baseline.channelApproach,
    topKeywords,
    topDomains,
    dataTokens,
  });

  let geoFullText = '';
  let geoDomainText = '';

  if (params.mode === 'product' && params.productPlan) {
    const p = params.productPlan;
    geoDomainText = p.preLaunchChecklist.map((i) => i.targetDomain).join(' ');
    geoFullText = [
      p.headline,
      ...p.mustHaveSpecs.flatMap((s) => [s.spec, s.reason, s.evidenceBadge]),
      ...p.whiteSpaceGaps.flatMap((g) => [
        g.competitorWeakness,
        g.opportunity,
        g.evidenceBadge,
      ]),
      ...p.preLaunchChecklist.flatMap((i) => [i.targetDomain, i.action]),
      p.productConceptSheet.workingTitle,
      p.productConceptSheet.targetPersona,
      ...p.productConceptSheet.coreUsp,
      // 모델별 수치 근거 요약 텍스트
      ...params.genRankData.models.map(
        (m) => `${m.modelName} ${m.topMentionRate}% ${m.myMentionRate}% ${m.gapScore}%p ${m.topRank}위`
      ),
      ...params.gapAnalysis.priorityCitationChannels.map(
        (c) => `${c.domain} ${c.sharePercent}%`
      ),
    ].join(' ');
  } else if (params.adPlan) {
    const a = params.adPlan;
    geoDomainText = a.contentBriefs.map((b) => b.targetCitationDomain).join(' ');
    geoFullText = [
      a.executiveSummary.headline,
      a.executiveSummary.diagnosis,
      a.executiveSummary.blindSpotAlert,
      a.executiveSummary.corePrescription,
      ...a.executiveSummary.evidenceBadges.flatMap((b) => [b.label, b.sourceDetail]),
      ...a.copyComparisons.flatMap((c) => [
        c.geoOptimizedCopy,
        c.whyAiPrefersIt,
        ...c.injectedKeywords,
        ...c.evidenceBadges.flatMap((b) => [b.label, b.sourceDetail]),
      ]),
      ...a.contentBriefs.flatMap((b) => [
        b.targetCitationDomain,
        b.title,
        b.objective,
        ...b.keyFactsToInclude,
        b.draftOutlineOrSnippet,
        b.expectedImpact,
        ...b.evidenceBadges.flatMap((eb) => [eb.label, eb.sourceDetail]),
      ]),
    ].join(' ');
  }

  const geoMetrics = scoreTextDeterministically({
    fullText: geoFullText,
    targetDomainsText: geoDomainText,
    topKeywords,
    topDomains,
    dataTokens,
  });

  return {
    baseline: baselineMetrics,
    geoPlan: geoMetrics,
    scoreDelta: geoMetrics.geoReadinessScore - baselineMetrics.geoReadinessScore,
    baselineSample: params.baseline,
  };
}

/**
 * 집행 후 4주 추적 KPI 및 GA4 AI 레퍼럴 전환 체크리스트 산출
 */
export function buildPostCampaignKpi(
  genRankData: GenRankData,
  gapAnalysis: GapAnalysis,
  mode: PlannerMode
): PostCampaignKpi {
  const weakest =
    gapAnalysis.blindSpotModels[0] ??
    [...genRankData.models].sort((a, b) => b.gapScore - a.gapScore)[0] ??
    genRankData.models[0];

  const lift = Math.max(12, Math.min(25, Math.round(weakest.gapScore * 0.45)));
  const currentMention = mode === 'product' ? 0 : weakest.myMentionRate;
  const targetMention =
    mode === 'product'
      ? Math.min(35, Math.max(18, Math.round(weakest.topMentionRate * 0.4)))
      : Math.min(weakest.topMentionRate, currentMention + lift);

  const currentRankLabel =
    mode === 'product'
      ? '신규 출시 전'
      : weakest.myRank === null
        ? '권외(미노출)'
        : `${weakest.myRank}위`;

  const targetRankNum =
    mode === 'product'
      ? 3
      : weakest.myRank === null
        ? 3
        : Math.max(1, weakest.myRank - 2);
  const targetRankLabel = `${targetRankNum}위권 진입`;
  const deltaText =
    mode === 'product'
      ? '출시 4주 내 Top 3 신규 진입'
      : weakest.myRank === null
        ? '미노출 → Top 3 진입'
        : `▲ ${weakest.myRank - targetRankNum}계단 상승`;

  const citationShareTargets = gapAnalysis.priorityCitationChannels
    .slice(0, 3)
    .map((c) => ({
      domain: c.domain,
      currentMentions: mode === 'product' ? 0 : c.myBrandMentions,
      targetMentions:
        mode === 'product'
          ? Math.max(4, Math.round(c.topBrandMentions * 0.35))
          : Math.min(c.topBrandMentions, Math.max(c.myBrandMentions + 4, Math.round(c.topBrandMentions * 0.75))),
      sharePercent: c.sharePercent,
    }));

  const ga4Checklist = [
    'GA4 [획득 > 트래픽 획득]에서 AI 레퍼럴 소스 필터 생성: chatgpt.com, perplexity.ai, gemini.google.com, claude.ai',
    'AI 레퍼럴 유입 세션의 구매 전환율(CVR)과 상세 페이지 평균 체류 시간(목표 90초 이상)을 일반 검색 유입과 분리 측정',
    '캠페인 배포 전후 4주간 Google Search Console 및 네이버 검색어 트렌드의 브랜드 직접 검색량(Branded Search) 증감 비교',
    '공식몰 FAQ와 스펙표 업데이트 URL에 UTM/이벤트를 부여하고, 주 1회 GenRank 재조회로 언급률과 인용 도메인 변동을 기록',
  ];

  return {
    mentionRateTarget: {
      current: currentMention,
      target: targetMention,
      lift: targetMention - currentMention,
      modelName: weakest.modelName,
    },
    rankDeltaTarget: {
      modelName: weakest.modelName,
      currentRankLabel,
      targetRankLabel,
      deltaText,
    },
    citationShareTargets,
    ga4Checklist,
  };
}
