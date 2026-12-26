import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'GEO-Ad Planner | AI를 설득하는 광고 · 신제품 기획 스튜디오',
  description:
    '주요 AI 모델의 브랜드 추천 순위, 1위 경쟁사 답변 원문, 인용 출처(Citation)를 역추적하여 AI가 추천할 수밖에 없는 광고 카피와 실행 브리프를 생성합니다.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-screen bg-[#F6F8FB] text-[#0B0F19] font-sans antialiased selection:bg-[#0B0F19] selection:text-white">
        {children}
      </body>
    </html>
  );
}
