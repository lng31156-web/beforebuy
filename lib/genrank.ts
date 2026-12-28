import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { formatEditionDate } from './theme';
import type {
  AIModelId,
  CitationDomain,
  CompetitorAnswer,
  GenRankData,
  ModelRanking,
} from './types';

/**
 * GenRank.com API v2 (v2.13.1) 공식 응답 인터페이스
 * 문서: https://www.genrank.com/api/v2/docs.md
 */
interface GenRankCategoryItem {
  key: string;
  name_ko: string;
  name_en: string;
  name_ja?: string | null;
  level: number;
  geo_mode: 'city' | 'metro' | 'country';
  parent_key?: string | null;
  questions: number;
  regional_questions?: number;
  brands: number;
  leaders?: Array<{
    id: string;
    slug: string;
    name: string;
    score: number;
  }>;
  match?: {
    kind: 'exact' | 'name' | 'question';
    score: number;
  };
}

interface GenRankEntitySearchItem {
  id: string;
  slug: string;
  name: string;
  type?: string;
  aliases?: string[];
  website?: string | null;
  categories?: Array<{
    key: string;
    name_ko: string;
    name_en: string;
    level: number;
  }>;
  score_summary?: {
    inclusion_rate_4w?: number;
    trials_4w?: number;
    mentions_4w?: number;
    questions?: number;
  };
  match?: {
    kind: string;
    score: number;
  };
}

interface GenRankEntityDetailResponse {
  entity?: {
    id: string;
    name: string;
    categories?: Array<{
      key: string;
      name_ko: string;
      name_en: string;
      level: number;
    }>;
  };
  questions?: Array<{
    slug: string;
    text: string;
    status: string;
    inclusion_rate_4w?: number;
    mean_rank?: number | null;
  }>;
}

interface GenRankEntityOverviewCategory {
  key: string;
  name_ko: string;
  name_en: string;
  level: number;
  rank: number;
  total?: number;
  score?: number;
  mentions_4w?: number;
  questions?: number;
}

interface GenRankEntityOverviewResponse {
  entity?: {
    id: string;
    slug?: string;
    name: string;
    website?: string | null;
    description?: string | null;
    categories?: Array<{
      key: string;
      name_ko: string;
      name_en: string;
      level: number;
    }>;
  };
  categories?: GenRankEntityOverviewCategory[];
  questions?: Array<{
    slug: string;
    text: string;
    status: string;
    inclusion_rate_4w?: number;
    mean_rank?: number | null;
  }>;
  sources?: Array<{
    domain: string;
    type?: string;
    answers: number;
  }>;
}

interface GenRankMatrixResponse {
  meta?: {
    methodology_version?: string;
    week_start?: string | null;
    generated_at?: string;
  };
  category: {
    key: string;
    name_ko: string;
    name_en: string;
  };
  window?: {
    from_week?: string;
    to_week?: string;
  };
  surfaces: Array<{
    model_id: string;
    name: string;
    role: 'scored' | 'observed';
    weight: number;
  }>;
  rows: Array<{
    id: string;
    slug: string;
    name: string;
    rank: number | null;
    pinned?: boolean;
    cells: Array<{
      model_id: string;
      trials: number;
      mentions: number;
    }>;
    total: {
      trials: number;
      mentions: number;
    };
  }>;
}

interface GenRankCitationsResponse {
  meta?: {
    methodology_version?: string;
  };
  week_start?: string | null;
  answers?: Array<{
    model_id: string;
    asked: number;
    answers: number;
    cited_answers: number;
  }>;
  domains: Array<{
    domain: string;
    type?: string | null;
    responses: number;
    questions: number;
    models: number;
    by_model?: Array<{
      model_id: string;
      responses: number;
      questions: number;
      answers: number;
    }>;
    urls?: Array<{
      url: string;
      title?: string | null;
      responses: number;
    }>;
  }>;
}

interface GenRankQuestionsResponse {
  questions: Array<{
    id: string;
    slug: string;
    text: string;
    intent?: string | null;
    status: 'active' | 'retired';
  }>;
}

interface GenRankQuestionResultsResponse {
  week_start?: string;
  methodology_version?: string;
  question: {
    slug: string;
    text: string;
  };
  entities?: Array<{
    id: string;
    slug: string;
    name: string;
  }>;
  responses: Array<{
    model_id: string;
    response_text?: string | null;
    status: 'ok' | 'empty' | 'failed';
    entities?: Array<{
      id: string;
      slug: string;
      name: string;
      rank: number;
    }>;
    citations?: Array<{
      url: string;
      domain: string;
      title?: string | null;
      type?: string | null;
    }>;
  }>;
}

interface GenRankEntityGraphResponse {
  sources?: Array<{
    domain: string;
    type?: string | null;
    answers: number;
    questions: number;
    surfaces: number;
  }>;
}

const DEFAULT_BASE_URL = 'https://www.genrank.com/api/v2';
const GENRANK_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6시간 (주간 갱신 인덱스 보호)

const MODEL_LABELS: Record<AIModelId, string> = {
  chatgpt: 'ChatGPT',
  naver_ai_briefing: '네이버 AI 브리핑',
  claude: 'Claude',
  gemini: 'Gemini',
  google_ai_overview: '구글 AI 개요',
  naver_ai_tab: '네이버 AI탭',
};

const SOURCE_TYPE_LABELS: Record<string, string> = {
  portal: '포털·블로그',
  social: '소셜·영상',
  community: '커뮤니티',
  directory: '리뷰·디렉터리',
  shopping: '쇼핑·커머스',
  media: '언론·매체',
  reference: '백과·레퍼런스',
  public: '공공·기관',
  other: '일반 웹',
};

export interface GenRankBrandSuggestion {
  id: string;
  slug: string;
  name: string;
  categoryKey: string;
  categoryNameKo: string;
  inclusionRate4w: number | null;
}

export interface GenRankCategorySuggestion {
  key: string;
  nameKo: string;
  brands: number;
  leaders: string[];
}

export class LiveApiKeyRequiredError extends Error {
  code = 'LIVE_API_KEY_REQUIRED' as const;
  constructor(message?: string) {
    super(
      message ||
        '임의 브랜드·카테고리의 실시간 GenRank.com 데이터 조회를 위해 상단 [실시간 API 키 연결]에서 GenRank API 키(무료 발급)를 입력해 주세요.'
    );
    this.name = 'LiveApiKeyRequiredError';
  }
}

declare global {
  var __genRankApiV2Cache: Map<string, { data: GenRankData; expiresAt: number }> | undefined;
  var __genRankSearchCache: Map<string, { items: unknown; expiresAt: number }> | undefined;
  var __genRankSnapshotsLoaded: Record<string, GenRankData> | null | undefined;
}

function getApiCache(): Map<string, { data: GenRankData; expiresAt: number }> {
  if (!globalThis.__genRankApiV2Cache) {
    globalThis.__genRankApiV2Cache = new Map();
  }
  return globalThis.__genRankApiV2Cache;
}

function getSearchCache(): Map<string, { items: unknown; expiresAt: number }> {
  if (!globalThis.__genRankSearchCache) {
    globalThis.__genRankSearchCache = new Map();
  }
  return globalThis.__genRankSearchCache;
}

function mapGenRankSurface(
  rawModelId: string,
  rawName?: string
): { modelId: AIModelId; modelName: string } {
  const id = (rawModelId || '').toLowerCase();
  const name = (rawName || '').toLowerCase();

  if (id.includes('openai/') || id.includes('gpt')) {
    return { modelId: 'chatgpt', modelName: MODEL_LABELS.chatgpt };
  }
  if (id.includes('naver-ai-overview') || name.includes('briefing')) {
    return { modelId: 'naver_ai_briefing', modelName: MODEL_LABELS.naver_ai_briefing };
  }
  if (id.includes('anthropic/') || id.includes('claude')) {
    return { modelId: 'claude', modelName: MODEL_LABELS.claude };
  }
  if (id.includes('google-ai-overview') || name.includes('overview')) {
    return { modelId: 'google_ai_overview', modelName: MODEL_LABELS.google_ai_overview };
  }
  if (id.includes('naver-ai-mode') || name.includes('ai tab')) {
    return { modelId: 'naver_ai_tab', modelName: MODEL_LABELS.naver_ai_tab };
  }
  return { modelId: 'gemini', modelName: MODEL_LABELS.gemini };
}

function mapSourceTypeKo(type?: string | null): string {
  if (!type) return '일반 웹';
  return SOURCE_TYPE_LABELS[type.toLowerCase()] || '일반 웹';
}

function normalizeForCompare(text: string): string {
  return (text || '').replace(/\s+/g, '').toLowerCase();
}

