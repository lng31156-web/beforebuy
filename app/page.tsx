import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getAllCategoriesForHome } from '@/lib/beforebuy-api';
import { encodeSlugSegment } from '@/lib/beforebuy-types';
import {
  HeroDecisionPicker,
  type HomeCategoryOption,
} from '@/components/beforebuy/HeroDecisionPicker';
import { HomeExplorerClient } from '@/components/beforebuy/HomeExplorerClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { snapshot, categories } = await getAllCategoriesForHome();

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

  const defaultPickerCat =
    categories.find((c) => c.key === 'products-sports-running')?.key ??
    categories[0]?.key;

  return (
    <div className="space-y-12 sm:space-y-14">
      {/* Section 1: Midnight Editorial Hero with embedded 1:1 Verdict Picker */}
      <section className="overflow-hidden border border-[#2C2A26] bg-[#161513] text-[#F5EFE6]">
        <div className="grid lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-7 p-6 sm:p-10 lg:col-span-7 lg:p-11">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-[#C9A96E] sm:text-xs">
                결제 전 30초 · 한·미·일 실측 교차 검증
              </p>
              <h1 className="mt-3.5 font-editorial text-[28px] font-bold leading-[1.26] text-[#F5EFE6] sm:text-[38px] lg:text-[42px]">
                두 후보 중 뭐 살지,
                <br />
                내 기준으로 바로 판정합니다
              </h1>
              <p className="mt-3.5 max-w-xl text-sm leading-[1.7] text-[#CFC7BB] sm:text-[15px]">
                한국 AI 추천을 북미·일본 순위와 출처 비중에 대조하고,
                내가 중시하는 기준을 반영해 두 제품 중 하나를 결론짓습니다.
              </p>
            </div>

            <HeroDecisionPicker
              categories={categoryOptions}
              defaultCategoryKey={defaultPickerCat}
            />
          </div>

          <div className="flex flex-col border-t border-[#2C2A26] lg:col-span-5 lg:border-l lg:border-t-0">
            <div className="relative aspect-[16/10] w-full overflow-hidden lg:aspect-auto lg:min-h-[260px] lg:flex-1">
              <img
                src="/images/night-desk.jpg"
                alt="따뜻한 스탠드 아래 펼쳐진 노트와 차 한 잔이 있는 늦은 밤 책상"
                className="h-full w-full object-cover"
              />
            </div>

            {lead && (
              <Link
                href={`/category/${encodeURIComponent(lead.key)}`}
                className="group block border-t border-[#2C2A26] bg-[#1D1B18] p-5 transition-colors hover:bg-[#25221E] sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold tracking-[0.12em] text-[#C9A96E]">
                      이번 주 가장 크게 갈린 품목
                    </p>
                    <p className="mt-1 font-editorial text-lg font-bold text-[#F5EFE6]">
                      {lead.shortLabel}{' '}
                      <span className="font-sans text-sm font-semibold text-[#E87A5D] tabular-nums">
                        · 0% 겹침
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-[#CFC7BB]">
                      한국 1위 {lead.rankingsKo[0]?.name} · 북미 {lead.rankingsEn[0]?.name}
                    </p>
                  </div>
                  <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[#C9A96E] transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Section 2: 7-Category 3-Country Factcheck (Desktop table / Mobile vertical cards) */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#1A1917] pb-3.5">
          <div>
            <h2 className="font-editorial text-2xl font-bold text-[#1A1917] sm:text-[28px]">
              대표 7개 품목 · 한·미·일 비교
            </h2>
            <p className="mt-1 text-xs text-[#716B62] sm:text-[13px]">
              한국 주간({snapshot.koLatestCompletedWeek}) 실측 순위와 해외 상위 10위 겹침, 출처 쏠림을 정리했습니다.
            </p>
          </div>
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
                <th className="px-4 py-3.5">해외 겹침</th>
                <th className="px-4 py-3.5">상업·포털 인용</th>
                <th className="px-4 py-3.5 text-right">판정·상세</th>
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
                        <p className="mt-0.5 text-[11px] text-[#1F5E3B]">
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
                    </td>
                    <td className="px-4 py-4 text-right align-top">
                      <div className="flex items-center justify-end gap-3 text-xs">
                        {topA && topB && (
                          <Link
                            href={`/vs/${encodeURIComponent(cat.key)}/${encodeSlugSegment(topA.slug)}/${encodeSlugSegment(topB.slug)}`}
                            className="bg-[#161513] px-2.5 py-1.5 font-semibold text-[#F5EFE6] transition-colors hover:bg-[#C84B2A]"
                          >
                            1위 vs 2위 판정
                          </Link>
                        )}
                        <Link
                          href={`/category/${encodeURIComponent(cat.key)}`}
                          className="border-b border-[#C4B9A7] pb-px font-medium text-[#44403C] hover:border-[#1A1917] hover:text-[#1A1917]"
                        >
                          상세
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Editorial Cards */}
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
                  <Link
                    href={`/category/${encodeURIComponent(cat.key)}`}
                    className="font-editorial text-lg font-bold text-[#1A1917]"
                  >
                    {cat.shortLabel}
                  </Link>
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

                <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                  <span className="tabular-nums text-[#716B62]">
                    상업·포털 <strong className="font-semibold text-[#1A1917]">{cat.citationBias.commercialBiasPct}%</strong>
                  </span>
                  <div className="flex items-center gap-3">
                    <Link
                      href={`/category/${encodeURIComponent(cat.key)}`}
                      className="text-[#44403C] underline underline-offset-4"
                    >
                      상세
                    </Link>
                    {topA && topB && (
                      <Link
                        href={`/vs/${encodeURIComponent(cat.key)}/${encodeSlugSegment(topA.slug)}/${encodeSlugSegment(topB.slug)}`}
                        className="bg-[#C84B2A] px-2.5 py-1.5 font-semibold text-white"
                      >
                        1위 vs 2위 판정
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 3: Single Clean Search Card */}
      <HomeExplorerClient />
    </div>
  );
}
