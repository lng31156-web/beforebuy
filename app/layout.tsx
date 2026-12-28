import type { Metadata } from 'next';
import './globals.css';
import { loadBeforeBuySnapshot } from '@/lib/beforebuy-api';
import { getSiteBaseUrl } from '@/lib/beforebuy-types';
import { CompareProvider } from '@/components/beforebuy/CompareContext';
import { SiteHeader } from '@/components/beforebuy/SiteHeader';
import { CompareTray, type RankLookupEntry } from '@/components/beforebuy/CompareTray';

const siteUrl = getSiteBaseUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: '결제 전야 (BeforeBuy) — 내일 결제할 물건, 한·미·일 AI 추천 대조',
    template: '%s | 결제 전야',
  },
  description:
    '큰 결제를 앞둔 전날 밤, 한국 AI가 추천한 1위 제품이 북미·일본 AI에서도 통하는지 출처 비중까지 대조하고 두 후보를 나란히 견주는 소비자 매거진. 출처: GenRank.com',
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    url: siteUrl,
    siteName: '결제 전야 (BeforeBuy)',
    title: '결제 전야 (BeforeBuy) — 한·미·일 AI 추천 교차 검증',
    description:
      '한국 AI 추천 1위가 해외에서도 같은지, 쇼핑몰과 포털 글에 쏠렸는지 근거 링크와 함께 대조합니다.',
  },
  alternates: {
    canonical: siteUrl,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const snap = loadBeforeBuySnapshot();
  const koWeek = snap?.koLatestCompletedWeek || '';
  const enWeek = snap?.enLatestCompletedWeek || '';
  const jaWeek = snap?.jaLatestCompletedWeek || '';
  const methodologyVersion = snap?.methodologyVersion || '';

  const rankLookup: RankLookupEntry[] = [];
  if (snap) {
    for (const cat of snap.categories) {
      for (const r of cat.rankingsKo) {
        rankLookup.push({
          categoryKey: cat.key,
          slug: r.slug,
          rank: r.rank,
          weekStart: cat.weekStartKo,
        });
      }
    }
  }

  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600;700&family=Noto+Serif+KR:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="flex min-h-screen flex-col bg-[#F5EFE6] text-[#1A1917]">
        <CompareProvider>
          <SiteHeader
            koWeek={koWeek}
            enWeek={enWeek}
            jaWeek={jaWeek}
            methodologyVersion={methodologyVersion}
          />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 pb-28 sm:px-6 sm:py-10 sm:pb-28">
            {children}
          </main>
          <footer className="border-t border-[#2C2A26] bg-[#161513] py-10 text-xs text-[#A8A095]">
            <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 sm:flex-row sm:items-end sm:justify-between sm:px-6">
              <div className="space-y-2">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-editorial text-lg font-bold text-[#F5EFE6]">
                    결제 전야
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A96E]">
                    BeforeBuy
                  </span>
                </div>
                <p className="max-w-xl leading-relaxed text-[#A8A095]">
                  모든 추천 순위와 인용 출처, 질문 답변은{' '}
                  <a
                    href="https://www.genrank.com/ko-kr"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#F5EFE6] underline decoration-[#C9A96E]/60 underline-offset-4 hover:decoration-[#C9A96E]"
                  >
                    GenRank.com
                  </a>{' '}
                  공개 자료를 바탕으로 정리합니다. AI 순위는 구매를 보증하지 않으므로 결제 전 실사용 후기와 AS 조건을 함께 살펴보세요.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 tabular-nums text-[#C8C0B4]">
                <span>출처: GenRank.com</span>
                <a
                  href="https://www.genrank.com/ko-kr/methodology"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-[#3E3A33] underline-offset-4 hover:text-[#F5EFE6]"
                >
                  측정 방법론
                </a>
                {koWeek && <span>한국 주간 기준 {koWeek}</span>}
              </div>
            </div>
          </footer>
          <CompareTray rankLookup={rankLookup} />
        </CompareProvider>
      </body>
    </html>
  );
}
