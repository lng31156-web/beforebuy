import { NextResponse } from 'next/server';
import { checkFreshnessStatus } from '@/lib/beforebuy-api';
import { readSessionKeys } from '@/lib/beforebuy-session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const session = await readSessionKeys();
  const callerKey = req.headers.get('x-genrank-key')?.trim() || session.genRankKey;
  const status = await checkFreshnessStatus(callerKey);
  return NextResponse.json(status);
}
