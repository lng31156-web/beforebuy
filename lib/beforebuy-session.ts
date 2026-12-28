import { cookies } from 'next/headers';

export const GENRANK_COOKIE = 'bb_genrank_key';
export const GEMINI_COOKIE = 'bb_gemini_key';

export interface SessionKeys {
  genRankKey?: string;
  geminiKey?: string;
}

export async function readSessionKeys(): Promise<SessionKeys> {
  try {
    const store = await cookies();
    const genRankKey = store.get(GENRANK_COOKIE)?.value?.trim() || undefined;
    const geminiKey = store.get(GEMINI_COOKIE)?.value?.trim() || undefined;
    return { genRankKey, geminiKey };
  } catch {
    return {};
  }
}

export function buildSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24, // 24 hours
  };
}
