import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { getQuestionDetailBySlug } from '@/lib/beforebuy-api';
import {
  decodeSlugSegment,
  encodeSlugSegment,
  getSiteBaseUrl,
} from '@/lib/beforebuy-types';
import { GenRankLink } from '@/components/beforebuy/GenRankLink';
import { DomainFavicon } from '@/components/DomainFavicon';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getQuestionDetailBySlug(decodeSlugSegment(slug));
  if (!detail) {
    return { title: '질문 답변 상세' };
  }
  const siteUrl = getSiteBaseUrl();
  const url = `${siteUrl}/question/${encodeSlugSegment(detail.slug)}`;
  const description = `"${detail.text}" 질문에 대한 주요 AI 답변 발췌와 인용 도메인. 측정 주 ${detail.weekStart}. 출처: GenRank.com`;
  return {
    title: detail.text,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${detail.text} — AI 답변 및 인용 출처`,
      description,
      url,
    },
  };
}

export default async function QuestionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const detail = await getQuestionDetailBySlug(decodeSlugSegment(slug));
  if (!detail) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
        <Link
          href={`/category/${encodeURIComponent(detail.categoryKey)}`}
          className="inline-flex items-center gap-1 font-medium hover:text-[#18181B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{detail.categoryNameKo}</span>
        </Link>
        <GenRankLink
          kind="question"
          slug={detail.slug}
          lang="ko"
          weekStart={detail.weekStart}
        />
      </div>

      <section className="border-b border-[#18181B] pb-6">
        <p className="text-xs font-semibold text-[#B9381F]">실측 소비자 질문</p>
        <h1 className="mt-2 font-editorial text-2xl font-bold leading-snug text-[#18181B] sm:text-3xl">
          &ldquo;{detail.text}&rdquo;
        </h1>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-xs tabular-nums text-[#57534E]">
          {detail.naverMobile !== null && (
            <span>네이버 모바일 검색량 {detail.naverMobile.toLocaleString()}</span>
          )}
          {detail.naverPc !== null && (
            <span>네이버 PC 검색량 {detail.naverPc.toLocaleString()}</span>
          )}
          {detail.google !== null && (
            <span>구글 검색량 {detail.google.toLocaleString()}</span>
          )}
          {detail.methodologyVersion && (
            <span>측정 기준 v{detail.methodologyVersion}</span>
          )}
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="font-editorial text-xl font-bold text-[#18181B]">
          AI 서비스별 실제 답변 발췌 & 인용 출처
        </h2>
        {detail.responses.length === 0 ? (
          <p className="border border-[#E2DDD4] bg-white p-5 text-sm text-[#57534E]">
            이 질문의 개별 답변 원문은 현재 스냅샷에 포함되지 않았습니다. 오른쪽 위 GenRank 질문 원본 링크에서 전체 답변을 확인할 수 있습니다.
          </p>
        ) : (
          <div className="divide-y divide-[#E2DDD4] border-y border-[#18181B] bg-white">
            {detail.responses.map((r) => (
              <article key={r.modelId} className="space-y-3 p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#18181B]">{r.displayName}</h3>
                  <span className="tabular-nums text-[11px] text-[#57534E]">
                    측정일 {r.measuredAt?.slice(0, 10) || detail.weekStart}
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-[#3F3F46]">{r.excerpt}</p>

                {r.entities.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-[#57534E]">언급 순위:</span>
                    {r.entities.map((e) => (
                      <Link
                        key={e.id}
                        href={`/brand/${encodeSlugSegment(e.slug)}`}
                        className="border border-[#E2DDD4] bg-[#F8F6F1] px-2 py-0.5 font-medium text-[#18181B] hover:border-[#18181B]"
                      >
                        {e.rank}. {e.name}
                      </Link>
                    ))}
                  </div>
                )}

                {r.citations.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <p className="text-[11px] font-semibold text-[#57534E]">인용된 출처</p>
                    <ul className="flex flex-wrap gap-2">
                      {r.citations.map((c) => (
                        <li key={c.url}>
                          <a
                            href={c.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex max-w-[280px] items-center gap-1.5 border border-[#E2DDD4] px-2 py-1 text-[11px] text-[#3F3F46] hover:border-[#18181B] hover:text-[#18181B]"
                          >
                            <DomainFavicon domain={c.domain} size={14} />
                            <span className="truncate">{c.title || c.domain}</span>
                            <ArrowUpRight className="h-3 w-3 shrink-0" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
