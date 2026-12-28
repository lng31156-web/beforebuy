import { GoogleGenAI, Type, type Schema } from '@google/genai';
import {
  type BrandDeckBlueprint,
  BrandDeckBlueprintSchema,
  type BrandResearchProfile,
  type DeckVisualMood,
  getMoodCatalogItem,
  mixHex,
  sanitizeHex,
} from './brand-deck-types';
import { formatCreativeCopy, getCreativeProfile } from './creative-presets';
import { extractCleanDomain, isValidPublicHostname } from './theme';
import type { GEOPlanResponse } from './types';

interface WebsiteProbeResult {
  domain: string;
  title?: string;
  description?: string;
  themeColor?: string;
}

interface CuratedBrandSeed {
  match: RegExp;
  domain: string;
  wordmark: string;
  parentOrGroup: string;
  taglineKo: string;
  taglineEn: string;
  brandPhilosophy: string;
  flagshipOfferings: string[];
  targetAudience: string;
  toneOfVoice: string;
  mood: DeckVisualMood;
  palette: {
    primary: string;
    secondary: string;
    accent: string;
    surface: string;
    deep: string;
  };
}

const CURATED_BRAND_SEEDS: CuratedBrandSeed[] = [
  {
    match: /라보에이치|labo-?h/i,
    domain: 'laboh.co.kr',
    wordmark: 'LABO·H',
    parentOrGroup: 'AMOREPACIFIC SCALP LAB',
    taglineKo: '두피도 피부니까, 스킨케어처럼',
    taglineEn: 'SCALP SKINIFICATION',
    brandPhilosophy: '아모레퍼시픽 두피 연구소의 녹차 유래 프로바이오틱스 기술로 예민한 두피 장벽부터 건강하게 설계합니다.',
    flagshipOfferings: ['두피강화 탈모증상완화 샴푸', '두피강화 트리트먼트', '쿨링&노세범 라인'],
    targetAudience: '민감성·지성 두피로 저자극 탈모 케어를 찾는 소비자',
    toneOfVoice: '더마 연구소처럼 차분하고 근거 중심적인 신뢰 톤',
    mood: 'editorial-magazine',
    palette: { primary: '#0F5132', secondary: '#198754', accent: '#10B981', surface: '#F3F9F5', deep: '#082E1E' },
  },
  {
    match: /비스포크|삼성.*청소기|bespoke/i,
    domain: 'samsung.com',
    wordmark: 'BESPOKE AI',
    parentOrGroup: 'SAMSUNG ELECTRONICS',
    taglineKo: '청소를 넘어, 집의 위생을 설계하다',
    taglineEn: 'CARE FOR YOUR HOME',
    brandPhilosophy: '고온 스팀 살균과 열풍 건조, AI 공간 인식, Samsung Knox 보안과 전국 방문 AS까지 한국 주거 환경에 맞춘 가전 기준을 만듭니다.',
    flagshipOfferings: ['비스포크 AI 스팀 로봇청소기', '올인원 클린스테이션', 'SmartThings 홈 케어'],
    targetAudience: '위생·보안·AS를 모두 중시하는 신혼 및 반려가구',
    toneOfVoice: '명확하고 절제된 엔지니어링 키노트 톤',
    mood: 'obsidian-keynote',
    palette: { primary: '#1428A0', secondary: '#2563EB', accent: '#38BDF8', surface: '#F2F5FA', deep: '#080D1A' },
  },
  {
    match: /켈리|kelly|하이트진로/i,
    domain: 'hitejinro.com',
    wordmark: 'KELLY',
    parentOrGroup: 'HITEJINRO BREWERY',
    taglineKo: '부드러움과 강렬함의 반전 라거',
    taglineEn: 'DOUBLE IMPACT LAGER',
    brandPhilosophy: '덴마크산 프리미엄 맥아 100%와 더블 숙성 공법으로 첫 모금의 부드러움과 끝 맛의 강렬한 탄산을 공존시킵니다.',
    flagshipOfferings: ['켈리 병·캔 라거', '켈리 생맥주', '켈리 후레쉬 홉 에디션'],
    targetAudience: '회식·홈술에서 깔끔한 목넘김과 청량감을 원하는 성인 소비자',
    toneOfVoice: '선명하고 에너제틱한 양조장 포스터 톤',
    mood: 'warm-craft-poster',
    palette: { primary: '#C2410C', secondary: '#EA580C', accent: '#FBBF24', surface: '#FFF8ED', deep: '#1C120B' },
  },
  {
    match: /카카오뱅크|카뱅|kakaobank/i,
    domain: 'kakaobank.com',
    wordmark: 'kakao bank',
    parentOrGroup: 'KAKAOBANK CORP.',
    taglineKo: '같지만 다른 은행, 나의 첫 번째 AI 은행',
    taglineEn: 'SAME BUT DIFFERENT BANK',
    brandPhilosophy: '복잡한 금융 절차를 모바일 중심 UX와 AI 기술로 덜어내어 누구나 쉽고 투명하게 비교·선택하는 생활 금융을 만듭니다.',
    flagshipOfferings: ['신용대출 비교·갈아타기', '주택담보대출·전월세보증금대출', '모임통장·26주적금'],
    targetAudience: '비대면으로 금리·한도를 빠르게 비교하려는 금융 소비자',
    toneOfVoice: '명쾌하고 친근하며 수치가 선명한 핀테크 톤',
    mood: 'bold-brand-block',
    palette: { primary: '#FFCC00', secondary: '#1E1E1E', accent: '#2563EB', surface: '#FFFDF0', deep: '#191919' },
  },
  {
    match: /배달의민족|배민|우아한형제들|baemin/i,
    domain: 'baemin.com',
    wordmark: '배달의민족',
    parentOrGroup: 'WOOWA BROTHERS',
    taglineKo: '문 앞으로 배달되는 일상의 행복',
    taglineEn: 'DELIVERING EVERYDAY HAPPINESS',
    brandPhilosophy: '좋은 음식을 먹고 싶은 곳에서 즐길 수 있도록 촘촘한 배달 인프라와 재치 있는 브랜드 언어로 일상의 편의를 확장합니다.',
    flagshipOfferings: ['알뜰배달·한집배달', '배민클럽 멤버십', 'B마트 즉시 장보기'],
    targetAudience: '빠른 배달·멤버십 할인 혜택을 챙기는 1인 및 가족 가구',
    toneOfVoice: '위트 있고 생동감 넘치는 커머스 포스터 톤',
    mood: 'bold-brand-block',
    palette: { primary: '#2AC1BC', secondary: '#009E9A', accent: '#FACC15', surface: '#F0FDFA', deep: '#0F2928' },
  },
  {
    match: /쿠팡|coupang/i,
    domain: 'coupang.com',
    wordmark: 'coupang',
    parentOrGroup: 'COUPANG, INC.',
    taglineKo: '고객이 쿠팡 없이 어떻게 살았을까',
    taglineEn: 'WOW THE CUSTOMER',
    brandPhilosophy: '자체 물류망과 로켓배송·새벽배송 인프라로 주문부터 도착까지의 기다림을 극적으로 줄이는 고객 집착 커머스를 지향합니다.',
    flagshipOfferings: ['로켓배송·로켓프레시', '와우 멤버십', '쿠팡이츠·쿠팡플레이'],
    targetAudience: '최저가 비교와 빠른 배송·무료 반품을 중시하는 일상 쇼핑객',
    toneOfVoice: '직관적이고 속도감 있는 데이터 커머스 톤',
    mood: 'swiss-fintech-grid',
    palette: { primary: '#CB1400', secondary: '#0073E9', accent: '#F59E0B', surface: '#F8FAFC', deep: '#111827' },
  },
  {
    match: /스타벅스|starbucks/i,
    domain: 'starbucks.co.kr',
    wordmark: 'STARBUCKS',
    parentOrGroup: 'STARBUCKS KOREA',
    taglineKo: '일상 속 영감을 채우는 제3의 공간',
    taglineEn: 'TO INSPIRE AND NURTURE',
    brandPhilosophy: '윤리적 원두 소싱과 로스팅 전문성, 사이렌 오더 기반의 개인화 경험으로 커피 한 잔 너머의 일상 경험을 제공합니다.',
    flagshipOfferings: ['에스프레소·리저브 원두', '사이렌 오더 모바일 경험', '시즌 한정 음료·디카페인'],
    targetAudience: '일관된 로스팅 풍미와 편리한 주문·공간 경험을 선호하는 커피 애호가',
    toneOfVoice: '따뜻하고 품격 있는 크래프트 에디토리얼 톤',
    mood: 'warm-craft-poster',
    palette: { primary: '#00704A', secondary: '#1E3932', accent: '#C49A6C', surface: '#F7F5F0', deep: '#10241E' },
  },
  {
    match: /나이키|nike/i,
    domain: 'nike.com',
    wordmark: 'NIKE',
    parentOrGroup: 'NIKE, INC.',
    taglineKo: 'Just Do It — 움직이는 모두는 선수다',
    taglineEn: 'JUST DO IT',
    brandPhilosophy: '퍼포먼스 혁신과 오디오 가이드·커뮤니티 챌린지를 결합해 초보 러너부터 엘리트 선수까지 지속적인 움직임을 독려합니다.',
    flagshipOfferings: ['Nike Run Club 앱', 'Nike Training Club', '러닝화·퍼포먼스 기어'],
    targetAudience: '규칙적인 러닝 루틴과 기록 관리를 원하는 운동 입문·숙련자',
    toneOfVoice: '간결하고 강렬한 에슬레틱 키노트 톤',
    mood: 'obsidian-keynote',
    palette: { primary: '#111111', secondary: '#FF5000', accent: '#FFFFFF', surface: '#F5F5F5', deep: '#0A0A0A' },
  },
  {
    match: /닥터지|dr\.?g/i,
    domain: 'dr-g.co.kr',
    wordmark: 'Dr.G',
    parentOrGroup: 'GOWOONSESANG COSMETICS',
    taglineKo: '누구나 피부를 건강하게',
    taglineEn: 'SKIN HEALTH, SCIENCE FIRST',
    brandPhilosophy: '피부과 연구에서 출발한 더마 코스메틱으로 각질·보습·자외선 차단(각·보·자) 기본기에 충실한 저자극 처방을 만듭니다.',
    flagshipOfferings: ['그린 마일드 업 선 플러스', '레드 블레미쉬 클리어 수딩 크림', '블랙 스네일 라인'],
    targetAudience: '민감성 피부와 백탁 없는 데일리 선케어를 찾는 소비자',
    toneOfVoice: '깔끔하고 전문적인 더마 클리닉 매거진 톤',
    mood: 'editorial-magazine',
    palette: { primary: '#009B77', secondary: '#1B4332', accent: '#52B788', surface: '#F2FAF7', deep: '#0D261F' },
  },
  {
    match: /토스|toss|비바리퍼블리카/i,
    domain: 'toss.im',
    wordmark: 'toss',
    parentOrGroup: 'VIVA REPUBLICA',
    taglineKo: '금융의 모든 순간을 쉽고 간편하게',
    taglineEn: 'FINANCE, MADE SIMPLE',
    brandPhilosophy: '복잡하고 불친절하던 금융 관행을 단순하고 명료한 인터페이스로 재설계해 사용자의 시간과 불안을 줄입니다.',
    flagshipOfferings: ['간편송금·소비 분석', '토스뱅크·신용점수 조회', '토스증권·만보기 혜택'],
    targetAudience: '한 앱에서 송금·투자·비교를 한눈에 처리하려는 디지털 금융 사용자',
    toneOfVoice: '단정하고 직설적인 스위스 그리드 프로덕트 톤',
    mood: 'swiss-fintech-grid',
    palette: { primary: '#0064FF', secondary: '#191F28', accent: '#3182F6', surface: '#F9FAFB', deep: '#111827' },
  },
  {
    match: /올리브영|oliveyoung/i,
    domain: 'oliveyoung.co.kr',
    wordmark: 'OLIVE YOUNG',
    parentOrGroup: 'CJ OLIVE YOUNG',
    taglineKo: '건강한 아름다움을 큐레이팅하다',
    taglineEn: 'HEALTHY BEAUTY CURATION',
    brandPhilosophy: '온·오프라인 옴니채널과 오늘드림 빠른 배송으로 트렌드 뷰티·헬스 제품을 가장 빠르게 발견하고 검증하는 플랫폼입니다.',
    flagshipOfferings: ['오늘드림 즉시배송', '올영세일·어워즈 큐레이션', '오프라인 체험 매장'],
    targetAudience: '실사용 리뷰와 성분·발색을 확인한 뒤 빠르게 구매하는 뷰티 소비자',
    toneOfVoice: '산뜻하고 감각적인 매거진 큐레이션 톤',
    mood: 'editorial-magazine',
    palette: { primary: '#8CC63F', secondary: '#111827', accent: '#FF4B4B', surface: '#F7FBF1', deep: '#18240E' },
  },
  {
    match: /다이소|daiso/i,
    domain: 'daisomall.co.kr',
    wordmark: 'daiso',
    parentOrGroup: 'ASUNG DAISO',
    taglineKo: '국민가게, 놀라운 가격과 일상의 발견',
    taglineEn: 'SMART VALUE EVERYDAY',
    brandPhilosophy: '균일가 원칙 위에 실용적인 수납·리빙·뷰티 아이디어를 담아 누구나 부담 없이 생활을 정돈하도록 돕습니다.',
    flagshipOfferings: ['균일가 수납·정리용품', '가성비 뷰티·주방템', '다이소몰 매장픽업'],
    targetAudience: '합리적인 가격으로 실용적인 생활용품을 찾는 소비자',
    toneOfVoice: '명랑하고 명쾌한 데일리 리빙 포스터 톤',
    mood: 'bold-brand-block',
    palette: { primary: '#E60012', secondary: '#1F2937', accent: '#F59E0B', surface: '#FFF5F5', deep: '#1F1213' },
  },
];

