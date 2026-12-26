import { NextResponse } from 'next/server';
import {
  LiveApiKeyRequiredError,
  searchGenRankCategories,
  searchGenRankEntities,
} from '@/lib/genrank';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const type = url.searchParams.get('type') === 'category' ? 'category' : 'brand';
    const q = (url.searchParams.get('q') || '').trim();
    const userApiKey = req.headers.get('x-genrank-api-key')?.trim() || undefined;
    const serverApiKey = process.env.GENRANK_API_KEY?.trim() || undefined;

    if (!userApiKey && !serverApiKey) {
      return NextResponse.json({
        available: false,
        reason: 'NO_API_KEY',
        items: [],
      });
    }

    if (q.length < 2) {
      return NextResponse.json({
        available: true,
        items: [],
      });
    }

    const items =
      type === 'category'
        ? await searchGenRankCategories(q, userApiKey)
        : await searchGenRankEntities(q, userApiKey);

    return NextResponse.json({
      available: true,
      items,
    });
  } catch (err) {
    if (err instanceof LiveApiKeyRequiredError) {
      return NextResponse.json({
        available: false,
        reason: 'NO_API_KEY',
        items: [],
      });
    }
    const message = err instanceof Error ? err.message : '검색 중 오류가 발생했습니다.';
    const isRateLimited = /429|RATE_LIMITED|QUOTA_EXCEEDED|할당량/i.test(message);
    return NextResponse.json({
      available: false,
      reason: isRateLimited ? 'RATE_LIMITED' : 'SEARCH_ERROR',
      message,
      items: [],
    });
  }
}
