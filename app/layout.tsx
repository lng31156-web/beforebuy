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
    default: '결제 전야 (BeforeBuy) — 한·미·일 AI 추천 교차 검증 & 두 제품 비교',
    template: '%s | 결제 전야 (BeforeBuy)',
  },
  description:
    '내일 큰 결제를 앞두고 한국 AI가 추천한 1위가 북미·일본 AI에서도 통하는지 출처 비중까지 대조하고 두 제품을 견주는 소비자 검증 서비스. 출처: GenRank.com',
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    url: siteUrl,
    siteName: '결제 전야 (BeforeBuy)',
    title: '결제 전야 (BeforeBuy) — 한·미·일 AI 추천 교차 검증',
    description:
      '한국 AI 추천 1위가 해외 AI에서도 같은지, 쇼핑몰·포털 인용에 쏠렸는지 근거 링크와 함께 대조합니다.',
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
      <body className="flex min-h-screen flex-col bg-[#F8F6F1] text-[#18181B]">
        <CompareProvider>
          <SiteHeader
            koWeek={koWeek}
            enWeek={enWeek}
            jaWeek={jaWeek}
            methodologyVersion={methodologyVersion}
          />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 pb-24 sm:px-6 sm:py-10 sm:pb-24">
            {children}
          </main>
          <footer className="border-t border-[#E2DDD4] bg-[#F1EDE5] py-8 text-xs text-[#57534E]">
            <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 sm:flex-row sm:items-end sm:justify-between sm:px-6">
              <div className="space-y-1.5">
                <p className="font-editorial text-sm font-bold text-[#18181B]">
                  결제 전야 · BeforeBuy
                </p>
                <p className="max-w-xl leading-relaxed">
                  이 서비스의 모든 AI 추천 순위·인용 도메인·질문 답변 데이터는{' '}
                  <a
                    href="https://www.genrank.com/ko-kr"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#18181B] underline underline-offset-2"
                  >
                    GenRank.com
                  </a>{' '}
                  공개 API v2에서 수집합니다. 순위는 구매 보증이 아니며, 최종 선택 전 실사용 후기와 정식 AS 조건을 함께 확인하세요.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
                <span>출처: GenRank.com</span>
                <a
                  href="https://www.genrank.com/ko-kr/methodology"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2 hover:text-[#18181B]"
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
