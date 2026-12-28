import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { getCategoryFactCheck } from '@/lib/beforebuy-api';
import {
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
  params: Promise<{ key: string }>;
}): Promise<Metadata> {
  const { key } = await params;
  const cat = await getCategoryFactCheck(decodeURIComponent(key));
  if (!cat) {
    return { title: '품목을 찾을 수 없습니다' };
  }
  const siteUrl = getSiteBaseUrl();
  const url = `${siteUrl}/category/${encodeURIComponent(cat.key)}`;
  const description = `${cat.crossCountry.divergenceHeadline}. 상업·포털 인용 ${cat.citationBias.commercialBiasPct}%, 매체·공식 인용 ${cat.citationBias.editorialPublicPct}%. 측정 주 ${cat.weekStartKo}. 출처: GenRank.com`;
  return {
    title: `${cat.nameKo} 한·미·일 AI 추천 검증`,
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
  const cat = await getCategoryFactCheck(decodedKey);
  if (!cat) {
    notFound();
  }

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
      {/* Breadcrumb & Header */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
          <Link
            href="/"
            className="inline-flex items-center gap-1 font-medium hover:text-[#18181B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>전체 품목으로</span>
          </Link>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <GenRankLink kind="category" slug={cat.key} lang="ko" weekStart={cat.weekStartKo} />
            <GenRankLink kind="category" slug={cat.key} lang="en" label="북미 원본" compact />
            <GenRankLink kind="category" slug={cat.key} lang="ja" label="일본 원본" compact />
          </div>
        </div>

        <div className="border-b border-[#18181B] pb-6">
          <p className="text-xs font-semibold text-[#B9381F]">{cat.personaMoment}</p>
          <h1 className="mt-2 font-editorial text-3xl font-bold leading-tight text-[#18181B] sm:text-4xl">
            {cat.nameKo}
          </h1>
          <p className="mt-2 text-base font-medium text-[#3F3F46]">
            {cat.crossCountry.divergenceHeadline}
          </p>
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#57534E]">
            {cat.crossCountry.divergenceSummary}
          </p>

          {topA && topB && (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href={`/vs/${encodeURIComponent(cat.key)}/${encodeSlugSegment(topA.slug)}/${encodeSlugSegment(topB.slug)}`}
                className="inline-flex items-center gap-1.5 bg-[#18181B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B9381F]"
              >
                <span>
                  1위 {topA.name} vs 2위 {topB.name} 견주기
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <span className="tabular-nums text-xs text-[#57534E]">
                총 {cat.totalBrandsKo}개 브랜드 측정 · 기준 v{cat.methodologyVersion}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 3-Country Top 10 Side-by-Side */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-editorial text-2xl font-bold text-[#18181B]">
            한·미·일 AI 추천 상위 10위
          </h2>
          <span className="tabular-nums text-xs text-[#57534E]">
            한·미 겹침 {cat.crossCountry.overlapRateKoEn}% · 한·일 겹침 {cat.crossCountry.overlapRateKoJa}%
          </span>
        </div>

        <div className="overflow-x-auto border-y border-[#18181B] bg-white">
          <table className="w-full min-w-[740px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2DDD4] bg-[#F1EDE5] text-xs font-semibold text-[#3F3F46]">
                <th className="w-12 px-3 py-3 text-center">순위</th>
                <th className="px-4 py-3">한국 (주간 {cat.weekStartKo})</th>
                <th className="px-4 py-3">교차 판정</th>
                <th className="px-4 py-3">북미 (월간 {cat.weekStartEn})</th>
                <th className="px-4 py-3">일본 (월간 {cat.weekStartJa})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DDD4]">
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
                  <tr key={idx} className="hover:bg-[#F8F6F1]">
                    <td className="px-3 py-3 text-center tabular-nums text-xs font-semibold text-[#57534E]">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-3">
                      {ko ? (
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <Link
                              href={`/brand/${encodeSlugSegment(ko.slug)}`}
                              className="font-semibold text-[#18181B] hover:text-[#B9381F] hover:underline underline-offset-2"
                            >
                              {ko.name}
                            </Link>
                            {ko.rankDelta !== null && ko.rankDelta !== 0 && (
                              <span
                                className={`ml-2 tabular-nums text-[11px] font-semibold ${
                                  ko.rankDelta > 0 ? 'text-[#166534]' : 'text-[#B9381F]'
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
                        <span className="text-[#A8A29E]">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {ko ? (
                        <span
                          className={`inline-block border px-1.5 py-0.5 text-[11px] font-medium ${meta.toneClass}`}
                        >
                          {meta.short}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#3F3F46]">{en?.name || '—'}</td>
                    <td className="px-4 py-3 text-[#3F3F46]">{ja?.name || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Citation Bias Breakdown */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-editorial text-2xl font-bold text-[#18181B]">
              한국 AI가 인용한 출처 비중
            </h2>
            <p className="mt-1 text-xs text-[#57534E]">
              {cat.citationBias.verdictNote} (측정 주 {cat.citationBias.weekStart || cat.weekStartKo}, 응답 {cat.citationBias.totalAnswers}건 기준)
            </p>
          </div>
          <span className="border border-[#18181B] px-2.5 py-1 text-xs font-semibold text-[#18181B]">
            {cat.citationBias.verdictLabel}
          </span>
        </div>

        {/* Stacked ratio bar — clean flat solid colors, no gradients */}
        <div className="space-y-2 border border-[#E2DDD4] bg-white p-5">
          <div className="flex h-4 w-full overflow-hidden border border-[#E2DDD4]">
            <div
              style={{
                width: `${(cat.citationBias.commercialBiasPct / totalBiasBar) * 100}%`,
              }}
              className="bg-[#B9381F]"
              title={`쇼핑·포털·커뮤니티 ${cat.citationBias.commercialBiasPct}%`}
            />
            <div
              style={{
                width: `${(cat.citationBias.editorialPublicPct / totalBiasBar) * 100}%`,
              }}
              className="bg-[#166534]"
              title={`언론·백과·공공기관 ${cat.citationBias.editorialPublicPct}%`}
            />
            <div
              style={{
                width: `${(cat.citationBias.otherPct / totalBiasBar) * 100}%`,
              }}
              className="bg-[#A8A29E]"
              title={`기타 웹·디렉터리 ${cat.citationBias.otherPct}%`}
            />
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-xs tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-[#B9381F]" aria-hidden="true" />
              쇼핑·포털·커뮤니티 <strong className="font-semibold">{cat.citationBias.commercialBiasPct}%</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-[#166534]" aria-hidden="true" />
              언론·백과·공공기관 <strong className="font-semibold">{cat.citationBias.editorialPublicPct}%</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 bg-[#A8A29E]" aria-hidden="true" />
              기타 웹·SNS <strong className="font-semibold">{cat.citationBias.otherPct}%</strong>
            </span>
          </div>
        </div>

        {/* Top Cited Domains */}
        {cat.citationBias.domains.length > 0 ? (
          <div className="divide-y divide-[#E2DDD4] border-y border-[#E2DDD4] bg-white">
            {cat.citationBias.domains.slice(0, 8).map((d) => (
              <div
                key={d.domain}
                className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <DomainFavicon domain={d.domain} size={18} />
                    <span className="font-semibold text-sm text-[#18181B]">{d.domain}</span>
                    <span className="border border-[#E2DDD4] bg-[#F8F6F1] px-1.5 py-0.5 text-[11px] text-[#57534E]">
                      {d.typeLabelKo}
                    </span>
                  </div>
                  {d.urls[0] && (
                    <a
                      href={d.urls[0].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex max-w-full items-center gap-1 truncate text-xs text-[#57534E] hover:text-[#B9381F] hover:underline"
                    >
                      <span className="truncate">{d.urls[0].title || d.urls[0].url}</span>
                      <ArrowUpRight className="h-3 w-3 shrink-0" />
                    </a>
                  )}
                </div>
                <div className="shrink-0 text-left tabular-nums sm:text-right">
                  <span className="text-sm font-semibold text-[#18181B]">{d.sharePct}%</span>
                  <p className="text-[11px] text-[#57534E]">
                    답변 {d.responses}건 · 질문 {d.questions}개
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="border border-[#E2DDD4] bg-white p-4 text-xs text-[#57534E]">
            이 측정 주에 집계된 인용 도메인이 아직 없습니다.
          </p>
        )}
      </section>

      {/* 6-AI Mention Matrix */}
      <section className="space-y-4">
        <div>
          <h2 className="font-editorial text-2xl font-bold text-[#18181B]">
            국내 AI 서비스별 언급률 매트릭스
          </h2>
          <p className="mt-1 text-xs text-[#57534E]">
            최근 4주간 각 AI 답변에서 해당 브랜드가 언급된 비율(%)입니다. 측정 주 {cat.weekStartKo}
          </p>
        </div>

        <div className="overflow-x-auto border-y border-[#18181B] bg-white">
          <table className="w-full min-w-[700px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E2DDD4] bg-[#F1EDE5] text-xs font-semibold text-[#3F3F46]">
                <th className="px-4 py-3">브랜드</th>
                <th className="px-3 py-3 text-right">종합</th>
                {cat.surfaces.map((sf) => (
                  <th key={sf.modelId} className="px-3 py-3 text-right whitespace-nowrap">
                    {sf.displayName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DDD4]">
              {cat.matrixRows.slice(0, 10).map((row) => (
                <tr key={row.id} className="hover:bg-[#F8F6F1]">
                  <td className="px-4 py-2.5 font-medium text-[#18181B]">
                    <Link
                      href={`/brand/${encodeSlugSegment(row.slug)}`}
                      className="hover:underline underline-offset-2"
                    >
                      {row.rank ? `${row.rank}. ` : ''}
                      {row.name}
                    </Link>
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums font-semibold text-[#18181B]">
                    {row.totalRatePct}%
                  </td>
                  {row.cells.map((c) => (
                    <td
                      key={c.modelId}
                      className={`px-3 py-2.5 text-right tabular-nums ${
                        c.ratePct >= 40
                          ? 'font-semibold text-[#18181B]'
                          : c.ratePct === 0
                            ? 'text-[#A8A29E]'
                            : 'text-[#57534E]'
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
      </section>

      {/* Consumer Questions */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-editorial text-2xl font-bold text-[#18181B]">
              실제 측정에 쓰인 소비자 질문
            </h2>
            <p className="mt-1 text-xs text-[#57534E]">
              질문을 클릭하면 AI별 실제 답변 발췌와 인용 주소를 확인할 수 있습니다.
            </p>
          </div>
          <GenRankLink kind="category" slug={cat.key} lang="ko" label="GenRank에서 더 보기" compact />
        </div>

        <ul className="divide-y divide-[#E2DDD4] border-y border-[#E2DDD4] bg-white">
          {cat.questions.map((q) => (
            <li
              key={q.slug}
              className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <Link
                  href={`/question/${encodeSlugSegment(q.slug)}`}
                  className="text-sm font-semibold text-[#18181B] hover:text-[#B9381F] hover:underline underline-offset-2"
                >
                  {q.text}
                </Link>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] tabular-nums text-[#57534E]">
                  {q.naverMobile !== null && <span>네이버 모바일 {q.naverMobile.toLocaleString()}</span>}
                  {q.naverPc !== null && <span>네이버 PC {q.naverPc.toLocaleString()}</span>}
                  {q.google !== null && <span>구글 {q.google.toLocaleString()}</span>}
                  <span>{q.weeksMeasured}주 측정</span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3 text-xs">
                <Link
                  href={`/question/${encodeSlugSegment(q.slug)}`}
                  className="font-semibold text-[#18181B] underline decoration-[#C8C0B4] underline-offset-2 hover:text-[#B9381F]"
                >
                  답변 보기
                </Link>
                <GenRankLink kind="question" slug={q.slug} lang="ko" label="원본" compact />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
