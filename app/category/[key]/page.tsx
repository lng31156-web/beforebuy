import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown } from 'lucide-react';
import { getCategoryFactCheck } from '@/lib/beforebuy-api';
import {
  encodeSlugSegment,
  getSiteBaseUrl,
  verdictMeta,
} from '@/lib/beforebuy-types';
import { GenRankLink } from '@/components/beforebuy/GenRankLink';
import { SaveCompareButton } from '@/components/beforebuy/CategoryActionButtons';
import { CategoryRecommendBox } from '@/components/beforebuy/CategoryRecommendBox';
import { DECISION_PRESETS, WEIGHT_META } from '@/lib/beforebuy-decision';
import { DomainFavicon } from '@/components/DomainFavicon';
import { readSessionKeys } from '@/lib/beforebuy-session';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ key: string }>;
}): Promise<Metadata> {
  const { key } = await params;
  const { genRankKey } = await readSessionKeys();
  const cat = await getCategoryFactCheck(decodeURIComponent(key), genRankKey);
  if (!cat) return { title: '품목을 찾을 수 없습니다' };
  const siteUrl = getSiteBaseUrl();
  const url = `${siteUrl}/category/${encodeURIComponent(cat.key)}`;
  const description = `${cat.crossCountry.divergenceHeadline}. 상업·포털 인용 ${cat.citationBias.commercialBiasPct}%, 언론·공식 인용 ${cat.citationBias.editorialPublicPct}%. ${cat.weekStartKo} 기준. 출처: GenRank.com`;
  return {
    title: `${cat.nameKo} 한·미·일 AI 추천 대조`,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${cat.nameKo} — 한·미·일 AI 추천 교차 검증`,
      description,
      url,
    },
  };
}

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  const decodedKey = decodeURIComponent(key);
  const { genRankKey } = await readSessionKeys();
  const cat = await getCategoryFactCheck(decodedKey, genRankKey);
  if (!cat) notFound();

  const topA = cat.rankingsKo[0];
  const topB = cat.rankingsKo[1];
  const totalBiasBar = Math.max(
    1,
    cat.citationBias.commercialBiasPct +
      cat.citationBias.editorialPublicPct +
      cat.citationBias.otherPct
  );

  return (
    <div className="space-y-10">
      {/* Midnight Editorial Header */}
      <section className="space-y-5 border border-[#2C2A26] bg-[#161513] p-6 text-[#F5EFE6] sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A8A095]">
          <Link
            href="/"
            className="inline-flex items-center gap-1 font-medium text-[#D6CFC3] hover:text-[#C9A96E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>홈으로</span>
          </Link>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <GenRankLink kind="category" slug={cat.key} lang="ko" weekStart={cat.weekStartKo} dark />
            <GenRankLink kind="category" slug={cat.key} lang="en" label="북미 원문" compact dark />
            <GenRankLink kind="category" slug={cat.key} lang="ja" label="일본 원문" compact dark />
          </div>
        </div>

        <div className="border-t border-dashed border-[#3E3A33] pt-5">
          <p className="text-xs font-semibold text-[#C9A96E]">{cat.personaMoment}</p>
          <h1 className="mt-2 font-editorial text-3xl font-bold leading-tight text-[#F5EFE6] sm:text-4xl">
            {cat.nameKo}
          </h1>
          <p className="mt-3 text-base font-medium text-[#E87A5D]">
            {cat.crossCountry.divergenceHeadline}
          </p>
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#CFC7BB]">
            {cat.crossCountry.divergenceSummary}
          </p>

          {topA && topB && (
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link
                href={`/vs/${encodeURIComponent(cat.key)}/${encodeSlugSegment(topA.slug)}/${encodeSlugSegment(topB.slug)}`}
                className="inline-flex items-center gap-1.5 bg-[#C84B2A] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#AE3E20]"
              >
                <span>
                  1위 {topA.name} vs 2위 {topB.name} 바로 판정받기
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <span className="tabular-nums text-xs text-[#A8A095]">
                총 {cat.totalBrandsKo}개 브랜드 측정 · 기준 v{cat.methodologyVersion}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Iterative Custom-Request Recommendation Box */}
      <CategoryRecommendBox
        categoryKey={cat.key}
        categoryLabel={cat.shortLabel}
        categoryNameKo={cat.nameKo}
        presets={DECISION_PRESETS}
        weightMeta={WEIGHT_META}
      />

      {/* 3-Country Top 10: Desktop table & Mobile vertical cards */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#1A1917] pb-3">
          <h2 className="font-editorial text-2xl font-bold text-[#1A1917]">
            한·미·일 AI 추천 상위 10위
          </h2>
          <span className="tabular-nums text-xs text-[#716B62]">
            한·미 겹침 {cat.crossCountry.overlapRateKoEn}% · 한·일 겹침 {cat.crossCountry.overlapRateKoJa}%
          </span>
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto border border-[#DDD5C7] bg-[#FBF8F3] md:block">
          <table className="w-full min-w-[740px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#DDD5C7] bg-[#EBE4D7] text-xs font-semibold text-[#44403C]">
                <th className="w-12 px-3 py-3 text-center">순위</th>
                <th className="px-4 py-3">한국 (주간 {cat.weekStartKo})</th>
                <th className="px-4 py-3">교차 판정</th>
                <th className="px-4 py-3">북미 (월간 {cat.weekStartEn})</th>
                <th className="px-4 py-3">일본 (월간 {cat.weekStartJa})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {Array.from({ length: 10 }).map((_, idx) => {
                const ko = cat.rankingsKo[idx];
                const en = cat.rankingsEn[idx];
                const ja = cat.rankingsJa[idx];
                if (!ko && !en && !ja) return null;
                const cMatch = ko
                  ? cat.crossCountry.consensusBrands.find((b) => b.ko?.slug === ko.slug)
                  : null;
                const meta = verdictMeta(cMatch?.verdict ?? 'korea-only');
                return (
                  <tr key={idx} className="hover:bg-[#F5EFE6]">
                    <td className="px-3 py-3 text-center tabular-nums text-xs font-semibold text-[#716B62]">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-3">
                      {ko ? (
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <Link
                              href={`/brand/${encodeSlugSegment(ko.slug)}`}
                              className="font-semibold text-[#1A1917] hover:text-[#C84B2A] hover:underline underline-offset-4"
                            >
                              {ko.name}
                            </Link>
                            {ko.rankDelta !== null && ko.rankDelta !== 0 && (
                              <span
                                className={`ml-2 tabular-nums text-[11px] font-semibold ${
                                  ko.rankDelta > 0 ? 'text-[#1F5E3B]' : 'text-[#C84B2A]'
                                }`}
                              >
                                {ko.rankDelta > 0 ? `▲${ko.rankDelta}` : `▼${Math.abs(ko.rankDelta)}`}
                              </span>
                            )}
                          </div>
                          <SaveCompareButton
                            categoryKey={cat.key}
                            categoryLabel={cat.shortLabel}
                            slug={ko.slug}
                            name={ko.name}
                            rank={ko.rank}
                            weekStart={cat.weekStartKo}
                            compact
                          />
                        </div>
                      ) : (
                        <span className="text-[#A8A095]">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {ko ? (
                        <span className={`inline-block border px-1.5 py-0.5 text-[11px] font-medium ${meta.toneClass}`}>
                          {meta.short}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#44403C]">{en?.name || '—'}</td>
                    <td className="px-4 py-3 text-[#44403C]">{ja?.name || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Vertical Cards (zero horizontal scroll) */}
        <div className="divide-y divide-[#DDD5C7] border border-[#DDD5C7] bg-[#FBF8F3] md:hidden">
          {Array.from({ length: 10 }).map((_, idx) => {
            const ko = cat.rankingsKo[idx];
            const en = cat.rankingsEn[idx];
            const ja = cat.rankingsJa[idx];
            if (!ko && !en && !ja) return null;
            const cMatch = ko
              ? cat.crossCountry.consensusBrands.find((b) => b.ko?.slug === ko.slug)
              : null;
            const meta = verdictMeta(cMatch?.verdict ?? 'korea-only');
            return (
              <div key={idx} className="space-y-2 p-4 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="mr-2 tabular-nums font-bold text-[#716B62]">
                      {idx + 1}위
                    </span>
                    {ko ? (
                      <Link
                        href={`/brand/${encodeSlugSegment(ko.slug)}`}
                        className="text-sm font-bold text-[#1A1917]"
                      >
                        {ko.name}
                      </Link>
                    ) : (
                      <span className="text-[#A8A095]">—</span>
                    )}
                  </div>
                  {ko && (
                    <span className={`shrink-0 border px-1.5 py-0.5 text-[10px] font-medium ${meta.toneClass}`}>
                      {meta.short}
                    </span>
                  )}
                </div>
                <dl className="grid grid-cols-2 gap-2 border-t border-dashed border-[#E5DEC9] pt-2 text-[11px]">
                  <div className="min-w-0">
                    <dt className="text-[#716B62]">북미 {idx + 1}위</dt>
                    <dd className="mt-0.5 truncate text-[#44403C]">{en?.name || '—'}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-[#716B62]">일본 {idx + 1}위</dt>
                    <dd className="mt-0.5 truncate text-[#44403C]">{ja?.name || '—'}</dd>
                  </div>
                </dl>
              </div>
            );
          })}
        </div>
      </section>

      {/* Citation Bias Breakdown + Top 5 Domains */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-editorial text-2xl font-bold text-[#1A1917]">
              한국 AI가 참고한 출처 비중
            </h2>
            <p className="mt-1 text-xs text-[#716B62]">
              {cat.citationBias.verdictNote} ({cat.citationBias.weekStart || cat.weekStartKo} 기준, 응답 {cat.citationBias.totalAnswers}건)
            </p>
          </div>
          <span className="border border-[#1A1917] bg-[#FBF8F3] px-2.5 py-1 text-xs font-semibold text-[#1A1917]">
            {cat.citationBias.verdictLabel}
          </span>
        </div>

        <div className="space-y-3 border border-[#DDD5C7] bg-[#FBF8F3] p-5 sm:p-6">
          <div className="flex h-5 w-full overflow-hidden border border-[#C4B9A7]">
            <div
              style={{ width: `${(cat.citationBias.commercialBiasPct / totalBiasBar) * 100}%` }}
              className="bg-[#C84B2A]"
            />
            <div
              style={{ width: `${(cat.citationBias.editorialPublicPct / totalBiasBar) * 100}%` }}
              className="bg-[#1F5E3B]"
            />
            <div
              style={{ width: `${(cat.citationBias.otherPct / totalBiasBar) * 100}%` }}
              className="bg-[#BDB3A2]"
            />
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-xs tabular-nums text-[#44403C]">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-[#C84B2A]" aria-hidden="true" />
              쇼핑·포털·커뮤니티 <strong className="font-semibold text-[#1A1917]">{cat.citationBias.commercialBiasPct}%</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-[#1F5E3B]" aria-hidden="true" />
              언론·백과·공공기관 <strong className="font-semibold text-[#1A1917]">{cat.citationBias.editorialPublicPct}%</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-[#BDB3A2]" aria-hidden="true" />
              기타 웹·SNS <strong className="font-semibold text-[#1A1917]">{cat.citationBias.otherPct}%</strong>
            </span>
          </div>
        </div>

        {cat.citationBias.domains.length > 0 && (
          <div className="divide-y divide-[#E5DEC9] border border-[#DDD5C7] bg-[#FBF8F3]">
            {cat.citationBias.domains.slice(0, 5).map((d) => (
              <div
                key={d.domain}
                className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <DomainFavicon domain={d.domain} size={18} />
                    <span className="text-sm font-semibold text-[#1A1917]">{d.domain}</span>
                    <span className="border border-[#DDD5C7] bg-[#F5EFE6] px-1.5 py-0.5 text-[11px] text-[#716B62]">
                      {d.typeLabelKo}
                    </span>
                  </div>
                  {d.urls[0] && (
                    <a
                      href={d.urls[0].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex max-w-full items-center gap-1 truncate text-xs text-[#716B62] hover:text-[#C84B2A] hover:underline"
                    >
                      <span className="truncate">{d.urls[0].title || d.urls[0].url}</span>
                      <ArrowUpRight className="h-3 w-3 shrink-0" />
                    </a>
                  )}
                </div>
                <div className="shrink-0 text-left tabular-nums sm:text-right">
                  <span className="text-sm font-semibold text-[#1A1917]">{d.sharePct}%</span>
                  <p className="text-[11px] text-[#716B62]">
                    답변 {d.responses}건 · 질문 {d.questions}개
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Collapsible Detail Sections */}
      <div className="space-y-3">
        <details className="group border border-[#DDD5C7] bg-[#FBF8F3]">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-sm font-bold text-[#1A1917] hover:bg-[#F5EFE6]">
            <span>AI 서비스별 상세 언급률 표 보기</span>
            <ChevronDown className="h-4 w-4 shrink-0 text-[#716B62] transition-transform group-open:rotate-180" />
          </summary>
          <div className="overflow-x-auto border-t border-dashed border-[#C4B9A7] bg-white">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#DDD5C7] bg-[#EBE4D7] text-xs font-semibold text-[#44403C]">
                  <th className="px-4 py-3">브랜드</th>
                  <th className="px-3 py-3 text-right">종합</th>
                  {cat.surfaces.map((sf) => (
                    <th key={sf.modelId} className="whitespace-nowrap px-3 py-3 text-right">
                      {sf.displayName}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {cat.matrixRows.slice(0, 10).map((row) => (
                  <tr key={row.id} className="hover:bg-[#F5EFE6]">
                    <td className="px-4 py-3 font-medium text-[#1A1917]">
                      <Link
                        href={`/brand/${encodeSlugSegment(row.slug)}`}
                        className="hover:underline underline-offset-4"
                      >
                        {row.rank ? `${row.rank}. ` : ''}
                        {row.name}
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums font-semibold text-[#1A1917]">
                      {row.totalRatePct}%
                    </td>
                    {row.cells.map((c) => (
                      <td
                        key={c.modelId}
                        className={`px-3 py-3 text-right tabular-nums ${
                          c.ratePct >= 40
                            ? 'font-semibold text-[#1A1917]'
                            : c.ratePct === 0
                              ? 'text-[#B4ACA0]'
                              : 'text-[#716B62]'
                        }`}
                      >
                        {c.trials > 0 ? `${c.ratePct}%` : '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>

        <details className="group border border-[#DDD5C7] bg-[#FBF8F3]">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-sm font-bold text-[#1A1917] hover:bg-[#F5EFE6]">
            <span>실제 측정 질문 {cat.questions.length}건 보기</span>
            <ChevronDown className="h-4 w-4 shrink-0 text-[#716B62] transition-transform group-open:rotate-180" />
          </summary>
          <ul className="divide-y divide-[#E5DEC9] border-t border-dashed border-[#C4B9A7] bg-white">
            {cat.questions.map((q) => (
              <li
                key={q.slug}
                className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="min-w-0">
                  <Link
                    href={`/question/${encodeSlugSegment(q.slug)}`}
                    className="text-sm font-semibold text-[#1A1917] hover:text-[#C84B2A] hover:underline underline-offset-4"
                  >
                    {q.text}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] tabular-nums text-[#716B62]">
                    {q.naverMobile !== null && <span>네이버 모바일 {q.naverMobile.toLocaleString()}</span>}
                    {q.naverPc !== null && <span>네이버 PC {q.naverPc.toLocaleString()}</span>}
                    {q.google !== null && <span>구글 {q.google.toLocaleString()}</span>}
                    <span>{q.weeksMeasured}주 기록</span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3 text-xs">
                  <Link
                    href={`/question/${encodeSlugSegment(q.slug)}`}
                    className="border-b border-[#C4B9A7] pb-px font-semibold text-[#1A1917] hover:border-[#C84B2A] hover:text-[#C84B2A]"
                  >
                    답변 보기
                  </Link>
                  <GenRankLink kind="question" slug={q.slug} lang="ko" label="원문" compact />
                </div>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </div>
  );
}
