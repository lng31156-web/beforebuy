import { getQuestionDetailBySlug } from '@/lib/beforebuy-api';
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
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const detail = await getQuestionDetailBySlug(decodeSlugSegment(slug));
  const topEntity = detail?.responses[0]?.entities[0]?.name || '—';

  return renderEditorialOg({
    kicker: detail?.categoryNameKo || '소비자 질문',
    title: detail ? `"${detail.text}"` : 'AI 답변 비교',
    subtitle: '주요 AI 서비스의 실제 추천 답변과 인용 출처를 대조했습니다.',
    leftLabel: '응답 AI 수',
    leftValue: `${detail?.responses.length ?? 0}개`,
    midLabel: '네이버 모바일 검색',
    midValue: detail?.naverMobile !== null && detail?.naverMobile !== undefined ? `${detail.naverMobile.toLocaleString()}` : '—',
    rightLabel: '첫 응답 1순위',
    rightValue: topEntity,
    accent: 'vermilion',
    footerRight: `측정 주 ${detail?.weekStart || '—'}`,
  });
}
