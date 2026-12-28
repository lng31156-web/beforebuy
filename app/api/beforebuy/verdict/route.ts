import { NextRequest, NextResponse } from 'next/server';
import { getCategoryFactCheck } from '@/lib/beforebuy-api';
import {
  buildDeterministicVerdict,
  computeWeightedComparison,
  detectPresetId,
  generateGeminiVerdict,
  lookupPrecomputedVerdict,
  normalizeWeights,
  type DecisionPresetId,
  type DecisionWeights,
} from '@/lib/beforebuy-decision';
import { readSessionKeys } from '@/lib/beforebuy-session';

export const dynamic = 'force-dynamic';

interface VerdictRequestBody {
  categoryKey?: string;
  slugA?: string;
  slugB?: string;
  presetId?: DecisionPresetId;
  weights?: Partial<DecisionWeights>;
  userNeed?: string;
}

export async function POST(req: NextRequest) {
  let body: VerdictRequestBody;
  try {
    body = (await req.json()) as VerdictRequestBody;
  } catch {
    return NextResponse.json(
      { error: '요청 형식을 확인해 주세요.' },
      { status: 400 }
    );
  }

  const categoryKey = String(body.categoryKey || '').trim();
  const slugA = String(body.slugA || '').trim();
  const slugB = String(body.slugB || '').trim();
  const userNeed = String(body.userNeed || '').trim().slice(0, 160);

  if (!categoryKey || !slugA || !slugB || slugA === slugB) {
    return NextResponse.json(
      { error: '비교할 품목과 서로 다른 두 후보를 선택해 주세요.' },
      { status: 400 }
    );
  }

  const session = await readSessionKeys();
  const callerGenRankKey =
    req.headers.get('x-genrank-key')?.trim() || session.genRankKey;
  const cat = await getCategoryFactCheck(categoryKey, callerGenRankKey);
  if (!cat) {
    return NextResponse.json(
      { error: '해당 품목의 측정 데이터를 찾을 수 없습니다.' },
      { status: 404 }
    );
  }

  const weights = normalizeWeights(body.weights);
  const presetId: DecisionPresetId = body.presetId ?? detectPresetId(weights);
  const comparison = computeWeightedComparison(cat, slugA, slugB, weights, presetId);
  if (!comparison) {
    return NextResponse.json(
      { error: '선택하신 두 후보를 해당 품목에서 찾지 못했습니다.' },
      { status: 404 }
    );
  }

  // 1. Precomputed Gemini verdict (instant, zero token cost, works without any runtime key)
  if (!userNeed && presetId !== 'custom') {
    const cached = lookupPrecomputedVerdict(cat.key, slugA, slugB, presetId);
    if (cached) {
      return NextResponse.json({ comparison, verdict: cached });
    }
  }

  // 2. Live Gemini call if caller header, session cookie, or server key is available
  const callerGeminiKey =
    req.headers.get('x-gemini-key')?.trim() || session.geminiKey;
  const serverGeminiKey = (
    process.env.GEO_GEMINI_API_KEY ||
    process.env.GEMINI_API_KEY ||
    ''
  ).trim();
  const geminiKey = callerGeminiKey || serverGeminiKey;

  if (geminiKey) {
    const live = await generateGeminiVerdict({
      comparison,
      cat,
      userNeed,
      apiKey: geminiKey,
      engineLabel: 'gemini-live',
    });
    if (live) {
      return NextResponse.json({ comparison, verdict: live });
    }
  }

  // 3. Deterministic grounded fallback (always succeeds with real GenRank numbers)
  const fallback = buildDeterministicVerdict(comparison, cat, userNeed);
  return NextResponse.json({ comparison, verdict: fallback });
}
