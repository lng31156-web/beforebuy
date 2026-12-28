import { NextResponse } from 'next/server';
import { z } from 'zod';
import { DeckVisualMoodSchema } from '@/lib/brand-deck-types';
import { generateBrandDeckBlueprint } from '@/lib/brand-research';
import type { GEOPlanResponse } from '@/lib/types';

export const runtime = 'nodejs';

const RequestSchema = z.object({
  result: z.record(z.string(), z.unknown()),
  preferredMood: DeckVisualMoodSchema.optional(),
  regenerate: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: '브랜드 리서치 요청 형식이 올바르지 않습니다.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const result = parsed.data.result as unknown as GEOPlanResponse;
    if (!result?.meta?.category || !result?.genRankData || !result?.gapAnalysis) {
      return NextResponse.json(
        { error: '분석 결과 데이터(meta/genRankData/gapAnalysis)가 누락되었습니다.' },
        { status: 400 }
      );
    }

    const geminiApiKey = req.headers.get('x-gemini-api-key')?.trim() || undefined;
    const blueprint = await generateBrandDeckBlueprint({
      result,
      preferredMood: parsed.data.preferredMood,
      apiKey: geminiApiKey,
      regenerate: parsed.data.regenerate,
    });

    return NextResponse.json(blueprint);
  } catch (err) {
    console.error('[/api/brand-deck] error:', err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : '기업 리서치 및 PPT 디자인 블루프린트 생성 중 오류가 발생했습니다.',
      },
      { status: 500 }
    );
  }
}
