import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getAllCategoriesForHome } from '@/lib/beforebuy-api';
import { encodeSlugSegment } from '@/lib/beforebuy-types';
import {
  HomeWorkbenchClient,
  type HomeCategoryOption,
} from '@/components/beforebuy/HomeWorkbenchClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { categories } = await getAllCategoriesForHome();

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

  const runningCat = categories.find((c) => c.key === 'products-sports-running');
  const runningHref =
    runningCat && runningCat.rankingsKo[0] && runningCat.rankingsKo[1]
      ? `/vs/${encodeURIComponent(runningCat.key)}/${encodeSlugSegment(runningCat.rankingsKo[0].slug)}/${encodeSlugSegment(runningCat.rankingsKo[1].slug)}`
      : '/category/products-sports-running';

  const defaultPickerCat = runningCat?.key ?? categories[0]?.key;

  const quickExamples = [
    {
      num: '01 · 기준별 결론 역전',
      title: '러닝화 · 나이키 vs 아식스',
      desc: '해외 검증 최우선 ↔ 국내 대세에 따라 승패가 뒤집힙니다.',
      href: runningHref,
      tone: 'text-[#C84B2A]',
    },
    {
      num: '02 · 해외 겹침 0%',
      title: '선크림 · 한·미·일 1위 대조',
      desc: '한국·북미·일본 상위 10위가 단 하나도 겹치지 않았습니다.',
      href: '/category/products-beauty-suncare',
      tone: 'text-[#9C371D]',
    },
    {
      num: '03 · 출처 편향 43%',
      title: '로봇청소기 · 참고 출처 해부',
      desc: '쇼핑·포털 인용 43% vs 언론·공식 문서 9%를 확인합니다.',
      href: '/category/products-home-vacuums',
      tone: 'text-[#1F5E3B]',
    },
  ];

  return (
    <div className="space-y-7 sm:space-y-8">
      {/* Block 1: Midnight Editorial Hero with 2-Tab Search & Verdict Workbench */}
      <section className="overflow-hidden border border-[#2C2A26] bg-[#161513] text-[#F5EFE6]">
        <div className="grid lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-7 p-6 sm:p-10 lg:col-span-7 lg:p-11">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-[#C9A96E] sm:text-xs">
                결제 전 30초 · 내 기준 판정
              </p>
              <h1 className="mt-3.5 font-editorial text-[28px] font-bold leading-[1.26] text-[#F5EFE6] sm:text-[38px] lg:text-[42px]">
                두 후보 중 뭐 살지,
                <br />
                내 기준으로 바로 판정합니다
              </h1>
              <p className="mt-3.5 max-w-xl text-sm leading-[1.7] text-[#CFC7BB] sm:text-[15px]">
                원하는 품목을 검색하거나 두 후보를 골라 한·미·일 실측과 출처 편향까지 따져 보세요.
              </p>
            </div>

            <HomeWorkbenchClient
              categories={categoryOptions}
              defaultCategoryKey={defaultPickerCat}
            />
          </div>

          <div className="relative aspect-[16/10] w-full overflow-hidden border-t border-[#2C2A26] lg:col-span-5 lg:aspect-auto lg:min-h-[420px] lg:border-l lg:border-t-0">
            <img
              src="/images/night-desk.jpg"
              alt="따뜻한 스탠드 아래 펼쳐진 노트와 차 한 잔이 있는 늦은 밤 책상"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Block 2: Compact 3-Card Instant Try Strip */}
      <section aria-label="키 없이 바로 체험해 보기" className="space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#716B62]">
          키 없이 바로 체험해 보기
        </p>
        <div className="grid gap-4 md:grid-cols-3">
          {quickExamples.map((ex) => (
            <Link
              key={ex.href}
              href={ex.href}
              className="group flex flex-col justify-between border border-[#DDD5C7] bg-[#FBF8F3] p-5 transition-colors hover:border-[#1A1917] hover:bg-white"
            >
              <div>
                <p className={`text-[11px] font-semibold ${ex.tone}`}>{ex.num}</p>
                <h2 className="mt-1.5 font-editorial text-lg font-bold text-[#1A1917] transition-colors group-hover:text-[#C84B2A]">
                  {ex.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#716B62]">
                  {ex.desc}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#1A1917] group-hover:text-[#C84B2A]">
                <span>바로 보기</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
