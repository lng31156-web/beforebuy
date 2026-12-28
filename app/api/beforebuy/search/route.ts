import { NextResponse } from 'next/server';
import {
  GenRankClientError,
  genRankFetchJson,
  loadBeforeBuySnapshot,
  resolveGenRankKey,
} from '@/lib/beforebuy-api';
import { readSessionKeys } from '@/lib/beforebuy-session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawQ = (searchParams.get('q') || '').trim();
  if (rawQ.length < 2) {
    return NextResponse.json(
      { error: '검색어는 2자 이상 입력해 주세요.' },
      { status: 400 }
    );
  }
  if (rawQ.length > 80) {
    return NextResponse.json(
      { error: '검색어는 80자 이하로 입력해 주세요.' },
      { status: 400 }
    );
  }

  const qLower = rawQ.toLowerCase();
  const snap = loadBeforeBuySnapshot();

  const categories: Array<{
    key: string;
    nameKo: string;
    source: 'snapshot' | 'live';
    subtitle: string;
  }> = [];
  const brands: Array<{
    id: string;
    slug: string;
    name: string;
    categoryKey: string | null;
    categoryNameKo: string | null;
    rankKo: number | null;
    source: 'snapshot' | 'live';
  }> = [];
  const seenCatKeys = new Set<string>();
  const seenBrandSlugs = new Set<string>();

  if (snap) {
    for (const cat of snap.categories) {
      const catMatches =
        cat.nameKo.toLowerCase().includes(qLower) ||
        cat.shortLabel.toLowerCase().includes(qLower) ||
        cat.nameEn.toLowerCase().includes(qLower) ||
        cat.key.toLowerCase().includes(qLower);

      if (catMatches && !seenCatKeys.has(cat.key)) {
        seenCatKeys.add(cat.key);
        categories.push({
          key: cat.key,
          nameKo: cat.nameKo,
          source: 'snapshot',
          subtitle: `${cat.shortLabel} · ${cat.crossCountry.verdictBadge}`,
        });
      }

      for (const r of cat.rankingsKo) {
        if (r.name.toLowerCase().includes(qLower) && !seenBrandSlugs.has(r.slug)) {
          seenBrandSlugs.add(r.slug);
          brands.push({
            id: r.id,
            slug: r.slug,
            name: r.name,
            categoryKey: cat.key,
            categoryNameKo: cat.nameKo,
            rankKo: r.rank,
            source: 'snapshot',
          });
        }
      }
    }
  }

  const session = await readSessionKeys();
  const callerKey = req.headers.get('x-genrank-key')?.trim() || session.genRankKey;
  const apiKey = resolveGenRankKey(callerKey);
  let mode: 'snapshot' | 'live' = 'snapshot';
  let warning: string | undefined;

  if (apiKey) {
    try {
      const [liveCats, liveEntities] = await Promise.all([
        genRankFetchJson<{
          categories?: Array<{
            key: string;
            name_ko: string;
            brands: number;
            questions: number;
          }>;
        }>(`/categories?language=ko&q=${encodeURIComponent(rawQ)}&limit=6`, apiKey, {
          ttlMs: 10 * 60 * 1000,
        }),
        genRankFetchJson<{
          entities?: Array<{
            id: string;
            slug: string;
            name: string;
            categories?: Array<{ key: string; name_ko: string }>;
          }>;
        }>(`/entities/search?language=ko&q=${encodeURIComponent(rawQ)}&limit=6`, apiKey, {
          ttlMs: 10 * 60 * 1000,
        }),
      ]);

      mode = 'live';
      for (const c of liveCats.categories ?? []) {
        if (seenCatKeys.has(c.key)) continue;
        seenCatKeys.add(c.key);
        categories.push({
          key: c.key,
          nameKo: c.name_ko,
          source: 'live',
          subtitle: `브랜드 ${c.brands}개 · 질문 ${c.questions}건`,
        });
      }
      for (const e of liveEntities.entities ?? []) {
        if (seenBrandSlugs.has(e.slug)) continue;
        seenBrandSlugs.add(e.slug);
        const primary = e.categories?.[0];
        brands.push({
          id: e.id,
          slug: e.slug,
          name: e.name,
          categoryKey: primary?.key ?? null,
          categoryNameKo: primary?.name_ko ?? null,
          rankKo: null,
          source: 'live',
        });
      }
    } catch (err) {
      if (err instanceof GenRankClientError) {
        if (categories.length === 0 && brands.length === 0) {
          return NextResponse.json(
            { error: err.message, code: err.code },
            { status: err.status === 429 ? 429 : err.status === 401 ? 401 : 502 }
          );
        }
        warning = `실시간 확장 조회 지연(${err.message}). 검증 스냅샷 결과를 우선 표시합니다.`;
      } else {
        warning = '실시간 확장 조회가 지연되어 검증 스냅샷 결과를 우선 표시합니다.';
      }
    }
  }

  return NextResponse.json({
    categories: categories.slice(0, 8),
    brands: brands.slice(0, 10),
    mode,
    warning,
    weekStart: snap?.koLatestCompletedWeek || null,
  });
}
