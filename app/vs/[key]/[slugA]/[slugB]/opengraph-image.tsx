import {
  getCategoryFactCheck,
  matchRankItemAcrossCountries,
} from '@/lib/beforebuy-api';
import {
  OG_CONTENT_TYPE,
  OG_SIZE,
  renderEditorialOg,
} from '@/lib/beforebuy-og';
import { decodeSlugSegment } from '@/lib/beforebuy-types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({
  params,
}: {
  params: Promise<{ key: string; slugA: string; slugB: string }>;
}) {
  const { key, slugA, slugB } = await params;
  const cat = await getCategoryFactCheck(decodeSlugSegment(key));
  const itemA = cat?.rankingsKo.find((r) => r.slug === decodeSlugSegment(slugA));
  const itemB = cat?.rankingsKo.find((r) => r.slug === decodeSlugSegment(slugB));

  const enA = cat && itemA ? matchRankItemAcrossCountries(itemA.name, cat.rankingsEn.slice(0, 10)) : null;
  const jaA = cat && itemA ? matchRankItemAcrossCountries(itemA.name, cat.rankingsJa.slice(0, 10)) : null;
  const enB = cat && itemB ? matchRankItemAcrossCountries(itemB.name, cat.rankingsEn.slice(0, 10)) : null;
  const jaB = cat && itemB ? matchRankItemAcrossCountries(itemB.name, cat.rankingsJa.slice(0, 10)) : null;

  return renderEditorialOg({
    kicker: `${cat?.shortLabel || ''} · 1:1 대조`,
    title: itemA && itemB ? `${itemA.name} vs ${itemB.name}` : '두 제품 비교',
    subtitle: '한국 AI 순위와 북미·일본 상위 10위 등재 여부를 한 장에 대조했습니다.',
    leftLabel: itemA?.name || '제품 A',
    leftValue: itemA ? `한국 ${itemA.rank}위 · 미 ${enA ? `${enA.rank}위` : '외'} · 일 ${jaA ? `${jaA.rank}위` : '외'}` : '—',
    rightLabel: itemB?.name || '제품 B',
    rightValue: itemB ? `한국 ${itemB.rank}위 · 미 ${enB ? `${enB.rank}위` : '외'} · 일 ${jaB ? `${jaB.rank}위` : '외'}` : '—',
    accent: 'vermilion',
    footerRight: `측정 주 ${cat?.weekStartKo || '—'}`,
  });
}
