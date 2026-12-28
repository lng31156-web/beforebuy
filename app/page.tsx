import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import {
  buildCuratedVsPairs,
  getAllCategoriesForHome,
} from '@/lib/beforebuy-api';
import { encodeSlugSegment, verdictMeta } from '@/lib/beforebuy-types';
import { GenRankLink } from '@/components/beforebuy/GenRankLink';
import {
  HomeExplorerClient,
  type HomeCategoryOption,
} from '@/components/beforebuy/HomeExplorerClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { snapshot, categories } = await getAllCategoriesForHome();
  const vsPairs = buildCuratedVsPairs(categories);

  // Pick a dramatic headline case (0% overlap first, else lowest overlap)
  const lead =
    categories.find(
      (c) =>
        c.crossCountry.overlapRateKoEn === 0 &&
        c.crossCountry.overlapRateKoJa === 0
    ) ?? categories[0];

  const categoryOptions: HomeCategoryOption[] = categories.map((c) => ({
    key: c.key,
    shortLabel: c.shortLabel,
    nameKo: c.nameKo,
    brands: c.rankingsKo.map((r) => ({
      slug: r.slug,
      name: r.name,
      rank: r.rank,
    })),
  }));

  const zeroOverlapCount = categories.filter(
    (c) =>
      c.crossCountry.overlapRateKoEn === 0 &&
      c.crossCountry.overlapRateKoJa === 0
  ).length;

  return (
    <div className="space-y-12">
      {/* Editorial Hero — concrete moment + real surprising fact immediately visible */}
      <section className="space-y-6">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="text-xs font-semibold tracking-[0.08em] text-[#B9381F]">
              소비자 팩트체크 리포트 · 한국 주간 {snapshot.koLatestCompletedWeek}
            </p>
            <h1 className="mt-2 font-editorial text-3xl font-bold leading-[1.2] text-[#18181B] sm:text-4xl lg:text-[42px]">
              내일 결제할 그 제품,
              <br />
              한국 AI 추천 1위는 해외에서도 1위일까?
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#3F3F46] sm:text-[15px]">
              큰 결제를 앞둔 전날 밤, AI가 추천한 1위 브랜드가 국내 쇼핑·포털 글에 쏠린 결과인지
              북미·일본 AI 추천 순위와 나란히 대조합니다. 대표 {categories.length}개 품목 중{' '}
              <strong className="font-semibold text-[#18181B] tabular-nums">
                {zeroOverlapCount}개 품목
              </strong>
              은 한·미·일 상위 10위 겹침률이 <strong className="font-semibold text-[#B9381F] tabular-nums">0%</strong>였습니다.
            </p>
          </div>

          {lead && (
            <div className="border-t border-[#18181B] pt-4 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#57534E]">
                이번 주 가장 큰 괴리
              </p>
              <p className="mt-1 font-editorial text-lg font-bold text-[#18181B]">
                {lead.nameKo}
              </p>
              <dl className="mt-3 space-y-1.5 text-xs">
                <div className="flex justify-between gap-2 border-b border-[#E2DDD4] pb-1">
                  <dt className="text-[#57534E]">한국 1위</dt>
                  <dd className="text-right font-semibold text-[#18181B]">
                    {lead.rankingsKo[0]?.name || '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-[#E2DDD4] pb-1">
                  <dt className="text-[#57534E]">북미 1위</dt>
                  <dd className="text-right font-medium text-[#18181B]">
                    {lead.rankingsEn[0]?.name || '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-[#E2DDD4] pb-1">
                  <dt className="text-[#57534E]">일본 1위</dt>
                  <dd className="text-right font-medium text-[#18181B]">
                    {lead.rankingsJa[0]?.name || '—'}
                  </dd>
                </div>
              </dl>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={`/category/${encodeURIComponent(lead.key)}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#B9381F] hover:underline underline-offset-2"
                >
                  <span>상세 대조표 보기</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <GenRankLink kind="category" slug={lead.key} lang="ko" compact />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Search + Instant VS Picker */}
      <HomeExplorerClient categories={categoryOptions} />

      {/* Editorial Dossier Table: All 7 Flagship Categories */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-editorial text-2xl font-bold text-[#18181B]">
              품목별 한·미·일 1위 대조표
            </h2>
            <p className="mt-1 text-xs text-[#57534E] sm:text-[13px]">
              한국 주간({snapshot.koLatestCompletedWeek})과 북미·일본 월간({snapshot.enLatestCompletedWeek}) 실측 순위를 비교합니다.
            </p>
          </div>
          <GenRankLink kind="home" lang="ko" label="GenRank.com 전체 인덱스" />
        </div>

        <div className="overflow-x-auto border-y border-[#18181B] bg-white">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2DDD4] bg-[#F1EDE5] text-xs font-semibold text-[#3F3F46]">
                <th className="px-4 py-3">품목</th>
                <th className="px-4 py-3">한국 AI 1위</th>
                <th className="px-4 py-3">북미 AI 1위</th>
                <th className="px-4 py-3">일본 AI 1위</th>
                <th className="px-4 py-3">국내 상위10 겹침</th>
                <th className="px-4 py-3">상업·포털 인용</th>
                <th className="px-4 py-3 text-right">검증</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DDD4]">
              {categories.map((cat) => {
                const isZero =
                  cat.crossCountry.overlapRateKoEn === 0 &&
                  cat.crossCountry.overlapRateKoJa === 0;
                const firstConsensus = cat.crossCountry.consensusBrands.find(
                  (b) => b.verdict === 'global-consensus'
                );
                const topA = cat.rankingsKo[0];
                const topB = cat.rankingsKo[1];
                return (
                  <tr
                    key={cat.key}
                    className="transition-colors hover:bg-[#F8F6F1]"
                  >
                    <td className="px-4 py-3.5 align-top">
                      <Link
                        href={`/category/${encodeURIComponent(cat.key)}`}
                        className="font-semibold text-[#18181B] hover:text-[#B9381F] hover:underline underline-offset-2"
                      >
                        {cat.shortLabel}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-[#57534E]">
                        {cat.nameKo}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      {topA ? (
                        <Link
                          href={`/brand/${encodeSlugSegment(topA.slug)}`}
                          className="font-semibold text-[#18181B] hover:underline underline-offset-2"
                        >
                          {topA.name}
                        </Link>
                      ) : (
                        '—'
                      )}
                      {firstConsensus?.ko && (
                        <p className="mt-0.5 text-[11px] text-[#166534]">
                          공통: {firstConsensus.ko.name}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top text-[#3F3F46]">
                      {cat.rankingsEn[0]?.name || '—'}
                    </td>
                    <td className="px-4 py-3.5 align-top text-[#3F3F46]">
                      {cat.rankingsJa[0]?.name || '—'}
                    </td>
                    <td className="px-4 py-3.5 align-top tabular-nums">
                      <span
                        className={`inline-block border px-2 py-0.5 text-xs font-semibold ${
                          isZero
                            ? 'border-[#B9381F]/30 bg-[#FEF2EE] text-[#9A2E19]'
                            : firstConsensus
                              ? 'border-[#166534]/30 bg-[#F0FDF4] text-[#166534]'
                              : 'border-[#C8C0B4] bg-[#F8F6F1] text-[#3F3F46]'
                        }`}
                      >
                        미 {cat.crossCountry.overlapRateKoEn}% · 일 {cat.crossCountry.overlapRateKoJa}%
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-top tabular-nums">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#18181B]">
                          {cat.citationBias.commercialBiasPct}%
                        </span>
                        <span className="text-[11px] text-[#57534E]">
                          {cat.citationBias.verdictLabel}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right align-top">
                      <div className="flex flex-col items-end gap-1">
                        <Link
                          href={`/category/${encodeURIComponent(cat.key)}`}
                          className="text-xs font-semibold text-[#18181B] underline decoration-[#C8C0B4] underline-offset-2 hover:text-[#B9381F] hover:decoration-[#B9381F]"
                        >
                          상세 보기
                        </Link>
                        {topA && topB && (
                          <Link
                            href={`/vs/${encodeURIComponent(cat.key)}/${encodeSlugSegment(topA.slug)}/${encodeSlugSegment(topB.slug)}`}
                            className="text-[11px] text-[#57534E] hover:text-[#18181B]"
                          >
                            1위 vs 2위
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Curated VS Pairs — editorial ruled list, no repetitive 4-box cards */}
      <section className="space-y-4">
        <div className="border-b border-[#E2DDD4] pb-3">
          <h2 className="font-editorial text-2xl font-bold text-[#18181B]">
            자주 비교되는 1위 vs 2위 대결
          </h2>
          <p className="mt-1 text-xs text-[#57534E] sm:text-[13px]">
            공유 가능한 고유 비교 페이지(/vs)로 열리며, 체크리스트와 한 줄 메모는 브라우저에 자동 저장됩니다.
          </p>
        </div>

        <ul className="divide-y divide-[#E2DDD4] border-b border-[#E2DDD4]">
          {vsPairs.map((pair) => {
            const cat = categories.find((c) => c.key === pair.categoryKey);
            const verdict = cat?.crossCountry.consensusBrands[0]?.verdict ?? 'korea-only';
            const meta = verdictMeta(verdict);
            return (
              <li key={`${pair.categoryKey}-${pair.slugA}-${pair.slugB}`}>
                <Link
                  href={`/vs/${encodeURIComponent(pair.categoryKey)}/${encodeSlugSegment(pair.slugA)}/${encodeSlugSegment(pair.slugB)}`}
                  className="group flex flex-col gap-2 py-4 transition-colors hover:bg-[#F1EDE5]/60 sm:flex-row sm:items-center sm:justify-between sm:px-2"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#57534E]">{pair.categoryLabel}</span>
                      <span className={`border px-1.5 py-0.5 text-[11px] font-medium ${meta.toneClass}`}>
                        1위: {meta.short}
                      </span>
                    </div>
                    <p className="mt-1 font-editorial text-lg font-bold text-[#18181B] group-hover:text-[#B9381F]">
                      {pair.nameA} <span className="font-sans text-sm font-normal text-[#57534E]">vs</span> {pair.nameB}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-xs font-semibold text-[#3F3F46] group-hover:text-[#18181B]">
                    <span>비교표 열기</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Methodology & Trust Strip */}
      <section className="grid gap-6 border-t border-[#18181B] pt-6 md:grid-cols-3">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#57534E]">
            01 · 교차 검증 원리
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[#3F3F46]">
            한국어 AI는 국내 블로그·쇼핑몰 리뷰를 주로 인용합니다. 북미(en)와 일본(ja) 인덱스를 같은 품목 키로 묶어
            국경 밖에서도 추천되는지 확인합니다.
          </p>
        </div>
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#57534E]">
            02 · 출처 편향 계산
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[#3F3F46]">
            포털·쇼핑몰·커뮤니티 인용을 상업·후기 비중으로, 언론·백과·공공기관 인용을 매체·공식 비중으로 구분해
            어느 쪽 근거가 많은지 숫자로 보여줍니다.
          </p>
        </div>
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#57534E]">
            03 · 원본 검증과 갱신
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[#3F3F46]">
            모든 품목·질문마다 GenRank.com 원본 링크와 측정 주(week_start)를 함께 표시합니다.
            상단의 ‘최신 주 확인’ 버튼으로 새 측정 주 완료 여부를 확인합니다.
          </p>
        </div>
      </section>
    </div>
  );
}