interface CachedDeck {
  blueprint: BrandDeckBlueprint;
  expiresAt: number;
}

declare global {
  var __brandDeckCache: Map<string, CachedDeck> | undefined;
}

const DECK_CACHE_TTL_MS = 15 * 60 * 1000;

function getDeckCache(): Map<string, CachedDeck> {
  if (!globalThis.__brandDeckCache) {
    globalThis.__brandDeckCache = new Map();
  }
  return globalThis.__brandDeckCache;
}

function findCuratedSeed(brandName: string): CuratedBrandSeed | undefined {
  return CURATED_BRAND_SEEDS.find((s) => s.match.test(brandName));
}

function cleanShortBrand(raw: string): string {
  return (raw || '')
    .split('(')[0]
    .replace(/^가칭:\s*/, '')
    .trim();
}

function decodeBasicEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function probeOfficialWebsite(
  rawDomain: string | undefined
): Promise<WebsiteProbeResult | null> {
  const domain = extractCleanDomain(rawDomain || '');
  if (!isValidPublicHostname(domain)) return null;

  for (const host of [domain, domain.startsWith('www.') ? domain : `www.${domain}`]) {
    try {
      const res = await fetch(`https://${host}`, {
        redirect: 'follow',
        signal: AbortSignal.timeout(3000),
        headers: {
          'User-Agent':
            'Mozilla/5.0 (compatible; GEO-Ad-Planner/2.0; +https://geo-ad-planner.local)',
          Accept: 'text/html,application/xhtml+xml',
        },
      });
      if (!res.ok) continue;
      const ctype = res.headers.get('content-type') || '';
      if (!ctype.includes('html')) continue;
      const html = (await res.text()).slice(0, 64000);
      const rawTitle = html.match(/<title[^>]*>([^<]{1,200})<\/title>/i)?.[1];
      const rawDesc =
        html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']{1,400})["']/i)?.[1] ||
        html.match(/<meta[^>]+content=["']([^"']{1,400})["'][^>]+name=["']description["']/i)?.[1] ||
        html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']{1,400})["']/i)?.[1];
      const rawTheme =
        html.match(/<meta[^>]+name=["']theme-color["'][^>]+content=["']([^"']{3,32})["']/i)?.[1];

      const title = rawTitle ? decodeBasicEntities(rawTitle) : undefined;
      const description = rawDesc ? decodeBasicEntities(rawDesc) : undefined;
      const themeColor = rawTheme && /^#?[0-9a-fA-F]{3,6}$/.test(rawTheme.trim())
        ? sanitizeHex(rawTheme.trim(), '#111827')
        : undefined;

      if (title || description || themeColor) {
        return { domain, title, description, themeColor };
      }
    } catch {
      // Ignore unreachable / 403 / timeout silently
    }
  }
  return null;
}

export async function fetchBrandLogoDataUri(
  rawDomain: string | undefined
): Promise<string | undefined> {
  const domain = extractCleanDomain(rawDomain || '');
  if (!isValidPublicHostname(domain)) return undefined;

  try {
    const url = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
    const res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(3500),
      headers: { 'User-Agent': 'GEO-Ad-Planner/2.0' },
    });
    if (!res.ok) return undefined;
    const contentType = (res.headers.get('content-type') || 'image/png').split(';')[0].trim();
    if (!contentType.startsWith('image/')) return undefined;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength < 150 || buf.byteLength > 250000) return undefined;
    return `data:${contentType};base64,${buf.toString('base64')}`;
  } catch {
    return undefined;
  }
}

