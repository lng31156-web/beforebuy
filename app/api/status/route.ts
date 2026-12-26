import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    serverGenRankConfigured: Boolean(process.env.GENRANK_API_KEY?.trim()),
    serverGeminiConfigured: Boolean(
      process.env.GEO_GEMINI_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim()
    ),
    liveDefault: process.env.USE_MOCK_DATA === 'false',
  });
}
