import type { ExtractedWinningKeyword, GapAnalysis, GenRankData, ModelRanking } from './types';

function scoreModelStrength(model: ModelRanking): number {
  const rankScore = model.myRank === null ? 0 : Math.max(0, 10 - model.myRank * 1.5);
  return rankScore * 10 + model.myMentionRate;
}

/**
 * GenRankData를 기반으로 사각지대 모델, 모델 간 추천 괴리, 1위 브랜드 핵심 키워드, 우선 공략 Citation 채널을 계산합니다.
 */
export function analyzeGeoGap(data: GenRankData): GapAnalysis {
  const blindSpotModels = data.models
    .filter((m) => m.isBlindSpot)
    .sort((a, b) => b.gapScore - a.gapScore);

  const sortedByStrength = [...data.models].sort(
    (a, b) => scoreModelStrength(b) - scoreModelStrength(a)
  );
  const strongestModel = sortedByStrength[0] ?? null;
  const weakestModel = sortedByStrength[sortedByStrength.length - 1] ?? null;

  const topCompetitorCounts = new Map<string, number>();
  for (const model of data.models) {
    topCompetitorCounts.set(
      model.topBrand,
      (topCompetitorCounts.get(model.topBrand) ?? 0) + 1
    );
  }
  const topCompetitorBrand =
    [...topCompetitorCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ??
    data.topCompetitors.find((c) => c.rank === 1)?.brandName ??
    '1위 경쟁사';

  let divergenceSummary = '전 AI 모델에서 비교적 균일한 노출 상태를 보이고 있습니다.';
  if (strongestModel && weakestModel && strongestModel.modelId !== weakestModel.modelId) {
    const strongLabel = strongestModel.myRank ? `${strongestModel.myRank}위` : '권외';
    const weakLabel = weakestModel.myRank ? `${weakestModel.myRank}위` : '미노출(권외)';
    const diff = strongestModel.myMentionRate - weakestModel.myMentionRate;
    divergenceSummary = `${strongestModel.modelName}(${strongLabel}, 언급률 ${strongestModel.myMentionRate}%) 대비 ${weakestModel.modelName}(${weakLabel}, 언급률 ${weakestModel.myMentionRate}%)에서 언급률 ${diff}%p 괴리가 발생했습니다.`;
  }

  // 1위(및 상위) 경쟁사 답변에서 반복 추출되는 근거 키워드 집계
  const keywordMap = new Map<string, { models: Set<string>; count: number }>();
  for (const answer of data.topCompetitors) {
    const weight = answer.rank === 1 ? 2 : 1;
    for (const kw of answer.winningKeywords) {
      const existing = keywordMap.get(kw) ?? { models: new Set<string>(), count: 0 };
      existing.models.add(answer.modelName);
      existing.count += weight;
      keywordMap.set(kw, existing);
    }
  }

  const extractedWinningKeywords: ExtractedWinningKeyword[] = [...keywordMap.entries()]
    .map(([keyword, info]) => ({
      keyword,
      models: [...info.models],
      count: info.count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  // 인용 비중 × (1위 언급 수 - 내 브랜드 언급 수)로 기회 격차가 큰 도메인 우선 정렬
  const priorityCitationChannels = [...data.citations].sort((a, b) => {
    const opportunityA = a.sharePercent * Math.max(1, a.topBrandMentions - a.myBrandMentions);
    const opportunityB = b.sharePercent * Math.max(1, b.topBrandMentions - b.myBrandMentions);
    return opportunityB - opportunityA;
  });

  return {
    blindSpotModels,
    strongestModel,
    topCompetitorBrand,
    divergenceSummary,
    extractedWinningKeywords,
    priorityCitationChannels,
  };
}
