'use client';

import { useEffect, useMemo, useState } from 'react';
import { Calculator, ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import {
  buildLowestPriceChannels,
  formatKrw,
  type PriceChannelRow,
  type ProductPriceLookupResult,
} from '@/lib/beforebuy-prices';
import { DomainFavicon } from '@/components/DomainFavicon';

export interface PriceTargetProduct {
  name: string;
  website?: string | null;
  enName?: string | null;
}

interface RecommendedPricePanelProps {
  primary: PriceTargetProduct;
  secondary?: PriceTargetProduct | null;
  categoryName?: string;
  label?: string;
}

interface CalcRow {
  id: string;
  mallName: string;
  productPrice: string;
  shippingFee: string;
  points: string;
  note: string;
}

function defaultCalcRows(): CalcRow[] {
  return [
    { id: 'naver', mallName: '네이버쇼핑', productPrice: '', shippingFee: '', points: '', note: '' },
    { id: 'coupang', mallName: '쿠팡', productPrice: '', shippingFee: '', points: '', note: '' },
    { id: 'danawa', mallName: '다나와', productPrice: '', shippingFee: '', points: '', note: '' },
  ];
}

function parseWon(raw: string): number | null {
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return null;
  const n = Number(digits);
  return Number.isFinite(n) ? n : null;
}

function ChannelTable({ channels }: { channels: PriceChannelRow[] }) {
  return (
    <>
      {/* Desktop Table */}
      <div className="hidden overflow-hidden border border-[#DDD5C7] bg-white sm:block">
        <table className="w-full table-fixed border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#DDD5C7] bg-[#F5EFE6] text-[11px] font-semibold text-[#716B62]">
              <th className="w-[140px] px-3 py-2.5">판매처</th>
              <th className="w-[170px] px-3 py-2.5">배송비 확인</th>
              <th className="px-3 py-2.5">비고 (포인트·혜택)</th>
              <th className="w-[120px] px-3 py-2.5 text-right">링크</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EBE4D7]">
            {channels.map((ch) => (
              <tr key={ch.id} className="align-middle hover:bg-[#FBF8F3]">
                <td className="px-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <DomainFavicon domain={ch.mallDomain} size={18} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#1A1917]">{ch.mallName}</p>
                      <p className="truncate text-[10px] text-[#716B62]">{ch.sortLabel}</p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2.5 text-[11px] leading-snug text-[#44403C]">
                  {ch.shippingNote}
                </td>
                <td className="px-3 py-2.5 text-[11px] leading-snug text-[#44403C]">
                  {ch.pointNote}
                </td>
                <td className="px-3 py-2.5 text-right">
                  <a
                    href={ch.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 whitespace-nowrap border border-[#C4B9A7] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1A1917] transition-colors hover:border-[#1A1917] hover:bg-[#161513] hover:text-[#F5EFE6]"
                  >
                    <span>최저가 이동</span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards */}
      <div className="space-y-2 sm:hidden">
        {channels.map((ch) => (
          <div key={ch.id} className="border border-[#DDD5C7] bg-white p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <DomainFavicon domain={ch.mallDomain} size={18} />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#1A1917]">{ch.mallName}</p>
                  <p className="truncate text-[10px] text-[#716B62]">{ch.sortLabel}</p>
                </div>
              </div>
              <a
                href={ch.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap border border-[#1A1917] bg-[#161513] px-2.5 py-1 text-[11px] font-semibold text-[#F5EFE6]"
              >
                <span>최저가</span>
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
            </div>
            <div className="mt-2 space-y-1 border-t border-dashed border-[#E5DEC9] pt-2 text-[11px] leading-relaxed text-[#44403C]">
              <p>
                <span className="font-semibold text-[#716B62]">배송비 · </span>
                {ch.shippingNote}
              </p>
              <p>
                <span className="font-semibold text-[#716B62]">비고 · </span>
                {ch.pointNote}
              </p>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export function RecommendedPricePanel({
  primary,
  secondary,
  categoryName,
  label = '추천 제품 최저가 확인',
}: RecommendedPricePanelProps) {
  const hasSecondary = Boolean(secondary && secondary.name && secondary.name !== primary.name);
  const [selected, setSelected] = useState<'primary' | 'secondary'>('primary');
  const [liveByProduct, setLiveByProduct] = useState<Record<string, ProductPriceLookupResult>>({});
  const [loadingLive, setLoadingLive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setSelected('primary');
  }, [primary.name]);

  const activeTarget = selected === 'secondary' && hasSecondary && secondary ? secondary : primary;
  const storageKey = `beforebuy:price-calc:v1:${activeTarget.name.trim()}`;

  const [calcRows, setCalcRows] = useState<CalcRow[]>(defaultCalcRows);
  const [calcHydrated, setCalcHydrated] = useState(false);

  useEffect(() => {
    setCalcHydrated(false);
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as CalcRow[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCalcRows(parsed);
          setCalcHydrated(true);
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setCalcRows(defaultCalcRows());
    setCalcHydrated(true);
  }, [storageKey]);

  useEffect(() => {
    if (!calcHydrated) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(calcRows));
    } catch {
      // ignore storage errors
    }
  }, [calcRows, storageKey, calcHydrated]);

  const channels = useMemo(
    () =>
      buildLowestPriceChannels(activeTarget.name, {
        officialWebsite: activeTarget.website,
        enFallback: activeTarget.enName,
      }),
    [activeTarget.name, activeTarget.website, activeTarget.enName]
  );

  const liveResult = liveByProduct[activeTarget.name] ?? null;
  const liveOffers = liveResult?.mode === 'live-search' ? liveResult.liveOffers : [];

  const handleLookupLive = async () => {
    setLoadingLive(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/beforebuy/prices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName: activeTarget.name,
          categoryName: categoryName || '',
          officialWebsite: activeTarget.website ?? null,
          enFallback: activeTarget.enName ?? null,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        result?: ProductPriceLookupResult;
      };
      if (!res.ok || !data.result) {
        setErrorMsg(data.error || '실시간 가격 조회를 완료하지 못했습니다.');
        return;
      }
      setLiveByProduct((prev) => ({ ...prev, [activeTarget.name]: data.result! }));
    } catch {
      setErrorMsg('네트워크 연결이 잠시 고르지 않습니다. 아래 링크로 바로 확인해 보세요.');
    } finally {
      setLoadingLive(false);
    }
  };

  const updateCalcRow = (id: string, field: keyof CalcRow, value: string) => {
    setCalcRows((prev) => prev.map((row) => (row.id === id ? { ...row, [field]: value } : row)));
  };

  const computedRows = calcRows.map((row) => {
    const product = parseWon(row.productPrice);
    const shipping = parseWon(row.shippingFee) ?? 0;
    const points = parseWon(row.points) ?? 0;
    const totalWithShipping = product !== null ? product + shipping : null;
    const effective = totalWithShipping !== null ? Math.max(0, totalWithShipping - points) : null;
    return { ...row, product, shipping, points, totalWithShipping, effective };
  });

  const validEffective = computedRows
    .map((r) => r.effective)
    .filter((v): v is number => v !== null);
  const minEffective = validEffective.length > 0 ? Math.min(...validEffective) : null;

  return (
    <div className="mt-4 space-y-3 border border-[#C4B9A7] bg-[#FBF8F3] p-4 sm:p-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#C84B2A]">
            {label}
          </p>
          <h4 className="mt-0.5 text-sm font-bold text-[#1A1917] sm:text-[15px]">
            최저가 · 배송비 포함 · 포인트 비고
          </h4>
          <p className="mt-0.5 truncate text-xs text-[#716B62]">
            대상: <span className="font-semibold text-[#1A1917]">{activeTarget.name}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleLookupLive()}
          disabled={loadingLive}
          className="inline-flex shrink-0 items-center gap-1.5 border border-[#1A1917] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#1A1917] transition-colors hover:bg-[#161513] hover:text-[#F5EFE6] disabled:opacity-60"
        >
          {loadingLive ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>실시간 가격 조회</span>
        </button>
      </div>

      {/* Product Switcher */}
      {hasSecondary && secondary && (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelected('primary')}
            aria-pressed={selected === 'primary'}
            className={`max-w-full truncate border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              selected === 'primary'
                ? 'border-[#161513] bg-[#161513] text-[#F5EFE6]'
                : 'border-[#C4B9A7] bg-white text-[#44403C] hover:border-[#1A1917]'
            }`}
          >
            추천: {primary.name}
          </button>
          <button
            type="button"
            onClick={() => setSelected('secondary')}
            aria-pressed={selected === 'secondary'}
            className={`max-w-full truncate border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              selected === 'secondary'
                ? 'border-[#161513] bg-[#161513] text-[#F5EFE6]'
                : 'border-[#C4B9A7] bg-white text-[#44403C] hover:border-[#1A1917]'
            }`}
          >
            대안: {secondary.name}
          </button>
        </div>
      )}

      {errorMsg && (
        <p role="alert" className="border border-[#C84B2A]/35 bg-[#FBF0EC] px-3 py-2 text-[11px] text-[#9C371D]">
          {errorMsg}
        </p>
      )}

      {liveResult?.notice && (
        <p className="border border-[#DDD5C7] bg-[#F5EFE6] px-3 py-2 text-[11px] leading-relaxed text-[#44403C]">
          {liveResult.notice}
        </p>
      )}

      {/* Live Offers (when verified search offers exist) */}
      {liveOffers.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold text-[#1A1917]">
            실시간 최저가 (배송비 포함 순)
          </p>

          {/* Desktop Live Table */}
          <div className="hidden overflow-hidden border border-[#1A1917] bg-white sm:block">
            <table className="w-full table-fixed border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#DDD5C7] bg-[#161513] text-[11px] font-semibold text-[#F5EFE6]">
                  <th className="w-[125px] px-3 py-2">판매처</th>
                  <th className="w-[95px] px-3 py-2 text-right">상품가</th>
                  <th className="w-[82px] px-3 py-2 text-right">배송비</th>
                  <th className="w-[105px] px-3 py-2 text-right">배송비 포함</th>
                  <th className="px-3 py-2">비고 (포인트·혜택)</th>
                  <th className="w-[90px] px-3 py-2 text-right">이동</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBE4D7]">
                {liveOffers.map((offer, idx) => (
                  <tr
                    key={`${offer.mallName}-${idx}`}
                    className={idx === 0 ? 'bg-[#FBF0EC]/60' : 'hover:bg-[#FBF8F3]'}
                  >
                    <td className="px-3 py-2.5">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <DomainFavicon domain={offer.mallDomain} size={16} />
                        <span className="truncate font-semibold text-[#1A1917]">
                          {offer.mallName}
                        </span>
                        {idx === 0 && (
                          <span className="shrink-0 bg-[#C84B2A] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            최저가
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-[#44403C]">
                      {formatKrw(offer.productPriceWon)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-[#44403C]">
                      {offer.shippingLabel}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums font-bold text-[#1A1917]">
                      {formatKrw(offer.totalWithShippingWon)}
                    </td>
                    <td className="px-3 py-2.5 text-[11px] leading-snug text-[#44403C]">
                      {offer.pointBenefit}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <a
                        href={offer.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 whitespace-nowrap border border-[#1A1917] bg-white px-2 py-1 text-[11px] font-semibold text-[#1A1917] hover:bg-[#161513] hover:text-[#F5EFE6]"
                      >
                        <span>이동</span>
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Live Cards */}
          <div className="space-y-2 sm:hidden">
            {liveOffers.map((offer, idx) => (
              <div
                key={`${offer.mallName}-${idx}`}
                className={`border p-3 ${
                  idx === 0 ? 'border-[#C84B2A] bg-[#FBF0EC]/60' : 'border-[#DDD5C7] bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <DomainFavicon domain={offer.mallDomain} size={16} />
                    <span className="truncate text-xs font-semibold text-[#1A1917]">
                      {offer.mallName}
                    </span>
                    {idx === 0 && (
                      <span className="shrink-0 bg-[#C84B2A] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        최저가
                      </span>
                    )}
                  </div>
                  <a
                    href={offer.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap border border-[#1A1917] bg-[#161513] px-2.5 py-1 text-[11px] font-semibold text-[#F5EFE6]"
                  >
                    <span>이동</span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                </div>
                <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2 border-t border-dashed border-[#DDD5C7] pt-2 text-[11px] tabular-nums">
                  <span className="text-[#716B62]">
                    {formatKrw(offer.productPriceWon)} + {offer.shippingLabel}
                  </span>
                  <span className="text-xs font-bold text-[#1A1917]">
                    총 {formatKrw(offer.totalWithShippingWon)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#44403C]">
                  <span className="font-semibold text-[#716B62]">비고 · </span>
                  {offer.pointBenefit}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Channel Links (always shown directly when no live offers, collapsible otherwise) */}
      {liveOffers.length > 0 ? (
        <details className="border border-[#DDD5C7] bg-white">
          <summary className="cursor-pointer px-3 py-2 text-[11px] font-semibold text-[#44403C] hover:text-[#1A1917]">
            다른 쇼핑몰 최저가 정렬 링크 보기 ({channels.length}곳)
          </summary>
          <div className="border-t border-dashed border-[#DDD5C7] p-2">
            <ChannelTable channels={channels} />
          </div>
        </details>
      ) : (
        <ChannelTable channels={channels} />
      )}

      {/* Collapsible Shipping + Point Effective Price Comparator */}
      <details className="border border-[#DDD5C7] bg-white">
        <summary className="flex cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-xs font-semibold text-[#44403C] hover:text-[#1A1917]">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <Calculator className="h-3.5 w-3.5 shrink-0 text-[#C84B2A]" aria-hidden="true" />
            <span className="truncate">배송비·포인트 반영 실체감가 직접 비교하기</span>
          </span>
          {minEffective !== null && (
            <span className="shrink-0 tabular-nums text-[11px] font-bold text-[#C84B2A]">
              최저 {formatKrw(minEffective)}
            </span>
          )}
        </summary>

        <div className="space-y-3 border-t border-dashed border-[#DDD5C7] p-3">
          <p className="text-[11px] leading-relaxed text-[#716B62]">
            각 쇼핑몰에서 확인한 상품가·배송비·적립 포인트를 적으면 배송비 포함 총액과 포인트 반영 체감가를 바로 비교해 드립니다. (이 브라우저에 자동 저장)
          </p>

          <div className="space-y-2">
            {computedRows.map((row) => {
              const isWinner = minEffective !== null && row.effective === minEffective;
              return (
                <div
                  key={row.id}
                  className={`space-y-2 border p-3 ${
                    isWinner ? 'border-[#C84B2A] bg-[#FBF0EC]/50' : 'border-[#E5DEC9] bg-[#FBF8F3]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#1A1917]">{row.mallName}</span>
                      {isWinner && (
                        <span className="bg-[#C84B2A] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          실체감 최저가
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] tabular-nums">
                      <span className="text-[#716B62]">
                        배송비 포함{' '}
                        <strong className="text-[#1A1917]">
                          {row.totalWithShipping !== null ? formatKrw(row.totalWithShipping) : '-'}
                        </strong>
                      </span>
                      <span className="text-[#716B62]">
                        체감가{' '}
                        <strong className={isWinner ? 'text-[#C84B2A]' : 'text-[#1A1917]'}>
                          {row.effective !== null ? formatKrw(row.effective) : '-'}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                    <label className="block text-[10px] text-[#716B62]">
                      상품가 (원)
                      <input
                        type="text"
                        inputMode="numeric"
                        value={row.productPrice}
                        onChange={(e) => updateCalcRow(row.id, 'productPrice', e.target.value)}
                        placeholder="예: 149000"
                        className="mt-0.5 w-full border border-[#C4B9A7] bg-white px-2 py-1.5 text-xs tabular-nums text-[#1A1917] focus:border-[#1A1917] focus:outline-none"
                      />
                    </label>
                    <label className="block text-[10px] text-[#716B62]">
                      배송비 (원)
                      <input
                        type="text"
                        inputMode="numeric"
                        value={row.shippingFee}
                        onChange={(e) => updateCalcRow(row.id, 'shippingFee', e.target.value)}
                        placeholder="0 (무료)"
                        className="mt-0.5 w-full border border-[#C4B9A7] bg-white px-2 py-1.5 text-xs tabular-nums text-[#1A1917] focus:border-[#1A1917] focus:outline-none"
                      />
                    </label>
                    <label className="block text-[10px] text-[#716B62]">
                      포인트 (원)
                      <input
                        type="text"
                        inputMode="numeric"
                        value={row.points}
                        onChange={(e) => updateCalcRow(row.id, 'points', e.target.value)}
                        placeholder="예: 7450"
                        className="mt-0.5 w-full border border-[#C4B9A7] bg-white px-2 py-1.5 text-xs tabular-nums text-[#1A1917] focus:border-[#1A1917] focus:outline-none"
                      />
                    </label>
                    <label className="block text-[10px] text-[#716B62]">
                      비고 (카드·적립 조건)
                      <input
                        type="text"
                        value={row.note}
                        onChange={(e) => updateCalcRow(row.id, 'note', e.target.value)}
                        placeholder="예: 플러스 5% 적립"
                        className="mt-0.5 w-full border border-[#C4B9A7] bg-white px-2 py-1.5 text-xs text-[#1A1917] focus:border-[#1A1917] focus:outline-none"
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </details>
    </div>
  );
}
