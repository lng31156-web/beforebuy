import { normalizeTargetModelString } from './theme';
import type { GEOPlanResponse } from './types';

export function buildGeoPlanMarkdown(result: GEOPlanResponse): string {
  const {
    mode,
    meta,
    executiveSummary,
    genRankData,
    gapAnalysis,
    copyComparisons,
    contentBriefs,
    productPlan,
    proofOfData,
    postCampaignKpi,
  } = result;

  const sourceLabel =
    meta.dataSource === 'genrank-v2'
      ? (() => {
          const ver = genRankData.methodologyVersion
            ? ` (v${genRankData.methodologyVersion})`
            : '';
          return genRankData.snapshotCached
            ? `GenRank.com API v2 검증 스냅샷 · ${meta.editionDate}${ver}`
            : `Live GenRank.com API v2 · ${meta.editionDate}${ver}`;
        })()
      : `Demo Dataset · ${meta.editionDate}`;

  const lines: string[] = [];

  if (mode === 'product' && productPlan) {
    lines.push(`# ${productPlan.productConceptSheet.workingTitle} — AI 역산 신제품 스펙 기획서`);
    lines.push('');
    lines.push(`- **모드:** 신제품 스펙 기획 모드 (Product Mode)`);
    lines.push(`- **카테고리:** ${meta.category}`);
    lines.push(`- **데이터 출처:** ${sourceLabel}`);
    lines.push(`- **핵심 헤드라인:** ${productPlan.headline}`);
    lines.push('');
    lines.push('## Proof of Data · GenRank 데이터 정합도 검증 (Data Grounding)');
    lines.push(`- 일반 AI 단독 기획: **${proofOfData.baseline.geoReadinessScore}점** (키워드 ${proofOfData.baseline.keywordCoverage}% · 인용 적중 ${proofOfData.baseline.citationHitRate}% · 실측 근거 ${proofOfData.baseline.verifiedDataPoints}건)`);
    lines.push(`- GenRank 연동 기획: **${proofOfData.geoPlan.geoReadinessScore}점 (정합도 +${proofOfData.scoreDelta}점)** (키워드 ${proofOfData.geoPlan.keywordCoverage}% · 인용 적중 ${proofOfData.geoPlan.citationHitRate}% · 실측 근거 ${proofOfData.geoPlan.verifiedDataPoints}건)`);
    lines.push('');
    lines.push('## 1. AI 진입 필수 스펙 (Must-Have Checklist)');
    for (const s of productPlan.mustHaveSpecs) {
      lines.push(`- **${s.spec}** — ${s.reason} \`[근거: ${s.evidenceBadge}]\``);
    }
    lines.push('');
    lines.push('## 2. 경쟁사 빈틈 공략 (White Space Opportunity)');
    for (const g of productPlan.whiteSpaceGaps) {
      lines.push(`- **기존 한계:** ${g.competitorWeakness}`);
      lines.push(`  - **신제품 기회:** ${g.opportunity} \`[근거: ${g.evidenceBadge}]\``);
    }
    lines.push('');
    lines.push('## 3. 출시 전 R&D·인증 로드맵');
    for (const item of productPlan.preLaunchChecklist) {
      lines.push(`- [${item.priority}] \`${item.targetDomain}\` — ${item.action}`);
    }
    lines.push('');
    lines.push('## 4. 1-Page 신제품 컨셉 시트');
    lines.push(`- **가칭:** ${productPlan.productConceptSheet.workingTitle}`);
    lines.push(`- **타깃 페르소나:** ${productPlan.productConceptSheet.targetPersona}`);
    lines.push('- **핵심 USP 3줄:**');
    for (const usp of productPlan.productConceptSheet.coreUsp) {
      lines.push(`  1. ${usp}`);
    }
  } else {
    lines.push(`# ${meta.myBrand} — GEO 광고·콘텐츠 전략서`);
    lines.push('');
    lines.push(`- **모드:** 광고·GEO 처방 모드 (Ad Mode)`);
    lines.push(`- **카테고리:** ${meta.category}`);
    lines.push(`- **데이터 출처:** ${sourceLabel}`);
    lines.push(`- **분석 질의 의도:** ${genRankData.queryIntent}`);
    lines.push(`- **핵심 헤드라인:** ${executiveSummary.headline}`);
    lines.push('');
    lines.push('## Proof of Data · GenRank 데이터 정합도 검증 (Data Grounding)');
    lines.push(`- 일반 AI 단독 기획: **${proofOfData.baseline.geoReadinessScore}점** (키워드 ${proofOfData.baseline.keywordCoverage}% · 인용 적중 ${proofOfData.baseline.citationHitRate}% · 실측 근거 ${proofOfData.baseline.verifiedDataPoints}건)`);
    lines.push(`- GenRank 연동 GEO 기획: **${proofOfData.geoPlan.geoReadinessScore}점 (정합도 +${proofOfData.scoreDelta}점)** (키워드 ${proofOfData.geoPlan.keywordCoverage}% · 인용 적중 ${proofOfData.geoPlan.citationHitRate}% · 실측 근거 ${proofOfData.geoPlan.verifiedDataPoints}건)`);
    lines.push('');
    lines.push('## 1. 핵심 진단 요약');
    lines.push(`- **현황 진단:** ${executiveSummary.diagnosis}`);
    lines.push(`- **사각지대 경고:** ${executiveSummary.blindSpotAlert}`);
    lines.push(`- **핵심 처방:** ${executiveSummary.corePrescription}`);
    lines.push('');
    lines.push('## 2. AI 모델별 순위 vs 1위 경쟁사');
    lines.push('| AI 모델 | 내 브랜드 순위 | 내 언급률 | 1위 브랜드 | 1위 언급률 | 격차 | 상태 |');
    lines.push('| --- | :---: | :---: | --- | :---: | :---: | :---: |');
    for (const m of genRankData.models) {
      const myRank = m.myRank === null ? '권외' : `${m.myRank}위`;
      lines.push(
        `| ${m.modelName} | ${myRank} | ${m.myMentionRate}% | ${m.topBrand} | ${m.topMentionRate}% | -${m.gapScore}%p | ${m.isBlindSpot ? '사각지대' : '경쟁권'} |`
      );
    }
    lines.push('');
    lines.push('### 인용 출처(Citation) 도메인 비중');
    lines.push('| 도메인 | 채널 유형 | 비중 | 1위 언급 | 내 브랜드 언급 |');
    lines.push('| --- | --- | :---: | :---: | :---: |');
    for (const c of gapAnalysis.priorityCitationChannels) {
      lines.push(
        `| ${c.domain} | ${c.channelType} | ${c.sharePercent}% | ${c.topBrandMentions}회 | ${c.myBrandMentions}회 |`
      );
    }
    lines.push('');
    lines.push('## 3. 기존 감성 카피(인간용) vs GEO 최적화 카피(AI용)');
    copyComparisons.forEach((item, idx) => {
      const target = normalizeTargetModelString(item.targetModel);
      lines.push(`### CASE 0${idx + 1}. ${item.touchpoint} (타깃: ${target})`);
      lines.push(`- **기존 감성 카피:** "${item.humanEmotionalCopy}"`);
      lines.push(`- **GEO 최적화 카피:** "${item.geoOptimizedCopy}"`);
      lines.push(`- **근거:** ${item.evidenceBadges.map((b) => `[근거: ${b.label}]`).join(' ')}`);
      lines.push('');
    });
    lines.push('## 4. 인용 출처 맞춤형 콘텐츠 실행 브리프');
    contentBriefs.forEach((brief, idx) => {
      lines.push(`### BRIEF 0${idx + 1}. ${brief.title}`);
      lines.push(`- **타깃 도메인:** \`${brief.targetCitationDomain}\``);
      lines.push(`- **채널 / 포맷:** ${brief.channel} · ${brief.format}`);
      lines.push(`- **목표:** ${brief.objective}`);
      for (const fact of brief.keyFactsToInclude) {
        lines.push(`  - ${fact}`);
      }
      lines.push(`- **기대 효과:** ${brief.expectedImpact}`);
      lines.push('');
    });
  }

  lines.push('');
  lines.push('## 집행 후 4주 추적 KPI (Post-Campaign KPI)');
  lines.push(`- **언급률 상승 목표 (${postCampaignKpi.mentionRateTarget.modelName}):** ${postCampaignKpi.mentionRateTarget.current}% → **${postCampaignKpi.mentionRateTarget.target}% (+${postCampaignKpi.mentionRateTarget.lift}%p)**`);
  lines.push(`- **사각지대 순위 변동 목표 (${postCampaignKpi.rankDeltaTarget.modelName}):** ${postCampaignKpi.rankDeltaTarget.currentRankLabel} → **${postCampaignKpi.rankDeltaTarget.targetRankLabel}** (${postCampaignKpi.rankDeltaTarget.deltaText})`);
  lines.push('- **GA4 전환 추적 체크리스트:**');
  for (const item of postCampaignKpi.ga4Checklist) {
    lines.push(`  - ${item}`);
  }
  lines.push('');
  lines.push('---');
  lines.push('*Generated by GEO-Ad Planner v2 · Data by GenRank*');

  return lines.join('\n');
}
