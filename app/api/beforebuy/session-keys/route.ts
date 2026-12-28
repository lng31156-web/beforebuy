import { NextRequest, NextResponse } from 'next/server';
import {
  GEMINI_COOKIE,
  GENRANK_COOKIE,
  buildSessionCookieOptions,
  readSessionKeys,
} from '@/lib/beforebuy-session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface KeyCheckResult {
  ok: boolean;
  message: string;
}

async function verifyGenRankKey(key: string): Promise<KeyCheckResult> {
  const baseUrl = (
    process.env.GENRANK_BASE_URL?.trim() || 'https://www.genrank.com/api/v2'
  ).replace(/\/+$/, '');
  try {
    const res = await fetch(`${baseUrl}/runs?language=ko&weeks=1`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(10000),
      cache: 'no-store',
    });
    if (res.status === 401 || res.status === 403) {
      return { ok: false, message: 'GenRank 키가 유효하지 않거나 만료되었습니다.' };
    }
    if (res.status === 429) {
      return { ok: false, message: '요청 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.' };
    }
    if (!res.ok) {
      return { ok: false, message: 'GenRank 응답이 지연되고 있습니다. 잠시 후 다시 시도해 주세요.' };
    }
    const data = (await res.json()) as {
      runs?: Array<{ week_start?: string; status?: string }>;
    };
    const latest =
      data.runs?.find((r) => r.status === 'completed') ?? data.runs?.[0];
    const week = latest?.week_start;
    return {
      ok: true,
      message: week ? `연결 확인 (한국 주간 ${week})` : '연결 확인 완료',
    };
  } catch {
    return { ok: false, message: '키가 유효하지 않거나 응답이 지연되었습니다.' };
  }
}

const GEMINI_VERIFY_MODELS = ['gemini-3.5-flash-lite', 'gemini-3-flash-preview'];

async function verifyGeminiKey(key: string): Promise<KeyCheckResult> {
  for (const model of GEMINI_VERIFY_MODELS) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'ok' }] }],
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (res.ok) {
        return { ok: true, message: `연결 확인 (${model})` };
      }
      if (res.status === 404) {
        continue;
      }
      if (res.status === 400 || res.status === 401 || res.status === 403) {
        return { ok: false, message: 'Gemini 키가 유효하지 않거나 권한이 없습니다.' };
      }
      if (res.status === 429) {
        return { ok: false, message: 'Gemini 요청 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.' };
      }
      return { ok: false, message: `Gemini 연결 확인 실패 (HTTP ${res.status})` };
    } catch {
      return { ok: false, message: 'Gemini 응답이 지연되었습니다. 잠시 후 다시 시도해 주세요.' };
    }
  }
  return { ok: false, message: '사용 가능한 Gemini 모델을 확인하지 못했습니다.' };
}

export async function GET() {
  const { genRankKey, geminiKey } = await readSessionKeys();
  return NextResponse.json({
    genRankConnected: Boolean(genRankKey),
    geminiConnected: Boolean(geminiKey),
  });
}

export async function POST(req: NextRequest) {
  let body: { genRankApiKey?: string; geminiApiKey?: string };
  try {
    body = (await req.json()) as { genRankApiKey?: string; geminiApiKey?: string };
  } catch {
    return NextResponse.json({ error: '요청 형식을 확인해 주세요.' }, { status: 400 });
  }

  const nextGenRank = String(body.genRankApiKey || '').trim();
  const nextGemini = String(body.geminiApiKey || '').trim();

  if (!nextGenRank && !nextGemini) {
    return NextResponse.json(
      { error: '연결할 GenRank 또는 Gemini 키를 최소 하나 입력해 주세요.' },
      { status: 400 }
    );
  }

  const existing = await readSessionKeys();
  let genRankConnected = Boolean(existing.genRankKey);
  let geminiConnected = Boolean(existing.geminiKey);
  const results: { genrank?: KeyCheckResult; gemini?: KeyCheckResult } = {};

  const cookieOpts = buildSessionCookieOptions();
  const pendingCookies: Array<{ name: string; value: string }> = [];

  const [grRes, gmRes] = await Promise.all([
    nextGenRank ? verifyGenRankKey(nextGenRank) : Promise.resolve(null),
    nextGemini ? verifyGeminiKey(nextGemini) : Promise.resolve(null),
  ]);

  if (grRes) {
    results.genrank = grRes;
    if (grRes.ok) {
      pendingCookies.push({ name: GENRANK_COOKIE, value: nextGenRank });
      genRankConnected = true;
    }
  }
  if (gmRes) {
    results.gemini = gmRes;
    if (gmRes.ok) {
      pendingCookies.push({ name: GEMINI_COOKIE, value: nextGemini });
      geminiConnected = true;
    }
  }

  const response = NextResponse.json({
    genRankConnected,
    geminiConnected,
    results,
  });

  for (const c of pendingCookies) {
    response.cookies.set(c.name, c.value, cookieOpts);
  }

  return response;
}

export async function DELETE() {
  const response = NextResponse.json({
    genRankConnected: false,
    geminiConnected: false,
  });
  const clearOpts = {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  };
  response.cookies.set(GENRANK_COOKIE, '', clearOpts);
  response.cookies.set(GEMINI_COOKIE, '', clearOpts);
  return response;
}