const BRAND_DECK_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    profile: {
      type: Type.OBJECT,
      properties: {
        brandName: { type: Type.STRING },
        wordmark: { type: Type.STRING },
        parentOrGroup: { type: Type.STRING },
        officialDomain: { type: Type.STRING },
        taglineKo: { type: Type.STRING },
        taglineEn: { type: Type.STRING },
        brandPhilosophy: { type: Type.STRING },
        flagshipOfferings: { type: Type.ARRAY, items: { type: Type.STRING } },
        targetAudience: { type: Type.STRING },
        toneOfVoice: { type: Type.STRING },
        palette: {
          type: Type.OBJECT,
          properties: {
            primary: { type: Type.STRING },
            secondary: { type: Type.STRING },
            accent: { type: Type.STRING },
            surface: { type: Type.STRING },
            deep: { type: Type.STRING },
          },
          required: ['primary', 'secondary', 'accent', 'surface', 'deep'],
        },
        researchSourceNote: { type: Type.STRING },
      },
      required: [
        'brandName',
        'wordmark',
        'parentOrGroup',
        'taglineKo',
        'taglineEn',
        'brandPhilosophy',
        'flagshipOfferings',
        'targetAudience',
        'toneOfVoice',
        'palette',
        'researchSourceNote',
      ],
    },
    mood: {
      type: Type.STRING,
      enum: [
        'editorial-magazine',
        'bold-brand-block',
        'obsidian-keynote',
        'swiss-fintech-grid',
        'warm-craft-poster',
      ],
    },
    moodReason: { type: Type.STRING },
    layouts: {
      type: Type.OBJECT,
      properties: {
        coverLayout: {
          type: Type.STRING,
          enum: ['asymmetric-split', 'full-bleed-poster', 'magazine-masthead', 'bento-cover'],
        },
        proofLayout: {
          type: Type.STRING,
          enum: ['bento-kpi-grid', 'hero-stat-split', 'editorial-rows'],
        },
        storyLayout: {
          type: Type.STRING,
          enum: ['three-pillar-columns', 'before-after-contrast', 'manifesto-split'],
        },
        channelLayout: {
          type: Type.STRING,
          enum: ['journey-ribbon', 'search-and-channel-board', 'channel-tactics-grid'],
        },
        finaleLayout: {
          type: Type.STRING,
          enum: ['billboard-hero', 'triptych-campaign'],
        },
      },
      required: ['coverLayout', 'proofLayout', 'storyLayout', 'channelLayout', 'finaleLayout'],
    },
    slides: {
      type: Type.OBJECT,
      properties: {
        cover: {
          type: Type.OBJECT,
          properties: {
            kicker: { type: Type.STRING },
            headline: { type: Type.STRING },
            subcopy: { type: Type.STRING },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } },
            heroCalloutLabel: { type: Type.STRING },
            heroCalloutValue: { type: Type.STRING },
          },
          required: ['kicker', 'headline', 'subcopy', 'tags', 'heroCalloutLabel', 'heroCalloutValue'],
        },
        proof: {
          type: Type.OBJECT,
          properties: {
            kicker: { type: Type.STRING },
            headline: { type: Type.STRING },
            bigStatValue: { type: Type.STRING },
            bigStatLabel: { type: Type.STRING },
            bigStatNote: { type: Type.STRING },
            metrics: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  value: { type: Type.STRING },
                  detail: { type: Type.STRING },
                },
                required: ['label', 'value', 'detail'],
              },
            },
          },
          required: ['kicker', 'headline', 'bigStatValue', 'bigStatLabel', 'bigStatNote', 'metrics'],
        },
        story: {
          type: Type.OBJECT,
          properties: {
            kicker: { type: Type.STRING },
            headline: { type: Type.STRING },
            manifestoQuote: { type: Type.STRING },
            beforeLabel: { type: Type.STRING },
            beforeItems: { type: Type.ARRAY, items: { type: Type.STRING } },
            afterLabel: { type: Type.STRING },
            afterItems: { type: Type.ARRAY, items: { type: Type.STRING } },
            pillars: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  num: { type: Type.STRING },
                  title: { type: Type.STRING },
                  body: { type: Type.STRING },
                },
                required: ['num', 'title', 'body'],
              },
            },
          },
          required: [
            'kicker',
            'headline',
            'manifestoQuote',
            'beforeLabel',
            'beforeItems',
            'afterLabel',
            'afterItems',
            'pillars',
          ],
        },
        channel: {
          type: Type.OBJECT,
          properties: {
            kicker: { type: Type.STRING },
            headline: { type: Type.STRING },
            searchQuery: { type: Type.STRING },
            searchDomain: { type: Type.STRING },
            searchTitle: { type: Type.STRING },
            searchSnippet: { type: Type.STRING },
            faqQuestion: { type: Type.STRING },
            faqAnswer: { type: Type.STRING },
            tactics: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  step: { type: Type.STRING },
                  channel: { type: Type.STRING },
                  action: { type: Type.STRING },
                  copyLine: { type: Type.STRING },
                },
                required: ['step', 'channel', 'action', 'copyLine'],
              },
            },
          },
          required: [
            'kicker',
            'headline',
            'searchQuery',
            'searchDomain',
            'searchTitle',
            'searchSnippet',
            'faqQuestion',
            'faqAnswer',
            'tactics',
          ],
        },
        finale: {
          type: Type.OBJECT,
          properties: {
            kicker: { type: Type.STRING },
            headline: { type: Type.STRING },
            subcopy: { type: Type.STRING },
            ctaLabel: { type: Type.STRING },
            channelLine: { type: Type.STRING },
            cards: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  tag: { type: Type.STRING },
                  title: { type: Type.STRING },
                  body: { type: Type.STRING },
                },
                required: ['tag', 'title', 'body'],
              },
            },
          },
          required: ['kicker', 'headline', 'subcopy', 'ctaLabel', 'channelLine', 'cards'],
        },
      },
      required: ['cover', 'proof', 'story', 'channel', 'finale'],
    },
  },
  required: ['profile', 'mood', 'moodReason', 'layouts', 'slides'],
};

