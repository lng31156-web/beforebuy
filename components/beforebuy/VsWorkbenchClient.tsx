'use client';

import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import {
  buildPriceCheckLinks,
  type RankTrendSeries,
} from '@/lib/beforebuy-types';

interface VsWorkbenchClientProps {
  categoryKey: string;
  brandA: { slug: string; name: string; enName?: string };
  brandB: { slug: string; name: string; enName?: string };
  historyWeeks: string[];
  seriesA: RankTrendSeries | null;
  seriesB: RankTrendSeries | null;
  weekStart: string;
}

const CHECKLIST_ITEMS = [
  { id: 'overseas-reviews', label: '해외 추천 모델과 장단점을 함께 살펴봤다' },
  { id: 'citation-origin', label: '추천 근거가 쇼핑몰·블로그에만 치우치지 않았는지 확인했다' },
  { id: 'warranty-as', label: '국내 정식 AS와 교환·반품 조건을 확인했다' },
  { id: 'final-price', label: '실제 결제 금액과 배송 조건을 비교했다' },
];

export function VsWorkbenchClient({
  categoryKey,
  brandA,
  brandB,
  historyWeeks,
  seriesA,
  seriesB,
  weekStart,
}: VsWorkbenchClientProps) {
  const storageKey = `beforebuy:vs-note:v1:${categoryKey}:${[brandA.slug, brandB.slug].sort().join('__')}`;
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [winner, setWinner] = useState<'A' | 'B' | 'hold' | null>(null);
  const [memo, setMemo] = useState('');
  const [copied, setCopied] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.checked) setChecked(parsed.checked);
        if (parsed.winner) setWinner(parsed.winner);
        if (typeof parsed.memo === 'string') setMemo(parsed.memo);
      }
    } catch {
      // ignore
    } finally {
      setHydrated(true);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({ checked, winner, memo, updatedAt: new Date().toISOString() })
      );
    } catch {
      // ignore
    }
  }, [checked, winner, memo, storageKey, hydrated]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const linksA = buildPriceCheckLinks(brandA.name, brandA.enName);
  const linksB = buildPriceCheckLinks(brandB.name, brandB.enName);
  const checkedCount = CHECKLIST_ITEMS.filter((it) => checked[it.id]).length;

  return (
    <div className="space-y-10">
      {/* 12-week Rank Trend */}
      <section className="border border-[#DDD5C7] bg-[#FBF8F3] p-5 sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-dashed border-[#C4B9A7] pb-3.5">
          <div>
            <h2 className="font-editorial text-xl font-bold text-[#1A1917]">
              최근 12주간의 추천 순위 흐름
            </h2>
            <p className="mt-1 text-xs text-[#716B62]">
              선에 표시된 숫자가 작을수록(1위에 가까울수록) AI가 더 자주, 먼저 추천한 제품입니다. · {weekStart} 기준
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#1A1917]">
              <span className="inline-block h-2 w-4 bg-[#1A1917]" aria-hidden="true" />
              {brandA.name}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-[#C84B2A]">
              <span className="inline-block h-2 w-4 bg-[#C84B2A]" aria-hidden="true" />
              {brandB.name}
            </span>
          </div>
        </div>

        <RankTrendSvg
          weeks={historyWeeks}
          seriesA={seriesA}
          seriesB={seriesB}
          nameA={brandA.name}
          nameB={brandB.name}
        />
      </section>

      {/* Price Check Links */}
      <section className="grid gap-6 md:grid-cols-2">
        {[
          { label: brandA.name, links: linksA },
          { label: brandB.name, links: linksB },
        ].map((item) => (
          <div key={item.label} className="border border-[#DDD5C7] bg-[#FBF8F3] p-5 sm:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#716B62]">
              실가격 확인하기
            </p>
            <h3 className="mt-1 font-editorial text-lg font-bold text-[#1A1917]">
              {item.label}
            </h3>
            <div className="mt-3.5 flex flex-wrap gap-2">
              {item.links.map((lk) => (
                <a
                  key={lk.label}
                  href={lk.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 border border-[#C4B9A7] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1917] transition-colors hover:border-[#1A1917]"
                >
                  <span>{lk.label}</span>
                  <ExternalLink className="h-3 w-3 text-[#716B62]" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* Midnight-accented Decision Receipt Card */}
      <section className="border border-[#1A1917] bg-[#FBF8F3] p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-dashed border-[#C4B9A7] pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C84B2A]">
              Decision Memo
            </p>
            <h2 className="mt-1 font-editorial text-xl font-bold text-[#1A1917]">
              결제 전 체크리스트와 한 줄 메모
            </h2>
            <p className="mt-1 text-xs text-[#716B62]">
              체크한 항목과 메모는 이 브라우저에 그대로 남아 내일 아침 다시 꺼내 볼 수 있습니다.
            </p>
          </div>
          <span className="tabular-nums border border-[#1A1917] bg-[#161513] px-2.5 py-1 text-xs font-semibold text-[#F5EFE6]">
            {checkedCount} / {CHECKLIST_ITEMS.length}
          </span>
        </div>

        <ul className="mt-4 divide-y divide-[#EBE4D7]">
          {CHECKLIST_ITEMS.map((it) => (
            <li key={it.id} className="py-3">
              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[#1A1917]">
                <input
                  type="checkbox"
                  checked={Boolean(checked[it.id])}
                  onChange={(e) =>
                    setChecked((prev) => ({ ...prev, [it.id]: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 accent-[#C84B2A]"
                />
                <span className={checked[it.id] ? 'text-[#716B62] line-through' : ''}>
                  {it.label}
                </span>
              </label>
            </li>
          ))}
        </ul>

        <div className="mt-5">
          <p className="text-xs font-semibold text-[#1A1917]">지금 마음이 기운 쪽</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {[
              { id: 'A' as const, label: `${brandA.name} 쪽으로 기울음` },
              { id: 'B' as const, label: `${brandB.name} 쪽으로 기울음` },
              { id: 'hold' as const, label: '하루 더 고민하기' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setWinner(opt.id)}
                className={`border px-3.5 py-2 text-xs font-medium transition-colors ${
                  winner === opt.id
                    ? 'border-[#161513] bg-[#161513] text-[#F5EFE6]'
                    : 'border-[#C4B9A7] bg-white text-[#1A1917] hover:border-[#1A1917]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <label htmlFor="vs-memo" className="block text-xs font-semibold text-[#1A1917]">
            내일의 나를 위한 한 줄 메모
          </label>
          <textarea
            id="vs-memo"
            rows={2}
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder="예: AS 때문에 국내 모델이 편하지만, 내일 매장에서 무게만 들어 보고 결제"
            className="mt-1.5 w-full border border-[#C4B9A7] bg-white p-3 text-sm text-[#1A1917] placeholder:text-[#8E867B] focus:border-[#1A1917] focus:outline-none"
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-[#C4B9A7] pt-4">
          <p className="text-xs text-[#716B62]">
            함께 고르는 배우자나 친구에게 이 비교표 주소를 그대로 보낼 수 있습니다.
          </p>
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 bg-[#161513] px-4 py-2.5 text-xs font-semibold text-[#F5EFE6] transition-colors hover:bg-[#C84B2A]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>주소 복사됨</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>비교표 주소 복사</span>
              </>
            )}
          </button>
        </div>
      </section>
    </div>
  );
}

function RankTrendSvg({
  weeks,
  seriesA,
  seriesB,
  nameA,
  nameB,
}: {
  weeks: string[];
  seriesA: RankTrendSeries | null;
  seriesB: RankTrendSeries | null;
  nameA: string;
  nameB: string;
}) {
  const ptsA = seriesA?.points ?? [];
  const ptsB = seriesB?.points ?? [];

  if (weeks.length < 2 || (ptsA.length === 0 && ptsB.length === 0)) {
    return (
      <p className="py-6 text-xs text-[#716B62]">
        두 제품 중 하나 이상이 최근 상위 8위 추이 기록에 없습니다. 아래 실가격과 체크리스트로 비교를 이어가 보세요.
      </p>
    );
  }

  const allRanks = [...ptsA, ...ptsB].map((p) => p.rank);
  const maxRank = Math.max(8, ...allRanks);
  const W = 680;
  const H = 175;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xFor = (weekIdx: number) =>
    weeks.length === 1 ? padL + innerW / 2 : padL + (weekIdx / (weeks.length - 1)) * innerW;
  const yFor = (rank: number) =>
    padT + ((rank - 1) / Math.max(1, maxRank - 1)) * innerH;

  const buildPath = (pts: RankTrendSeries['points']) => {
    const map = new Map(pts.map((p) => [p.weekStart, p.rank]));
    const segments: string[] = [];
    weeks.forEach((w, idx) => {
      const r = map.get(w);
      if (r === undefined) return;
      segments.push(`${segments.length === 0 ? 'M' : 'L'} ${xFor(idx).toFixed(1)} ${yFor(r).toFixed(1)}`);
    });
    return segments.join(' ');
  };

  const yTicks = [1, Math.round(maxRank / 2), maxRank].filter(
    (v, i, arr) => arr.indexOf(v) === i
  );

  return (
    <div className="mt-4 w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full min-w-[420px]"
        role="img"
        aria-label={`${nameA}와 ${nameB}의 최근 주간 추천 순위 변화`}
      >
        {yTicks.map((r) => (
          <g key={r}>
            <line
              x1={padL}
              y1={yFor(r)}
              x2={W - padR}
              y2={yFor(r)}
              stroke="#DDD5C7"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <text
              x={padL - 8}
              y={yFor(r) + 4}
              textAnchor="end"
              fontSize="11"
              fill="#716B62"
            >
              {r}위
            </text>
          </g>
        ))}

        {weeks.map((w, idx) => {
          if (idx !== 0 && idx !== weeks.length - 1 && idx !== Math.floor(weeks.length / 2)) {
            return null;
          }
          return (
            <text
              key={w}
              x={xFor(idx)}
              y={H - 8}
              textAnchor="middle"
              fontSize="11"
              fill="#716B62"
            >
              {w.slice(5)}
            </text>
          );
        })}

        {ptsA.length > 0 && (
          <path d={buildPath(ptsA)} fill="none" stroke="#1A1917" strokeWidth="2.5" />
        )}
        {ptsB.length > 0 && (
          <path d={buildPath(ptsB)} fill="none" stroke="#C84B2A" strokeWidth="2.5" />
        )}

        {ptsA.map((p) => {
          const idx = weeks.indexOf(p.weekStart);
          if (idx === -1) return null;
          return (
            <circle key={`a-${p.weekStart}`} cx={xFor(idx)} cy={yFor(p.rank)} r="3.5" fill="#1A1917" />
          );
        })}
        {ptsB.map((p) => {
          const idx = weeks.indexOf(p.weekStart);
          if (idx === -1) return null;
          return (
            <circle key={`b-${p.weekStart}`} cx={xFor(idx)} cy={yFor(p.rank)} r="3.5" fill="#C84B2A" />
          );
        })}
      </svg>
    </div>
  );
}