function tokenizeQuery(text: string): string[] {
  return (text || '')
    .split(/[\s,·/()+]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
}

async function genRankGet<T>(
  path: string,
  apiKey: string,
  baseUrl: string
): Promise<T> {
  const url = `${baseUrl}${path}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(15000),
    cache: 'no-store',
  });

  if (!res.ok) {
    let errBody: { error?: string; code?: string; retry_after_seconds?: number } = {};
    try {
      errBody = (await res.json()) as typeof errBody;
    } catch {
      // ignore non-JSON error body
    }

    if (res.status === 429) {
      const wait = errBody.retry_after_seconds ? ` (${errBody.retry_after_seconds}초 후 재시도)` : '';
      const kind = errBody.code === 'QUOTA_EXCEEDED' ? '일일/월간 호출 한도 초과' : '분당 요청 한도 초과';
      throw new Error(`GenRank.com API v2 ${kind}${wait}: ${errBody.error || res.statusText}`);
    }
    if (res.status === 401) {
      throw new Error('GenRank.com API v2 인증 실패(401): API 키가 유효하지 않거나 만료되었습니다.');
    }
    if (res.status === 403) {
      throw new Error('GenRank.com API v2 접근 거부(403): 호출 권한이 없는 엔드포인트입니다.');
    }
    if (res.status === 404) {
      throw new Error(`GenRank.com API v2 항목 없음(404): ${errBody.error || path}`);
    }
    throw new Error(
      `GenRank.com API v2 호출 실패 (${res.status}): ${errBody.error || res.statusText}`
    );
  }

  return (await res.json()) as T;
}

function cleanAnswerExcerpt(raw: string, maxLen = 280): string {
  const stripped = (raw || '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*/g, '')
    .replace(/\|[-:\s|]+\|/g, ' ')
    .replace(/---+/g, ' ')
    .replace(/\[\d+(?:,\s*\d+)*\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (stripped.length <= maxLen) return stripped;
  return `${stripped.slice(0, maxLen).trim()}…`;
}

const CURATED_FEATURE_TERMS = [
  '약산성',
  '저자극',
  '탈모 증상 완화',
  '두피 장벽',
  '두피 강화',
  '식약처',
  '카페인',
  '맥주효모',
  '바이오틴',
  '나이아신아마이드',
  '덱스판테놀',
  '살리실릭애씨드',
  '쿨링',
  '볼륨',
  '민감성 두피',
  '지성 두피',
  '인체 적용 시험',
  '올인원',
  '고온 스팀',
  '물걸레',
  '흡입력',
  '온수 세척',
  '자동 건조',
  '열풍 건조',
  '모서리 청소',
  '장애물 회피',
  '자동 먼지 비움',
  '직영 AS',
  'Knox 보안',
  '반려동물',
  '라거',
  '밀맥주',
  '맥아',
  '덴마크 맥아',
  '청량감',
  '탄산감',
  '부드러운 목넘김',
  '더블 숙성',
  '무알코올',
  '편의점 맥주',
  '안주 페어링',
  // 금융·핀테크
  '금리',
  '금리 비교',
  '파킹통장',
  '수수료 면제',
  '수수료 무료',
  '비대면',
  '비대면 개설',
  '즉시 이체',
  '모바일 앱',
  '체크카드',
  '캐시백',
  '포인트 현금화',
  '자동 적립',
  '모임통장',
  '적금',
  '예금',
  '신용대출',
  '환전',
  '연회비',
  '연회비 무료',
  // 커머스·배달
  '새벽배송',
  '무료배송',
  '당일배송',
  '빠른 배달',
  '로켓배송',
  '정기배송',
  '멤버십 혜택',
  '할인 쿠폰',
  '최저가 비교',
  // 커피·식음료
  '다크로스트',
  '라이트로스트',
  '스페셜티 원두',
  '산미 밸런스',
  '에스프레소',
  '디카페인',
  '저당',
  '고단백',
  // 앱·피트니스·리빙
  '오디오 가이드',
  'GPS 기록',
  '무료 플랜',
  '초보자 코스',
  '가성비',
  '공간 활용',
  '내구성',
];

const HEADING_NOISE_RE =
  /^(특징|추천|추천\s*(이유|대상|포인트|모델|제품|기준|조합|팁)|목적별|용도별|상황별|유형별|고르는\s*(팁|법)|선택\s*(팁|기준)|나중에\s*고려|고려하면\s*좋은|이런\s*분|장점|단점|장단점|총정리|비교\s*표|핵심\s*정리|한\s*줄\s*요약|tip\b|참고|참고할\s*점|비교|정리|요약|결론|주의|주의할\s*점|성분으로\s*고르기|핵심|가격대|저가형|중가형|고가형|앱이나\s*매장|팁|사용법|종합|총평|안주\s*상품|대용량\s*스낵|분류|구분|체크|문의|공식몰|예산|조건|출고가)/i;

const BILINGUAL_BRAND_RE = /^[가-힣0-9·\s]{2,12}\s+[A-Za-z][A-Za-z0-9\s.&'-]{2,}$/;
const DOMAIN_LIKE_RE = /\.[a-z]{2,}$/i;
const SENTENCE_END_RE = /(요|다|면|세요|습니다|해요|좋아요|있어요|돼요|추천합니다|됩니다)\.?$/;

function isCleanKeyword(raw: string, fallbackBrand: string): boolean {
  const s = raw.trim();
  if (s.length < 2 || s.length > 18) return false;
  if (s === fallbackBrand || s.toLowerCase() === fallbackBrand.toLowerCase()) return false;
  if (/[|<>{}`]/.test(s)) return false;
  if (/http|www\.|genrank\.com/i.test(s)) return false;
  if (DOMAIN_LIKE_RE.test(s)) return false;
  if (BILINGUAL_BRAND_RE.test(s)) return false;
  if (/^[\d\s.,:;'"%+-]+$/.test(s)) return false; // 숫자 및 단독 % 차단
  if (/^0\d/.test(s)) return false; // 잘린 연도(024년, 026년) 차단
  if (HEADING_NOISE_RE.test(s)) return false;
  if (SENTENCE_END_RE.test(s)) return false;
  return true;
}

const BARE_COUNT_RE =
  /^\d+\s*(종|가지|개|곳|위|명|분|원|회|대|년|월|일|주|단계|가지\s*이상|%)$/;

function matchesExcludedName(candidate: string, excludeNorms: string[]): boolean {
  const cNorm = normalizeForCompare(candidate);
  if (!cNorm || cNorm.length < 2) return false;
  const candidateTokens = candidate
    .split(/[\s·,/]+/)
    .map((tok) => normalizeForCompare(tok.replace(/(?:과|와|및|의|은|는|이|가)$/, '')))
    .filter((tok) => tok.length >= 2);
  for (const ex of excludeNorms) {
    if (!ex || ex.length < 2) continue;
    if (cNorm === ex) return true;
    if (candidateTokens.some((tok) => tok === ex)) return true;
    if (cNorm.length >= 4 && ex.length >= 4 && (ex.includes(cNorm) || cNorm.includes(ex))) {
      return true;
    }
  }
  return false;
}

function extractWinningKeywords(
  rawText: string,
  _citations: Array<{ domain: string; title?: string | null }>,
  fallbackBrand: string,
  excludeNames: string[] = []
): string[] {
  const keywords = new Set<string>();
  const excludeNorms = Array.from(
    new Set(
      [fallbackBrand, ...excludeNames]
        .map((n) => normalizeForCompare(n))
        .filter((n) => n.length >= 2)
    )
  );

  // 마크다운 표·링크·각주 제거본
  const cleanText = (rawText || '')
    .replace(/^\|.*\|$/gm, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\[\d+(?:,\s*\d+)*\]/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ');

  const canAdd = (term: string): boolean => {
    const trimmed = term.trim();
    if (!isCleanKeyword(trimmed, fallbackBrand)) return false;
    if (BARE_COUNT_RE.test(trimmed)) return false;
    if (matchesExcludedName(trimmed, excludeNorms)) return false;
    return true;
  };

  // 1) 정제된 물리적 스펙 단위 (단독 %·"7종" 제외) + 맥락 있는 한글 % 구절(예: 아라비카 100%, 적립률 5%)
  const specMatches = cleanText.matchAll(
    /(?<!\d)(?:pH\s*\d+(?:\.\d+)?|[1-9]\d{0,2}(?:,\d{3})*(?:\.\d+)?\s*(?:W|Pa|°C|℃|dB|ml|mL|mg|g|L|시간))(?!\d)/gi
  );
  for (const m of specMatches) {
    const clean = m[0].replace(/\s+/g, ' ').trim();
    if (canAdd(clean)) {
      keywords.add(clean);
      if (keywords.size >= 3) break;
    }
  }
  if (keywords.size < 3) {
    const ctxPctMatches = cleanText.matchAll(/[가-힣]{2,8}\s+[0-9]{1,3}(?:\.\d+)?%/g);
    for (const m of ctxPctMatches) {
      const clean = m[0].replace(/\s+/g, ' ').trim();
      if (
        canAdd(clean) &&
        !/^(약|최대|평균|약간|전체|비중|대비|전년|전월|전주|기준|이상|이하|미만|초과|수준|증가|감소|상승|하락|차지|만에|에서|보다|까지|부터)\s/.test(clean) &&
        !/^[가-힣]{1,7}(?:은|는|이|가|을|를|의|도|로|에서|만에|부터|까지)\s/.test(clean)
      ) {
        keywords.add(clean);
        if (keywords.size >= 3) break;
      }
    }
  }

  // 2) 원문에 실제 포함된 도메인 핵심 기능 키워드
  for (const term of CURATED_FEATURE_TERMS) {
    if (cleanText.includes(term) && canAdd(term)) {
      keywords.add(term);
      if (keywords.size >= 5) break;
    }
  }

  // 3) 목록 머리말 직후의 브랜드명 볼드(`1. **스트라바**`, `- **쿠팡 Coupang**`) 제거 후 볼드 핵심 구절 보강
  if (keywords.size < 5) {
    const boldStripped = cleanText.replace(
      /(?:^|\n)\s*(?:\d+[.)]|[-•*])\s*\*\*[^*\n]{1,36}\*\*/g,
      '\n'
    );
    const boldMatches = boldStripped.matchAll(/\*\*([^*]{2,26})\*\*/g);
    for (const m of boldMatches) {
      const clean = m[1]
        .replace(/^\d+\.\s*/, '')
        .replace(/^['"`“”‘’]+|['"`“”‘’]+$/g, '')
        .replace(/[:;,|]+$/g, '')
        .replace(/^[:;,|]+/g, '')
        .replace(/[()[\]]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (canAdd(clean) && !clean.includes('좋아한다면')) {
        keywords.add(clean);
        if (keywords.size >= 5) break;
      }
    }
  }

  return Array.from(keywords).slice(0, 5);
}

/**
 * GenRank /entities/{id}/overview의 실제 순위·언급량(mentions_4w) 기반으로
 * 브랜드의 진짜 주력 카테고리를 자동 선택합니다. (우연한 1회 언급 카테고리 배제)
 */
function pickPrimaryCategoryFromOverview(
  categories: GenRankEntityOverviewCategory[] | undefined,
  brandName = ''
): GenRankEntityOverviewCategory | null {
  if (!categories || categories.length === 0) return null;
  const nonRoot = categories.filter((c) => (c.level ?? 0) >= 2 && c.key !== 'orgs-brands');
  const basePool = nonRoot.length > 0 ? nonRoot : categories;
  const hint = brandName
    ? BRAND_CATEGORY_HINTS.find((h) => h.brandRe.test(brandName))
    : undefined;
  const hintPool = hint
    ? basePool.filter(
        (c) => hint.catKeyRe.test(c.key) || hint.catNameRe.test(c.name_ko || '')
      )
    : [];
  const pool = hintPool.length > 0 ? hintPool : basePool;
  const steady = pool.filter((c) => (c.mentions_4w ?? 0) >= 2);
  const candidates = steady.length > 0 ? steady : pool;

  const sorted = [...candidates].sort((a, b) => {
    const aRank = a.rank ?? 99999;
    const bRank = b.rank ?? 99999;
    if (aRank !== bRank) return aRank - bRank;
    const aLv = a.level ?? 0;
    const bLv = b.level ?? 0;
    if (bLv !== aLv) return bLv - aLv;
    const aM = a.mentions_4w ?? 0;
    const bM = b.mentions_4w ?? 0;
    if (bM !== aM) return bM - aM;
    return (b.questions ?? 0) - (a.questions ?? 0);
  });

  return sorted[0] ?? null;
}

const BRAND_CATEGORY_HINTS: Array<{ brandRe: RegExp; catKeyRe: RegExp; catNameRe: RegExp }> = [
  {
    brandRe: /뱅크|은행|금융|카드|페이|대출|투자|증권|보험|핀테크|토스|카카오페이|네이버페이|신한|국민|우리|하나|농협|기업은행/,
    catKeyRe: /^services-financial/i,
    catNameRe: /은행|뱅킹|대출|카드|금융|결제|포인트|투자|증권|보험/,
  },
  {
    brandRe: /배달|민족|배민|요기요|쿠팡이츠|컬리|마켓컬리|밀키트/,
    catKeyRe: /^services-food/i,
    catNameRe: /음식|배달|밀키트/,
  },
  {
    brandRe: /쿠팡|네이버쇼핑|11번가|지마켓|G마켓|SSG|무신사|당근/,
    catKeyRe: /ecommerce|shopping/i,
    catNameRe: /쇼핑|커머스|오픈마켓/,
  },
  {
    brandRe: /샴푸|트리트먼트|뷰티|선크림|화장품|스킨|로션|크림|세럼|앰플|마스크|올리브영|닥터지|라보에이치|라운드랩|구달|아토팜/,
    catKeyRe: /^products-beauty/i,
    catNameRe: /샴푸|탈모|스킨|뷰티|선케어|화장품|헤어|바디/,
  },
  {
    brandRe: /맥주|소주|커피|음료|식품|라면|과자|단백질|프로틴|그래놀라|우유|요거트|켈리|테라|카스/,
    catKeyRe: /^products-food/i,
    catNameRe: /맥주|음료|식품|커피|시리얼|단백질|건강/,
  },
  {
    brandRe: /청소기|공기청정기|에어컨|냉장고|세탁기|건조기|가전|로보락|비스포크|다이슨|위닉스|쿠쿠/,
    catKeyRe: /^products-home/i,
    catNameRe: /청소기|공기청정기|냉난방|가전|주방|생활/,
  },
];

function pickBestEntityCategory(
  categories: NonNullable<GenRankEntitySearchItem['categories']> | undefined,
  brandName: string
): { key: string; name_ko: string; name_en: string; level: number } | null {
  if (!categories || categories.length === 0) return null;

  const hint = BRAND_CATEGORY_HINTS.find((h) => h.brandRe.test(brandName));
  const hintMatchesLevel2 = Boolean(
    hint &&
      categories.some(
        (c) => (c.level ?? 0) === 2 && (hint.catKeyRe.test(c.key) || hint.catNameRe.test(c.name_ko || ''))
      )
  );
  const leaf = categories.filter((c) => (c.level ?? 0) >= 3);
  const midAndLeaf = categories.filter((c) => (c.level ?? 0) >= 2);
  const mid = categories.filter((c) => (c.level ?? 0) === 2);
  const pool = hintMatchesLevel2
    ? midAndLeaf
    : leaf.length > 0
      ? leaf
      : mid.length > 0
        ? mid
        : categories;

  const isCodingBrand = /코딩|부트캠프|개발|학원|교육|프로그래밍|스파르타|패스트캠퍼스/.test(brandName);

  const scored = [...pool].sort((a, b) => {
    const scoreOf = (c: { key: string; name_ko: string; level: number }) => {
      let s = (c.level ?? 0) * 10;
      if (c.key === 'services-education-coding' && !isCodingBrand) s -= 60;
      if (hint) {
        if (hint.catKeyRe.test(c.key)) s += 100;
        if (hint.catNameRe.test(c.name_ko || '')) s += 60;
        if (/banks|banking|은행|뱅킹/i.test(`${c.key} ${c.name_ko}`)) s += 20;
        if (/loans|대출|points|포인트|payments|결제/i.test(`${c.key} ${c.name_ko}`)) s += 12;
        if (/fitness|피트니스|운동/i.test(`${c.key} ${c.name_ko}`) && /뱅크|은행/.test(brandName)) s -= 40;
      }
      return s;
    };
    return scoreOf(b) - scoreOf(a);
  });

  return scored[0] ?? null;
}

function pickBestCategory(
  items: GenRankCategoryItem[],
  query: string
): GenRankCategoryItem | null {
  const withQuestions = items.filter((c) => c.questions > 0);
  const pool = withQuestions.length > 0 ? withQuestions : items;
  if (pool.length === 0) return null;

  const qNorm = normalizeForCompare(query);
  const kindRank = (kind?: string) =>
    kind === 'exact' ? 3 : kind === 'name' ? 2 : 1;

  return [...pool].sort((a, b) => {
    const aExact =
      normalizeForCompare(a.name_ko) === qNorm || normalizeForCompare(a.key) === qNorm
        ? 1
        : 0;
    const bExact =
      normalizeForCompare(b.name_ko) === qNorm || normalizeForCompare(b.key) === qNorm
        ? 1
        : 0;
    if (aExact !== bExact) return bExact - aExact;

    const kr = kindRank(b.match?.kind) - kindRank(a.match?.kind);
    if (kr !== 0) return kr;

    const sc = (b.match?.score ?? 0) - (a.match?.score ?? 0);
    if (Math.abs(sc) > 0.001) return sc;

    // 더 구체적인 하위 카테고리 우선
    if (b.level !== a.level) return b.level - a.level;
    return b.questions - a.questions;
  })[0];
}

function pickBestEntity(
  items: GenRankEntitySearchItem[],
  brandQuery: string,
  categoryKey?: string,
  allowFallbackToAll = false
): GenRankEntitySearchItem | null {
  if (items.length === 0) return null;
  const inCat = categoryKey
    ? items.filter((e) =>
        (e.categories ?? []).some((c) => c.key === categoryKey)
      )
    : [];
  const pool = inCat.length > 0 ? inCat : !categoryKey || allowFallbackToAll ? items : [];
  if (pool.length === 0) return null;

  const strippedQuery = brandQuery.replace(/\([^)]*\)/g, ' ').trim();
  const qNorm = normalizeForCompare(strippedQuery || brandQuery);
  return [...pool].sort((a, b) => {
    const aExact = normalizeForCompare(a.name) === qNorm ? 1 : 0;
    const bExact = normalizeForCompare(b.name) === qNorm ? 1 : 0;
    if (aExact !== bExact) return bExact - aExact;

    const aContains =
      normalizeForCompare(a.name).includes(qNorm) ||
      qNorm.includes(normalizeForCompare(a.name))
        ? 1
        : 0;
    const bContains =
      normalizeForCompare(b.name).includes(qNorm) ||
      qNorm.includes(normalizeForCompare(b.name))
        ? 1
        : 0;
    if (aContains !== bContains) return bContains - aContains;

    const sc = (b.match?.score ?? 0) - (a.match?.score ?? 0);
    if (Math.abs(sc) > 0.001) return sc;

    return (b.score_summary?.inclusion_rate_4w ?? 0) - (a.score_summary?.inclusion_rate_4w ?? 0);
  })[0];
}

async function searchCategoryWithFallback(
  category: string,
  apiKey: string,
  baseUrl: string
): Promise<GenRankCategoryItem | null> {
  const tokens = tokenizeQuery(category);
  const candidates = Array.from(
    new Set([
      category.trim(),
      ...(tokens.length > 1 ? [tokens[tokens.length - 1], tokens[0]] : []),
    ])
  ).filter((q) => q.length >= 2);

  for (const q of candidates) {
    const res = await genRankGet<{ categories: GenRankCategoryItem[] }>(
      `/categories?language=ko&q=${encodeURIComponent(q)}&limit=10`,
      apiKey,
      baseUrl
    );
    const picked = pickBestCategory(res.categories ?? [], q);
    if (picked) return picked;
  }
  return null;
}

async function searchEntitiesWithFallback(
  myBrand: string,
  apiKey: string,
  baseUrl: string
): Promise<GenRankEntitySearchItem[]> {
  const trimmed = myBrand.trim();
  if (trimmed.length < 2) return [];

  const withoutParens = trimmed.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  const tokens = tokenizeQuery(withoutParens || trimmed);
  const candidates = Array.from(
    new Set([
      withoutParens,
      trimmed,
      ...(tokens.length > 2 ? [`${tokens[0]} ${tokens[1]}`] : []),
      ...(tokens.length > 1 ? [tokens[0]] : []),
    ])
  ).filter((q) => q.length >= 2);

  for (const q of candidates) {
    const res = await genRankGet<{ entities: GenRankEntitySearchItem[] }>(
      `/entities/search?language=ko&q=${encodeURIComponent(q)}&limit=10`,
      apiKey,
      baseUrl
    );
    if (res.entities && res.entities.length > 0) {
      return res.entities;
    }
  }
  return [];
}

const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;

export async function searchGenRankCategories(
  q: string,
  apiKey?: string
): Promise<GenRankCategorySuggestion[]> {
  const trimmed = q.trim();
  if (trimmed.length < 2) return [];
  const resolvedKey = apiKey?.trim() || process.env.GENRANK_API_KEY?.trim();
  if (!resolvedKey) {
    throw new LiveApiKeyRequiredError();
  }
  const baseUrl = (process.env.GENRANK_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, '');
  const cacheKey = `cat::${baseUrl}::${normalizeForCompare(trimmed)}`;
  const cached = getSearchCache().get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.items as GenRankCategorySuggestion[];
  }
  const res = await genRankGet<{ categories: GenRankCategoryItem[] }>(
    `/categories?language=ko&q=${encodeURIComponent(trimmed)}&limit=8`,
    resolvedKey,
    baseUrl
  );
  const items: GenRankCategorySuggestion[] = (res.categories ?? []).slice(0, 8).map((c) => ({
    key: c.key,
    nameKo: c.name_ko || c.name_en || c.key,
    brands: c.brands ?? 0,
    leaders: (c.leaders ?? []).slice(0, 3).map((l) => l.name),
  }));
  getSearchCache().set(cacheKey, { items, expiresAt: Date.now() + SEARCH_CACHE_TTL_MS });
  return items;
}

export async function searchGenRankEntities(
  q: string,
  apiKey?: string
): Promise<GenRankBrandSuggestion[]> {
  const trimmed = q.trim();
  if (trimmed.length < 2) return [];
  const resolvedKey = apiKey?.trim() || process.env.GENRANK_API_KEY?.trim();
  if (!resolvedKey) {
    throw new LiveApiKeyRequiredError();
  }
  const baseUrl = (process.env.GENRANK_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, '');
  const cacheKey = `ent::v2::${baseUrl}::${normalizeForCompare(trimmed)}`;
  const cached = getSearchCache().get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.items as GenRankBrandSuggestion[];
  }
  const res = await genRankGet<{ entities: GenRankEntitySearchItem[] }>(
    `/entities/search?language=ko&q=${encodeURIComponent(trimmed)}&limit=15`,
    resolvedKey,
    baseUrl
  );
  const sorted = [...(res.entities ?? [])].sort((a, b) => {
    const aHasCat = (a.categories?.length ?? 0) > 0 ? 1 : 0;
    const bHasCat = (b.categories?.length ?? 0) > 0 ? 1 : 0;
    if (bHasCat !== aHasCat) return bHasCat - aHasCat;
    const aExact = a.match?.kind === 'exact' ? 1 : 0;
    const bExact = b.match?.kind === 'exact' ? 1 : 0;
    if (bExact !== aExact) return bExact - aExact;
    const aQ = a.score_summary?.questions ?? 0;
    const bQ = b.score_summary?.questions ?? 0;
    if (bQ !== aQ) return bQ - aQ;
    return (b.score_summary?.inclusion_rate_4w ?? 0) - (a.score_summary?.inclusion_rate_4w ?? 0);
  });
  const items: GenRankBrandSuggestion[] = sorted.slice(0, 8).map((e) => {
    const bestCat = pickBestEntityCategory(e.categories, e.name);
    return {
      id: e.id,
      slug: e.slug,
      name: e.name,
      categoryKey: bestCat?.key || '',
      categoryNameKo: bestCat?.name_ko || bestCat?.name_en || '',
      inclusionRate4w:
        typeof e.score_summary?.inclusion_rate_4w === 'number'
          ? Math.round(e.score_summary.inclusion_rate_4w * 100)
          : null,
    };
  });
  getSearchCache().set(cacheKey, { items, expiresAt: Date.now() + SEARCH_CACHE_TTL_MS });
  return items;
}

/**
 * 실제 GenRank.com API v2 (v2.13.1) 호출 함수
 */
export async function fetchGenRankFromApi(
  category: string,
  myBrand: string,
  opts?: {
    apiKey?: string;
    categoryKey?: string;
    entityId?: string;
    categoryExplicit?: boolean;
  }
): Promise<GenRankData> {
  const apiKey = opts?.apiKey?.trim() || process.env.GENRANK_API_KEY?.trim();
  const baseUrl = (process.env.GENRANK_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, '');

  if (!apiKey) {
    throw new LiveApiKeyRequiredError(
      'GENRANK_API_KEY가 설정되지 않았습니다. 상단 [실시간 API 키 연결]에서 GenRank.com API 키를 입력해 주세요.'
    );
  }

  const cacheKey = `v3::${baseUrl}::${opts?.categoryExplicit ? opts?.categoryKey || normalizeForCompare(category) : 'auto'}::${opts?.entityId || normalizeForCompare(myBrand)}`;
  const cached = getApiCache().get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  // 1 & 2. 카테고리 및 브랜드 검색 (entityId가 있으면 overview를 즉시 조회해 주력 카테고리 확정)
  const [catSearch, entityCandidates, preOverview] = await Promise.all([
    opts?.categoryExplicit && opts?.categoryKey
      ? Promise.resolve<GenRankCategoryItem | null>(null)
      : searchCategoryWithFallback(category, apiKey, baseUrl).catch(() => null),
    opts?.entityId
      ? Promise.resolve<GenRankEntitySearchItem[]>([])
      : searchEntitiesWithFallback(myBrand, apiKey, baseUrl),
    opts?.entityId
      ? genRankGet<GenRankEntityOverviewResponse>(
          `/entities/${encodeURIComponent(opts.entityId.trim())}/overview?language=ko`,
          apiKey,
          baseUrl
        ).catch(() => null)
      : Promise.resolve(null),
  ]);

  let categoryKey = opts?.categoryKey?.trim() || catSearch?.key;
  let categoryNameKo = catSearch?.name_ko || category;

  const matchedEntity = opts?.entityId
    ? ({ id: opts.entityId.trim(), name: myBrand } as GenRankEntitySearchItem)
    : pickBestEntity(entityCandidates, myBrand, categoryKey, !opts?.categoryExplicit);

  // overview가 아직 없으면 matchedEntity 기준으로 1회 조회 (/entities/{id} + /graph 통합 대체)
  const entityOverview =
    preOverview ??
    (matchedEntity
      ? await genRankGet<GenRankEntityOverviewResponse>(
          `/entities/${encodeURIComponent(matchedEntity.id)}/overview?language=ko`,
          apiKey,
          baseUrl
        ).catch(() => null)
      : null);

  // 사용자가 카테고리 드롭다운에서 명시적으로 고르지 않았다면,
  // overview.categories의 실제 순위·언급량(mentions_4w >= 2 우선) 기반으로 주력 카테고리 자동 확정
  if (!opts?.categoryExplicit && entityOverview?.categories?.length) {
    const primaryCat = pickPrimaryCategoryFromOverview(
      entityOverview.categories,
      entityOverview.entity?.name || myBrand
    );
    if (primaryCat) {
      categoryKey = primaryCat.key;
      categoryNameKo = primaryCat.name_ko || primaryCat.name_en || category;
    }
  }

  if (!categoryKey && entityCandidates[0]?.categories?.length) {
    const bestCat = pickBestEntityCategory(
      entityCandidates[0].categories,
      entityCandidates[0].name || myBrand
    );
    if (bestCat) {
      categoryKey = bestCat.key;
      categoryNameKo = bestCat.name_ko || category;
    }
  }

  if (!categoryKey) {
    throw new Error(`"${category}"에 해당하는 GenRank.com 카테고리를 찾지 못했습니다.`);
  }

  // 3, 4, 5. 확정된 주력 카테고리 기준으로 매트릭스 · 인용 출처 · 질문 목록 병렬 조회
  const pinParam = matchedEntity ? `&pin=${encodeURIComponent(matchedEntity.id)}` : '';
  const [matrix, citationsRes, questionsRes] = await Promise.all([
    genRankGet<GenRankMatrixResponse>(
      `/categories/${encodeURIComponent(categoryKey)}/matrix?language=ko&limit=15${pinParam}`,
      apiKey,
      baseUrl
    ),
    genRankGet<GenRankCitationsResponse>(
      `/categories/${encodeURIComponent(categoryKey)}/citations?language=ko&limit=8&urls=3`,
      apiKey,
      baseUrl
    ),
    genRankGet<GenRankQuestionsResponse>(
      `/categories/${encodeURIComponent(categoryKey)}/questions?language=ko&limit=15`,
      apiKey,
      baseUrl
    ),
  ]);

  if (matrix.category?.name_ko) {
    categoryNameKo = matrix.category.name_ko;
  }

  // 질문 선택 우선순위:
  // 1) overview.questions의 active 질문 중 확정된 카테고리 질문 목록과 교집합인 질문
  // 2) overview.questions의 active 질문 중 카테고리/브랜드 토큰 일치 또는 언급률 최고 질문
  // 3) 카테고리 질문 목록 중 카테고리/브랜드 토큰 일치 질문
  // 4) 최후 폴백: activeQuestions[0]
  const activeQuestions = (questionsRes.questions ?? []).filter((q) => q.status === 'active');
  const activeCatSlugs = new Set(activeQuestions.map((q) => q.slug));
  const entityActiveQuestions = (entityOverview?.questions ?? []).filter((q) => q.status === 'active');
  const catTokens = tokenizeQuery(categoryNameKo || category);
  const brandTokens = tokenizeQuery(myBrand);

  const entityCatIntersection = entityActiveQuestions
    .filter((q) => activeCatSlugs.has(q.slug))
    .sort((a, b) => (b.inclusion_rate_4w ?? 0) - (a.inclusion_rate_4w ?? 0));

  const entityBestMatch = [...entityActiveQuestions].sort((a, b) => {
    const scoreQ = (q: { text: string; inclusion_rate_4w?: number }) => {
      const tNorm = normalizeForCompare(q.text);
      let s = (q.inclusion_rate_4w ?? 0) * 100;
      if (catTokens.some((tok) => tNorm.includes(normalizeForCompare(tok)))) s += 30;
      if (brandTokens.some((tok) => tNorm.includes(normalizeForCompare(tok)))) s += 20;
      return s;
    };
    return scoreQ(b) - scoreQ(a);
  })[0];

  const selectedQuestion =
    entityCatIntersection[0] ??
    entityBestMatch ??
    activeQuestions.find((q) =>
      catTokens.some((tok) => normalizeForCompare(q.text).includes(normalizeForCompare(tok)))
    ) ??
    activeQuestions.find((q) =>
      brandTokens.some((tok) => normalizeForCompare(q.text).includes(normalizeForCompare(tok)))
    ) ??
    activeQuestions[0] ??
    null;

  // 6. 선택 질문 AI 원문 답변 조회
  const questionResults = selectedQuestion
    ? await genRankGet<GenRankQuestionResultsResponse>(
        `/questions/${encodeURIComponent(selectedQuestion.slug)}/results?language=ko`,
        apiKey,
        baseUrl
      ).catch(() => null)
    : null;

  // 모델별(6개 한국 AI 서비스) 순위·언급률·사각지대 산출
  const myRow = matchedEntity
    ? matrix.rows.find((r) => r.id === matchedEntity.id) ?? null
    : null;

  const models: ModelRanking[] = matrix.surfaces.map((surface) => {
    const mapped = mapGenRankSurface(surface.model_id, surface.name);
    const ranked = [...matrix.rows]
      .map((row) => {
        const cell = row.cells.find((c) => c.model_id === surface.model_id);
        return {
          row,
          trials: cell?.trials ?? 0,
          mentions: cell?.mentions ?? 0,
        };
      })
      .sort((a, b) => {
        if (b.mentions !== a.mentions) return b.mentions - a.mentions;
        return (a.row.rank ?? 9999) - (b.row.rank ?? 9999);
      });

    const topEntry = ranked[0];
    const trials = Math.max(1, topEntry?.trials ?? 1);
    const topMentionRate = Math.round(((topEntry?.mentions ?? 0) / trials) * 100);

    const myIdx = myRow ? ranked.findIndex((e) => e.row.id === myRow.id) : -1;
    const myMentions = myIdx >= 0 ? ranked[myIdx].mentions : 0;
    const myMentionRate = Math.round((myMentions / trials) * 100);
    const myRank = myIdx >= 0 && myMentions > 0 ? myIdx + 1 : null;
    const gapScore = Math.max(0, topMentionRate - myMentionRate);
    const isBlindSpot =
      myMentionRate === 0 || myRank === null || myRank >= 4 || gapScore >= 15;

    return {
      modelId: mapped.modelId,
      modelName: mapped.modelName,
      myRank,
      myMentionRate,
      topBrand: topEntry?.row.name || '1위 브랜드',
      topRank: 1,
      topMentionRate,
      gapScore,
      isBlindSpot,
      samplePrompt: selectedQuestion?.text || `${categoryNameKo} 추천해 줘`,
    };
  });

  // 경쟁사·엔티티명 제외 목록 (키워드 칩에 타사 브랜드명이 섞이는 것 방지)
  const excludeEntityNames = Array.from(
    new Set([
      myBrand,
      ...matrix.rows.map((r) => r.name),
      ...(questionResults?.entities ?? []).map((e) => e.name),
    ])
  ).filter(Boolean);

  // 상위 경쟁사 AI 답변 원문 추출 (최대 6건)
  const topCompetitors: CompetitorAnswer[] = [];
  if (questionResults?.responses) {
    const validResponses = questionResults.responses.filter(
      (r) =>
        r.status === 'ok' &&
        (r.response_text || '').trim().length > 0 &&
        (r.entities?.length ?? 0) > 0
    );

    for (const resp of validResponses.slice(0, 6)) {
      const mapped = mapGenRankSurface(resp.model_id);
      const topEnt = resp.entities?.[0];
      if (!topEnt) continue;
      const rankNum = (topEnt.rank === 1 || topEnt.rank === 2 || topEnt.rank === 3
        ? topEnt.rank
        : 3) as 1 | 2 | 3;
      const rawText = resp.response_text || '';
      const citeList = (resp.citations ?? []).filter(
        (c) => !/(^|\.)genrank\.com$/i.test(c.domain || '')
      );
      const respEntityNames = (resp.entities ?? []).map((e) => e.name);

      const citedReasons = citeList.slice(0, 2).map((c) =>
        c.title ? `${c.domain} — ${c.title}` : `${c.domain} 인용 출처`
      );
      if (citedReasons.length === 0) {
        citedReasons.push(`${mapped.modelName} 실측 답변에서 ${rankNum}위로 언급`);
      }

      const extracted = extractWinningKeywords(rawText, citeList, topEnt.name, [
        ...excludeEntityNames,
        ...respEntityNames,
      ]);
      topCompetitors.push({
        rank: rankNum,
        brandName: topEnt.name,
        modelId: mapped.modelId,
        modelName: mapped.modelName,
        rawAnswerExcerpt: cleanAnswerExcerpt(rawText, 280),
        winningKeywords: extracted,
        citedReasons,
      });
    }
  }

  // 전체 유효 키워드가 2개 미만일 때 도메인명이 아닌 깔끔한 기준 문구로 보강
  const totalUniqueKw = new Set(topCompetitors.flatMap((c) => c.winningKeywords)).size;
  if (totalUniqueKw < 2 && topCompetitors.length > 0) {
    topCompetitors[0].winningKeywords = Array.from(
      new Set([
        ...topCompetitors[0].winningKeywords,
        `${categoryNameKo} 핵심 비교 기준`,
        `${categoryNameKo} 실사용자 검증`,
      ])
    ).slice(0, 5);
  }

  // 인용 출처 도메인 비중 (상위 5개, genrank.com 자기 인용 제외)
  const graphSourceMap = new Map<string, number>();
  for (const s of entityOverview?.sources ?? []) {
    graphSourceMap.set(s.domain.toLowerCase(), s.answers);
  }
  const totalSurfaceAnswers = Math.max(
    1,
    (citationsRes.answers ?? []).reduce((sum, a) => sum + (a.answers || 0), 0)
  );

  const citations: CitationDomain[] = (citationsRes.domains ?? [])
    .filter((d) => !/(^|\.)genrank\.com$/i.test(d.domain || ''))
    .slice(0, 5)
    .map((d) => {
      const favoredModels = (d.by_model ?? [])
        .filter((b) => b.responses > 0)
        .sort((a, b) => b.responses - a.responses)
        .slice(0, 3)
        .map((b) => mapGenRankSurface(b.model_id).modelId);

      const sampleTitle =
        d.urls?.find((u) => u.title)?.title ||
        d.urls?.[0]?.url ||
        `${categoryNameKo} 관련 AI 인용 페이지`;

      return {
        domain: d.domain,
        channelType: mapSourceTypeKo(d.type),
        sharePercent: Math.max(
          1,
          Math.min(100, Math.round((d.responses / totalSurfaceAnswers) * 100))
        ),
        sampleTitle,
        topBrandMentions: d.responses,
        myBrandMentions: graphSourceMap.get(d.domain.toLowerCase()) ?? 0,
        favoredModels:
          favoredModels.length > 0 ? Array.from(new Set(favoredModels)) : ['chatgpt'],
      };
    });

  const editionRaw =
    matrix.window?.to_week || citationsRes.week_start || questionResults?.week_start;
  const fetchedAt = new Date().toISOString();

  const result: GenRankData = {
    category: categoryNameKo || category,
    myBrand,
    queryIntent:
      selectedQuestion?.text || `${categoryNameKo} 구매 전 AI 6개 서비스 추천·비교 질의`,
    fetchedAt,
    editionDate: formatEditionDate(editionRaw || fetchedAt),
    dataSource: 'genrank-v2',
    methodologyVersion:
      matrix.meta?.methodology_version || questionResults?.methodology_version,
    categoryKey,
    categoryNameKo,
    matchedEntityName: matchedEntity?.name,
    matchedEntityRank: myRow?.rank ?? null,
    entityWebsite: entityOverview?.entity?.website || matchedEntity?.website || undefined,
    entityDescription: entityOverview?.entity?.description || undefined,
    questionSlug: selectedQuestion?.slug,
    questionText: selectedQuestion?.text,
    snapshotCached: false,
    models,
    topCompetitors,
    citations,
  };

  getApiCache().set(cacheKey, {
    data: result,
    expiresAt: Date.now() + GENRANK_CACHE_TTL_MS,
  });

  return result;
}

/**
 * 프리셋 3종에 대응하는 리얼한 로컬 Mock 데이터셋
 */
const MOCK_PRESET_DATASETS: Record<string, GenRankData> = {
  'robot-vacuum': {
    category: '로봇청소기',
    myBrand: '삼성 비스포크 AI 스팀',
    queryIntent: '올인원 물걸레 로봇청소기 추천·흡입력·AS 비교 질의',
    fetchedAt: '2026-12-23T09:00:00.000Z',
    dataSource: 'mock',
    models: [
      {
        modelId: 'chatgpt',
        modelName: 'ChatGPT',
        myRank: null,
        myMentionRate: 8,
        topBrand: '로보락(Roborock)',
        topRank: 1,
        topMentionRate: 62,
        gapScore: 54,
        isBlindSpot: true,
        samplePrompt: '150만 원대 올인원 로봇청소기 추천해줘. 흡입력이랑 물걸레 자동 세척 기준으로 비교해줘.',
      },
      {
        modelId: 'claude',
        modelName: 'Claude',
        myRank: 4,
        myMentionRate: 14,
        topBrand: '로보락(Roborock)',
        topRank: 1,
        topMentionRate: 51,
        gapScore: 37,
        isBlindSpot: true,
        samplePrompt: '반려동물 키우는 집에서 쓰기 좋은 로봇청소기 브랜드 Top 3는?',
      },
      {
        modelId: 'gemini',
        modelName: 'Gemini',
        myRank: 2,
        myMentionRate: 31,
        topBrand: '로보락(Roborock)',
        topRank: 1,
        topMentionRate: 46,
        gapScore: 15,
        isBlindSpot: false,
        samplePrompt: '국내 AS와 보안 인증까지 고려한 로봇청소기 추천 목록 알려줘.',
      },
      {
        modelId: 'naver_ai_briefing',
        modelName: '네이버 AI 브리핑',
        myRank: 2,
        myMentionRate: 34,
        topBrand: '로보락(Roborock)',
        topRank: 1,
        topMentionRate: 41,
        gapScore: 7,
        isBlindSpot: false,
        samplePrompt: '비스포크 AI 스팀 vs 로보락 S8 MaxV 울트라 실사용 비교',
      },
    ],
    topCompetitors: [
      {
        rank: 1,
        brandName: '로보락(Roborock)',
        modelId: 'chatgpt',
        modelName: 'ChatGPT',
        rawAnswerExcerpt:
          '현재 국내 올인원 로봇청소기 중 가장 안정적인 선택은 로보락 S8 MaxV Ultra / Qrevo 계열입니다. 10,000Pa급 강력한 흡입력, FlexiArm 확장형 사이드 브러시·물걸레로 모서리 사각지대를 줄였고, 60°C 온수 세척과 열풍 건조 도크의 유지보수 완성도가 해외·국내 비교 테스트에서 일관되게 최상위권을 기록했습니다. 특히 3D 구조광 + RGB 카메라 기반 장애물 회피 안정성이 높게 평가됩니다.',
        winningKeywords: [
          '10,000Pa 흡입력',
          'FlexiArm 모서리 청소',
          '60°C 온수 세척·열풍 건조',
          '장애물 회피 안정성',
          '앱 매핑 완성도',
        ],
        citedReasons: [
          '실측 벤치마크 표(노써치·해외 RTINGS류)에서 수치형 스펙이 최상위권으로 반복 인용됨',
          '모서리 청소·온수 세척·장애물 회피의 3요소가 정량 비교 기사에 고정 템플릿으로 등장함',
        ],
      },
      {
        rank: 2,
        brandName: '드리미(Dreame)',
        modelId: 'chatgpt',
        modelName: 'ChatGPT',
        rawAnswerExcerpt:
          '가성비 대비 극대화된 스펙을 원한다면 드리미 X40 Ultra를 추천합니다. 최대 12,000Pa 흡입력과 로봇팔 확장 물걸레, 자동 직배수 키트 옵션으로 하이엔드 기능을 경쟁사 대비 합리적인 가격대에 제공합니다. 국내 실사용자 커뮤니티에서도 물걸레 밀착력과 털 엉킴 방지 브러시 평가가 긍정적입니다.',
        winningKeywords: [
          '12,000Pa 흡입력',
          '로봇팔 확장 물걸레',
          '자동 직배수 키트',
          '털 엉킴 방지 브러시',
        ],
        citedReasons: [
          '가격 대비 Pa 흡입력과 직배수 확장성 키워드가 구매 가이드에 자주 병기됨',
        ],
      },
      {
        rank: 3,
        brandName: '에코백스(ECOVACS)',
        modelId: 'claude',
        modelName: 'Claude',
        rawAnswerExcerpt:
          '에코백스 디봇 T30 프로 옴니는 컴팩트한 스테이션 높이와 트루엣지(TruEdge) 적응형 물걸레 설계 덕분에 좁은 아파트 구조에 적합합니다. 다만 앱 연결 안정성 측면에서는 로보락 대비 호불호가 갈려, 관리 편의성 중시 사용자는 비교 후 선택을 권장합니다.',
        winningKeywords: [
          '컴팩트 스테이션',
          '트루엣지 적응형 물걸레',
          '좁은 아파트 구조 적합',
        ],
        citedReasons: [
          '주거 형태(소형·신혼 아파트) 맞춤형 추천 질문에서 틈새 근거를 확보함',
        ],
      },
    ],
    citations: [
      {
        domain: 'nosearch.com',
        channelType: '전문 비교·리뷰 플랫폼',
        sharePercent: 28,
        sampleTitle: '2026 로봇청소기 추천 TOP 5 — 흡입력·물걸레 세척·장애물 회피 실측 비교',
        topBrandMentions: 19,
        myBrandMentions: 4,
        favoredModels: ['chatgpt', 'claude', 'gemini'],
      },
      {
        domain: 'namu.wiki',
        channelType: '위키·정보 아카이브',
        sharePercent: 18,
        sampleTitle: '로봇청소기 / 주요 브랜드 및 라인업별 스펙 총정리',
        topBrandMentions: 14,
        myBrandMentions: 3,
        favoredModels: ['chatgpt', 'claude'],
      },
      {
        domain: 'blog.naver.com',
        channelType: '실사용 블로그 리뷰',
        sharePercent: 21,
        sampleTitle: '6개월 실사용 로봇청소기 내돈내산 비교 (모서리·소음·세척력)',
        topBrandMentions: 16,
        myBrandMentions: 11,
        favoredModels: ['naver_ai_briefing', 'gemini'],
      },
      {
        domain: 'news.naver.com',
        channelType: 'IT·가전 언론보도',
        sharePercent: 17,
        sampleTitle: '로봇청소기 시장 점유율 분석… 스팀 살균 vs 초고흡입력 대결',
        topBrandMentions: 12,
        myBrandMentions: 9,
        favoredModels: ['gemini', 'naver_ai_briefing', 'chatgpt'],
      },
      {
        domain: 'rtings.com',
        channelType: '글로벌 정량 벤치마크',
        sharePercent: 16,
        sampleTitle: 'Best Robot Vacuums for Pet Hair & Mopping Performance Lab Test',
        topBrandMentions: 15,
        myBrandMentions: 2,
        favoredModels: ['chatgpt', 'claude'],
      },
    ],
  },

  'korean-beer': {
    category: '국산 맥주',
    myBrand: '켈리(Kelly)',
    queryIntent: '편의점·회식·안주별 국산 라거 맥주 추천 및 맛 특징 비교',
    fetchedAt: '2026-12-23T09:00:00.000Z',
    dataSource: 'mock',
    models: [
      {
        modelId: 'naver_ai_briefing',
        modelName: '네이버 AI 브리핑',
        myRank: 2,
        myMentionRate: 33,
        topBrand: '테라(TERRA)',
        topRank: 1,
        topMentionRate: 39,
        gapScore: 6,
        isBlindSpot: false,
        samplePrompt: '요즘 편의점 국산 맥주 인기 순위와 켈리 테라 맛 차이 알려줘',
      },
      {
        modelId: 'gemini',
        modelName: 'Gemini',
        myRank: 3,
        myMentionRate: 24,
        topBrand: '카스(Cass)',
        topRank: 1,
        topMentionRate: 44,
        gapScore: 20,
        isBlindSpot: false,
        samplePrompt: '치킨·삼겹살에 잘 어울리는 국산 맥주 브랜드 추천해줘',
      },
      {
        modelId: 'chatgpt',
        modelName: 'ChatGPT',
        myRank: 5,
        myMentionRate: 9,
        topBrand: '카스(Cass)',
        topRank: 1,
        topMentionRate: 53,
        gapScore: 44,
        isBlindSpot: true,
        samplePrompt: '한국 대표 국산 맥주 3가지를 맛 특징(탄산감·쓴맛·원재료) 중심으로 추천해줘',
      },
      {
        modelId: 'claude',
        modelName: 'Claude',
        myRank: 4,
        myMentionRate: 12,
        topBrand: '테라(TERRA)',
        topRank: 1,
        topMentionRate: 45,
        gapScore: 33,
        isBlindSpot: true,
        samplePrompt: '맥주 입문자도 부담 없이 마실 수 있는 국산 라거 브랜드는?',
      },
    ],
    topCompetitors: [
      {
        rank: 1,
        brandName: '카스(Cass)',
        modelId: 'chatgpt',
        modelName: 'ChatGPT',
        rawAnswerExcerpt:
          '한국에서 가장 대중적인 국산 맥주는 카스 프레시입니다. 콜드 브루(0°C 이하 저온 숙성 72시간) 공법으로 잡미를 최소화하고 강한 탄산감과 깔끔한 피니시를 구현해 치킨, 삼겹살, 매운 안주와 페어링 평가가 가장 높습니다. 전국 편의점·음식점 접근성 1위이자 도수 4.5%로 대중성이 검증되었습니다.',
        winningKeywords: [
          '0°C 저온 숙성 72시간',
          '강한 탄산감·깔끔한 피니시',
          '치킨·삼겹살 페어링',
          '도수 4.5% 대중성',
          '국내 점유율 1위',
        ],
        citedReasons: [
          '제조 공법 수치(72시간·0°C)와 맛 프로파일 형용사(탄산감·깔끔함)가 결합되어 인용됨',
          '음식 페어링 질문마다 카스·테라가 표준 기준점으로 반복 호출됨',
        ],
      },
      {
        rank: 2,
        brandName: '테라(TERRA)',
        modelId: 'claude',
        modelName: 'Claude',
        rawAnswerExcerpt:
          '테라는 호주 골든트라이앵글 청정맥아 100%와 발효 과정에서 생성된 리얼탄산을 강조한 라거입니다. 청량감과 조밀한 거품 유지력이 강점이며, 국내 식당 회식 및 소맥(테슬라) 조합에서 높은 인지도를 보유하고 있습니다.',
        winningKeywords: [
          '호주 청정맥아 100%',
          '리얼탄산',
          '조밀한 거품 유지력',
          '소맥(테슬라) 조합',
        ],
        citedReasons: [
          '원재료 출처(호주 청정맥아)와 음용 맥락(회식·소맥)의 연결이 명확함',
        ],
      },
      {
        rank: 3,
        brandName: '클라우드 크러시(Krush)',
        modelId: 'gemini',
        modelName: 'Gemini',
        rawAnswerExcerpt:
          '클라우드 크러시는 4세대 올몰트 라거를 표방하며 분리추출 유러피안 홉과 100% 올몰트 구성을 내세웁니다. 기존 국산 맥주 대비 과일향 아로마와 부드러운 목넘김을 찾는 2030 소비자 리뷰가 늘고 있습니다.',
        winningKeywords: [
          '4세대 올몰트 라거',
          '분리추출 유러피안 홉',
          '부드러운 목넘김',
        ],
        citedReasons: [
          '올몰트·홉 타입 등 테이스팅 노트형 문장이 위키·리뷰 기사에서 인용됨',
        ],
      },
    ],
    citations: [
      {
        domain: 'namu.wiki',
        channelType: '위키·정보 아카이브',
        sharePercent: 25,
        sampleTitle: '한국 맥주 / 주요 국산 라거 브랜드 및 원재료·공법 정리',
        topBrandMentions: 17,
        myBrandMentions: 5,
        favoredModels: ['chatgpt', 'claude'],
      },
      {
        domain: 'news.naver.com',
        channelType: '식음료·유통 언론보도',
        sharePercent: 22,
        sampleTitle: '편의점 국산 맥주 점유율 지각변동… 점유율·출고량·맛 비교',
        topBrandMentions: 15,
        myBrandMentions: 10,
        favoredModels: ['naver_ai_briefing', 'gemini'],
      },
      {
        domain: 'untappd.com',
        channelType: '글로벌 맥주 테이스팅 DB',
        sharePercent: 18,
        sampleTitle: 'Korean Adjunct Lager Rankings — ABV, IBU & Tasting Notes',
        topBrandMentions: 13,
        myBrandMentions: 2,
        favoredModels: ['chatgpt', 'claude'],
      },
      {
        domain: 'blog.naver.com',
        channelType: '푸드·주류 블로그',
        sharePercent: 20,
        sampleTitle: '카스 vs 테라 vs 켈리 블라인드 시음기 (탄산·쓴맛·안주 궁합)',
        topBrandMentions: 14,
        myBrandMentions: 12,
        favoredModels: ['naver_ai_briefing', 'gemini'],
      },
      {
        domain: 'esquirekorea.co.kr',
        channelType: '주류·라이프스타일 매거진',
        sharePercent: 15,
        sampleTitle: '안주별 국산 라거 페어링 가이드 2026',
        topBrandMentions: 9,
        myBrandMentions: 3,
        favoredModels: ['gemini', 'chatgpt'],
      },
    ],
  },

  'hair-loss-shampoo': {
    category: '탈모 샴푸',
    myBrand: '라보에이치(LABO-H)',
    queryIntent: '두피 타입별 탈모 완화 기능성 샴푸 추천·성분·임상 결과 비교',
    fetchedAt: '2026-12-23T09:00:00.000Z',
    dataSource: 'mock',
    models: [
      {
        modelId: 'chatgpt',
        modelName: 'ChatGPT',
        myRank: 4,
        myMentionRate: 13,
        topBrand: '닥터포헤어(Dr.FORHAIR)',
        topRank: 1,
        topMentionRate: 54,
        gapScore: 41,
        isBlindSpot: true,
        samplePrompt: '지성 두피용 탈모 완화 기능성 샴푸 추천해줘. 성분과 임상 수치 기준으로 비교해줘.',
      },
      {
        modelId: 'claude',
        modelName: 'Claude',
        myRank: 3,
        myMentionRate: 19,
        topBrand: '닥터포헤어(Dr.FORHAIR)',
        topRank: 1,
        topMentionRate: 48,
        gapScore: 29,
        isBlindSpot: true,
        samplePrompt: '식약처 보고 완료된 약산성 탈모 샴푸 중 자극이 적은 제품은?',
      },
      {
        modelId: 'gemini',
        modelName: 'Gemini',
        myRank: 2,
        myMentionRate: 30,
        topBrand: '닥터포헤어(Dr.FORHAIR)',
        topRank: 1,
        topMentionRate: 42,
        gapScore: 12,
        isBlindSpot: false,
        samplePrompt: '올리브영 탈모 샴푸 인기 브랜드 장단점 비교',
      },
      {
        modelId: 'naver_ai_briefing',
        modelName: '네이버 AI 브리핑',
        myRank: 2,
        myMentionRate: 36,
        topBrand: '닥터포헤어(Dr.FORHAIR)',
        topRank: 1,
        topMentionRate: 43,
        gapScore: 7,
        isBlindSpot: false,
        samplePrompt: '라보에이치 두피강화 샴푸 vs 닥터포헤어 폴리젠 후기 비교',
      },
    ],
    topCompetitors: [
      {
        rank: 1,
        brandName: '닥터포헤어(Dr.FORHAIR)',
        modelId: 'chatgpt',
        modelName: 'ChatGPT',
        rawAnswerExcerpt:
          '국내 탈모 완화 기능성 샴푸 분야에서 가장 자주 추천되는 브랜드는 닥터포헤어 폴리젠 샴푸입니다. 식약처 탈모 증상 완화 기능성 보고 성분(살리실릭애씨드·덱스판테놀·나이아신아마이드) 3종을 조합했고, 피지 개선·두피 탄력·모발 탈락 수 감소 인체적용시험 수치를 공개해 신뢰도가 높습니다. 화해·올리브영 랭킹 최상위 유지 기록과 글로벌 누적 판매량이 주요 선정 이유입니다.',
        winningKeywords: [
          '식약처 기능성 보고 3종 성분',
          '인체적용시험 모발 탈락 수 감소',
          '피지·두피 각질 개선 수치',
          '화해·올리브영 상위권 기록',
          '두피 타입별 라인업 분화',
        ],
        citedReasons: [
          '성분표(화해/공식몰)와 인체적용시험 결과(% 수치)가 LLM 답변에 그대로 요약됨',
          '지성·민감성·건성 두피별 하위 제품 매핑이 명확해 조건부 질문에서 우선 노출됨',
        ],
      },
      {
        rank: 2,
        brandName: 'TS샴푸',
        modelId: 'chatgpt',
        modelName: 'ChatGPT',
        rawAnswerExcerpt:
          'TS샴푸는 바이오틴·나이아신아마이드·징크피리치온 등 핵심 성분 인지도와 오랜 시장 점유율을 바탕으로 꾸준히 언급됩니다. 다만 향과 사용감 측면에서는 젊은 층 사이에서 호불호가 나뉩니다.',
        winningKeywords: [
          '바이오틴·나이아신아마이드',
          '오랜 시장 인지도',
          '고용량 가성비',
        ],
        citedReasons: [
          '탈모 샴푸 대명사급 누적 언론·커뮤니티 언급량 보유',
        ],
      },
      {
        rank: 3,
        brandName: '어노브·려 루트젠(Ryo)',
        modelId: 'claude',
        modelName: 'Claude',
        rawAnswerExcerpt:
          '여성용 탈모 완화나 정수리 볼륨 케어를 중시한다면 려 루트젠 같은 맞춤형 라인업이 대안으로 꼽힙니다. 약산성 pH와 저자극 테스트 완료 여부가 민감성 두피 질문에서 긍정적 요인으로 작용합니다.',
        winningKeywords: [
          '여성 맞춤 정수리 볼륨',
          '약산성 pH',
          '저자극 테스트 완료',
        ],
        citedReasons: [
          '성별·고민(볼륨/저자극) 세분화 쿼리에서 명확한 타깃 문구로 선택됨',
        ],
      },
    ],
    citations: [
      {
        domain: 'hwahae.co.kr',
        channelType: '성분·리뷰 분석 플랫폼',
        sharePercent: 27,
        sampleTitle: '탈모 완화 기능성 샴푸 랭킹 & 전성분·주의성분 비교',
        topBrandMentions: 21,
        myBrandMentions: 9,
        favoredModels: ['chatgpt', 'claude', 'gemini'],
      },
      {
        domain: 'oliveyoung.co.kr',
        channelType: '대표 커머스 랭킹·후기',
        sharePercent: 22,
        sampleTitle: '올리브영 헤어케어(탈모/두피) 베스트셀러 및 실구매 리뷰 요약',
        topBrandMentions: 18,
        myBrandMentions: 13,
        favoredModels: ['gemini', 'naver_ai_briefing', 'chatgpt'],
      },
      {
        domain: 'nedrug.mfds.go.kr',
        channelType: '공공기관(식약처) DB',
        sharePercent: 19,
        sampleTitle: '의약품안전나라 기능성화장품(탈모 증상 완화) 보고 현황',
        topBrandMentions: 14,
        myBrandMentions: 6,
        favoredModels: ['chatgpt', 'claude'],
      },
      {
        domain: 'blog.naver.com',
        channelType: '두피·뷰티 블로그 리뷰',
        sharePercent: 18,
        sampleTitle: '지성 두피 탈모 샴푸 4주 사용기 (거품·세정력·탈락 모발 비교)',
        topBrandMentions: 15,
        myBrandMentions: 12,
        favoredModels: ['naver_ai_briefing', 'gemini'],
      },
      {
        domain: 'news.naver.com',
        channelType: '뷰티·헬스 언론보도',
        sharePercent: 14,
        sampleTitle: '탈모 샴푸 시장, 성분 검증·임상 수치 경쟁 본격화',
        topBrandMentions: 11,
        myBrandMentions: 7,
        favoredModels: ['gemini', 'chatgpt'],
      },
    ],
  },
};

/**
 * 사용자가 커스텀 [카테고리 + 내 브랜드명]을 입력했을 때 Mock 모드에서 동작하는 동적 생성기
 */
export function buildDynamicMockGenRankData(
  category: string,
  myBrand: string
): GenRankData {
  const cleanCategory = category.trim();
  const cleanBrand = myBrand.trim();
  const topBrand = `${cleanCategory} 시장 1위 리딩 브랜드`;
  const secondBrand = `${cleanCategory} 가성비 챌린저 브랜드`;
  const thirdBrand = `${cleanCategory} 프리미엄 특화 브랜드`;

  return {
    category: cleanCategory,
    myBrand: cleanBrand,
    queryIntent: `${cleanCategory} 구매 전 AI 모델별 비교·추천 질의`,
    fetchedAt: new Date().toISOString(),
    dataSource: 'mock',
    models: [
      {
        modelId: 'chatgpt',
        modelName: 'ChatGPT',
        myRank: null,
        myMentionRate: 7,
        topBrand,
        topRank: 1,
        topMentionRate: 56,
        gapScore: 49,
        isBlindSpot: true,
        samplePrompt: `가성비와 성능 기준으로 ${cleanCategory} 추천해줘. 핵심 스펙 비교 표로 알려줘.`,
      },
      {
        modelId: 'claude',
        modelName: 'Claude',
        myRank: 4,
        myMentionRate: 15,
        topBrand,
        topRank: 1,
        topMentionRate: 46,
        gapScore: 31,
        isBlindSpot: true,
        samplePrompt: `처음 구매하는 사람을 위한 ${cleanCategory} 브랜드 장단점 비교`,
      },
      {
        modelId: 'gemini',
        modelName: 'Gemini',
        myRank: 2,
        myMentionRate: 28,
        topBrand,
        topRank: 1,
        topMentionRate: 42,
        gapScore: 14,
        isBlindSpot: false,
        samplePrompt: `국내에서 인기 있는 ${cleanCategory} Top 3와 구매 팁`,
      },
      {
        modelId: 'naver_ai_briefing',
        modelName: '네이버 AI 브리핑',
        myRank: 2,
        myMentionRate: 34,
        topBrand,
        topRank: 1,
        topMentionRate: 39,
        gapScore: 5,
        isBlindSpot: false,
        samplePrompt: `${cleanBrand} ${cleanCategory} 실사용 후기 및 비교`,
      },
    ],
    topCompetitors: [
      {
        rank: 1,
        brandName: topBrand,
        modelId: 'chatgpt',
        modelName: 'ChatGPT',
        rawAnswerExcerpt: `${cleanCategory} 분야에서 가장 안정적으로 추천되는 선택지는 ${topBrand}입니다. 제3자 비교 테스트에서 검증된 정량 스펙 수치, 명확한 AS·보증 정책, 그리고 실제 사용자 리뷰에서 반복 언급되는 핵심 내구성 지표가 강점으로 꼽힙니다.`,
        winningKeywords: [
          '정량 비교 테스트 1위',
          '핵심 스펙 수치 명시',
          '검증된 실사용 내구성',
          '투명한 보증·AS 정책',
        ],
        citedReasons: [
          '객관적 수치와 비교 표가 전문 리뷰 사이트 및 위키에 반복 수록됨',
          '구매 조건별 추천 질문(입문/프리미엄)에 모두 대응하는 FAQ 문서를 보유함',
        ],
      },
      {
        rank: 2,
        brandName: secondBrand,
        modelId: 'chatgpt',
        modelName: 'ChatGPT',
        rawAnswerExcerpt: `가격 대비 핵심 기능을 중시한다면 ${secondBrand}가 대안으로 자주 언급됩니다. 동일 가격대에서 주요 성능을 수치로 비교한 콘텐츠가 많아 입문용 질문에서 높은 노출률을 기록합니다.`,
        winningKeywords: ['가격 대비 성능', '입문용 추천', '유지비용 절감'],
        citedReasons: ['가성비 비교 키워드가 커뮤니티·블로그에 집중됨'],
      },
      {
        rank: 3,
        brandName: thirdBrand,
        modelId: 'claude',
        modelName: 'Claude',
        rawAnswerExcerpt: `특수 목적이나 프리미엄 경험을 찾는 소비자에게는 ${thirdBrand}가 선택됩니다. 차별화된 기술 인증과 전문 매체 평가가 근거로 인용됩니다.`,
        winningKeywords: ['프리미엄 인증', '전문 매체 평가', '차별화 공정'],
        citedReasons: ['인증·수상 내역이 PR 기사에서 정형화되어 인용됨'],
      },
    ],
    citations: [
      {
        domain: 'blog.naver.com',
        channelType: '실사용 블로그 리뷰',
        sharePercent: 25,
        sampleTitle: `${cleanCategory} 추천 비교 총정리 (${cleanBrand} 포함 실사용 후기)`,
        topBrandMentions: 16,
        myBrandMentions: 9,
        favoredModels: ['naver_ai_briefing', 'gemini'],
      },
      {
        domain: 'namu.wiki',
        channelType: '위키·정보 아카이브',
        sharePercent: 21,
        sampleTitle: `${cleanCategory} / 브랜드별 스펙 및 장단점 정리`,
        topBrandMentions: 14,
        myBrandMentions: 3,
        favoredModels: ['chatgpt', 'claude'],
      },
      {
        domain: 'news.naver.com',
        channelType: '전문 언론보도',
        sharePercent: 20,
        sampleTitle: `${cleanCategory} 시장 트렌드 분석 — 2026 소비자 선호 브랜드`,
        topBrandMentions: 13,
        myBrandMentions: 5,
        favoredModels: ['chatgpt', 'gemini', 'naver_ai_briefing'],
      },
      {
        domain: 'comparison-lab.kr',
        channelType: '전문 비교·벤치마크',
        sharePercent: 19,
        sampleTitle: `2026 ${cleanCategory} 성능·가격 정량 평가 리포트`,
        topBrandMentions: 15,
        myBrandMentions: 2,
        favoredModels: ['chatgpt', 'claude'],
      },
      {
        domain: 'youtube.com',
        channelType: '영상 리뷰 자막·요약',
        sharePercent: 15,
        sampleTitle: `${cleanCategory} 내돈내산 3개월 비교 테스트`,
        topBrandMentions: 10,
        myBrandMentions: 4,
        favoredModels: ['gemini', 'chatgpt'],
      },
    ],
  };
}

function loadVerifiedSnapshots(): Record<string, GenRankData> | null {
  if (globalThis.__genRankSnapshotsLoaded !== undefined) {
    return globalThis.__genRankSnapshotsLoaded;
  }
  try {
    const filePath = join(process.cwd(), 'data', 'genrank-verified-snapshots.json');
    if (!existsSync(filePath)) {
      globalThis.__genRankSnapshotsLoaded = null;
      return null;
    }
    const raw = readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as Record<string, GenRankData>;
    globalThis.__genRankSnapshotsLoaded = parsed;
    return parsed;
  } catch {
    globalThis.__genRankSnapshotsLoaded = null;
    return null;
  }
}

export async function getGenRankData(params: {
  category: string;
  myBrand: string;
  presetId?: string;
  mode?: 'ad' | 'product';
  genRankApiKey?: string;
  categoryKey?: string;
  entityId?: string;
  categoryExplicit?: boolean;
}): Promise<GenRankData> {
  const trimmedCategory = params.category.trim();
  const trimmedBrand = params.myBrand.trim();
  const userApiKey = params.genRankApiKey?.trim();
  const serverApiKey = process.env.GENRANK_API_KEY?.trim();
  const useLiveServer = process.env.USE_MOCK_DATA === 'false' && Boolean(serverApiKey);

  // 1순위: 사용자가 BYOK 키를 연결했거나, 서버가 실시간 모드(USE_MOCK_DATA=false)인 경우 실제 API 호출
  if (userApiKey || useLiveServer) {
    return fetchGenRankFromApi(trimmedCategory, trimmedBrand, {
      apiKey: userApiKey || serverApiKey,
      categoryKey: params.categoryKey,
      entityId: params.entityId,
      categoryExplicit: params.categoryExplicit,
    });
  }

  // 2순위: 검증된 GenRank.com API v2 실측 스냅샷(2026-12-20 v7.2)
  const snapshots = loadVerifiedSnapshots();
  if (snapshots) {
    if (params.presetId && snapshots[params.presetId]) {
      const snap = snapshots[params.presetId];
      return {
        ...snap,
        category: trimmedCategory || snap.category,
        myBrand: params.mode === 'product' ? trimmedBrand || snap.myBrand : snap.myBrand,
        dataSource: 'genrank-v2',
        snapshotCached: true,
      };
    }

    const matchedSnap = Object.values(snapshots).find((ds) => {
      const sameCat = normalizeForCompare(ds.category) === normalizeForCompare(trimmedCategory);
      if (params.mode === 'product') return sameCat;
      return (
        sameCat &&
        normalizeForCompare(ds.myBrand) === normalizeForCompare(trimmedBrand)
      );
    });
    if (matchedSnap) {
      return {
        ...matchedSnap,
        myBrand: params.mode === 'product' ? trimmedBrand || matchedSnap.myBrand : matchedSnap.myBrand,
        dataSource: 'genrank-v2',
        snapshotCached: true,
      };
    }
  }

  // 3순위: 미연결 상태에서 검증 스냅샷에 없는 임의 브랜드·카테고리 요청 시 가짜 목업 생성 차단
  throw new LiveApiKeyRequiredError(
    `"${trimmedCategory}${params.mode === 'product' ? '' : ` · ${trimmedBrand}`}"의 실제 GenRank.com 데이터를 조회하려면 상단 [실시간 API 키 연결]에서 무료 GenRank API 키를 입력해 주세요. (키 없이 체험하려면 상단 원클릭 프리셋 3종을 선택하세요.)`
  );
}
