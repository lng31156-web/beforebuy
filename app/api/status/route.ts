import { NextResponse } from 'next/server';
import { loadBeforeBuySnapshot } from '@/lib/beforebuy-api';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const snap = loadBeforeBuySnapshot();
  return NextResponse.json({
    service: 'beforebuy',
    serverGenRankConfigured: Boolean(process.env.GENRANK_API_KEY?.trim()),
    snapshotLoaded: Boolean(snap),
    koLatestCompletedWeek: snap?.koLatestCompletedWeek || null,
    categoriesCount: snap?.categories.length ?? 0,
  });
}