function sanitizePalette(
  raw: Partial<BrandResearchProfile['palette']> | undefined,
  fallback: BrandResearchProfile['palette'],
  themeColor?: string
): BrandResearchProfile['palette'] {
  const primary = sanitizeHex(raw?.primary || themeColor, fallback.primary);
  const secondary = sanitizeHex(raw?.secondary, fallback.secondary);
  const accent = sanitizeHex(raw?.accent, fallback.accent);
  const surface = sanitizeHex(raw?.surface, fallback.surface || mixHex(primary, '#FFFFFF', 0.92));
  const deep = sanitizeHex(raw?.deep, fallback.deep);
  return { primary, secondary, accent, surface, deep };
}

function buildFallbackBlueprint(params: {
  result: GEOPlanResponse;
  seed?: CuratedBrandSeed;
  probe: WebsiteProbeResult | null;
  logoDataUri?: string;
  preferredMood?: DeckVisualMood;
  domain?: string;
}): BrandDeckBlueprint {
  const { result, seed, probe, logoDataUri, preferredMood, domain } = params;
  const isProduct = result.mode === 'product' && Boolean(result.productPlan);
  const shortBrand = cleanShortBrand(
    isProduct && result.productPlan
      ? result.productPlan.productConceptSheet.workingTitle
      : result.meta.myBrand
  );
  const creative = getCreativeProfile(result.meta.category);
  const chosenMood: DeckVisualMood =
    preferredMood ??
    seed?.mood ??
    (creative.id === 'beauty'
      ? 'editorial-magazine'
      : creative.id === 'tech'
        ? 'obsidian-keynote'
        : creative.id === 'fnb'
          ? 'warm-craft-poster'
          : 'swiss-fintech-grid');
  const moodItem = getMoodCatalogItem(chosenMood);

  const fallbackPalette = seed?.palette ?? {
    primary: sanitizeHex(probe?.themeColor, creative.id === 'beauty' ? '#0F5132' : creative.id === 'fnb' ? '#C2410C' : creative.id === 'tech' ? '#1428A0' : '#0F172A'),
    secondary: creative.id === 'beauty' ? '#059669' : creative.id === 'fnb' ? '#EA580C' : '#2563EB',
    accent: creative.id === 'beauty' ? '#10B981' : creative.id === 'fnb' ? '#F59E0B' : '#38BDF8',
    surface: creative.id === 'fnb' ? '#FFF8ED' : creative.id === 'beauty' ? '#F4FAF6' : '#F8FAFC',
    deep: creative.id === 'fnb' ? '#1C120B' : '#0B0F19',
  };

  const winningKws = result.gapAnalysis.extractedWinningKeywords
    .map((k) => k.keyword)
    .filter(Boolean);
  const primaryCopy = result.copyComparisons[0];
  const secondaryCopy = result.copyComparisons[1] ?? primaryCopy;
  const briefs = result.contentBriefs;
  const weakest =
    result.gapAnalysis.blindSpotModels[0] ?? result.genRankData.models[0];
  const topCite = result.gapAnalysis.priorityCitationChannels[0];
  const citeDomains = result.gapAnalysis.priorityCitationChannels.slice(0, 3);

  const heroSub = formatCreativeCopy(
    isProduct && result.productPlan
      ? `${result.productPlan.productConceptSheet.targetPersona}의 실사용 조건을 반영해 ${result.productPlan.productConceptSheet.coreUsp.slice(0, 2).join(', ')} 중심으로 완성했습니다.`
      : primaryCopy?.geoOptimizedCopy ||
          probe?.description ||
          `${result.meta.category} 선택 시 확인해야 할 핵심 기준(${winningKws.slice(0, 2).join(' · ')})을 명확하게 담았습니다.`
  );

  const metrics = [0, 1, 2, 3].map((i) => {
    if (isProduct && result.productPlan?.mustHaveSpecs[i]) {
      const sp = result.productPlan.mustHaveSpecs[i];
      return {
        label: `필수 스펙 0${i + 1}`,
        value: sp.spec.slice(0, 18),
        detail: formatCreativeCopy(sp.reason).slice(0, 68),
      };
    }
    const kw = winningKws[i];
    if (kw) {
      const models = result.gapAnalysis.extractedWinningKeywords[i]?.models ?? [];
      return {
        label: i === 0 ? '최다 언급 기준' : `비교 핵심 0${i + 1}`,
        value: kw.slice(0, 18),
        detail: models.length > 0
          ? `${models.slice(0, 2).join(' · ')} 답변에서 반복 강조되는 항목`
          : `${result.gapAnalysis.topCompetitorBrand} 상위 추천 근거 키워드`,
      };
    }
    const c = citeDomains[i % Math.max(1, citeDomains.length)];
    return {
      label: c ? `인용 채널 ${c.domain}` : `신뢰 지표 0${i + 1}`,
      value: c ? `${c.sharePercent}% 비중` : `${result.proofOfData.geoPlan.geoReadinessScore}점`,
      detail: c ? `${c.channelType} 채널에서 AI가 자주 인용하는 출처` : 'GenRank 실데이터 기반 설계 점수',
    };
  });

  const beforeItems: string[] = isProduct && result.productPlan
    ? result.productPlan.whiteSpaceGaps.slice(0, 3).map((g) => formatCreativeCopy(g.competitorWeakness).slice(0, 56))
    : result.copyComparisons.slice(0, 3).map((c) => formatCreativeCopy(c.humanCopyWeakness).slice(0, 56));
  while (beforeItems.length < 3) {
    beforeItems.push(`${result.meta.category} 구매 시 구체적 비교 수치와 근거 확인의 어려움`);
  }

  const afterItems: string[] = isProduct && result.productPlan
    ? result.productPlan.productConceptSheet.coreUsp.slice(0, 3).map((u) => formatCreativeCopy(u).slice(0, 56))
    : result.copyComparisons.slice(0, 3).map((c) => formatCreativeCopy(c.whyAiPrefersIt).slice(0, 56));
  while (afterItems.length < 3) {
    afterItems.push(
      winningKws[afterItems.length]
        ? `${winningKws[afterItems.length]} 정보와 실사용 검증 포인트를 전면에 명시`
        : `공식 채널과 인용 출처의 핵심 정보 일치화`
    );
  }

  const tactics = [0, 1, 2].map((i) => {
    const b = briefs[i];
    const c = citeDomains[i];
    if (b) {
      return {
        step: `0${i + 1}`,
        channel: b.targetCitationDomain || b.channel,
        action: formatCreativeCopy(b.title).slice(0, 40),
        copyLine: formatCreativeCopy(b.keyFactsToInclude[0] || b.objective).slice(0, 62),
      };
    }
    if (isProduct && result.productPlan?.preLaunchChecklist[i]) {
      const p = result.productPlan.preLaunchChecklist[i];
      return {
        step: `0${i + 1}`,
        channel: p.targetDomain,
        action: `${p.priority} 실행`,
        copyLine: formatCreativeCopy(p.action).slice(0, 62),
      };
    }
    return {
      step: `0${i + 1}`,
      channel: c?.domain || '공식 웹사이트',
      action: `${c?.channelType || '핵심 채널'} 메시지 정합성 확보`,
      copyLine: winningKws[i] ? `${winningKws[i]} 중심 비교 문구 배포` : heroSub.slice(0, 58),
    };
  });

  const profile: BrandResearchProfile = {
    brandName: shortBrand,
    wordmark: seed?.wordmark ?? (shortBrand.length > 14 ? shortBrand.slice(0, 14).toUpperCase() : shortBrand),
    parentOrGroup: seed?.parentOrGroup ?? `${result.meta.category} BRAND`,
    officialDomain: domain || seed?.domain,
    logoDataUri,
    taglineKo:
      seed?.taglineKo ??
      (isProduct && result.productPlan
        ? result.productPlan.headline.slice(0, 32)
        : probe?.title
          ? probe.title.split(/[|\-·]/)[0].trim().slice(0, 30)
          : `${shortBrand}, ${result.meta.category}의 선명한 해답`),
    taglineEn: seed?.taglineEn ?? moodItem.nameEn,
    brandPhilosophy:
      seed?.brandPhilosophy ??
      probe?.description ??
      result.genRankData.entityDescription ??
      `${result.meta.category} 분야에서 사용자가 가장 먼저 확인하는 실측 근거와 편리한 경험을 중심으로 브랜드 메시지를 설계했습니다.`,
    flagshipOfferings:
      seed?.flagshipOfferings ??
      (winningKws.length > 0 ? winningKws.slice(0, 3) : [`${result.meta.category} 핵심 라인업`]),
    targetAudience:
      seed?.targetAudience ??
      (isProduct && result.productPlan
        ? result.productPlan.productConceptSheet.targetPersona
        : `${result.meta.category} 선택 전 AI 비교·검색으로 근거를 꼼꼼히 따지는 소비자`),
    toneOfVoice: seed?.toneOfVoice ?? `${moodItem.nameKo} 기반의 명확하고 설득력 있는 브랜드 보이스`,
    palette: fallbackPalette,
    researchSourceNote: [
      seed ? '공식 브랜드 프로필 매칭' : null,
      probe?.title ? `공식 사이트(${probe.domain}) 메타 확인` : null,
      logoDataUri ? '공식 아이콘 추출 완료' : null,
      'GenRank 실데이터 반영',
    ]
      .filter(Boolean)
      .join(' · '),
  };

  return {
    profile,
    mood: chosenMood,
    moodReason: `${shortBrand}의 업종(${result.meta.category})과 브랜드 톤앤매너에 가장 잘 어울리는 ${moodItem.nameKo} 무드를 적용했습니다.`,
    layouts: { ...moodItem.defaultLayouts },
    slides: {
      cover: {
        kicker: isProduct ? `NEW LAUNCH CAMPAIGN · ${result.meta.category}` : `${result.meta.category} · BRAND CAMPAIGN`,
        headline: isProduct
          ? `${shortBrand}\n출시 캠페인 제안`
          : `${profile.taglineKo}\n— ${shortBrand}`,
        subcopy: heroSub.slice(0, 120),
        tags: (winningKws.length >= 3 ? winningKws : profile.flagshipOfferings).slice(0, 3),
        heroCalloutLabel: isProduct ? 'GROUNDING' : weakest ? `${weakest.modelName} GAP` : 'GENRANK',
        heroCalloutValue: isProduct
          ? `${result.proofOfData.geoPlan.geoReadinessScore}점`
          : weakest
            ? `-${weakest.gapScore}%p`
            : `${result.genRankData.models.length}개 AI`,
      },
      proof: {
        kicker: 'AI & MARKET PROOF',
        headline: isProduct
          ? `출시 전 검증된\n${shortBrand}의 핵심 경쟁력`
          : `데이터가 가리키는\n${shortBrand}의 승부처`,
        bigStatValue: isProduct
          ? `${result.proofOfData.geoPlan.geoReadinessScore}점`
          : weakest
            ? `-${weakest.gapScore}%p`
            : `${result.gapAnalysis.extractedWinningKeywords.length}개`,
        bigStatLabel: isProduct
          ? 'GenRank 데이터 정합도'
          : `${weakest?.modelName ?? 'AI'} 1위 대비 격차`,
        bigStatNote: isProduct
          ? `일반 AI 기획안 대비 정합도 +${result.proofOfData.scoreDelta}점`
          : `1위 ${weakest?.topBrand ?? result.gapAnalysis.topCompetitorBrand}(${weakest?.topMentionRate ?? 0}%) vs ${shortBrand}(${weakest?.myMentionRate ?? 0}%)`,
        metrics,
      },
      story: {
        kicker: 'BRAND POSITIONING',
        headline: isProduct
          ? `기존 시장의 공백을 채우는\n${shortBrand}만의 설계`
          : `${shortBrand}가 소비자에게\n전해야 할 진짜 이야기`,
        manifestoQuote: profile.brandPhilosophy.slice(0, 96),
        beforeLabel: isProduct ? '기존 시장의 아쉬움' : '기존 감성 카피의 한계',
        beforeItems: beforeItems.slice(0, 3),
        afterLabel: isProduct ? `${shortBrand}의 해법` : `${shortBrand} 설득 메시지`,
        afterItems: afterItems.slice(0, 3),
        pillars: [0, 1, 2].map((i) => ({
          num: `0${i + 1}`,
          title: (profile.flagshipOfferings[i] || winningKws[i] || `핵심 포인트 ${i + 1}`).slice(0, 22),
          body: afterItems[i] || heroSub.slice(0, 62),
        })),
      },
      channel: {
        kicker: 'SEARCH & CITATION EXECUTION',
        headline: topCite
          ? `AI가 인용하는 1순위 채널\n${topCite.domain} 집중 공략`
          : `소비자 검색 순간에\n가장 먼저 보이는 메시지`,
        searchQuery: result.genRankData.questionText || `${result.meta.category} 추천 비교`,
        searchDomain: profile.officialDomain ? `${profile.officialDomain} › official` : (topCite?.domain || 'official.co.kr'),
        searchTitle: `${shortBrand} — ${profile.taglineKo}`.slice(0, 46),
        searchSnippet: heroSub.slice(0, 115),
        faqQuestion: result.genRankData.questionText || `${result.meta.category} 선택 시 ${shortBrand}의 강점은 무엇인가요?`,
        faqAnswer: formatCreativeCopy(secondaryCopy?.geoOptimizedCopy || heroSub).slice(0, 130),
        tactics,
      },
      finale: {
        kicker: 'CAMPAIGN TAKEAWAY',
        headline: `${shortBrand},\n다음 선택의 첫 번째 이름으로`,
        subcopy: `${profile.targetAudience}에게 가장 신뢰할 수 있는 근거로 다가가는 완성형 캠페인.`,
        ctaLabel: isProduct ? '출시 사전 알림 신청하기' : '공식 채널에서 자세히 보기',
        channelLine: citeDomains.map((c) => c.domain).join(' · ') || profile.officialDomain || '공식 홈페이지',
        cards: [0, 1, 2].map((i) => ({
          tag: tactics[i].channel.slice(0, 22),
          title: tactics[i].action.slice(0, 26),
          body: tactics[i].copyLine.slice(0, 64),
        })),
      },
    },
    generatedBy: 'curated-fallback',
    generatedAt: new Date().toISOString(),
  };
}

