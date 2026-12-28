import { NextResponse } from 'next/server';
import { checkFreshnessStatus } from '@/lib/beforebuy-api';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const callerKey = req.headers.get('x-genrank-key') || undefined;
  const status = await checkFreshnessStatus(callerKey);
  return NextResponse.json(status);
}
