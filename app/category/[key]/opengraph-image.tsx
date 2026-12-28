import { getCategoryFactCheck } from '@/lib/beforebuy-api';
import {
  OG_CONTENT_TYPE,
  OG_SIZE,
  renderEditorialOg,
} from '@/lib/beforebuy-og';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  const cat = await getCategoryFactCheck(decodeURIComponent(key));
  const isConsensus =
    cat &&
    cat.crossCountry.consensusBrands.some((b) => b.verdict === 'global-consensus');

  return renderEditorialOg({
    kicker: cat?.shortLabel || '품목 검증',
    title: cat?.crossCountry.divergenceHeadline || '한·미·일 AI 추천 교차 검증',
    subtitle: `상업·포털 인용 ${cat?.citationBias.commercialBiasPct ?? 0}% · 언론·공식 인용 ${cat?.citationBias.editorialPublicPct ?? 0}% (${cat?.citationBias.verdictLabel || ''})`,
    leftLabel: '한국 1위',
    leftValue: cat?.rankingsKo[0]?.name || '—',
    midLabel: '북미 1위',
    midValue: cat?.rankingsEn[0]?.name || '—',
    rightLabel: '일본 1위',
    rightValue: cat?.rankingsJa[0]?.name || '—',
    accent: isConsensus ? 'forest' : 'vermilion',
    footerRight: `측정 주 ${cat?.weekStartKo || '—'}`,
  });
}
