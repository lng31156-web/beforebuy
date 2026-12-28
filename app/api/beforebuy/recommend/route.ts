import { NextRequest, NextResponse } from 'next/server';
import { getCategoryFactCheck } from '@/lib/beforebuy-api';
import {
  buildDeterministicCategoryRecommendation,
  generateGeminiCategoryRecommendation,
  type CategoryRecommendHistoryItem,
  type DecisionPresetId,
  type DecisionWeights,
} from '@/lib/beforebuy-decision';
import { readSessionKeys } from '@/lib/beforebuy-session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface RecommendRequestBody {
  categoryKey?: string;
  userRequest?: string;
  presetId?: DecisionPresetId;
  weights?: Partial<DecisionWeights>;
  history?: CategoryRecommendHistoryItem[];
}

export async function POST(req: NextRequest) {
  let body: RecommendRequestBody;
  try {
    body = (await req.json()) as RecommendRequestBody;
  } catch {
    return NextResponse.json({ error: '요청 형식을 확인해 주세요.' }, { status: 400 });
  }

  const categoryKey = String(body.categoryKey || '').trim();
  const userRequest = String(body.userRequest || '').trim().slice(0, 240);
  const presetId = body.presetId;
  const weights = body.weights;
  const hasExplicitCriteria = Boolean(presetId || weights);

  const rawHistory = Array.isArray(body.history) ? body.history : [];
  const history: CategoryRecommendHistoryItem[] = rawHistory
    .filter((h) => h && typeof h.pickedSlug === 'string' && typeof h.pickedName === 'string')
    .slice(-6)
    .map((h) => ({
      request: String(h.request || '').slice(0, 120),
      pickedSlug: h.pickedSlug.trim(),
      pickedName: h.pickedName.trim(),
    }));

  if (!categoryKey) {
    return NextResponse.json({ error: '추천받을 품목을 확인해 주세요.' }, { status: 400 });
  }
  if (userRequest.length < 2 && !hasExplicitCriteria) {
    return NextResponse.json(
      { error: '추천 방식을 선택하거나 원하시는 조건을 2자 이상 적어 주세요.' },
      { status: 400 }
    );
  }

  const session = await readSessionKeys();
  const genRankKey = req.headers.get('x-genrank-key')?.trim() || session.genRankKey;
  const cat = await getCategoryFactCheck(categoryKey, genRankKey);
  if (!cat || cat.rankingsKo.length < 2) {
    return NextResponse.json(
      { error: '해당 품목의 추천 후보 데이터를 찾지 못했습니다.' },
      { status: 404 }
    );
  }

  const geminiKey =
    req.headers.get('x-gemini-key')?.trim() ||
    session.geminiKey ||
    (process.env.GEO_GEMINI_API_KEY || process.env.GEMINI_API_KEY || '').trim();

  if (geminiKey) {
    const live = await generateGeminiCategoryRecommendation({
      cat,
      userRequest,
      history,
      apiKey: geminiKey,
      weights,
      presetId,
    });
    if (live) {
      return NextResponse.json({ recommendation: live });
    }
  }

  const fallback = buildDeterministicCategoryRecommendation(
    cat,
    userRequest,
    history.map((h) => h.pickedSlug),
    weights,
    presetId
  );
  return NextResponse.json({ recommendation: fallback });
}
