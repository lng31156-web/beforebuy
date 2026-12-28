import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import {
  getCategoryFactCheck,
  matchRankItemAcrossCountries,
} from '@/lib/beforebuy-api';
import {
  decodeSlugSegment,
  encodeSlugSegment,
  getSiteBaseUrl,
  verdictMeta,
  type CrossCountryVerdict,
} from '@/lib/beforebuy-types';
import { GenRankLink } from '@/components/beforebuy/GenRankLink';
import { SaveCompareButton } from '@/components/beforebuy/CategoryActionButtons';
import { VsWorkbenchClient } from '@/components/beforebuy/VsWorkbenchClient';
import { DomainFavicon } from '@/components/DomainFavicon';

export const dynamic = 'force-dynamic';

function resolveVerdict(enHit: unknown, jaHit: unknown): CrossCountryVerdict {
  if (enHit && jaHit) return 'global-consensus';
  if (enHit) return 'kr-us';
  if (jaHit) return 'kr-jp';
  return 'korea-only';
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ key: string; slugA: string; slugB: string }>;
}): Promise<Metadata> {
  const { key, slugA, slugB } = await params;
  const cat = await getCategoryFactCheck(decodeSlugSegment(key));
  const decA = decodeSlugSegment(slugA);
  const decB = decodeSlugSegment(slugB);
  const brandA = cat?.rankingsKo.find((r) => r.slug === decA);
  const brandB = cat?.rankingsKo.find((r) => r.slug === decB);
  if (!cat || !brandA || !brandB) {
    return { title: '두 제품 비교' };
  }
  const siteUrl = getSiteBaseUrl();
  const url = `${siteUrl}/vs/${encodeURIComponent(cat.key)}/${encodeSlugSegment(brandA.slug)}/${encodeSlugSegment(brandB.slug)}`;
  const description = `${cat.nameKo} 결제 전 비교: ${brandA.name}(한국 ${brandA.rank}위) vs ${brandB.name}(한국 ${brandB.rank}위). 북미·일본 AI 추천 여부와 인용 출처를 대조했습니다. 출처: GenRank.com`;
  return {
    title: `${brandA.name} vs ${brandB.name} (${cat.shortLabel})`,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${brandA.name} vs ${brandB.name} — 한·미·일 AI 대조표`,
      description,
      url,
    },
  };
}

export default async function VsPage({
  params,
}: {
  params: Promise<{ key: string; slugA: string; slugB: string }>;
}) {
  const { key, slugA, slugB } = await params;
  const cat = await getCategoryFactCheck(decodeSlugSegment(key));
  if (!cat) notFound();

  const decA = decodeSlugSegment(slugA);
  const decB = decodeSlugSegment(slugB);
  const itemA = cat.rankingsKo.find((r) => r.slug === decA);
  const itemB = cat.rankingsKo.find((r) => r.slug === decB);
  if (!itemA || !itemB) {
    notFound();
  }

  const enA = matchRankItemAcrossCountries(itemA.name, cat.rankingsEn.slice(0, 10));
  const jaA = matchRankItemAcrossCountries(itemA.name, cat.rankingsJa.slice(0, 10));
  const verdictA = resolveVerdict(enA, jaA);
  const metaA = verdictMeta(verdictA);

  const enB = matchRankItemAcrossCountries(itemB.name, cat.rankingsEn.slice(0, 10));
  const jaB = matchRankItemAcrossCountries(itemB.name, cat.rankingsJa.slice(0, 10));
  const verdictB = resolveVerdict(enB, jaB);
  const metaB = verdictMeta(verdictB);

  const matrixA = cat.matrixRows.find((r) => r.slug === itemA.slug || r.id === itemA.id);
  const matrixB = cat.matrixRows.find((r) => r.slug === itemB.slug || r.id === itemB.id);

  const seriesA =
    cat.historySeries.find((s) => s.slug === itemA.slug || s.id === itemA.id) ?? null;
  const seriesB =
    cat.historySeries.find((s) => s.slug === itemB.slug || s.id === itemB.id) ?? null;

  const detailA = cat.brandDetails[itemA.slug];
  const detailB = cat.brandDetails[itemB.slug];

  return (
    <div className="space-y-10">
      {/* Top nav & GenRank links */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
        <Link
          href={`/category/${encodeURIComponent(cat.key)}`}
          className="inline-flex items-center gap-1 font-medium hover:text-[#18181B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{cat.nameKo} 전체 순위</span>
        </Link>
        <GenRankLink kind="category" slug={cat.key} lang="ko" weekStart={cat.weekStartKo} />
      </div>

      {/* Editorial VS Masthead */}
      <section className="border-b border-[#18181B] pb-6">
        <p className="text-xs font-semibold text-[#B9381F]">
          {cat.shortLabel} · 결제 전야 1:1 대조표
        </p>
        <h1 className="mt-2 font-editorial text-2xl font-bold leading-snug text-[#18181B] sm:text-4xl">
          {itemA.name} <span className="font-sans text-lg font-normal text-[#57534E] sm:text-2xl">vs</span> {itemB.name}
        </h1>
        <p className="mt-2 text-sm text-[#3F3F46]">
          두 제품이 한국 AI뿐만 아니라 북미·일본 AI 상위 10위에도 오르는지, 어느 쪽이 더 많은 AI 서비스에서 고르게 추천되는지 비교했습니다.
        </p>

        {/* Side-by-side summary strip */}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {[
            { item: itemA, en: enA, ja: jaA, meta: metaA, matrix: matrixA },
            { item: itemB, en: enB, ja: jaB, meta: metaB, matrix: matrixB },
          ].map(({ item, en, ja, meta, matrix }) => (
            <div key={item.slug} className="border border-[#E2DDD4] bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className={`inline-block border px-1.5 py-0.5 text-[11px] font-medium ${meta.toneClass}`}>
                    {meta.label}
                  </span>
                  <h2 className="mt-2 font-editorial text-xl font-bold text-[#18181B]">
                    <Link
                      href={`/brand/${encodeSlugSegment(item.slug)}`}
                      className="hover:underline underline-offset-2"
                    >
                      {item.name}
                    </Link>
                  </h2>
                </div>
                <SaveCompareButton
                  categoryKey={cat.key}
                  categoryLabel={cat.shortLabel}
                  slug={item.slug}
                  name={item.name}
                  rank={item.rank}
                  weekStart={cat.weekStartKo}
                  compact
                />
              </div>

              <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-[#E2DDD4] pt-3 text-xs tabular-nums">
                <div>
                  <dt className="text-[#57534E]">한국 순위</dt>
                  <dd className="mt-0.5 text-base font-bold text-[#18181B]">{item.rank}위</dd>
                </div>
                <div>
                  <dt className="text-[#57534E]">북미 상위10</dt>
                  <dd className={`mt-0.5 text-base font-bold ${en ? 'text-[#166534]' : 'text-[#A8A29E]'}`}>
                    {en ? `${en.rank}위` : '권외'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#57534E]">일본 상위10</dt>
                  <dd className={`mt-0.5 text-base font-bold ${ja ? 'text-[#166534]' : 'text-[#A8A29E]'}`}>
                    {ja ? `${ja.rank}위` : '권외'}
                  </dd>
                </div>
              </dl>

              {matrix && (
                <p className="mt-3 text-xs text-[#57534E] tabular-nums">
                  최근 4주 종합 언급률 <strong className="font-semibold text-[#18181B]">{matrix.totalRatePct}%</strong> ({matrix.totalMentions}/{matrix.totalTrials}회)
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Surface-by-surface Matrix Comparison */}
      <section className="space-y-3">
        <h2 className="font-editorial text-xl font-bold text-[#18181B]">
          AI 서비스별 추천 언급률 대조
        </h2>
        <div className="overflow-x-auto border-y border-[#18181B] bg-white">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2DDD4] bg-[#F1EDE5] text-xs font-semibold text-[#3F3F46]">
                <th className="px-4 py-3">AI 서비스</th>
                <th className="px-4 py-3 text-right">{itemA.name}</th>
                <th className="px-4 py-3 text-right">{itemB.name}</th>
                <th className="px-4 py-3 text-right">격차</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DDD4] tabular-nums">
              {cat.surfaces.map((sf) => {
                const cA = matrixA?.cells.find((c) => c.modelId === sf.modelId);
                const cB = matrixB?.cells.find((c) => c.modelId === sf.modelId);
                const rA = cA?.ratePct ?? 0;
                const rB = cB?.ratePct ?? 0;
                const diff = rA - rB;
                return (
                  <tr key={sf.modelId} className="hover:bg-[#F8F6F1]">
                    <td className="px-4 py-2.5 font-medium text-[#18181B]">{sf.displayName}</td>
                    <td className="px-4 py-2.5 text-right font-semibold text-[#18181B]">
                      {cA ? `${rA}%` : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-[#B9381F]">
                      {cB ? `${rB}%` : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right text-xs text-[#57534E]">
                      {!cA && !cB
                        ? '집계 없음'
                        : diff === 0
                          ? '동률'
                          : diff > 0
                            ? `${itemA.name} +${diff}%p`
                            : `${itemB.name} +${Math.abs(diff)}%p`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Cited Sources Comparison (when brandDetails exist) */}
      {(detailA?.sources.length || detailB?.sources.length) ? (
        <section className="grid gap-6 md:grid-cols-2">
          {[
            { name: itemA.name, sources: detailA?.sources ?? [] },
            { name: itemB.name, sources: detailB?.sources ?? [] },
          ].map((col) => (
            <div key={col.name} className="border border-[#E2DDD4] bg-white p-5">
              <h3 className="font-editorial text-base font-bold text-[#18181B]">
                {col.name} 추천 시 많이 인용된 출처
              </h3>
              {col.sources.length === 0 ? (
                <p className="mt-3 text-xs text-[#57534E]">
                  개별 브랜드 인용 출처 상세가 아직 수집되지 않았습니다. 품목 전체 출처 비중을 참고하세요.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-[#E2DDD4]">
                  {col.sources.slice(0, 5).map((s) => (
                    <li key={s.domain} className="flex items-center justify-between gap-2 py-2 text-xs">
                      <span className="inline-flex min-w-0 items-center gap-2">
                        <DomainFavicon domain={s.domain} size={16} />
                        <span className="truncate font-medium text-[#18181B]">{s.domain}</span>
                        <span className="shrink-0 text-[#57534E]">{s.typeLabelKo}</span>
                      </span>
                      <span className="shrink-0 tabular-nums text-[#3F3F46]">{s.answers}회</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </section>
      ) : null}

      {/* Interactive Trend SVG + Price Check + Persistent Checklist & Memo */}
      <VsWorkbenchClient
        categoryKey={cat.key}
        brandA={{ slug: itemA.slug, name: itemA.name, enName: enA?.name }}
        brandB={{ slug: itemB.slug, name: itemB.name, enName: enB?.name }}
        historyWeeks={cat.historyWeeks}
        seriesA={seriesA}
        seriesB={seriesB}
        weekStart={cat.weekStartKo}
      />
    </div>
  );
}
