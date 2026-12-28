import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import {
  getCategoryFactCheck,
  matchRankItemAcrossCountries,
} from '@/lib/beforebuy-api';
import {
  DECISION_PRESETS,
  WEIGHT_META,
  buildDeterministicVerdict,
  computeWeightedComparison,
  lookupPrecomputedVerdict,
} from '@/lib/beforebuy-decision';
import {
  decodeSlugSegment,
  encodeSlugSegment,
  getSiteBaseUrl,
  verdictMeta,
  type CrossCountryVerdict,
} from '@/lib/beforebuy-types';
import { GenRankLink } from '@/components/beforebuy/GenRankLink';
import { SaveCompareButton } from '@/components/beforebuy/CategoryActionButtons';
import { VsDecisionPanel } from '@/components/beforebuy/VsDecisionPanel';
import { VsWorkbenchClient } from '@/components/beforebuy/VsWorkbenchClient';
import { DomainFavicon } from '@/components/DomainFavicon';
import { readSessionKeys } from '@/lib/beforebuy-session';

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
  const { genRankKey } = await readSessionKeys();
  const cat = await getCategoryFactCheck(decodeSlugSegment(key), genRankKey);
  const brandA = cat?.rankingsKo.find((r) => r.slug === decodeSlugSegment(slugA));
  const brandB = cat?.rankingsKo.find((r) => r.slug === decodeSlugSegment(slugB));
  if (!cat || !brandA || !brandB) return { title: '두 제품 비교' };
  const siteUrl = getSiteBaseUrl();
  const url = `${siteUrl}/vs/${encodeURIComponent(cat.key)}/${encodeSlugSegment(brandA.slug)}/${encodeSlugSegment(brandB.slug)}`;
  const description = `${cat.nameKo} 결제 전 판정: ${brandA.name}(한국 ${brandA.rank}위) vs ${brandB.name}(한국 ${brandB.rank}위). 한·미·일 실측 지표에 내 기준 가중치를 적용해 결론을 냅니다. 출처: GenRank.com`;
  return {
    title: `${brandA.name} vs ${brandB.name} (${cat.shortLabel})`,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${brandA.name} vs ${brandB.name} — 내 기준 판정`,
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
  const { genRankKey } = await readSessionKeys();
  const cat = await getCategoryFactCheck(decodeSlugSegment(key), genRankKey);
  if (!cat) notFound();

  const itemA = cat.rankingsKo.find((r) => r.slug === decodeSlugSegment(slugA));
  const itemB = cat.rankingsKo.find((r) => r.slug === decodeSlugSegment(slugB));
  if (!itemA || !itemB) notFound();

  const enA = matchRankItemAcrossCountries(itemA.name, cat.rankingsEn.slice(0, 10));
  const jaA = matchRankItemAcrossCountries(itemA.name, cat.rankingsJa.slice(0, 10));
  const metaA = verdictMeta(resolveVerdict(enA, jaA));

  const enB = matchRankItemAcrossCountries(itemB.name, cat.rankingsEn.slice(0, 10));
  const jaB = matchRankItemAcrossCountries(itemB.name, cat.rankingsJa.slice(0, 10));
  const metaB = verdictMeta(resolveVerdict(enB, jaB));

  const matrixA = cat.matrixRows.find((r) => r.slug === itemA.slug || r.id === itemA.id);
  const matrixB = cat.matrixRows.find((r) => r.slug === itemB.slug || r.id === itemB.id);
  const seriesA = cat.historySeries.find((s) => s.slug === itemA.slug || s.id === itemA.id) ?? null;
  const seriesB = cat.historySeries.find((s) => s.slug === itemB.slug || s.id === itemB.id) ?? null;
  const detailA = cat.brandDetails[itemA.slug];
  const detailB = cat.brandDetails[itemB.slug];

  const defaultPreset = DECISION_PRESETS[0];
  const initialComparison = computeWeightedComparison(
    cat,
    itemA.slug,
    itemB.slug,
    defaultPreset.weights,
    defaultPreset.id
  )!;
  const precomputed = lookupPrecomputedVerdict(
    cat.key,
    itemA.slug,
    itemB.slug,
    defaultPreset.id
  );
  const initialVerdict =
    precomputed ?? buildDeterministicVerdict(initialComparison, cat);

  return (
    <div className="space-y-9">
      {/* Section 1: Midnight Editorial VS Header */}
      <section className="space-y-5 border border-[#2C2A26] bg-[#161513] p-6 text-[#F5EFE6] sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A8A095]">
          <Link
            href={`/category/${encodeURIComponent(cat.key)}`}
            className="inline-flex items-center gap-1 font-medium text-[#D6CFC3] hover:text-[#C9A96E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{cat.nameKo} 전체 순위</span>
          </Link>
          <GenRankLink kind="category" slug={cat.key} lang="ko" weekStart={cat.weekStartKo} dark />
        </div>

        <div className="border-t border-dashed border-[#3E3A33] pt-5">
          <p className="text-xs font-semibold tracking-[0.1em] text-[#C9A96E]">
            {cat.shortLabel} · 결제 전야 1:1 판정
          </p>
          <h1 className="mt-2 font-editorial text-2xl font-bold leading-snug text-[#F5EFE6] sm:text-4xl">
            {itemA.name}{' '}
            <span className="font-editorial text-lg font-normal italic text-[#A8A095] sm:text-2xl">
              vs
            </span>{' '}
            {itemB.name}
          </h1>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {[
            { item: itemA, en: enA, ja: jaA, meta: metaA, matrix: matrixA },
            { item: itemB, en: enB, ja: jaB, meta: metaB, matrix: matrixB },
          ].map(({ item, en, ja, meta, matrix }) => (
            <div key={item.slug} className="border border-[#3E3A33] bg-[#1F1D1A] p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className={`inline-block border px-2 py-0.5 text-[11px] font-medium ${meta.toneClass}`}>
                    {meta.label}
                  </span>
                  <h2 className="mt-2 font-editorial text-xl font-bold text-[#F5EFE6]">
                    <Link
                      href={`/brand/${encodeSlugSegment(item.slug)}`}
                      className="hover:text-[#C9A96E] hover:underline underline-offset-4"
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
                  dark
                />
              </div>

              <dl className="mt-3.5 grid grid-cols-3 gap-2 border-t border-dashed border-[#3E3A33] pt-3 text-xs tabular-nums">
                <div>
                  <dt className="text-[#A8A095]">한국 원본</dt>
                  <dd className="mt-0.5 text-lg font-bold text-[#F5EFE6]">{item.rank}위</dd>
                </div>
                <div>
                  <dt className="text-[#A8A095]">북미 상위10</dt>
                  <dd className={`mt-0.5 text-lg font-bold ${en ? 'text-[#7BC49B]' : 'text-[#6A6359]'}`}>
                    {en ? `${en.rank}위` : '권외'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#A8A095]">일본 상위10</dt>
                  <dd className={`mt-0.5 text-lg font-bold ${ja ? 'text-[#7BC49B]' : 'text-[#6A6359]'}`}>
                    {ja ? `${ja.rank}위` : '권외'}
                  </dd>
                </div>
              </dl>

              {matrix && (
                <p className="mt-2.5 text-[11px] text-[#A8A095] tabular-nums">
                  최근 4주 언급률 <strong className="font-semibold text-[#F5EFE6]">{matrix.totalRatePct}%</strong> ({matrix.totalMentions}/{matrix.totalTrials}회)
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Weighted Decision + Gemini Final Verdict */}
      <VsDecisionPanel
        initialComparison={initialComparison}
        initialVerdict={initialVerdict}
        presets={DECISION_PRESETS}
        weightMeta={WEIGHT_META}
      />

      {/* Section 3: Trend, Prices, 3-item Checklist & Memo */}
      <VsWorkbenchClient
        categoryKey={cat.key}
        brandA={{ slug: itemA.slug, name: itemA.name, enName: enA?.name }}
        brandB={{ slug: itemB.slug, name: itemB.name, enName: enB?.name }}
        historyWeeks={cat.historyWeeks}
        seriesA={seriesA}
        seriesB={seriesB}
        weekStart={cat.weekStartKo}
      />

      {/* Section 4: Raw Surface Matrix & Citations tucked inside <details> */}
      <details className="group border border-[#DDD5C7] bg-[#FBF8F3]">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-sm font-bold text-[#1A1917] hover:bg-[#F5EFE6]">
          <span>AI 서비스별 언급률 · 참고 출처 상세 보기</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-[#716B62] transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-6 border-t border-dashed border-[#C4B9A7] p-5 sm:p-6">
          <div className="overflow-x-auto border border-[#DDD5C7] bg-white">
            <table className="w-full min-w-[520px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#DDD5C7] bg-[#EBE4D7] text-xs font-semibold text-[#44403C]">
                  <th className="px-4 py-3">AI 서비스</th>
                  <th className="px-4 py-3 text-right">{itemA.name}</th>
                  <th className="px-4 py-3 text-right">{itemB.name}</th>
                  <th className="px-4 py-3 text-right">차이</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9] tabular-nums">
                {cat.surfaces.map((sf) => {
                  const cA = matrixA?.cells.find((c) => c.modelId === sf.modelId);
                  const cB = matrixB?.cells.find((c) => c.modelId === sf.modelId);
                  const rA = cA?.ratePct ?? 0;
                  const rB = cB?.ratePct ?? 0;
                  const diff = rA - rB;
                  return (
                    <tr key={sf.modelId}>
                      <td className="px-4 py-2.5 font-medium text-[#1A1917]">{sf.displayName}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-[#1A1917]">
                        {cA ? `${rA}%` : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-[#C84B2A]">
                        {cB ? `${rB}%` : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-right text-xs text-[#716B62]">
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

          {(detailA?.sources.length || detailB?.sources.length) ? (
            <div className="grid gap-5 md:grid-cols-2">
              {[
                { name: itemA.name, sources: detailA?.sources ?? [] },
                { name: itemB.name, sources: detailB?.sources ?? [] },
              ].map((col) => (
                <div key={col.name} className="border border-[#DDD5C7] bg-white p-4">
                  <h3 className="text-sm font-bold text-[#1A1917]">
                    {col.name} 참고 출처
                  </h3>
                  {col.sources.length === 0 ? (
                    <p className="mt-2 text-xs text-[#716B62]">
                      개별 출처 기록이 없습니다. 품목 전체 출처 비중을 참고하세요.
                    </p>
                  ) : (
                    <ul className="mt-3 divide-y divide-[#E5DEC9]">
                      {col.sources.slice(0, 5).map((s) => (
                        <li key={s.domain} className="flex items-center justify-between gap-2 py-2 text-xs">
                          <span className="inline-flex min-w-0 items-center gap-2">
                            <DomainFavicon domain={s.domain} size={16} />
                            <span className="truncate font-medium text-[#1A1917]">{s.domain}</span>
                            <span className="shrink-0 text-[#716B62]">{s.typeLabelKo}</span>
                          </span>
                          <span className="shrink-0 tabular-nums text-[#44403C]">{s.answers}회</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </details>
    </div>
  );
}