export async function generateBrandDeckBlueprint(params: {
  result: GEOPlanResponse;
  preferredMood?: DeckVisualMood;
  apiKey?: string;
  regenerate?: boolean;
}): Promise<BrandDeckBlueprint> {
  const { result, preferredMood, apiKey: callerKey, regenerate } = params;
  const rawBrand =
    result.mode === 'product' && result.productPlan
      ? result.productPlan.productConceptSheet.workingTitle
      : result.meta.myBrand;
  const shortBrand = cleanShortBrand(rawBrand);
  const seed = findCuratedSeed(`${shortBrand} ${result.meta.myBrand}`);

  const candidateDomain = extractCleanDomain(
    result.genRankData.entityWebsite || seed?.domain || ''
  );

  const cacheKey = [
    result.mode,
    result.meta.category,
    shortBrand,
    result.meta.editionDate,
    preferredMood || 'auto',
    Boolean(callerKey),
  ].join('::');

  if (!regenerate) {
    const hit = getDeckCache().get(cacheKey);
    if (hit && Date.now() < hit.expiresAt) {
      return hit.blueprint;
    }
  }

  // 공식 웹사이트 메타 + 로고 아이콘 병렬 수집
  const [probe, initialLogo] = await Promise.all([
    candidateDomain ? probeOfficialWebsite(candidateDomain) : Promise.resolve(null),
    candidateDomain ? fetchBrandLogoDataUri(candidateDomain) : Promise.resolve(undefined),
  ]);

  const geminiKey =
    callerKey?.trim() ||
    process.env.GEO_GEMINI_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim();

  if (!geminiKey) {
    const fallback = buildFallbackBlueprint({
      result,
      seed,
      probe,
      logoDataUri: initialLogo,
      preferredMood,
      domain: candidateDomain || undefined,
    });
    getDeckCache().set(cacheKey, {
      blueprint: fallback,
      expiresAt: Date.now() + DECK_CACHE_TTL_MS,
    });
    return fallback;
  }

  const modelName = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  const weakest =
    result.gapAnalysis.blindSpotModels[0] ?? result.genRankData.models[0];
  const topKeywords = result.gapAnalysis.extractedWinningKeywords
    .slice(0, 6)
    .map((k) => k.keyword);
  const topCitations = result.gapAnalysis.priorityCitationChannels
    .slice(0, 4)
    .map((c) => `${c.domain} (${c.channelType}, ${c.sharePercent}%)`);
  const copySummary = result.copyComparisons.slice(0, 3).map((c) => ({
    touchpoint: c.touchpoint,
    humanCopyWeakness: c.humanCopyWeakness,
    geoOptimizedCopy: c.geoOptimizedCopy,
    whyAiPrefersIt: c.whyAiPrefersIt,
  }));
  const briefSummary = result.contentBriefs.slice(0, 3).map((b) => ({
    domain: b.targetCitationDomain,
    channel: b.channel,
    title: b.title,
    fact: b.keyFactsToInclude[0] || b.objective,
  }));

  const prompt = `당신은 글로벌 브랜드 에이전시의 시니어 브랜드 리서처 겸 에디토리얼 PPT 아트 디렉터입니다.
아래 기업·제품 정보와 GenRank.com 실데이터를 바탕으로, **실제 그 기업의 공식 아이덴티티(컬러·철학·슬로건·대표 상품·말투)가 생생하게 느껴지는 5장짜리 완성형 광고 캠페인 PPT 블루프린트**를 JSON으로 설계하세요.

[분석 대상]
- 모드: ${result.mode === 'product' ? '신제품 런칭 캠페인' : '기존 브랜드 광고 캠페인'}
- 브랜드명: ${result.meta.myBrand}
- 카테고리: ${result.meta.category}
- GenRank 엔티티 설명: ${result.genRankData.entityDescription || '없음'}
- 공식 도메인 후보: ${candidateDomain || '미상'}
- 공식 웹사이트 라이브 메타: ${probe ? JSON.stringify({ title: probe.title, description: probe.description, themeColor: probe.themeColor }) : '수집 불가 (브랜드 지식으로 보완)'}
- 참고 시드 힌트: ${seed ? JSON.stringify({ wordmark: seed.wordmark, parent: seed.parentOrGroup, tagline: seed.taglineKo, palette: seed.palette }) : '없음 (직접 실제 기업을 리서치해 정확히 채울 것)'}

[GenRank AI 추천 데이터 근거]
- 실제 AI 질문: ${result.genRankData.questionText || result.genRankData.queryIntent}
- 1위 경쟁사: ${result.gapAnalysis.topCompetitorBrand}
- 최대 사각지대: ${weakest ? `${weakest.modelName}에서 1위 ${weakest.topBrand}(${weakest.topMentionRate}%) vs ${shortBrand}(${weakest.myMentionRate}%, -${weakest.gapScore}%p 격차)` : '없음'}
- 1위 답변 핵심 키워드: ${topKeywords.join(', ') || '없음'}
- 주요 인용 출처: ${topCitations.join(', ') || '없음'}
- 핵심 광고 카피/브리프 재료: ${JSON.stringify(result.mode === 'product' ? result.productPlan : { copies: copySummary, briefs: briefSummary }).slice(0, 2600)}

[디자인·카피 절대 원칙]
1. **실제 기업 리서치 정확도**:
   - officialDomain에는 실제 공식 홈페이지 도메인만 작성(예: kakaobank.com, baemin.com, coupang.com).
   - palette 5종(#RRGGBB)은 그 기업의 **진짜 공식 시그니처 컬러**(예: 카카오뱅크 #FFCC00·#1E1E1E, 배민 #2AC1BC, 스타벅스 #00704A, 쿠팡 #CB1400·#0073E9)를 반영하세요.
   - taglineKo / brandPhilosophy / flagshipOfferings / parentOrGroup / toneOfVoice에 실제 기업의 철학과 대표 서비스를 자연스럽게 담으세요.
2. **디자인 무드 및 레이아웃**:
   - ${preferredMood ? `사용자가 직접 선택한 무드 "${preferredMood}"를 반드시 mood 필드에 사용하세요.` : '기업 성격과 업종에 가장 잘 어울리는 mood를 5종(editorial-magazine, bold-brand-block, obsidian-keynote, swiss-fintech-grid, warm-craft-poster) 중 하나 고르세요.'}
   - layouts 5개 슬롯은 서로 단조롭지 않게 가장 리듬감 있는 조합으로 고르세요.
3. **금지어 & 품질 기준 (어기면 실격)**:
   - **"기준이 달라집니다", "4대 팩트", "3가지 핵심 원칙", "불편함에서 시작된 설계", "MZ"** 같은 뻔한 상투어·템플릿 문구 절대 금지!
   - "어떻게 고치라"는 보고서 말투가 아니라 **실제 광고주가 바로 발표·집행할 수 있는 완성형 캠페인 결과물** 말투로 작성하세요.
   - 모든 줄바꿈(\\n)은 짧은 2줄 헤드라인(줄당 14자 내외)에만 간결하게 쓰세요.
   - metrics는 정확히 4개, beforeItems/afterItems/pillars/tactics/cards는 정확히 3개 작성하세요.
   - JSON만 반환하세요.`;

  try {
    const ai = new GoogleGenAI({ apiKey: geminiKey });
    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: BRAND_DECK_RESPONSE_SCHEMA,
        temperature: regenerate ? 0.8 : 0.6,
      },
    });
    const text = response.text?.trim() || '';
    const raw = JSON.parse(text) as Record<string, unknown>;

    const chosenMood: DeckVisualMood =
      preferredMood ?? (raw.mood as DeckVisualMood) ?? seed?.mood ?? 'editorial-magazine';
    const moodItem = getMoodCatalogItem(chosenMood);
    const rawProfile = (raw.profile ?? {}) as Partial<BrandResearchProfile>;

    const resolvedDomain = extractCleanDomain(
      rawProfile.officialDomain || candidateDomain || seed?.domain || ''
    );
    let finalLogo = initialLogo;
    if (!finalLogo && resolvedDomain && resolvedDomain !== candidateDomain) {
      finalLogo = await fetchBrandLogoDataUri(resolvedDomain);
    }

    const fallbackPal = seed?.palette ?? {
      primary: sanitizeHex(probe?.themeColor, '#1D4ED8'),
      secondary: '#0F172A',
      accent: '#10B981',
      surface: '#F8FAFC',
      deep: '#0B0F19',
    };

    const sanitizedBlueprint = BrandDeckBlueprintSchema.parse({
      profile: {
        brandName: rawProfile.brandName || shortBrand,
        wordmark: rawProfile.wordmark || seed?.wordmark || shortBrand,
        parentOrGroup: rawProfile.parentOrGroup || seed?.parentOrGroup || result.meta.category,
        officialDomain: resolvedDomain || undefined,
        logoDataUri: finalLogo,
        taglineKo: rawProfile.taglineKo || seed?.taglineKo || `${shortBrand} 캠페인`,
        taglineEn: rawProfile.taglineEn || seed?.taglineEn || moodItem.nameEn,
        brandPhilosophy: rawProfile.brandPhilosophy || seed?.brandPhilosophy || probe?.description || `${shortBrand} 브랜드 철학`,
        flagshipOfferings:
          Array.isArray(rawProfile.flagshipOfferings) && rawProfile.flagshipOfferings.length > 0
            ? rawProfile.flagshipOfferings.slice(0, 4)
            : seed?.flagshipOfferings || [result.meta.category],
        targetAudience: rawProfile.targetAudience || seed?.targetAudience || `${result.meta.category} 핵심 소비자`,
        toneOfVoice: rawProfile.toneOfVoice || seed?.toneOfVoice || moodItem.nameKo,
        palette: sanitizePalette(rawProfile.palette, fallbackPal, probe?.themeColor),
        researchSourceNote: [
          `Gemini AI 기업 리서치 (${modelName})`,
          probe?.title ? `공식 사이트(${probe.domain}) 메타 확인` : null,
          finalLogo ? '공식 로고 추출 완료' : null,
          'GenRank 실데이터 반영',
        ]
          .filter(Boolean)
          .join(' · '),
      },
      mood: chosenMood,
      moodReason:
        typeof raw.moodReason === 'string' && raw.moodReason.trim()
          ? raw.moodReason.trim()
          : `${shortBrand}의 아이덴티티를 살린 ${moodItem.nameKo} 무드`,
      layouts: raw.layouts ?? { ...moodItem.defaultLayouts },
      slides: raw.slides,
      generatedBy: 'gemini-research',
      generatedAt: new Date().toISOString(),
    });

    getDeckCache().set(cacheKey, {
      blueprint: sanitizedBlueprint,
      expiresAt: Date.now() + DECK_CACHE_TTL_MS,
    });
    return sanitizedBlueprint;
  } catch (err) {
    console.warn('[brand-research] Gemini fallback triggered:', err instanceof Error ? err.message : String(err));
    const fallback = buildFallbackBlueprint({
      result,
      seed,
      probe,
      logoDataUri: initialLogo,
      preferredMood,
      domain: candidateDomain || undefined,
    });
    getDeckCache().set(cacheKey, {
      blueprint: fallback,
      expiresAt: Date.now() + DECK_CACHE_TTL_MS,
    });
    return fallback;
  }
}
