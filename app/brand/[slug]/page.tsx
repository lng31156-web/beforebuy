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
import { readSessionKeys } from '@/lib/beforebuy-session';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { genRankKey } = await readSessionKeys();
  const hit = await getBrandDetailBySlug(decodeSlugSegment(slug), genRankKey);
  if (!hit) return { title: '브랜드를 찾을 수 없습니다' };
  const { brand, category } = hit;
  const siteUrl = getSiteBaseUrl();
  const url = `${siteUrl}/brand/${encodeSlugSegment(brand.slug)}`;
  const meta = verdictMeta(brand.verdict);
  const description = `${brand.name} — ${category.nameKo} 한국 ${brand.rankKo ?? '—'}위 (${meta.label}). ${category.weekStartKo} 기준. 출처: GenRank.com`;
  return {
    title: `${brand.name} (${category.shortLabel}) 추천 검증`,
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
  const { genRankKey } = await readSessionKeys();
  const hit = await getBrandDetailBySlug(decodeSlugSegment(slug), genRankKey);
  if (!hit) notFound();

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
      {/* Midnight Editorial Brand Header */}
      <section className="space-y-5 border border-[#2C2A26] bg-[#161513] p-6 text-[#F5EFE6] sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A8A095]">
          <Link
            href={`/category/${encodeURIComponent(category.key)}`}
            className="inline-flex items-center gap-1 font-medium text-[#D6CFC3] hover:text-[#C9A96E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{category.nameKo}</span>
          </Link>
          <GenRankLink
            kind="category"
            slug={category.key}
            lang="ko"
            weekStart={category.weekStartKo}
            dark
          />
        </div>

        <div className="border-t border-dashed border-[#3E3A33] pt-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <span className={`inline-block border px-2 py-0.5 text-xs font-semibold ${meta.toneClass}`}>
                {meta.label}
              </span>
              <h1 className="mt-2.5 font-editorial text-3xl font-bold text-[#F5EFE6] sm:text-4xl">
                {brand.name}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#CFC7BB]">
                {brand.description || meta.description}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <SaveCompareButton
                categoryKey={category.key}
                categoryLabel={category.shortLabel}
                slug={brand.slug}
                name={brand.name}
                rank={brand.rankKo}
                weekStart={category.weekStartKo}
                dark
              />
              {rival && (
                <Link
                  href={`/vs/${encodeURIComponent(category.key)}/${encodeSlugSegment(brand.slug)}/${encodeSlugSegment(rival.slug)}`}
                  className="inline-flex items-center gap-1.5 bg-[#C84B2A] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#AE3E20]"
                >
                  <span>{rival.name}와 견주기</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-dashed border-[#3E3A33] pt-5 text-sm tabular-nums sm:grid-cols-4">
            <div>
              <dt className="text-xs text-[#A8A095]">한국 ({category.weekStartKo})</dt>
              <dd className="mt-1 text-xl font-bold text-[#F5EFE6]">
                {brand.rankKo ? `${brand.rankKo}위` : '권외'}
                {brand.rankKo && brand.totalKo > 0 && (
                  <span className="ml-1 text-xs font-normal text-[#A8A095]">/ {brand.totalKo}</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#A8A095]">북미 상위10</dt>
              <dd className={`mt-1 text-xl font-bold ${brand.matchedInEn ? 'text-[#7BC49B]' : 'text-[#6A6359]'}`}>
                {brand.matchedInEn ? `${brand.matchedInEn.rank}위` : '권외'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#A8A095]">일본 상위10</dt>
              <dd className={`mt-1 text-xl font-bold ${brand.matchedInJa ? 'text-[#7BC49B]' : 'text-[#6A6359]'}`}>
                {brand.matchedInJa ? `${brand.matchedInJa.rank}위` : '권외'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#A8A095]">최근 4주 언급률</dt>
              <dd className="mt-1 text-xl font-bold text-[#C9A96E]">
                {brand.scoreSummary
                  ? `${brand.scoreSummary.inclusionRate4w}%`
                  : matrixRow
                    ? `${matrixRow.totalRatePct}%`
                    : '—'}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {matrixRow && (
        <section className="space-y-3">
          <h2 className="font-editorial text-xl font-bold text-[#1A1917]">
            국내 AI 서비스별 언급 비율
          </h2>
          <div className="divide-y divide-[#E5DEC9] border border-[#DDD5C7] bg-[#FBF8F3]">
            {matrixRow.cells.map((c) => (
              <div
                key={c.modelId}
                className="grid grid-cols-[140px_1fr_72px] items-center gap-3 px-4 py-3 text-xs sm:text-sm"
              >
                <span className="font-medium text-[#1A1917]">{c.displayName}</span>
                <div className="h-2.5 w-full bg-[#EBE4D7]">
                  <div
                    style={{ width: `${Math.min(100, c.ratePct)}%` }}
                    className="h-full bg-[#C84B2A]"
                  />
                </div>
                <span className="text-right tabular-nums font-semibold text-[#1A1917]">
                  {c.trials > 0 ? `${c.ratePct}%` : '—'}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="font-editorial text-xl font-bold text-[#1A1917]">
          실가격·구매처 바로 확인
        </h2>
        <div className="flex flex-wrap gap-2">
          {priceLinks.map((lk) => (
            <a
              key={lk.label}
              href={lk.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 border border-[#C4B9A7] bg-[#FBF8F3] px-3.5 py-2 text-xs font-medium text-[#1A1917] hover:border-[#1A1917]"
            >
              <span>{lk.label}</span>
              <ExternalLink className="h-3 w-3 text-[#716B62]" aria-hidden="true" />
            </a>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-editorial text-xl font-bold text-[#1A1917]">자주 참고된 출처</h2>
        {brand.sources.length === 0 ? (
          <p className="border border-[#DDD5C7] bg-[#FBF8F3] p-4 text-xs text-[#716B62]">
            개별 출처 기록이 없습니다.{' '}
            <Link
              href={`/category/${encodeURIComponent(category.key)}`}
              className="font-semibold text-[#C84B2A] underline underline-offset-4"
            >
              {category.nameKo} 전체 출처 비중
            </Link>
            에서 확인해 보세요.
          </p>
        ) : (
          <ul className="divide-y divide-[#E5DEC9] border border-[#DDD5C7] bg-[#FBF8F3]">
            {brand.sources.map((s) => (
              <li key={s.domain} className="flex items-center justify-between gap-2 px-4 py-3 text-xs">
                <span className="inline-flex min-w-0 items-center gap-2">
                  <DomainFavicon domain={s.domain} size={16} />
                  <span className="truncate font-semibold text-[#1A1917]">{s.domain}</span>
                  <span className="shrink-0 text-[#716B62]">{s.typeLabelKo}</span>
                </span>
                <span className="shrink-0 tabular-nums text-[#44403C]">답변 {s.answers}건</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {brand.site && (
        <details className="group border border-[#DDD5C7] bg-[#FBF8F3]">
          <summary className="flex cursor-pointer items-center justify-between gap-3 px-5 py-4 text-sm font-bold text-[#1A1917] hover:bg-[#F5EFE6]">
            <span>브랜드 공식 홈페이지의 AI 개방도 보기</span>
            <span className="text-xs font-normal text-[#716B62]">{brand.site.host}</span>
          </summary>
          <div className="space-y-3 border-t border-dashed border-[#C4B9A7] p-5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <a
                href={`https://${brand.site.host}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#1A1917] hover:underline"
              >
                <span>{brand.site.host}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
              <span className="tabular-nums text-[#716B62]">
                공식 몰 직접 인용 {brand.site.citedAnswers}건
              </span>
            </div>
            <div className="flex flex-wrap gap-2 text-[11px]">
              <span className="border border-[#DDD5C7] bg-white px-2.5 py-1">
                검색 허용 정책: {brand.site.robotsFound === null ? '미확인' : brand.site.robotsFound ? '공개됨' : '없음'}
              </span>
              <span className="border border-[#DDD5C7] bg-white px-2.5 py-1">
                사이트 지도: {brand.site.hasSitemap === null ? '미확인' : brand.site.hasSitemap ? '있음' : '없음'}
              </span>
              <span className="border border-[#DDD5C7] bg-white px-2.5 py-1">
                AI 안내 파일: {brand.site.hasLlmsTxt === null ? '미확인' : brand.site.hasLlmsTxt ? '있음' : '없음'}
              </span>
            </div>
            {crawlerEntries.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {crawlerEntries.slice(0, 8).map(([bot, status]) => (
                  <span
                    key={bot}
                    className={`border px-2 py-0.5 text-[11px] ${
                      status === 'open'
                        ? 'border-[#1F5E3B]/30 bg-[#EEF6F1] text-[#1F5E3B]'
                        : status === 'closed'
                          ? 'border-[#C84B2A]/30 bg-[#FBF0EC] text-[#9C371D]'
                          : 'border-[#DDD5C7] bg-white text-[#716B62]'
                    }`}
                  >
                    {bot}: {status === 'open' ? '허용' : status === 'closed' ? '차단' : status}
                  </span>
                ))}
              </div>
            )}
          </div>
        </details>
      )}

      {brand.topQuestions.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-editorial text-xl font-bold text-[#1A1917]">
            이 이름이 자주 등장한 질문
          </h2>
          <ul className="divide-y divide-[#E5DEC9] border border-[#DDD5C7] bg-[#FBF8F3]">
            {brand.topQuestions.map((q) => (
              <li
                key={q.slug}
                className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <Link
                  href={`/question/${encodeSlugSegment(q.slug)}`}
                  className="text-sm font-medium text-[#1A1917] hover:text-[#C84B2A] hover:underline underline-offset-4"
                >
                  {q.text}
                </Link>
                <div className="flex shrink-0 items-center gap-3 text-xs tabular-nums">
                  <span className="text-[#716B62]">언급 {q.inclusionRate4w}%</span>
                  <GenRankLink kind="question" slug={q.slug} lang="ko" label="원문" compact />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
