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
import { readSessionKeys } from '@/lib/beforebuy-session';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { genRankKey } = await readSessionKeys();
  const detail = await getQuestionDetailBySlug(decodeSlugSegment(slug), genRankKey);
  if (!detail) return { title: '질문 답변 상세' };
  const siteUrl = getSiteBaseUrl();
  const url = `${siteUrl}/question/${encodeSlugSegment(detail.slug)}`;
  const description = `"${detail.text}" 질문에 대한 주요 AI 답변 발췌와 인용 출처. ${detail.weekStart} 기준. 출처: GenRank.com`;
  return {
    title: detail.text,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${detail.text} — AI 답변 및 출처`,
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
  const { genRankKey } = await readSessionKeys();
  const detail = await getQuestionDetailBySlug(decodeSlugSegment(slug), genRankKey);
  if (!detail) notFound();

  return (
    <div className="space-y-9">
      <section className="space-y-4 border border-[#2C2A26] bg-[#161513] p-6 text-[#F5EFE6] sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A8A095]">
          <Link
            href={`/category/${encodeURIComponent(detail.categoryKey)}`}
            className="inline-flex items-center gap-1 font-medium text-[#D6CFC3] hover:text-[#C9A96E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{detail.categoryNameKo}</span>
          </Link>
          <GenRankLink
            kind="question"
            slug={detail.slug}
            lang="ko"
            weekStart={detail.weekStart}
            dark
          />
        </div>

        <div className="border-t border-dashed border-[#3E3A33] pt-5">
          <p className="text-xs font-semibold tracking-[0.1em] text-[#C9A96E]">
            실제 소비자 질문
          </p>
          <h1 className="mt-2 font-editorial text-2xl font-bold leading-snug text-[#F5EFE6] sm:text-3xl">
            &ldquo;{detail.text}&rdquo;
          </h1>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-xs tabular-nums text-[#C8C0B4]">
            {detail.naverMobile !== null && (
              <span>네이버 모바일 검색량 {detail.naverMobile.toLocaleString()}</span>
            )}
            {detail.naverPc !== null && (
              <span>네이버 PC 검색량 {detail.naverPc.toLocaleString()}</span>
            )}
            {detail.google !== null && (
              <span>구글 검색량 {detail.google.toLocaleString()}</span>
            )}
            {detail.methodologyVersion && <span>기준 v{detail.methodologyVersion}</span>}
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="font-editorial text-xl font-bold text-[#1A1917]">
          AI 서비스별 실제 답변 발췌와 참고한 출처
        </h2>
        {detail.responses.length === 0 ? (
          <p className="border border-[#DDD5C7] bg-[#FBF8F3] p-5 text-sm text-[#716B62]">
            개별 답변 원문은 오른쪽 위 GenRank 질문 원문 링크에서 확인하실 수 있습니다.
          </p>
        ) : (
          <div className="divide-y divide-[#DDD5C7] border border-[#DDD5C7] bg-[#FBF8F3]">
            {detail.responses.map((r) => (
              <article key={r.modelId} className="space-y-3.5 p-5 sm:p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-editorial text-base font-bold text-[#1A1917]">
                    {r.displayName}
                  </h3>
                  <span className="tabular-nums text-[11px] text-[#716B62]">
                    {r.measuredAt?.slice(0, 10) || detail.weekStart} 측정
                  </span>
                </div>

                <p className="text-sm leading-[1.75] text-[#44403C]">{r.excerpt}</p>

                {r.entities.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-[#716B62]">추천 순서:</span>
                    {r.entities.map((e) => (
                      <Link
                        key={e.id}
                        href={`/brand/${encodeSlugSegment(e.slug)}`}
                        className="border border-[#DDD5C7] bg-white px-2.5 py-0.5 font-medium text-[#1A1917] hover:border-[#C84B2A]"
                      >
                        {e.rank}. {e.name}
                      </Link>
                    ))}
                  </div>
                )}

                {r.citations.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <p className="text-[11px] font-semibold text-[#716B62]">참고한 출처</p>
                    <ul className="flex flex-wrap gap-2">
                      {r.citations.map((c) => (
                        <li key={c.url}>
                          <a
                            href={c.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex max-w-[290px] items-center gap-1.5 border border-[#DDD5C7] bg-white px-2.5 py-1 text-[11px] text-[#44403C] hover:border-[#1A1917] hover:text-[#1A1917]"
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
