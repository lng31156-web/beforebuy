import { loadBeforeBuySnapshot } from '@/lib/beforebuy-api';
import {
  OG_CONTENT_TYPE,
  OG_SIZE,
  renderEditorialOg,
} from '@/lib/beforebuy-og';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = '결제 전야 (BeforeBuy) — 한·미·일 AI 추천 교차 검증';

export default async function Image() {
  const snap = loadBeforeBuySnapshot();
  const lead =
    snap?.categories.find(
      (c) =>
        c.crossCountry.overlapRateKoEn === 0 &&
        c.crossCountry.overlapRateKoJa === 0
    ) ?? snap?.categories[0];

  const zeroCount =
    snap?.categories.filter(
      (c) =>
        c.crossCountry.overlapRateKoEn === 0 &&
        c.crossCountry.overlapRateKoJa === 0
    ).length ?? 0;

  return renderEditorialOg({
    kicker: `한국 주간 ${snap?.koLatestCompletedWeek || '최신'}`,
    title: '한국 AI 추천 1위, 해외에서도 1위일까?',
    subtitle: `대표 ${snap?.categories.length ?? 7}개 품목 중 ${zeroCount}개 품목은 한·미·일 상위 10위 겹침률 0%였습니다.`,
    leftLabel: lead ? `${lead.shortLabel} 한국 1위` : '한국 AI 1위',
    leftValue: lead?.rankingsKo[0]?.name || '데이터 확인',
    midLabel: '북미 1위',
    midValue: lead?.rankingsEn[0]?.name || '—',
    rightLabel: '일본 1위',
    rightValue: lead?.rankingsJa[0]?.name || '—',
    accent: 'vermilion',
    footerRight: `측정 주 ${snap?.koLatestCompletedWeek || '—'} · v${snap?.methodologyVersion || ''}`,
  });
}
