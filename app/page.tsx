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

  const lead =
    categories.find(
      (c) =>
        c.crossCountry.overlapRateKoEn === 0 &&
        c.crossCountry.overlapRateKoJa === 0
    ) ?? categories[0];

  const vacuum = categories.find((c) => c.key === 'products-home-vacuums');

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
    <div className="space-y-12 sm:space-y-14">
      {/* Midnight Editorial Magazine Hero */}
      <section className="overflow-hidden border border-[#2C2A26] bg-[#161513] text-[#F5EFE6]">
        <div className="grid lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-8 p-6 sm:p-10 lg:col-span-7 lg:p-12">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-[#C9A96E] sm:text-xs">
                밤 11시, 결제 전날의 기록 · {snapshot.koLatestCompletedWeek} 기준
              </p>
              <h1 className="mt-4 font-editorial text-[30px] font-bold leading-[1.24] text-[#F5EFE6] sm:text-[40px] lg:text-[46px]">
                내일 결제할 그 물건,
                <br />
                한국 AI 1위는
                <br className="sm:hidden" /> 해외에서도 1위일까?
              </h1>
              <p className="mt-5 max-w-xl text-sm leading-[1.75] text-[#CFC7BB] sm:text-[15px]">
                장바구니에 담아 두고 잠들기 전, 문득 드는 의심이 있습니다.
                AI가 권해 준 1위가 정말 좋은 제품인지, 아니면 국내 쇼핑몰과 블로그에 많이 적힌 이름인지.
                대표 {categories.length}개 품목을 북미·일본 추천 순위와 나란히 놓아 보았습니다.
              </p>
            </div>

            <div className="border-t border-dashed border-[#3E3A33] pt-5">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-editorial text-2xl font-bold text-[#E87A5D] tabular-nums sm:text-3xl">
                  {zeroOverlapCount}개 품목 · 0%
                </span>
                <span className="text-xs text-[#C8C0B4] sm:text-sm">
                  선크림과 매트리스는 한·미·일 상위 10위가 단 하나도 겹치지 않았습니다.
                </span>
              </div>
              {lead && (
                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <Link
                    href={`/category/${encodeURIComponent(lead.key)}`}
                    className="inline-flex items-center gap-1.5 bg-[#C84B2A] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#AE3E20]"
                  >
                    <span>선크림 대조표 먼저 보기</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <GenRankLink kind="category" slug={lead.key} lang="ko" compact dark />
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col border-t border-[#2C2A26] lg:col-span-5 lg:border-l lg:border-t-0">
            <div className="relative aspect-[16/10] w-full overflow-hidden lg:aspect-auto lg:min-h-[250px] lg:flex-1">
              <img
                src="/images/night-desk.jpg"
                alt="따뜻한 스탠드 아래 펼쳐진 노트와 차 한 잔이 있는 늦은 밤 책상"
                className="h-full w-full object-cover"
              />
            </div>

            {lead && (
              <div className="border-t border-[#2C2A26] bg-[#1D1B18] p-6 sm:p-7">
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#C9A96E]">
                  이번 주 가장 크게 갈린 품목
                </p>
                <p className="mt-1 font-editorial text-lg font-bold text-[#F5EFE6]">
                  {lead.nameKo}
                </p>
                <dl className="mt-3.5 space-y-2 text-xs">
                  <div className="flex items-baseline justify-between gap-3 border-b border-dashed border-[#3E3A33] pb-1.5">
                    <dt className="shrink-0 text-[#A8A095]">한국 1위</dt>
                    <dd className="text-right font-semibold text-[#F5EFE6]">
                      {lead.rankingsKo[0]?.name || '—'}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3 border-b border-dashed border-[#3E3A33] pb-1.5">
                    <dt className="shrink-0 text-[#A8A095]">북미 1위</dt>
                    <dd className="text-right text-[#E3DBD0]">
                      {lead.rankingsEn[0]?.name || '—'}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="shrink-0 text-[#A8A095]">일본 1위</dt>
                    <dd className="text-right text-[#E3DBD0]">
                      {lead.rankingsJa[0]?.name || '—'}
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Search & 1:1 Comparison Workbench */}
      <HomeExplorerClient categories={categoryOptions} />

      {/* 7-Category 3-Country Comparison: Table on Desktop, Editorial Cards on Mobile */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#1A1917] pb-3.5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#716B62]">
              Weekly Index
            </p>
            <h2 className="mt-1 font-editorial text-2xl font-bold text-[#1A1917] sm:text-[28px]">
              품목별 한·미·일 1위 나란히 보기
            </h2>
            <p className="mt-1 text-xs text-[#716B62] sm:text-[13px]">
              한국 주간({snapshot.koLatestCompletedWeek})과 북미·일본 월간({snapshot.enLatestCompletedWeek}) 실측 순위입니다.
            </p>
          </div>
          <GenRankLink kind="home" lang="ko" label="GenRank 전체 인덱스" />
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto border border-[#DDD5C7] bg-[#FBF8F3] md:block">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#DDD5C7] bg-[#EBE4D7] text-xs font-semibold text-[#44403C]">
                <th className="px-4 py-3.5">품목</th>
                <th className="px-4 py-3.5">한국 AI 1위</th>
                <th className="px-4 py-3.5">북미 AI 1위</th>
                <th className="px-4 py-3.5">일본 AI 1위</th>
                <th className="px-4 py-3.5">상위 10위 겹침</th>
                <th className="px-4 py-3.5">상업·포털 인용</th>
                <th className="px-4 py-3.5 text-right">자세히</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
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
                  <tr key={cat.key} className="transition-colors hover:bg-[#F5EFE6]">
                    <td className="px-4 py-4 align-top">
                      <Link
                        href={`/category/${encodeURIComponent(cat.key)}`}
                        className="font-semibold text-[#1A1917] transition-colors hover:text-[#C84B2A]"
                      >
                        {cat.shortLabel}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-[#716B62]">{cat.nameKo}</p>
                    </td>
                    <td className="px-4 py-4 align-top">
                      {topA ? (
                        <Link
                          href={`/brand/${encodeSlugSegment(topA.slug)}`}
                          className="font-semibold text-[#1A1917] hover:underline underline-offset-4"
                        >
                          {topA.name}
                        </Link>
                      ) : (
                        '—'
                      )}
                      {firstConsensus?.ko && (
                        <p className="mt-1 text-[11px] text-[#1F5E3B]">
                          3개국 공통: {firstConsensus.ko.name}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4 align-top text-[#44403C]">
                      {cat.rankingsEn[0]?.name || '—'}
                    </td>
                    <td className="px-4 py-4 align-top text-[#44403C]">
                      {cat.rankingsJa[0]?.name || '—'}
                    </td>
                    <td className="px-4 py-4 align-top tabular-nums">
                      <span
                        className={`inline-block border px-2 py-0.5 text-xs font-semibold ${
                          isZero
                            ? 'border-[#C84B2A]/30 bg-[#FBF0EC] text-[#9C371D]'
                            : firstConsensus
                              ? 'border-[#1F5E3B]/30 bg-[#EEF6F1] text-[#1F5E3B]'
                              : 'border-[#C4B9A7] bg-white text-[#44403C]'
                        }`}
                      >
                        미 {cat.crossCountry.overlapRateKoEn}% · 일 {cat.crossCountry.overlapRateKoJa}%
                      </span>
                    </td>
                    <td className="px-4 py-4 align-top tabular-nums">
                      <span className="font-semibold text-[#1A1917]">
                        {cat.citationBias.commercialBiasPct}%
                      </span>
                      <p className="mt-0.5 text-[11px] text-[#716B62]">
                        {cat.citationBias.verdictLabel}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-right align-top">
                      <div className="flex flex-col items-end gap-1.5">
                        <Link
                          href={`/category/${encodeURIComponent(cat.key)}`}
                          className="border-b border-[#C4B9A7] pb-px text-xs font-semibold text-[#1A1917] hover:border-[#C84B2A] hover:text-[#C84B2A]"
                        >
                          상세 보기
                        </Link>
                        {topA && topB && (
                          <Link
                            href={`/vs/${encodeURIComponent(cat.key)}/${encodeSlugSegment(topA.slug)}/${encodeSlugSegment(topB.slug)}`}
                            className="text-[11px] text-[#716B62] hover:text-[#1A1917]"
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

        {/* Mobile Editorial Cards (Zero horizontal scrolling needed!) */}
        <div className="divide-y divide-[#DDD5C7] border border-[#DDD5C7] bg-[#FBF8F3] md:hidden">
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
              <article key={cat.key} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/category/${encodeURIComponent(cat.key)}`}
                      className="font-editorial text-lg font-bold text-[#1A1917]"
                    >
                      {cat.shortLabel}
                    </Link>
                    <p className="text-[11px] text-[#716B62]">{cat.nameKo}</p>
                  </div>
                  <span
                    className={`shrink-0 border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                      isZero
                        ? 'border-[#C84B2A]/30 bg-[#FBF0EC] text-[#9C371D]'
                        : firstConsensus
                          ? 'border-[#1F5E3B]/30 bg-[#EEF6F1] text-[#1F5E3B]'
                          : 'border-[#C4B9A7] bg-white text-[#44403C]'
                    }`}
                  >
                    미 {cat.crossCountry.overlapRateKoEn}% · 일 {cat.crossCountry.overlapRateKoJa}%
                  </span>
                </div>

                <dl className="space-y-1.5 border-t border-dashed border-[#C4B9A7] pt-2.5 text-xs">
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-[#716B62]">한국 1위</dt>
                    <dd className="text-right font-semibold text-[#1A1917]">
                      {topA?.name || '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-[#716B62]">북미 1위</dt>
                    <dd className="text-right text-[#44403C]">
                      {cat.rankingsEn[0]?.name || '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-[#716B62]">일본 1위</dt>
                    <dd className="text-right text-[#44403C]">
                      {cat.rankingsJa[0]?.name || '—'}
                    </dd>
                  </div>
                </dl>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <span className="tabular-nums text-[#716B62]">
                    상업·포털 인용 <strong className="font-semibold text-[#1A1917]">{cat.citationBias.commercialBiasPct}%</strong>
                  </span>
                  <div className="flex items-center gap-3">
                    {topA && topB && (
                      <Link
                        href={`/vs/${encodeURIComponent(cat.key)}/${encodeSlugSegment(topA.slug)}/${encodeSlugSegment(topB.slug)}`}
                        className="text-[#716B62] underline underline-offset-4"
                      >
                        1위 vs 2위
                      </Link>
                    )}
                    <Link
                      href={`/category/${encodeURIComponent(cat.key)}`}
                      className="font-semibold text-[#C84B2A]"
                    >
                      자세히 →
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Atmospheric Midnight Editorial Pull-Quote Interlude */}
      <section className="grid overflow-hidden border border-[#2C2A26] bg-[#161513] text-[#F5EFE6] md:grid-cols-12">
        <div className="flex flex-col justify-center p-7 sm:p-10 md:col-span-7 md:p-12">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C9A96E]">
            Field Note
          </p>
          <blockquote className="mt-3 font-editorial text-2xl font-bold leading-[1.38] text-[#F5EFE6] sm:text-[28px]">
            &ldquo;한국 AI가 추천한 로봇청소기 근거의{' '}
            <span className="text-[#E87A5D]">
              {vacuum?.citationBias.commercialBiasPct ?? 43}%
            </span>
            는 쇼핑몰과 포털 글이었습니다.&rdquo;
          </blockquote>
          <p className="mt-4 text-sm leading-relaxed text-[#C8C0B4]">
            언론과 공식 문서 인용은 {vacuum?.citationBias.editorialPublicPct ?? 9}%에 머물렀습니다.
            추천 순위 자체보다 어떤 글을 읽고 권했는지 한 번 더 들여다보는 이유입니다.
          </p>
          <div className="mt-6">
            <Link
              href="/category/products-home-vacuums"
              className="inline-flex items-center gap-1.5 border-b border-[#C9A96E] pb-1 text-xs font-semibold text-[#F5EFE6] transition-colors hover:text-[#C9A96E]"
            >
              <span>로봇청소기 인용 출처 들여다보기</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
        <div className="relative aspect-[4/3] w-full overflow-hidden border-t border-[#2C2A26] md:col-span-5 md:aspect-auto md:border-l md:border-t-0">
          <img
            src="/images/editorial-objects.jpg"
            alt="린넨과 트래버틴 위에 놓인 일상 오브제 정물 사진"
            className="h-full w-full object-cover"
          />
        </div>
      </section>

      {/* Curated 1:1 VS Magazine Index */}
      <section className="space-y-4">
        <div className="border-b border-[#1A1917] pb-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#716B62]">
            Head to Head
          </p>
          <h2 className="mt-1 font-editorial text-2xl font-bold text-[#1A1917]">
            자주 견주는 1위와 2위
          </h2>
          <p className="mt-1 text-xs text-[#716B62] sm:text-[13px]">
            주소 하나로 공유하는 두 제품 비교표입니다. 체크리스트와 한 줄 메모는 브라우저에 자동 보관됩니다.
          </p>
        </div>

        <ul className="divide-y divide-[#DDD5C7] border-b border-[#DDD5C7] bg-[#FBF8F3] px-4 sm:px-6">
          {vsPairs.map((pair, idx) => {
            const cat = categories.find((c) => c.key === pair.categoryKey);
            const verdict = cat?.crossCountry.consensusBrands[0]?.verdict ?? 'korea-only';
            const meta = verdictMeta(verdict);
            return (
              <li key={`${pair.categoryKey}-${pair.slugA}-${pair.slugB}`}>
                <Link
                  href={`/vs/${encodeURIComponent(pair.categoryKey)}/${encodeSlugSegment(pair.slugA)}/${encodeSlugSegment(pair.slugB)}`}
                  className="group flex flex-col gap-2 py-5 transition-colors hover:bg-[#F5EFE6]/70 sm:flex-row sm:items-center sm:justify-between sm:px-2"
                >
                  <div className="flex min-w-0 items-baseline gap-4">
                    <span className="shrink-0 font-editorial text-sm italic text-[#A09789] tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-medium text-[#716B62]">{pair.categoryLabel}</span>
                        <span className={`border px-1.5 py-0.5 text-[11px] font-medium ${meta.toneClass}`}>
                          1위 {meta.short}
                        </span>
                      </div>
                      <p className="mt-1 font-editorial text-lg font-bold text-[#1A1917] transition-colors group-hover:text-[#C84B2A] sm:text-xl">
                        {pair.nameA}{' '}
                        <span className="font-sans text-sm font-normal text-[#716B62]">vs</span>{' '}
                        {pair.nameB}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 pl-8 text-xs font-semibold text-[#44403C] group-hover:text-[#C84B2A] sm:pl-0">
                    <span>비교표 열기</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Editorial Reading Notes (Natural Korean, zero code tokens) */}
      <section className="grid gap-8 border-t border-dashed border-[#C4B9A7] pt-8 md:grid-cols-3">
        <div>
          <p className="font-editorial text-xs italic text-[#C84B2A]">Note 01</p>
          <h3 className="mt-1 text-sm font-bold text-[#1A1917]">세 나라의 추천을 나란히 봅니다</h3>
          <p className="mt-2 text-sm leading-[1.7] text-[#44403C]">
            한국어 AI는 국내 블로그와 쇼핑몰 후기를 자주 참고합니다. 북미와 일본에서 같은 품목을 물었을 때
            똑같이 올라오는 제품인지 비교해 봅니다.
          </p>
        </div>
        <div>
          <p className="font-editorial text-xs italic text-[#C84B2A]">Note 02</p>
          <h3 className="mt-1 text-sm font-bold text-[#1A1917]">추천 근거의 성격을 나눕니다</h3>
          <p className="mt-2 text-sm leading-[1.7] text-[#44403C]">
            포털·쇼핑몰·커뮤니티 글과 언론·백과·공공기관 문서를 따로 묶어, 어느 쪽 이야기가 추천을 이끌었는지
            비율로 투명하게 보여드립니다.
          </p>
        </div>
        <div>
          <p className="font-editorial text-xs italic text-[#C84B2A]">Note 03</p>
          <h3 className="mt-1 text-sm font-bold text-[#1A1917]">언제든 원문으로 돌아갑니다</h3>
          <p className="mt-2 text-sm leading-[1.7] text-[#44403C]">
            모든 품목과 질문마다 GenRank.com 원문 링크와 측정 날짜를 함께 적었습니다.
            매주 일요일 새 순위가 나오면 상단 버튼으로 바로 확인할 수 있습니다.
          </p>
        </div>
      </section>
    </div>
  );
}
