import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import { getBrandDetailBySlug } from '@/lib/beforebuy-api';
import {
  buildPriceCheckLinks,
  decodeSlugSegment,
  encodeSlugSegment,
  getSiteBaseUrl,
  verdictMeta,
} from '@/lib/beforebuy-types';
import { GenRankLink } from '@/components/beforebuy/GenRankLink';
import { SaveCompareButton } from '@/components/beforebuy/CategoryActionButtons';
import { DomainFavicon } from '@/components/DomainFavicon';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const hit = await getBrandDetailBySlug(decodeSlugSegment(slug));
  if (!hit) {
    return { title: '브랜드를 찾을 수 없습니다' };
  }
  const { brand, category } = hit;
  const siteUrl = getSiteBaseUrl();
  const url = `${siteUrl}/brand/${encodeSlugSegment(brand.slug)}`;
  const meta = verdictMeta(brand.verdict);
  const description = `${brand.name} — ${category.nameKo} 한국 ${brand.rankKo ?? '—'}위 (${meta.label}). 측정 주 ${category.weekStartKo}. 출처: GenRank.com`;
  return {
    title: `${brand.name} (${category.shortLabel}) AI 추천 검증`,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${brand.name} — ${meta.label}`,
      description,
      url,
    },
  };
}

export default async function BrandDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const hit = await getBrandDetailBySlug(decodeSlugSegment(slug));
  if (!hit) {
    notFound();
  }

  const { brand, category } = hit;
  const meta = verdictMeta(brand.verdict);
  const matrixRow = category.matrixRows.find(
    (r) => r.slug === brand.slug || r.id === brand.id
  );
  const rival = category.rankingsKo.find((r) => r.slug !== brand.slug) ?? null;
  const priceLinks = buildPriceCheckLinks(brand.name, brand.matchedInEn?.name);
  const crawlerEntries = Object.entries(brand.site?.crawlers ?? {});

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
        <Link
          href={`/category/${encodeURIComponent(category.key)}`}
          className="inline-flex items-center gap-1 font-medium hover:text-[#18181B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{category.nameKo}</span>
        </Link>
        <GenRankLink
          kind="category"
          slug={category.key}
          lang="ko"
          weekStart={category.weekStartKo}
        />
      </div>

      {/* Header */}
      <section className="border-b border-[#18181B] pb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <span className={`inline-block border px-2 py-0.5 text-xs font-semibold ${meta.toneClass}`}>
              {meta.label}
            </span>
            <h1 className="mt-2 font-editorial text-3xl font-bold text-[#18181B] sm:text-4xl">
              {brand.name}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#3F3F46]">
              {brand.description || meta.description}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <SaveCompareButton
              categoryKey={category.key}
              categoryLabel={category.shortLabel}
              slug={brand.slug}
              name={brand.name}
              rank={brand.rankKo}
              weekStart={category.weekStartKo}
            />
            {rival && (
              <Link
                href={`/vs/${encodeURIComponent(category.key)}/${encodeSlugSegment(brand.slug)}/${encodeSlugSegment(rival.slug)}`}
                className="inline-flex items-center gap-1.5 bg-[#18181B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#B9381F]"
              >
                <span>{rival.name}와 견주기</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>

        {/* Country ranks bar */}
        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-[#E2DDD4] pt-4 text-sm tabular-nums sm:grid-cols-4">
          <div>
            <dt className="text-xs text-[#57534E]">한국 순위 ({category.weekStartKo})</dt>
            <dd className="mt-1 text-xl font-bold text-[#18181B]">
              {brand.rankKo ? `${brand.rankKo}위` : '권외'}
              {brand.rankKo && brand.totalKo > 0 && (
                <span className="ml-1 text-xs font-normal text-[#57534E]">/ {brand.totalKo}</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#57534E]">북미 상위10 ({category.weekStartEn})</dt>
            <dd className={`mt-1 text-xl font-bold ${brand.matchedInEn ? 'text-[#166534]' : 'text-[#A8A29E]'}`}>
              {brand.matchedInEn ? `${brand.matchedInEn.rank}위` : '권외'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#57534E]">일본 상위10 ({category.weekStartJa})</dt>
            <dd className={`mt-1 text-xl font-bold ${brand.matchedInJa ? 'text-[#166534]' : 'text-[#A8A29E]'}`}>
              {brand.matchedInJa ? `${brand.matchedInJa.rank}위` : '권외'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#57534E]">4주 언급률</dt>
            <dd className="mt-1 text-xl font-bold text-[#18181B]">
              {brand.scoreSummary
                ? `${brand.scoreSummary.inclusionRate4w}%`
                : matrixRow
                  ? `${matrixRow.totalRatePct}%`
                  : '—'}
            </dd>
          </div>
        </dl>
      </section>

      {/* AI surface breakdown */}
      {matrixRow && (
        <section className="space-y-3">
          <h2 className="font-editorial text-xl font-bold text-[#18181B]">
            국내 AI 서비스별 언급 비율
          </h2>
          <div className="divide-y divide-[#E2DDD4] border-y border-[#E2DDD4] bg-white">
            {matrixRow.cells.map((c) => (
              <div key={c.modelId} className="grid grid-cols-[140px_1fr_72px] items-center gap-3 px-4 py-2.5 text-xs sm:text-sm">
                <span className="font-medium text-[#18181B]">{c.displayName}</span>
                <div className="h-2.5 w-full bg-[#F1EDE5]">
                  <div
                    style={{ width: `${Math.min(100, c.ratePct)}%` }}
                    className="h-full bg-[#18181B]"
                  />
                </div>
                <span className="text-right tabular-nums font-semibold text-[#18181B]">
                  {c.trials > 0 ? `${c.ratePct}%` : '—'}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Price check */}
      <section className="space-y-3">
        <h2 className="font-editorial text-xl font-bold text-[#18181B]">
          실가격·구매처 바로 확인
        </h2>
        <div className="flex flex-wrap gap-2">
          {priceLinks.map((lk) => (
            <a
              key={lk.label}
              href={lk.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 border border-[#C8C0B4] bg-white px-3 py-2 text-xs font-medium text-[#18181B] hover:border-[#18181B]"
            >
              <span>{lk.label}</span>
              <ExternalLink className="h-3 w-3 text-[#57534E]" aria-hidden="true" />
            </a>
          ))}
        </div>
      </section>

      {/* Sources + Website Transparency */}
      <div className="grid gap-8 md:grid-cols-2">
        <section className="space-y-3">
          <h2 className="font-editorial text-xl font-bold text-[#18181B]">
            자주 인용된 출처
          </h2>
          {brand.sources.length === 0 ? (
            <p className="border border-[#E2DDD4] bg-white p-4 text-xs text-[#57534E]">
              개별 브랜드 인용 출처 상세가 없습니다.{' '}
              <Link
                href={`/category/${encodeURIComponent(category.key)}`}
                className="font-semibold text-[#B9381F] underline underline-offset-2"
              >
                {category.nameKo} 전체 출처 비중
              </Link>
              에서 확인하세요.
            </p>
          ) : (
            <ul className="divide-y divide-[#E2DDD4] border-y border-[#E2DDD4] bg-white">
              {brand.sources.map((s) => (
                <li key={s.domain} className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs">
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <DomainFavicon domain={s.domain} size={16} />
                    <span className="truncate font-semibold text-[#18181B]">{s.domain}</span>
                    <span className="shrink-0 text-[#57534E]">{s.typeLabelKo}</span>
                  </span>
                  <span className="shrink-0 tabular-nums text-[#3F3F46]">
                    답변 {s.answers}건
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="font-editorial text-xl font-bold text-[#18181B]">
            공식 웹사이트 AI 공개 여부
          </h2>
          {brand.site ? (
            <div className="space-y-3 border border-[#E2DDD4] bg-white p-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <a
                  href={`https://${brand.site.host}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#18181B] hover:underline"
                >
                  <span>{brand.site.host}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                <span className="tabular-nums text-[#57534E]">
                  자사 직접 인용 {brand.site.citedAnswers}건
                </span>
              </div>
              <div className="flex flex-wrap gap-2 text-[11px]">
                <span className="border border-[#E2DDD4] bg-[#F8F6F1] px-2 py-0.5">
                  robots.txt: {brand.site.robotsFound === null ? '미확인' : brand.site.robotsFound ? '있음' : '없음'}
                </span>
                <span className="border border-[#E2DDD4] bg-[#F8F6F1] px-2 py-0.5">
                  sitemap: {brand.site.hasSitemap === null ? '미확인' : brand.site.hasSitemap ? '있음' : '없음'}
                </span>
                <span className="border border-[#E2DDD4] bg-[#F8F6F1] px-2 py-0.5">
                  llms.txt: {brand.site.hasLlmsTxt === null ? '미확인' : brand.site.hasLlmsTxt ? '있음' : '없음'}
                </span>
              </div>
              {crawlerEntries.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {crawlerEntries.slice(0, 8).map(([bot, status]) => (
                    <span
                      key={bot}
                      className={`border px-2 py-0.5 text-[11px] ${
                        status === 'open'
                          ? 'border-[#166534]/30 bg-[#F0FDF4] text-[#166534]'
                          : status === 'closed'
                            ? 'border-[#B9381F]/30 bg-[#FEF2EE] text-[#9A2E19]'
                            : 'border-[#E2DDD4] bg-[#F8F6F1] text-[#57534E]'
                      }`}
                    >
                      {bot}: {status}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="border border-[#E2DDD4] bg-white p-4 text-xs text-[#57534E]">
              GenRank 인덱스에 등록된 공식 웹사이트 메타데이터가 없습니다.
            </p>
          )}
        </section>
      </div>

      {/* Top questions mentioning this brand */}
      {brand.topQuestions.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-editorial text-xl font-bold text-[#18181B]">
            이 브랜드가 주로 언급된 질문
          </h2>
          <ul className="divide-y divide-[#E2DDD4] border-y border-[#E2DDD4] bg-white">
            {brand.topQuestions.map((q) => (
              <li key={q.slug} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <Link
                  href={`/question/${encodeSlugSegment(q.slug)}`}
                  className="text-sm font-medium text-[#18181B] hover:text-[#B9381F] hover:underline underline-offset-2"
                >
                  {q.text}
                </Link>
                <div className="flex shrink-0 items-center gap-3 text-xs tabular-nums">
                  <span className="text-[#57534E]">언급 {q.inclusionRate4w}%</span>
                  <GenRankLink kind="question" slug={q.slug} lang="ko" label="원본" compact />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
