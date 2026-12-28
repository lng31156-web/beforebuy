import { NextRequest, NextResponse } from 'next/server';
import { lookupLiveProductPrices } from '@/lib/beforebuy-prices-server';
import { readSessionKeys } from '@/lib/beforebuy-session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface PricesRequestBody {
  productName?: string;
  categoryName?: string;
  officialWebsite?: string | null;
  enFallback?: string | null;
}

export async function POST(req: NextRequest) {
  let body: PricesRequestBody;
  try {
    body = (await req.json()) as PricesRequestBody;
  } catch {
    return NextResponse.json({ error: '요청 형식을 확인해 주세요.' }, { status: 400 });
  }

  const productName = String(body.productName || '').trim().slice(0, 120);
  if (productName.length < 2) {
    return NextResponse.json(
      { error: '가격을 확인할 제품명을 2자 이상 입력해 주세요.' },
      { status: 400 }
    );
  }

  const categoryName = String(body.categoryName || '').trim().slice(0, 80);
  const officialWebsite =
    typeof body.officialWebsite === 'string' ? body.officialWebsite.trim().slice(0, 200) : null;
  const enFallback =
    typeof body.enFallback === 'string' ? body.enFallback.trim().slice(0, 120) : null;

  const session = await readSessionKeys();
  const apiKey =
    req.headers.get('x-gemini-key')?.trim() ||
    session.geminiKey ||
    (process.env.GEO_GEMINI_API_KEY || process.env.GEMINI_API_KEY || '').trim();

  const result = await lookupLiveProductPrices({
    productName,
    categoryName,
    officialWebsite,
    enFallback,
    apiKey,
  });

  return NextResponse.json({ result });
}
