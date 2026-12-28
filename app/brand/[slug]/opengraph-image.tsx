import { getBrandDetailBySlug } from '@/lib/beforebuy-api';
import {
  OG_CONTENT_TYPE,
  OG_SIZE,
  renderEditorialOg,
} from '@/lib/beforebuy-og';
import { decodeSlugSegment, verdictMeta } from '@/lib/beforebuy-types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const hit = await getBrandDetailBySlug(decodeSlugSegment(slug));
  const brand = hit?.brand;
  const cat = hit?.category;
  const meta = brand ? verdictMeta(brand.verdict) : null;

  return renderEditorialOg({
    kicker: cat?.shortLabel || '브랜드 검증',
    title: brand?.name || '브랜드 팩트체크',
    subtitle: meta?.label || '한·미·일 AI 추천 교차 검증',
    leftLabel: '한국 AI 순위',
    leftValue: brand?.rankKo ? `${brand.rankKo}위` : '권외',
    midLabel: '북미 상위 10위',
    midValue: brand?.matchedInEn ? `${brand.matchedInEn.rank}위` : '권외',
    rightLabel: '일본 상위 10위',
    rightValue: brand?.matchedInJa ? `${brand.matchedInJa.rank}위` : '권외',
    accent: brand?.verdict === 'global-consensus' ? 'forest' : 'vermilion',
    footerRight: `측정 주 ${cat?.weekStartKo || '—'}`,
  });
}
