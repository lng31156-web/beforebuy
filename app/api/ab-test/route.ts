import { NextResponse } from 'next/server';
import { z } from 'zod';
import { runAbBlindTest } from '@/lib/ab-test';
import type { AbTestResponse } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const AbTestRequestSchema = z.object({
  category: z.string().trim().min(1).max(60),
  myBrand: z.string().trim().min(1).max(80),
  humanCopy: z.string().trim().min(1).max(1000),
  geoCopy: z.string().trim().min(1).max(1000),
  winningKeywords: z.array(z.string().trim()).default([]),
  topCompetitorBrand: z.string().trim().optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = AbTestRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'A/B 테스트 요청 형식이 올바르지 않습니다.' },
        { status: 400 }
      );
    }

    const geminiApiKey = req.headers.get('x-gemini-api-key')?.trim() || undefined;
    const result = await runAbBlindTest({
      ...parsed.data,
      apiKeyOverride: geminiApiKey,
    });
    return NextResponse.json<AbTestResponse>(result);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'A/B 블라인드 테스트 실행 중 오류가 발생했습니다.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
