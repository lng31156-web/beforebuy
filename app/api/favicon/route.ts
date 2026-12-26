import { NextResponse } from 'next/server';
import {
  extractCleanDomain,
  getDomainInitial,
  isValidPublicHostname,
} from '@/lib/theme';

export const runtime = 'nodejs';

function buildFallbackSvg(domain: string): string {
  const initial = getDomainInitial(domain).replace(/[^A-Z0-9]/gi, '') || 'W';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
  <rect width="128" height="128" rx="18" fill="#0B0F19"/>
  <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#FFFFFF" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, sans-serif" font-size="68" font-weight="800">${initial}</text>
</svg>`;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawDomain = searchParams.get('domain') ?? '';
  const domain = extractCleanDomain(rawDomain);

  if (!isValidPublicHostname(domain)) {
    return NextResponse.json(
      { error: '유효하지 않은 도메인 파라미터입니다.' },
      { status: 400 }
    );
  }

  const returnFallback = () =>
    new NextResponse(buildFallbackSvg(domain), {
      status: 200,
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
        'Access-Control-Allow-Origin': '*',
      },
    });

  try {
    const upstreamUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
    const upstream = await fetch(upstreamUrl, {
      redirect: 'follow',
      signal: AbortSignal.timeout(5000),
      headers: {
        'User-Agent': 'GEO-Ad-Planner/2.0',
      },
    });

    if (!upstream.ok) {
      return returnFallback();
    }

    const contentType = upstream.headers.get('content-type') || 'image/png';
    if (!contentType.startsWith('image/')) {
      return returnFallback();
    }

    const buffer = await upstream.arrayBuffer();
    if (buffer.byteLength === 0) {
      return returnFallback();
    }

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch {
    return returnFallback();
  }
}
