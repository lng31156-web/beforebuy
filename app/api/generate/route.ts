import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCachedPlan, makeCacheKey, setCachedPlan } from '@/lib/cache';
import { analyzeGeoGap } from '@/lib/gap-analysis';
import { generateGeoPlan, generateProductPlan } from '@/lib/gemini';
import { getGenRankData, LiveApiKeyRequiredError } from '@/lib/genrank';
import {
  buildGenericBaseline,
  buildPostCampaignKpi,
  evaluateProofOfData,
} from '@/lib/metrics';
import { formatEditionDate } from '@/lib/theme';
import type { GEOPlanResponse, GeminiGeoPlan, ProductPlan } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const GenerateRequestSchema = z.object({
  mode: z.enum(['ad', 'product']).default('ad'),
  category: z.string().trim().min(1, '카테고리를 입력해 주세요.').max(60),
  myBrand: z.string().trim().max(80).optional(),
  presetId: z.string().trim().optional(),
  categoryKey: z.string().trim().optional(),
  entityId: z.string().trim().optional(),
  categoryExplicit: z.boolean().optional(),
  forceRefresh: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = GenerateRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || '요청 형식이 올바르지 않습니다.',
        },
        { status: 400 }
      );
    }

    const { mode, category, presetId, categoryKey, entityId, categoryExplicit, forceRefresh } = parsed.data;
    const genRankApiKey = req.headers.get('x-genrank-api-key')?.trim() || undefined;
    const geminiApiKey = req.headers.get('x-gemini-api-key')?.trim() || undefined;

    const myBrand =
      mode === 'product'
        ? parsed.data.myBrand?.trim() || `${category} 차세대 신제품`
        : parsed.data.myBrand?.trim() || '';

    if (mode === 'ad' && !myBrand) {
      return NextResponse.json(
        { error: '내 브랜드명을 입력해 주세요.' },
        { status: 400 }
      );
    }

    const isLiveRequest = Boolean(
      genRankApiKey ||
        geminiApiKey ||
        (process.env.USE_MOCK_DATA === 'false' && process.env.GENRANK_API_KEY?.trim())
    );
    const cacheKey = makeCacheKey(
      mode,
      categoryExplicit && categoryKey ? `${category}::${categoryKey}` : category,
      entityId ? `${myBrand}::${entityId}` : myBrand,
      isLiveRequest
    );

    if (!forceRefresh) {
      const cached = getCachedPlan(cacheKey);
      if (cached) {
        return NextResponse.json<GEOPlanResponse>({
          ...cached,
          meta: {
            ...cached.meta,
            cached: true,
          },
        });
      }
    }

    // 1. GenRank 데이터 수집 (BYOK/실시간 API 또는 검증 스냅샷 — 가짜 목업 미사용)
    const genRankData = await getGenRankData({
      category,
      myBrand,
      presetId,
      mode,
      genRankApiKey,
      categoryKey,
      entityId,
      categoryExplicit,
    });
    const effectiveCategory = genRankData.categoryNameKo || genRankData.category || category;

    // 2. 결핍(Gap) 분석 및 핵심 키워드·인용 채널 도출
    const gapAnalysis = analyzeGeoGap(genRankData);

    // 3. Proof of Data 비교용 일반 AI 단독 기획 Baseline
    const baseline = buildGenericBaseline(effectiveCategory, myBrand, mode);

    const generatedAt = new Date().toISOString();
    const editionDate =
      genRankData.editionDate ||
      formatEditionDate(genRankData.fetchedAt || generatedAt);

    let llmMode: 'gemini' | 'mock-fallback' = 'mock-fallback';
    let modelUsed = '';
    let adPlan: GeminiGeoPlan;
    let productPlan: ProductPlan | undefined;

    if (mode === 'product') {
      const generated = await generateProductPlan(genRankData, gapAnalysis, {
        apiKey: geminiApiKey,
        presetId,
      });
      productPlan = generated.plan;
      llmMode = generated.llmMode;
      modelUsed = generated.modelUsed;

      // 공통 레이아웃/메타 호환을 위한 요약 구조 매핑
      const weakest =
        gapAnalysis.blindSpotModels[0] ?? genRankData.models[0];
      adPlan = {
        executiveSummary: {
          headline: productPlan.headline,
          diagnosis: `상위 1~3위 브랜드(${gapAnalysis.topCompetitorBrand} 등)의 공통 필수 조건 ${productPlan.mustHaveSpecs.length}개와 미해결 약점 ${productPlan.whiteSpaceGaps.length}개를 역산해 신제품 스펙을 설계했습니다.`,
          blindSpotAlert: `기존 시장 1위(${weakest.topBrand})가 놓친 빈틈: ${productPlan.whiteSpaceGaps[0]?.competitorWeakness ?? '세부 타깃 사용감·검증 정보 부족'}`,
          corePrescription: `${productPlan.productConceptSheet.workingTitle} — ${productPlan.productConceptSheet.coreUsp.join(' / ')}`,
          evidenceBadges: [
            {
              label: 'GenRank 1~3위 공통 키워드',
              type: 'keyword',
              sourceDetail: gapAnalysis.extractedWinningKeywords
                .slice(0, 4)
                .map((k) => k.keyword)
                .join(', '),
            },
            {
              label: `인용 출처 1위 도메인(${gapAnalysis.priorityCitationChannels[0]?.domain ?? 'web'})`,
              type: 'citation',
              sourceDetail: `전체 AI 인용의 ${gapAnalysis.priorityCitationChannels[0]?.sharePercent ?? 25}% 차지`,
            },
          ],
        },
        copyComparisons: [],
        contentBriefs: [],
      };
    } else {
      const generated = await generateGeoPlan(genRankData, gapAnalysis, {
        apiKey: geminiApiKey,
        presetId,
      });
      adPlan = generated.plan;
      llmMode = generated.llmMode;
      modelUsed = generated.modelUsed;
    }

    // 4. 코드 기반 결정론적 Proof of Data 채점 (LLM 자가 채점 금지)
    const proofOfData = evaluateProofOfData({
      mode,
      genRankData,
      gapAnalysis,
      baseline,
      adPlan: mode === 'ad' ? adPlan : undefined,
      productPlan,
    });

    // 5. 집행 후 4주 추적 KPI 및 GA4 체크리스트
    const postCampaignKpi = buildPostCampaignKpi(genRankData, gapAnalysis, mode);

    const result: GEOPlanResponse = {
      mode,
      meta: {
        mode,
        presetId,
        category: effectiveCategory,
        myBrand: mode === 'product' ? productPlan?.productConceptSheet.workingTitle || myBrand : myBrand,
        generatedAt,
        editionDate,
        cached: false,
        dataSource: genRankData.dataSource,
        llmMode,
        modelUsed,
      },
      executiveSummary: adPlan.executiveSummary,
      genRankData,
      gapAnalysis,
      copyComparisons: adPlan.copyComparisons,
      contentBriefs: adPlan.contentBriefs,
      productPlan,
      proofOfData,
      postCampaignKpi,
    };

    setCachedPlan(cacheKey, result);

    return NextResponse.json<GEOPlanResponse>(result);
  } catch (err) {
    if (err instanceof LiveApiKeyRequiredError) {
      return NextResponse.json(
        { code: err.code, error: err.message },
        { status: 422 }
      );
    }
    const message =
      err instanceof Error
        ? err.message
        : 'GEO 기획안 생성 중 알 수 없는 오류가 발생했습니다.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
