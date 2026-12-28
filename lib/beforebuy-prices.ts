export interface LivePriceOffer {
  mallName: string;
  mallDomain: string;
  productPriceWon: number;
  shippingFeeWon: number;
  shippingLabel: string;
  totalWithShippingWon: number;
  pointBenefit: string;
  url: string;
  urlVerified: boolean;
}

export interface PriceChannelRow {
  id: string;
  mallName: string;
  mallDomain: string;
  sortLabel: string;
  shippingNote: string;
  pointNote: string;
  url: string;
  region: 'KR' | 'OFFICIAL' | 'GLOBAL';
}

export interface ProductPriceLookupResult {
  productName: string;
  mode: 'live-search' | 'channel-links';
  liveStatus: 'live' | 'no-key' | 'quota-limited' | 'no-verified-offers';
  checkedAt: string;
  notice: string;
  liveOffers: LivePriceOffer[];
  channels: PriceChannelRow[];
}

const EXCLUDED_OFFICIAL_HOSTS = [
  'naver.com',
  'daum.net',
  'kakao.com',
  'youtube.com',
  'youtu.be',
  'wikipedia.org',
  'namu.wiki',
  'instagram.com',
  'facebook.com',
  'x.com',
  'twitter.com',
  'tiktok.com',
  'tistory.com',
  'velog.io',
  'brunch.co.kr',
  'medium.com',
  'github.com',
  'google.com',
  'google.co.kr',
  'reddit.com',
  'dcinside.com',
  'clien.net',
  'ppomppu.co.kr',
  'fmkorea.com',
  'ruliweb.com',
  'theqoo.net',
  'genrank.com',
];

export function formatKrw(amount: number): string {
  if (!Number.isFinite(amount)) return '-';
  return `${Math.round(amount).toLocaleString('ko-KR')}원`;
}

export function cleanOfficialHost(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let host = trimmed;
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    host = new URL(withProto).hostname;
  } catch {
    host = trimmed.replace(/^https?:\/\//i, '').split('/')[0].split('?')[0];
  }

  host = host.toLowerCase().replace(/^www\./, '').trim();
  if (!host || !host.includes('.') || /[\s@]/.test(host) || !/^[a-z0-9.-]+$/.test(host)) {
    return null;
  }

  for (const blocked of EXCLUDED_OFFICIAL_HOSTS) {
    if (host === blocked || host.endsWith(`.${blocked}`)) {
      return null;
    }
  }

  return host;
}

export function buildLowestPriceChannels(
  productName: string,
  options?: {
    officialWebsite?: string | null;
    enFallback?: string | null;
  }
): PriceChannelRow[] {
  const koQ = encodeURIComponent(productName.trim());
  const rows: PriceChannelRow[] = [
    {
      id: 'danawa',
      mallName: '다나와',
      mallDomain: 'danawa.com',
      sortLabel: '배송비 포함 가격비교',
      shippingNote: "상세에서 '배송비 포함' 정렬 지원",
      pointNote: '카드 즉시할인·현금 최저가 함께 비교',
      url: `https://search.danawa.com/dsearch.php?k1=${koQ}`,
      region: 'KR',
    },
    {
      id: 'naver',
      mallName: '네이버쇼핑',
      mallDomain: 'shopping.naver.com',
      sortLabel: '낮은가격순',
      shippingNote: '무료배송 필터 · 상품별 확인',
      pointNote: '네이버페이 기본 적립 + 플러스 멤버십 최대 5% 적립',
      url: `https://search.shopping.naver.com/search/all?query=${koQ}&sort=price_asc`,
      region: 'KR',
    },
    {
      id: 'coupang',
      mallName: '쿠팡',
      mallDomain: 'coupang.com',
      sortLabel: '낮은가격순',
      shippingNote: '로켓와우 무료배송·무료반품',
      pointNote: '와우회원 쿠팡캐시·카드 즉시할인 적용 확인',
      url: `https://www.coupang.com/np/search?q=${koQ}&sorter=salePriceAsc`,
      region: 'KR',
    },
    {
      id: '11st',
      mallName: '11번가',
      mallDomain: '11st.co.kr',
      sortLabel: '가격검색',
      shippingNote: '슈팅배송 무료 · 판매자별 상이',
      pointNote: 'SK페이 포인트 적립·T멤버십 할인',
      url: `https://search.11st.co.kr/pc/total-search?kwd=${koQ}`,
      region: 'KR',
    },
    {
      id: 'gmarket',
      mallName: 'G마켓',
      mallDomain: 'gmarket.co.kr',
      sortLabel: '최저가 비교',
      shippingNote: '스마일배송 · 판매자별 상이',
      pointNote: '유니버스클럽 쿠폰·스마일캐시 적립',
      url: `https://browse.gmarket.co.kr/search?keyword=${koQ}`,
      region: 'KR',
    },
  ];

  const officialHost = cleanOfficialHost(options?.officialWebsite);
  if (officialHost) {
    rows.push({
      id: 'official',
      mallName: '공식몰',
      mallDomain: officialHost,
      sortLabel: '공식몰',
      shippingNote: '공식몰 배송 기준',
      pointNote: '정품 보증·신규가입 쿠폰 및 공식 적립금 확인',
      url: `https://${officialHost}`,
      region: 'OFFICIAL',
    });
  }

  return rows;
}
